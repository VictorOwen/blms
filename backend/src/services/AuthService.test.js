import { jest } from "@jest/globals";
import { ethers } from "ethers";

// Mock the User model and env BEFORE importing the service.
const userStore = new Map();

await jest.unstable_mockModule("../models/User.js", () => ({
  ROLES: { LAND_OWNER: "LAND_OWNER", GOV_OFFICIAL: "GOV_OFFICIAL" },
  User: {
    async findOrCreate({ where, defaults }) {
      const key = where.walletAddress;
      let user = userStore.get(key);
      if (!user) {
        user = { ...defaults, save: async () => user };
        userStore.set(key, user);
        return [user, true];
      }
      return [user, false];
    },
    async findOne({ where }) {
      return userStore.get(where.walletAddress) ?? null;
    },
  },
}));

await jest.unstable_mockModule("../config/env.js", () => ({
  env: {
    jwt: { secret: "test-secret", expiresIn: "1h" },
    nonce: { ttlSeconds: 300 },
  },
}));

const { AuthService } = await import("./AuthService.js");

beforeEach(() => userStore.clear());

test("issueNonce returns a hex nonce + signable message", async () => {
  const wallet = ethers.Wallet.createRandom();
  const out = await AuthService.issueNonce(wallet.address);
  expect(out.nonce).toMatch(/^[a-f0-9]{32}$/);
  expect(out.message).toContain(wallet.address.toLowerCase());
  expect(out.expiresAt).toBeInstanceOf(Date);
});

test("issueNonce rejects non-addresses", async () => {
  await expect(AuthService.issueNonce("not-a-wallet")).rejects.toMatchObject({ status: 400 });
});

test("verifySignature accepts a correctly-signed nonce and returns a JWT", async () => {
  const wallet = ethers.Wallet.createRandom();
  const { message } = await AuthService.issueNonce(wallet.address);
  const signature = await wallet.signMessage(message);

  const result = await AuthService.verifySignature({
    walletAddress: wallet.address,
    signature,
  });

  expect(result.token).toEqual(expect.any(String));
  expect(result.user.walletAddress).toBe(wallet.address.toLowerCase());
  expect(result.user.role).toBe("LAND_OWNER");
});

test("verifySignature rejects a signature from the wrong wallet", async () => {
  const wallet = ethers.Wallet.createRandom();
  const imposter = ethers.Wallet.createRandom();
  const { message } = await AuthService.issueNonce(wallet.address);
  const signature = await imposter.signMessage(message);

  await expect(
    AuthService.verifySignature({ walletAddress: wallet.address, signature })
  ).rejects.toMatchObject({ status: 401 });
});

test("verifySignature rejects a single-use nonce on replay", async () => {
  const wallet = ethers.Wallet.createRandom();
  const { message } = await AuthService.issueNonce(wallet.address);
  const signature = await wallet.signMessage(message);

  await AuthService.verifySignature({ walletAddress: wallet.address, signature });
  await expect(
    AuthService.verifySignature({ walletAddress: wallet.address, signature })
  ).rejects.toMatchObject({ status: 400 });
});
