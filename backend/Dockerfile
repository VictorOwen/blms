FROM node:20-bookworm-slim

WORKDIR /app

RUN apt-get update && apt-get install -y --no-install-recommends \
      bash python3 make g++ \
    && rm -rf /var/lib/apt/lists/*

COPY package*.json ./
RUN npm ci --no-audit --no-fund

COPY . .

EXPOSE 4000

# Entrypoint waits for the deployer to publish addresses + ABIs, then boots.
CMD ["bash", "/app/docker/entrypoint.sh"]
