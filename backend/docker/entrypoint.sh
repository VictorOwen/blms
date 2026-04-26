#!/bin/bash
set -euo pipefail

SHARED_DIR="${SHARED_DIR:-/shared}"

echo "[backend] waiting for deployer to publish addresses..."
while [ ! -f "${SHARED_DIR}/.ready" ]; do
  sleep 1
done

# Bring contract addresses into our environment.
set -a
. "${SHARED_DIR}/addresses.env"
set +a

# Pull the freshly compiled ABIs into where chain.js expects them.
mkdir -p src/abi
cp "${SHARED_DIR}"/abi/*.json src/abi/

echo "[backend] addresses + ABIs in place. Starting…"
exec node src/index.js
