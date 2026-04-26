#!/bin/bash
set -euo pipefail

SHARED_DIR="${SHARED_DIR:-/shared}"

echo "[frontend] waiting for deployer to publish addresses..."
while [ ! -f "${SHARED_DIR}/.ready" ]; do
  sleep 1
done

# Vite reads .env.local before .env, so the deployer's addresses win.
cp "${SHARED_DIR}/frontend.env" .env.local

# Frontend imports ABI JSON directly from src/abi via Vite.
mkdir -p src/abi
cp "${SHARED_DIR}"/abi/*.json src/abi/

echo "[frontend] addresses + ABIs in place. Starting Vite dev server…"
exec npx vite --host 0.0.0.0 --port 5173
