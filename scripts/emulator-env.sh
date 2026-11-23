#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."

runtime_dir="$PWD/.local/emulator-runtime"
if [[ ! -s "$runtime_dir/ca.pem" || ! -s "$runtime_dir/emulator_credentials" ]]; then
  echo 'Run npm run local:up before connecting to AWS Emulator.' >&2
  exit 1
fi

unset AWS_ACCESS_KEY_ID AWS_SECRET_ACCESS_KEY AWS_SESSION_TOKEN AWS_SECURITY_TOKEN AWS_PROFILE AWS_DEFAULT_PROFILE
export AWS_SHARED_CREDENTIALS_FILE="$runtime_dir/emulator_credentials" AWS_CONFIG_FILE=/dev/null
export AWS_REGION=us-east-1 AWS_DEFAULT_REGION=us-east-1 AWS_EC2_METADATA_DISABLED=true
export AWS_ENDPOINT_URL=https://127.0.0.1:9297 NODE_EXTRA_CA_CERTS="$runtime_dir/ca.pem"
export DYNAMODB_ENDPOINT="$AWS_ENDPOINT_URL" TABLE_NAME=hono-todos-local
exec "$@"
