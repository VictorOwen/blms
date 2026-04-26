const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("TitleRegistry", function () {
  const SQM = 0;

  async function deploy() {
    const [admin, gov, owner, other] = await ethers.getSigners();
    const Registry = await ethers.getContractFactory("TitleRegistry");
    const registry = await Registry.deploy(admin.address);
    await registry.waitForDeployment();

    const govRole = await registry.GOV_OFFICIAL_ROLE();
    await registry.connect(admin).grantRole(govRole, gov.address);

    return { registry, admin, gov, owner, other };
  }

  function sampleArgs(overrides = {}) {
    return {
      to: overrides.to,
      titleNumber: overrides.titleNumber ?? "WKS-2024-001",
      size: overrides.size ?? 50_000,
      sizeUnit: overrides.sizeUnit ?? SQM,
      latitude: overrides.latitude ?? 327500n,
      longitude: overrides.longitude ?? 32_5800000n,
      altitude: overrides.altitude ?? 1_200_000n,
      village: overrides.village ?? "Kira",
      cid: overrides.cid ?? "QmExampleCid",
    };
  }

  it("only gov officials can mint", async () => {
    const { registry, owner, other } = await deploy();
    const a = sampleArgs({ to: owner.address });

    await expect(
      registry
        .connect(other)
        .mintTitle(a.to, a.titleNumber, a.size, a.sizeUnit, a.latitude, a.longitude, a.altitude, a.village, a.cid)
    ).to.be.revertedWithCustomError(registry, "AccessControlUnauthorizedAccount");
  });

  it("mints a title and records mint history", async () => {
    const { registry, gov, owner } = await deploy();
    const a = sampleArgs({ to: owner.address });

    await expect(
      registry
        .connect(gov)
        .mintTitle(a.to, a.titleNumber, a.size, a.sizeUnit, a.latitude, a.longitude, a.altitude, a.village, a.cid)
    )
      .to.emit(registry, "TitleMinted")
      .withArgs(1, a.titleNumber, owner.address, gov.address);

    expect(await registry.ownerOf(1)).to.equal(owner.address);
    expect(await registry.totalTitles()).to.equal(1);
    expect(await registry.titleNumberExists(a.titleNumber)).to.equal(true);

    const [tokenId, title] = await registry.getTitleByNumber(a.titleNumber);
    expect(tokenId).to.equal(1);
    expect(title.village).to.equal("Kira");
    expect(title.documentCid).to.equal("QmExampleCid");

    const history = await registry.ownershipHistory(1);
    expect(history.length).to.equal(1);
    expect(history[0].owner).to.equal(owner.address);
  });

  it("rejects duplicate title numbers", async () => {
    const { registry, gov, owner } = await deploy();
    const a = sampleArgs({ to: owner.address });

    await registry
      .connect(gov)
      .mintTitle(a.to, a.titleNumber, a.size, a.sizeUnit, a.latitude, a.longitude, a.altitude, a.village, a.cid);

    await expect(
      registry
        .connect(gov)
        .mintTitle(a.to, a.titleNumber, a.size, a.sizeUnit, a.latitude, a.longitude, a.altitude, a.village, a.cid)
    ).to.be.revertedWithCustomError(registry, "TitleNumberAlreadyUsed");
  });

  it("recordedTransfer is gated to TRANSFER_CONTRACT_ROLE", async () => {
    const { registry, admin, gov, owner, other } = await deploy();
    const a = sampleArgs({ to: owner.address });

    await registry
      .connect(gov)
      .mintTitle(a.to, a.titleNumber, a.size, a.sizeUnit, a.latitude, a.longitude, a.altitude, a.village, a.cid);

    await expect(
      registry.connect(other).recordedTransfer(1, owner.address, other.address, ethers.encodeBytes32String("SALE"))
    ).to.be.revertedWithCustomError(registry, "AccessControlUnauthorizedAccount");

    const transferRole = await registry.TRANSFER_CONTRACT_ROLE();
    await registry.connect(admin).grantRole(transferRole, admin.address);

    await registry
      .connect(admin)
      .recordedTransfer(1, owner.address, other.address, ethers.encodeBytes32String("SALE"));

    expect(await registry.ownerOf(1)).to.equal(other.address);
    const history = await registry.ownershipHistory(1);
    expect(history.length).to.equal(2);
    expect(history[1].owner).to.equal(other.address);
  });

  it("returns ipfs:// tokenURI", async () => {
    const { registry, gov, owner } = await deploy();
    const a = sampleArgs({ to: owner.address });

    await registry
      .connect(gov)
      .mintTitle(a.to, a.titleNumber, a.size, a.sizeUnit, a.latitude, a.longitude, a.altitude, a.village, a.cid);

    expect(await registry.tokenURI(1)).to.equal("ipfs://QmExampleCid");
  });
});
