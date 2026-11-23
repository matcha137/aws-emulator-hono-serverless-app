#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
exec env -u DOCKER_HOST -u DOCKER_CONTEXT -u DOCKER_TLS \
  -u DOCKER_TLS_VERIFY -u DOCKER_CERT_PATH \
  docker --host=unix:///var/run/docker.sock "$@"
