#!/usr/bin/env bash
set -euo pipefail

index=$1
[[ "$DIGEST" =~ ^[0-9a-f]{64}$ ]]
[[ "$GHE_REPO" =~ ^[a-zA-Z0-9_.-]+/[a-zA-Z0-9_.-]+$ ]]
: "${GHE_PAT:?GHE_DEPLOY_PAT is required}"
printf '%s  %s\n' "$DIGEST" "$index" | sha256sum --check

workdir=$(mktemp -d)
ref="refs/heads/portal-search/$GITHUB_RUN_ID-$GITHUB_RUN_ATTEMPT"
remote="https://dnb.ghe.com/$GHE_REPO.git"
header=$(printf 'x-access-token:%s' "$GHE_PAT" | base64 -w0)
echo "::add-mask::$header"

verify() {
  local status
  status=$(curl --silent --fail --compressed --max-time 20 \
    --header 'Origin: https://eufemia.dnb.no' \
    --dump-header "$workdir/headers" --output "$workdir/body" \
    --write-out '%{http_code}' \
    "https://assets.eufemia.dnb.no/search/$DIGEST.json") &&
    [[ "$status" == 200 ]] &&
    grep -Eiq '^content-type:[[:blank:]]*application/json([;[:space:]]|$)' "$workdir/headers" &&
    grep -Eiq '^access-control-allow-origin:[[:blank:]]*(\*|https://eufemia\.dnb\.no)[[:space:]]*$' "$workdir/headers" &&
    cmp -s "$index" "$workdir/body"
}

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

if ! verify; then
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
    "repos/$GHE_REPO/dispatches" -f event_type=portal-search-index \
    -f "client_payload[ref]=$ref" -f "client_payload[commit]=$commit" \
    -f "client_payload[digest]=$DIGEST"

  echo "Waiting for the Portal search index at $DIGEST"
  deadline=$((SECONDS + 1500))
  until verify; do
    if [[ $SECONDS -ge $deadline ]]; then
      echo '::error::The CDN did not serve the expected search index. Check the internal Publish Portal search index workflow and rerun this job.'
      exit 1
    fi
    sleep 20
  done
fi

echo "Verified the Portal search index at $DIGEST"
