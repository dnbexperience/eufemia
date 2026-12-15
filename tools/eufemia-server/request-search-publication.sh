#!/usr/bin/env bash
set -euo pipefail

if [[ $# != 2 ]]; then
  echo "Usage: request-search-publication.sh {release|preview} <index file>" >&2
  exit 1
fi
mode=$1
index=$2
case "$mode" in
  release) origin=https://eufemia.dnb.no; event=portal-search-index; index_selector=$DIGEST ;;
  preview)
    origin=$PREVIEW_URL
    [[ "$origin" =~ ^https://search-preview-[0-9]+-[0-9]+\.eufemia-e25\.pages\.dev$ ]]
    event=portal-search-preview-index
    index_selector="preview-$GITHUB_RUN_ID-$GITHUB_RUN_ATTEMPT-$DIGEST"
    ;;
  *) echo 'Invalid search publication mode.' >&2; exit 1 ;;
esac
[[ "$DIGEST" =~ ^[0-9a-f]{64}$ ]]
[[ "$GHE_REPO" =~ ^[a-zA-Z0-9_.-]+/[a-zA-Z0-9_.-]+$ ]]
test -n "$GHE_PAT"
printf '%s  %s\n' "$DIGEST" "$index" | sha256sum --check

workdir=$(mktemp -d)
ref="refs/heads/portal-search/$GITHUB_RUN_ID-$GITHUB_RUN_ATTEMPT"
remote="https://dnb.ghe.com/$GHE_REPO.git"
endpoint=https://server.eufemia.dnb.no/portal-search/v1
header=$(printf 'x-access-token:%s' "$GHE_PAT" | base64 -w0)
echo "::add-mask::$header"

commit=''
cleanup() {
  if [[ -n "$commit" ]]; then
    git -C "$workdir" -c http.extraheader="AUTHORIZATION: basic $header" \
      push --force-with-lease="$ref:$commit" "$remote" ":$ref" ||
      echo '::warning::Could not remove the Portal search payload ref.'
  fi
  rm -rf "$workdir"
}
trap cleanup EXIT

verify() {
  local selector=$1 request_origin=$2 allow_origin
  allow_origin=$(curl --silent --fail --compressed --max-time 10 --get \
    --header "Origin: $request_origin" --output "$workdir/body" \
    --write-out '%header{access-control-allow-origin}' \
    --data-urlencode "index=$selector" --data-urlencode 'platform=web' \
    --data-urlencode 'q=keyboard shortcut' "$endpoint") &&
    [[ "$allow_origin" == "$request_origin" ]] &&
    jq -e --arg index "$index_selector" --arg mode "$mode" '
      .index == $index and (.hits | type == "array") and
      ($mode == "preview" or (.hits | any(.url == "/web/components/search/#keyboard-shortcut" and .title != "")))
    ' "$workdir/body" >/dev/null
}

verified() {
  verify "$index_selector" "$origin" &&
    { [[ "$mode" == preview ]] || verify latest https://pr-1.eufemia-e25.pages.dev; }
}

ready() {
  local status
  status=$(curl --silent --max-time 10 --get --output "$workdir/body" \
    --write-out '%{http_code}' --data-urlencode 'platform=web' "$endpoint") &&
    [[ "$status" == 400 ]] &&
    jq -e '.error == "Invalid search request"' "$workdir/body" >/dev/null &&
    GH_TOKEN="$GHE_PAT" gh api --hostname dnb.ghe.com \
      "repos/$GHE_REPO/contents/.github/workflows/portal-search.yml?ref=deploy" --silent 2>/dev/null
}

# The release can start while the MCP deployment provisions the workflow and API.
deadline=$((SECONDS + 1500))
if ! verified; then
  if [[ "$mode" == preview ]]; then
    if ! ready; then
      echo '::error::Run MCP Lambda from main and wait for the internal AWS deployment, then retry.'
      exit 1
    fi
    deadline=$((SECONDS + 600))
  else
    echo 'Waiting for the Portal search API and publisher'
    until ready; do
      if [[ $SECONDS -ge $deadline ]]; then
        echo '::error::Portal search is not deployed. Check the MCP Lambda deployment and rerun this job.'
        exit 1
      fi
      sleep 15
    done
  fi

  cp "$index" "$workdir/search-index.json"
  git -C "$workdir" init --quiet
  git -C "$workdir" add search-index.json
  git -C "$workdir" -c user.name='github-actions[bot]' \
    -c user.email='github-actions[bot]@users.noreply.github.com' \
    commit --quiet -m 'Stage Portal search index'
  candidate=$(git -C "$workdir" rev-parse HEAD)
  git -C "$workdir" -c http.extraheader="AUTHORIZATION: basic $header" \
    push --force-with-lease="$ref:" "$remote" "$candidate:$ref"
  commit=$candidate

  GH_TOKEN="$GHE_PAT" gh api --hostname dnb.ghe.com \
    "repos/$GHE_REPO/dispatches" -f "event_type=$event" \
    -f "client_payload[ref]=$ref" -f "client_payload[commit]=$commit" \
    -f "client_payload[digest]=$DIGEST"

  echo "Waiting for the Portal search index at $DIGEST"
  until verified; do
    if [[ $SECONDS -ge $deadline ]]; then
      echo '::error::Search did not return the expected results. Check the internal Publish Portal search index workflow and rerun this job.'
      exit 1
    fi
    sleep 15
  done
fi

echo "Verified the Portal search API for index $DIGEST"
