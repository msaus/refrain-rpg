#!/usr/bin/env bash
set -euo pipefail

image_ref="${1:?Usage: resolve-playwright-runtime-image.sh <image-tag-reference>}"
: "${GITHUB_OUTPUT:?GITHUB_OUTPUT must be set by GitHub Actions}"

if inspect_output="$(docker buildx imagetools inspect "$image_ref" 2>&1)"; then
  digest="$(awk '$1 == "Digest:" { print $2; exit }' <<< "$inspect_output")"
  if [[ ! "$digest" =~ ^sha256:[0-9a-f]{64}$ ]]; then
    echo "::error::GHCR returned an invalid or missing sha256 digest for $image_ref" >&2
    printf '%s\n' "$inspect_output" >&2
    exit 1
  fi

  {
    echo "exists=true"
    echo "digest=$digest"
  } >> "$GITHUB_OUTPUT"
  echo "Reusing $image_ref@$digest"
else
  inspect_status=$?
  if grep -Fqi 'manifest unknown' <<< "$inspect_output" \
    || grep -Fqi 'no such manifest' <<< "$inspect_output" \
    || grep -Fq "$image_ref: not found" <<< "$inspect_output"; then
    echo "exists=false" >> "$GITHUB_OUTPUT"
    echo "No GHCR manifest exists for $image_ref; building the runtime image."
  else
    echo "::error::Unable to inspect GHCR runtime image $image_ref (exit $inspect_status)" >&2
    printf '%s\n' "$inspect_output" >&2
    exit "$inspect_status"
  fi
fi
