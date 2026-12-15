#!/usr/bin/env bash
set -euo pipefail

[[ "$DIGEST" =~ ^[0-9a-f]{64}$ ]]

prefix=v1/indexes/
live_key="$prefix$DIGEST.json"
live_tag="name=\"portal-search-index\" content=\"$DIGEST\""
account=$(aws sts get-caller-identity --query Account --output text)
bucket="eufemia-dev-mcp-portal-search-$account"
workdir=$(mktemp -d)
trap 'rm -rf "$workdir"' EXIT

aws s3api get-object --bucket "$bucket" --key v1/latest "$workdir/latest" >/dev/null
if [[ $(cat "$workdir/latest") != "$DIGEST" ]]; then
  echo '::error::The deployed digest does not match the latest published index.'
  exit 1
fi

# Pages may report success before the new HTML reaches the public origin.
for attempt in {1..12}; do
  if curl --fail --silent --show-error --compressed --max-time 10 --max-filesize 2097152 \
    --header 'Cache-Control: no-cache' --output "$workdir/portal.html" \
    https://eufemia.dnb.no/ && grep -Fq "$live_tag" "$workdir/portal.html"; then
    break
  fi
  if [[ $attempt == 12 ]]; then
    echo '::error::The live Portal does not show the deployed search digest.'
    exit 1
  fi
  sleep 10
done

aws s3api list-objects-v2 --bucket "$bucket" --prefix "$prefix" > "$workdir/indexes.json"
jq -er --arg live "$live_key" '
  [.Contents[]? | select(.Key | test("^v1/indexes/[0-9a-f]{64}\\.json$"))]
  | if any(.Key == $live) then . else error("Live Portal search index is missing") end
  | map(select(.Key != $live)) | sort_by(.LastModified, .Key) | reverse | .[9:]
  | map([.Key, .ETag] | @tsv) | join("\n")
' "$workdir/indexes.json" > "$workdir/prune.tsv"

while IFS=$'\t' read -r key etag; do
  if [[ -n "$key" ]]; then
    test -n "$etag"
    aws s3api delete-object --bucket "$bucket" --key "$key" --if-match "$etag" >/dev/null
    echo "Pruned $key"
  fi
done < "$workdir/prune.tsv"
