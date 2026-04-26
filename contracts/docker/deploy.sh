#!/bin/bash
# Deployer entrypoint — runs once when `docker compose up`.
# Waits for the chain, deploys all contracts, writes addresses + ABIs to a
# shared volume that the backend & frontend containers will read.

set -euo pipefail

RPC_URL="${HARDHAT_RPC:-http://chain:8545}"
SHARED_DIR="/shared"

echo "[deployer] waiting for chain at ${RPC_URL}..."
until curl -fsS -X POST -H "Content-Type: application/json" \
        --data '{"jsonrpc":"2.0","method":"eth_chainId","id":1}' \
        "${RPC_URL}" >/dev/null 2>&1; do
  sleep 1
done
echo "[deployer] chain is up."

mkdir -p "${SHARED_DIR}/abi"

echo "[deployer] deploying contracts..."
DEPLOY_OUT="$(npx hardhat run scripts/deploy.js --network docker 2>&1)"
echo "${DEPLOY_OUT}"

extract() { echo "${DEPLOY_OUT}" | grep "^$1=" | head -1 | cut -d= -f2 | tr -d '\r'; }

TITLE_ADDR="$(extract TITLE_CONTRACT_ADDRESS)"
TRANSFER_ADDR="$(extract TRANSFER_CONTRACT_ADDRESS)"
SUBDIV_ADDR="$(extract SUBDIVISION_CONTRACT_ADDRESS)"
VERIFY_ADDR="$(extract VERIFICATION_CONTRACT_ADDRESS)"

if [ -z "${TITLE_ADDR}" ] || [ -z "${TRANSFER_ADDR}" ] || [ -z "${SUBDIV_ADDR}" ] || [ -z "${VERIFY_ADDR}" ]; then
  echo "[deployer] FAILED: could not extract one or more contract addresses from deploy output." >&2
  exit 1
fi

# Backend env
cat > "${SHARED_DIR}/addresses.env" <<EOF
TITLE_CONTRACT_ADDRESS=${TITLE_ADDR}
TRANSFER_CONTRACT_ADDRESS=${TRANSFER_ADDR}
SUBDIVISION_CONTRACT_ADDRESS=${SUBDIV_ADDR}
VERIFICATION_CONTRACT_ADDRESS=${VERIFY_ADDR}
EOF

# Frontend env (Vite needs the VITE_ prefix)
cat > "${SHARED_DIR}/frontend.env" <<EOF
VITE_TITLE_CONTRACT_ADDRESS=${TITLE_ADDR}
VITE_TRANSFER_CONTRACT_ADDRESS=${TRANSFER_ADDR}
VITE_SUBDIVISION_CONTRACT_ADDRESS=${SUBDIV_ADDR}
VITE_VERIFICATION_CONTRACT_ADDRESS=${VERIFY_ADDR}
EOF

# Copy ABIs into the shared volume so backend & frontend can mount them.
for name in TitleRegistry TransferContract VerificationContract SubdivisionContract; do
  cp "artifacts/contracts/${name}.sol/${name}.json" "${SHARED_DIR}/abi/${name}.json"
done

# Seed a sample title so the Verify page has something to find on first run.
echo "[deployer] seeding sample title WKS-2024-001..."
TITLE_CONTRACT_ADDRESS="${TITLE_ADDR}" \
  npx hardhat run scripts/seed-sample-title.js --network docker || \
  echo "[deployer] (sample title seed skipped — non-fatal)"

# Mark ready for the other services.
touch "${SHARED_DIR}/.ready"
echo "[deployer] done. addresses + ABIs written to ${SHARED_DIR}."
