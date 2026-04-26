FROM node:20-bookworm-slim

WORKDIR /app

# tools we need: bash for entrypoint scripts, curl for chain healthchecks
RUN apt-get update && apt-get install -y --no-install-recommends \
      bash curl ca-certificates \
    && rm -rf /var/lib/apt/lists/*

COPY package*.json ./
RUN npm ci --no-audit --no-fund

COPY . .

# pre-compile so the deployer container starts faster
RUN npx hardhat compile

EXPOSE 8545

# default: run a Hardhat node bound to all interfaces
CMD ["npx", "hardhat", "node", "--hostname", "0.0.0.0"]
