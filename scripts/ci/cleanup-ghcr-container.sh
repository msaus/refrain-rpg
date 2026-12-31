#!/usr/bin/env bash
set -euo pipefail
if [[ $# -ne 1 || -z "$1" ]]; then
  echo "Usage: cleanup-ghcr-container.sh <container-name>" >&2
  exit 2
fi
container_name="$1"
command -v docker >/dev/null 2>&1 || exit 0
if docker container inspect "$container_name" >/dev/null 2>&1; then
  docker container rm --force "$container_name" >/dev/null 2>&1 || true
fi
