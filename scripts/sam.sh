#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
if [[ -x .local/bin/sam ]]; then
  sam_command="$PWD/.local/bin/sam"
else
  sam_command="$(command -v sam)"
fi
export AWS_ACCESS_KEY_ID=local AWS_SECRET_ACCESS_KEY=local AWS_REGION=us-east-1 AWS_DEFAULT_REGION=us-east-1
export AWS_EC2_METADATA_DISABLED=true SAM_CLI_TELEMETRY=0
export DOCKER_HOST=unix:///var/run/docker.sock
unset AWS_SESSION_TOKEN AWS_PROFILE AWS_DEFAULT_PROFILE DOCKER_CONTEXT DOCKER_TLS DOCKER_TLS_VERIFY DOCKER_CERT_PATH
exec "$sam_command" "$@"
