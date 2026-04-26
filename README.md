# BLMS — Blockchain-Based Land Management System

A proof-of-concept web app that puts Uganda's land titling on a blockchain to fight fraud, forged titles, and the opacity of paper-based registries. Built as a final-year project at Makerere University, scoped to Wakiso District.

Three core features: **title creation** (gov-approved NFT mint), **public verification** (no login), and **ownership transfer** + **subdivision** (multi-party approval).

> **For deeper architecture, sprint history, conventions, and the full API reference, see [`claude.md`](claude.md).**
> This README is just *"how do I run it on my laptop."*

---

## Table of contents

1. [Get the code](#1-get-the-code)
2. [Quick start with Docker (recommended)](#2-quick-start-with-docker-recommended)
3. [Manual setup (for development)](#3-manual-setup-for-development)
4. [Configure MetaMask](#4-configure-metamask)
5. [Try the demo flow (≈ 5 minutes)](#5-try-the-demo-flow--5-minutes)
6. [Promote a wallet to government official](#6-promote-a-wallet-to-government-official)
7. [Run the test suites](#7-run-the-test-suites)
8. [Project layout](#8-project-layout)
9. [Common gotchas](#9-common-gotchas)
10. [Where to go next](#10-where-to-go-next)

---

## 1. Get the code

Clone the repo from GitHub:

```bash
git clone https://github.com/<your-org>/blms.git
cd blms
```

> Replace `<your-org>` with the actual repo path once it's published. If you received the project as a zip, just unzip it and `cd` into the resulting `blms/` directory.

You now have two paths to run it:

- **[Docker](#2-quick-start-with-docker-recommended)** — one command, easiest for trying it out or showing it to someone.
- **[Manual](#3-manual-setup-for-development)** — four terminals, what you'll want for active development.

---

## 2. Quick start with Docker (recommended)

### Prerequisites

| Tool | Version | Why |
|---|---|---|
| **Docker Desktop** (or Docker Engine + Compose v2) | 24+ | runs the four-service stack |
| **MetaMask** browser extension | latest | wallet-based sign-in + tx signing |

That's it. No Node, npm, or PostgreSQL on the host.

### Run the whole stack

From the project root (`blms/`):

```bash
docker compose up --build
```

First run takes ~3–5 minutes (downloads images, installs deps, compiles contracts). Subsequent runs are ~30 seconds.

You'll see four services start in this order:

1. `blms-chain` — Hardhat node on `:8545`
2. `blms-deployer` — runs once: deploys the four contracts, grants roles, seeds the sample title `WKS-2024-001`, then exits
3. `blms-backend` — Express API on `:4000`, picks up addresses + ABIs from the deployer
4. `blms-frontend` — Vite dev server on `:5173`, picks up addresses + ABIs from the deployer

Once you see something like `frontend-1 | ... ready in 700ms`, open **http://localhost:5173** in your browser.

### Stop / reset

```bash
docker compose down            # stop, keep data volumes
docker compose down -v         # stop + wipe DB + uploads (clean reset)
```

> **About persistence:** the chain restarts fresh on every `docker compose up`, so contract addresses change. The deployer auto-syncs them into the backend and frontend. The SQLite DB and uploads in named volumes survive restarts — but if the chain regenerates token IDs, your DB rows can drift. If something looks wrong after a restart, run `docker compose down -v` for a clean slate.

### What gets exposed on the host

| Port | Service | Notes |
|---|---|---|
| `5173` | Frontend | open this in your browser |
| `4000` | Backend API | curl-able, see API reference in `claude.md` |
| `8545` | Hardhat RPC | what MetaMask connects to |

Skip ahead to **[§4 Configure MetaMask](#4-configure-metamask)**.

---

## 3. Manual setup (for development)

Use this if you're going to be editing code — you get HMR, real Node debugger, faster Vite reloads.

### Prerequisites

| Tool | Version | Why |
|---|---|---|
| **Node.js** | ≥ 20 LTS | runs all three subprojects |
| **npm** | ≥ 10 | comes with Node |
| **Git** | latest | clone the repo |
| **MetaMask** | latest | wallet auth |
| **PostgreSQL** | 14+ | *optional* — dev default uses SQLite |

Check what you have:

```bash
node -v   # v20+
npm -v    # v10+
git --version
```

### First-time setup

```bash
cd blms

# install dependencies for each subproject (~3 min total)
cd backend && npm install
cd ../frontend && npm install
cd ../contracts && npm install
cd ..

# copy example envs
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

Open `backend/.env` and confirm:

```
DB_DIALECT=sqlite        # zero-setup dev DB; switch to postgres for prod
JWT_SECRET=<anything>    # any string for dev
```

> **D-drive cache (optional, Aule's machine convention):** if your `C:` drive is tight, point npm's cache and global installs to `D:` before running `npm install`:
>
> ```bash
> mkdir -p D:/dev/blms-cache/npm-cache D:/dev/blms-cache/npm-global
> npm config set cache "D:\\dev\\blms-cache\\npm-cache" --global
> npm config set prefix "D:\\dev\\blms-cache\\npm-global" --global
> ```
> Local `node_modules` still lives in the project; only npm's caches and CLIs move.

### Run it — four terminals

You'll need four terminal tabs. Order matters: chain → deploy → backend → frontend.

#### Terminal 1 — local blockchain

```bash
cd contracts
npm run node
```

Hardhat node at `http://127.0.0.1:8545`, chain id `31337`, 20 pre-funded test accounts. Leave it running.

#### Terminal 2 — deploy contracts (one-shot)

```bash
cd contracts
npm run deploy
```

Compiles, deploys, grants roles, prints four lines like:

```
TITLE_CONTRACT_ADDRESS=0x...
TRANSFER_CONTRACT_ADDRESS=0x...
SUBDIVISION_CONTRACT_ADDRESS=0x...
VERIFICATION_CONTRACT_ADDRESS=0x...
```

**Copy those four lines into `backend/.env` AND the matching `VITE_*` lines in `frontend/.env`.** The frontend names are prefixed `VITE_TITLE_CONTRACT_ADDRESS=…` etc.

Then refresh the ABIs both apps consume:

```bash
cd ../backend && npm run sync-abis
```

> **Re-deploys:** every time the Hardhat node restarts, addresses change. Repeat steps 2 + sync-abis whenever that happens.

#### Terminal 3 — backend API

```bash
cd backend
npm run dev
```

`http://localhost:4000` — smoke check:

```bash
curl http://localhost:4000/health
# {"status":"ok","service":"blms-backend"}
```

#### Terminal 4 — frontend

```bash
cd frontend
npm run dev
```

Open the printed URL (usually `http://localhost:5173`).

---

## 4. Configure MetaMask

The chain id is `31337`. The frontend will auto-add the network on first sign-in, but to do it manually:

**Settings → Networks → Add network**
- Network name: `Hardhat (BLMS dev)`
- RPC URL: `http://127.0.0.1:8545`
- Chain ID: `31337`
- Currency symbol: `ETH`

### Test accounts (import these private keys into MetaMask)

| Role | Account | Private key |
|---|---|---|
| Government official (admin, deployer) | `0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266` | `0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80` |
| Land owner / seller | `0x70997970C51812dc3A010C7d01b50e0d17dc79C8` | `0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d` |
| Buyer | `0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC` | `0x5de4111afa1a4b94908f83103eb1f1706367c2e68ca870fc3fb9a804cdab365a` |

> **After every chain restart:** Settings → Advanced → "Clear activity tab data" for each test account. Old nonces from the previous chain confuse MetaMask.

---

## 5. Try the demo flow (≈ 5 minutes)

This walks the system end-to-end as three different users.

1. **Land owner** (account #1). Open `http://localhost:5173`, click **Connect MetaMask**, sign the message.
2. Dashboard → **Register a new title**. Fill in:
   - Title number: `WKS-2024-100`
   - Size: `100000`, unit `SQM`
   - Village: `Kira`, district `Wakiso`
   - Attach any small PDF or PNG.
   - Submit. Status is **DRAFT**.
3. **Switch to gov** (account #0). Re-sign in (your role flips to `GOV_OFFICIAL`). Dashboard → **Pending title approvals** → **Approve & mint**. MetaMask pops up — confirm. Title becomes **MINTED**.
4. **Initiate transfer** as the land owner. Switch to account #1, **Initiate transfer**, paste account #2's address, set price `0.5 ETH`, submit.
5. **Approve as buyer**. Switch to account #2, sign in, **My transfers** → **Approve as buyer**.
6. **Approve + execute as gov**. Switch to account #0, **Pending transfers** → **Approve as gov official** → **Execute transfer**.
7. **Verify on chain (no login).** Open `http://localhost:5173/verify`, enter `WKS-2024-100`. The history shows `MINT` and `SALE`; current owner is account #2.

For subdivisions, follow a similar flow via the *Subdivide a parcel* card on the land-owner dashboard.

---

## 6. Promote a wallet to government official

The chain is the source of truth for the gov role. To grant it to a new wallet:

**Manual setup:**

```bash
cd contracts
TITLE_CONTRACT_ADDRESS=0x...        \
TRANSFER_CONTRACT_ADDRESS=0x...     \
SUBDIVISION_CONTRACT_ADDRESS=0x...  \
GRANT_TO=0x<wallet-to-promote>      \
npx hardhat run scripts/grant-gov-role.js --network localhost
```

**Docker setup:**

```bash
docker compose exec deployer bash -lc '
  TITLE_CONTRACT_ADDRESS=$(grep TITLE_CONTRACT_ADDRESS= /shared/addresses.env | cut -d= -f2)
  TRANSFER_CONTRACT_ADDRESS=$(grep TRANSFER_CONTRACT_ADDRESS= /shared/addresses.env | cut -d= -f2)
  SUBDIVISION_CONTRACT_ADDRESS=$(grep SUBDIVISION_CONTRACT_ADDRESS= /shared/addresses.env | cut -d= -f2)
  TITLE_CONTRACT_ADDRESS=$TITLE_CONTRACT_ADDRESS \
  TRANSFER_CONTRACT_ADDRESS=$TRANSFER_CONTRACT_ADDRESS \
  SUBDIVISION_CONTRACT_ADDRESS=$SUBDIVISION_CONTRACT_ADDRESS \
  GRANT_TO=0x<wallet> \
  npx hardhat run scripts/grant-gov-role.js --network docker
'
```

The next time that wallet signs in to the app, its role will be `GOV_OFFICIAL`.

---

## 7. Run the test suites

```bash
# 29 contract tests (Solidity, mocha + chai)
cd contracts && npm test

# 14 backend tests (services, in-memory SQLite)
cd backend && npm test
```

Both are independent of the dev database — they spin up their own.

---

## 8. Project layout

```
blms/
├── docker-compose.yml         orchestrates chain + deployer + backend + frontend
├── README.md                  ← you are here
├── claude.md                  full team handbook (architecture, sprints, API)
│
├── backend/                   Node.js + Express API (port 4000)
│   ├── Dockerfile
│   ├── docker/entrypoint.sh
│   └── src/...
│
├── frontend/                  React + Vite (port 5173)
│   ├── Dockerfile
│   ├── docker/entrypoint.sh
│   └── src/...
│
└── contracts/                 Solidity + Hardhat (port 8545 for the local node)
    ├── Dockerfile
    ├── docker/deploy.sh       runs once: deploys + seeds sample data
    ├── contracts/*.sol
    └── scripts/...
```

Each subproject has its own `package.json`, `node_modules`, `.env`, and Dockerfile. They run independently.

---

## 9. Common gotchas

- **"VITE_*_CONTRACT_ADDRESS not configured"** in the browser → manual setup, you forgot to copy the deploy output into `frontend/.env`, or didn't restart `npm run dev` after editing it. (Docker users: this is auto-handled by the deployer.)
- **MetaMask says "wrong network"** → click "Connect MetaMask" once; the app auto-switches (or auto-adds) chain `31337`.
- **`SCRAM-SERVER-FIRST-MESSAGE` from Postgres on backend boot** → set `DB_DIALECT=sqlite` in `backend/.env` for dev.
- **Old nonce / "transaction already known"** → reset MetaMask account data after a chain restart.
- **Backend serving stale routes after edits** → confirm only one `node src/index.js` is running (`netstat -ano | grep :4000`).
- **Docker `deployer` exits 1** → usually a port clash. Make sure nothing else is on `:8545` (`lsof -i :8545` / `netstat -ano | grep :8545`).
- **Docker on Apple Silicon** → all base images are `node:20-bookworm-slim`, which has multi-arch support. Should "just work."

---

## 10. Where to go next

- [`claude.md`](claude.md) — full architecture, sprint history, conventions, and the complete API reference.
- [`backend/src/__tests__/`](backend/src/__tests__/) — example service tests; copy the pattern when adding new ones.
- [`contracts/test/`](contracts/test/) — example Solidity tests using ethers v6 + Hardhat.
- [`documents/`](../documents/) — proposal, SRS, and SDD that the system was built against.
