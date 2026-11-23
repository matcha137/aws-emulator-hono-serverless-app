#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."

case "$(uname -m)" in
  x86_64) architecture=amd64 ;;
  aarch64|arm64) architecture=arm64 ;;
  *) echo 'AWS Emulator requires x86_64 or ARM64.' >&2; exit 1 ;;
esac

package_dir=.local/aws-emulator
mkdir -p "$package_dir"
curl -fsSL "https://downloads.aws.com/aws-emulator/packages/aws-emulator/LTS/latest/aws-emulator_${architecture}.deb" -o "$package_dir/aws-emulator.deb"
dpkg-deb -x "$package_dir/aws-emulator.deb" "$package_dir/package"
rm "$package_dir/aws-emulator.deb"
"$package_dir/package/opt/aws-emulator/bin/aws-emulator" --version
