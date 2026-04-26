import { resetDb } from "./setup.js";
import { LandParcel } from "../models/LandParcel.js";
import { User } from "../models/User.js";
import { SearchService } from "../services/SearchService.js";

const W_A = "0xaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa";
const W_B = "0xbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb";

beforeEach(async () => {
  await resetDb();
  await User.bulkCreate([
    { walletAddress: W_A, role: "LAND_OWNER" },
    { walletAddress: W_B, role: "LAND_OWNER" },
  ]);
  await LandParcel.bulkCreate([
    { titleNumber: "WKS-2024-001", tokenId: 1, status: "MINTED",
      ownerWallet: W_A,
      size: 50000, sizeUnit: "SQM", village: "Kira", district: "Wakiso",
      mintedAt: new Date("2024-06-01") },
    { titleNumber: "WKS-2024-002", tokenId: 2, status: "MINTED",
      ownerWallet: W_B,
      size: 10000, sizeUnit: "SQM", village: "Kasangati", district: "Wakiso",
      mintedAt: new Date("2024-08-15") },
    { titleNumber: "DRAFT-2024-003", status: "DRAFT",
      ownerWallet: W_A,
      size: 1, sizeUnit: "SQM", village: "Kira", district: "Wakiso" },
    { titleNumber: "REJ-2024-004", status: "REJECTED",
      ownerWallet: W_A,
      size: 1, sizeUnit: "SQM", village: "Kira", district: "Wakiso",
      rejectionReason: "duplicate boundaries" },
  ]);
});

test("returns only MINTED parcels — drafts and rejections stay private", async () => {
  const r = await SearchService.searchTitles({});
  expect(r.total).toBe(2);
  expect(r.results.map((p) => p.titleNumber).sort()).toEqual([
    "WKS-2024-001", "WKS-2024-002",
  ]);
});

test("filters by owner wallet (case-insensitive)", async () => {
  const r = await SearchService.searchTitles({ owner: W_A.toUpperCase() });
  expect(r.total).toBe(1);
  expect(r.results[0].titleNumber).toBe("WKS-2024-001");
});

test("filters by partial title number", async () => {
  const r = await SearchService.searchTitles({ titleNumber: "2024-00" });
  expect(r.total).toBe(2);
});

test("filters by village substring", async () => {
  const r = await SearchService.searchTitles({ village: "Kasang" });
  expect(r.total).toBe(1);
  expect(r.results[0].titleNumber).toBe("WKS-2024-002");
});

test("does not leak private fields", async () => {
  const r = await SearchService.searchTitles({});
  for (const p of r.results) {
    expect(p.rejectionReason).toBeUndefined();
    expect(p.documentLocalPath).toBeUndefined();
    expect(p.reviewedByWallet).toBeUndefined();
  }
});

test("paginates with limit + offset", async () => {
  const first  = await SearchService.searchTitles({ limit: 1, offset: 0 });
  const second = await SearchService.searchTitles({ limit: 1, offset: 1 });
  expect(first.results).toHaveLength(1);
  expect(second.results).toHaveLength(1);
  expect(first.results[0].titleNumber).not.toBe(second.results[0].titleNumber);
});

test("clamps limit at 100", async () => {
  const r = await SearchService.searchTitles({ limit: 999 });
  expect(r.limit).toBe(100);
});
