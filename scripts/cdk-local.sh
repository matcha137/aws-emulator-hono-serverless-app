#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p .local
# Keep the emulator path independent of the caller's real AWS profile.
export AWS_ACCESS_KEY_ID=test AWS_SECRET_ACCESS_KEY=test AWS_REGION=us-east-1 AWS_DEFAULT_REGION=us-east-1
export AWS_EC2_METADATA_DISABLED=true
unset AWS_SESSION_TOKEN AWS_PROFILE AWS_DEFAULT_PROFILE
export AWS_ENDPOINT_URL=http://127.0.0.1:4566
export AWS_ENDPOINT_URL_S3=http://127.0.0.1:4566
export AWS_S3_FORCE_PATH_STYLE=true
export AWS_ENVAR_ALLOWLIST=AWS_S3_FORCE_PATH_STYLE
export LOCALSTACK_HOSTNAME=127.0.0.1 EDGE_PORT=4566
exec ./node_modules/.bin/cdklocal "$@" --context target=local
