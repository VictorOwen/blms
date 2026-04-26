import dotenv from "dotenv";
dotenv.config();

const required = (name, fallback) => {
  const v = process.env[name] ?? fallback;
  if (v === undefined || v === "") throw new Error(`Missing env var: ${name}`);
  return v;
};

export const env = {
  port: Number(process.env.PORT ?? 4000),
  nodeEnv: process.env.NODE_ENV ?? "development",

  db: {
    dialect: process.env.DB_DIALECT ?? "postgres", // postgres | sqlite
    host: process.env.DB_HOST ?? "localhost",
    port: Number(process.env.DB_PORT ?? 5432),
    name: process.env.DB_NAME ?? "blms",
    user: process.env.DB_USER ?? "postgres",
    password: process.env.DB_PASSWORD ?? "",
    storage: process.env.DB_STORAGE ?? "./dev.sqlite", // sqlite-only
    logging: process.env.DB_LOGGING === "true",
  },

  jwt: {
    secret: required("JWT_SECRET", "dev-only-secret-change-me"),
    expiresIn: process.env.JWT_EXPIRES_IN ?? "24h",
  },

  nonce: {
    ttlSeconds: Number(process.env.NONCE_TTL_SECONDS ?? 300),
  },

  chain: {
    rpcUrl: process.env.RPC_URL ?? "http://127.0.0.1:8545",
    chainId: Number(process.env.CHAIN_ID ?? 31337),
    addresses: {
      title: process.env.TITLE_CONTRACT_ADDRESS ?? "",
      transfer: process.env.TRANSFER_CONTRACT_ADDRESS ?? "",
      subdivision: process.env.SUBDIVISION_CONTRACT_ADDRESS ?? "",
      verification: process.env.VERIFICATION_CONTRACT_ADDRESS ?? "",
    },
  },
};
