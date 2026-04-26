const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("VerificationContract", function () {
  const SQM = 0;
  const TITLE_NUMBER = "WKS-2024-200";

  async function setup() {
    const [admin, gov, owner, buyer] = await ethers.getSigners();

    const Registry = await ethers.getContractFactory("TitleRegistry");
    const registry = await Registry.deploy(admin.address);
    await registry.waitForDeployment();

    const Verification = await ethers.getContractFactory("VerificationContract");
    const verify = await Verification.deploy(await registry.getAddress());
    await verify.waitForDeployment();

    const govRole = await registry.GOV_OFFICIAL_ROLE();
    await registry.connect(admin).grantRole(govRole, gov.address);

    return { registry, verify, admin, gov, owner, buyer };
  }

  it("verifyTitleNumber returns false for unknown titles", async () => {
    const { verify } = await setup();
    const [exists, currentOwner] = await verify.verifyTitleNumber("UNKNOWN-999");
    expect(exists).to.equal(false);
    expect(currentOwner).to.equal(ethers.ZeroAddress);
  });

  it("verifyTitleNumber returns owner for known titles", async () => {
    const { registry, verify, gov, owner } = await setup();
    await registry
      .connect(gov)
      .mintTitle(owner.address, TITLE_NUMBER, 1000, SQM, 0n, 0n, 0n, "Kira", "QmABC");

    const [exists, currentOwner] = await verify.verifyTitleNumber(TITLE_NUMBER);
    expect(exists).to.equal(true);
    expect(currentOwner).to.equal(owner.address);
  });

  it("getVerifiedTitleByNumber returns full record + history", async () => {
    const { registry, verify, gov, owner } = await setup();
    await registry
      .connect(gov)
      .mintTitle(owner.address, TITLE_NUMBER, 1000, SQM, 327500n, 32_5800000n, 1_200_000n, "Kira", "QmABC");

    const r = await verify.getVerifiedTitleByNumber(TITLE_NUMBER);
    expect(r.exists).to.equal(true);
    expect(r.tokenId).to.equal(1);
    expect(r.currentOwner).to.equal(owner.address);
    expect(r.title.titleNumber).to.equal(TITLE_NUMBER);
    expect(r.title.village).to.equal("Kira");
    expect(r.title.documentCid).to.equal("QmABC");
    expect(r.history.length).to.equal(1);
    expect(r.history[0].owner).to.equal(owner.address);
  });

  it("getVerifiedTitleByNumber returns empty struct for unknown title", async () => {
    const { verify } = await setup();
    const r = await verify.getVerifiedTitleByNumber("NOT-A-TITLE");
    expect(r.exists).to.equal(false);
    expect(r.tokenId).to.equal(0);
    expect(r.history.length).to.equal(0);
  });

  it("getVerifiedTitleById reverts for unknown id", async () => {
    const { verify, registry } = await setup();
    await expect(verify.getVerifiedTitleById(999)).to.be.revertedWithCustomError(registry, "UnknownTokenId");
  });

  it("totalTitles tracks the registry", async () => {
    const { registry, verify, gov, owner } = await setup();
    expect(await verify.totalTitles()).to.equal(0);
    await registry
      .connect(gov)
      .mintTitle(owner.address, TITLE_NUMBER, 1000, SQM, 0n, 0n, 0n, "Kira", "QmABC");
    expect(await verify.totalTitles()).to.equal(1);
  });
});
