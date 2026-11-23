#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."

package_dir=${AWS_EMULATOR_PACKAGE:-.local/aws-emulator/package/opt/aws-emulator}
if [[ ! -x "$package_dir/bin/aws-emulator" ]]; then
  echo 'AWS Emulator is missing. Run npm run emulator:install first.' >&2
  exit 1
fi
bash scripts/docker.sh compose up -d emulator

umask 077
runtime_dir=.local/emulator-runtime
mkdir -p "$runtime_dir"
for attempt in {1..60}; do
  if bash scripts/docker.sh compose exec -T emulator cat /root/.aws/emulator/9297/ca.pem > "$runtime_dir/ca.pem" 2>/dev/null &&
    curl --noproxy 127.0.0.1 --max-time 2 --cacert "$runtime_dir/ca.pem" -fsS \
      https://127.0.0.1:9297/__admin/health >/dev/null 2>&1; then
    bash scripts/docker.sh compose exec -T emulator cat /root/.aws/emulator/9297/emulator_credentials > "$runtime_dir/emulator_credentials"
    exec bash scripts/emulator-env.sh node scripts/init-local.mjs
  fi
  sleep 1
done

echo 'AWS Emulator did not become ready. Check: docker compose logs emulator' >&2
exit 1
