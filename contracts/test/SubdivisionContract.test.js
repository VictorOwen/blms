const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("SubdivisionContract", function () {
  const SQM = 0;
  const PARENT_TITLE = "WKS-2024-300";
  const SUB_TITLE = "WKS-2024-300-A";

  async function setup() {
    const [admin, gov, seller, buyer, stranger] = await ethers.getSigners();

    const Registry = await ethers.getContractFactory("TitleRegistry");
    const registry = await Registry.deploy(admin.address);
    await registry.waitForDeployment();

    const Sub = await ethers.getContractFactory("SubdivisionContract");
    const sub = await Sub.deploy(await registry.getAddress(), admin.address);
    await sub.waitForDeployment();

    const govRole = await registry.GOV_OFFICIAL_ROLE();
    await registry.connect(admin).grantRole(govRole, gov.address);

    const subRole = await registry.SUBDIVISION_CONTRACT_ROLE();
    await registry.connect(admin).grantRole(subRole, await sub.getAddress());

    const subGovRole = await sub.GOV_OFFICIAL_ROLE();
    await sub.connect(admin).grantRole(subGovRole, gov.address);

    // mint a 100k SQM parent to seller
    await registry
      .connect(gov)
      .mintTitle(seller.address, PARENT_TITLE, 100_000, SQM, 0n, 0n, 0n, "Kira", "QmParent");

    return { registry, sub, admin, gov, seller, buyer, stranger };
  }

  function payload(overrides = {}) {
    return {
      parentTokenId: 1,
      parentNewSize: 70_000,
      buyer: overrides.buyer,
      priceWei: ethers.parseEther("0.5"),
      newTitleNumber: SUB_TITLE,
      newSize: 30_000,
      newSizeUnit: SQM,
      newLatitude: 0n,
      newLongitude: 0n,
      newAltitude: 0n,
      newVillage: "Kira",
      newDocCid: "QmSub",
      ...overrides,
    };
  }

  it("only the parent owner can initiate", async () => {
    const { sub, stranger, buyer } = await setup();
    await expect(
      sub.connect(stranger).initiateSubdivision(payload({ buyer: buyer.address }))
    ).to.be.revertedWithCustomError(sub, "NotSeller");
  });

  it("rejects subdivision to self", async () => {
    const { sub, seller } = await setup();
    await expect(
      sub.connect(seller).initiateSubdivision(payload({ buyer: seller.address }))
    ).to.be.revertedWithCustomError(sub, "CannotSellToSelf");
  });

  it("requires buyer + gov approval before execute", async () => {
    const { sub, seller, buyer, gov } = await setup();
    await sub.connect(seller).initiateSubdivision(payload({ buyer: buyer.address }));
    await expect(sub.executeSubdivision(1)).to.be.revertedWithCustomError(sub, "NotApproved");

    await sub.connect(buyer).approveAsBuyer(1);
    await expect(sub.executeSubdivision(1)).to.be.revertedWithCustomError(sub, "NotApproved");

    await sub.connect(gov).approveAsGovOfficial(1);
    await sub.executeSubdivision(1);
  });

  it("end-to-end: parent shrinks, new NFT minted to buyer with own history", async () => {
    const { registry, sub, seller, buyer, gov } = await setup();
    await sub.connect(seller).initiateSubdivision(payload({ buyer: buyer.address }));
    await sub.connect(buyer).approveAsBuyer(1);
    await sub.connect(gov).approveAsGovOfficial(1);
    await expect(sub.executeSubdivision(1))
      .to.emit(sub, "SubdivisionExecuted")
      .withArgs(1, 1, 2);

    // parent: still owned by seller, size reduced to 70_000
    expect(await registry.ownerOf(1)).to.equal(seller.address);
    const parent = await registry.getTitle(1);
    expect(parent.size).to.equal(70_000);
    const parentHist = await registry.ownershipHistory(1);
    expect(parentHist.length).to.equal(2);
    expect(ethers.decodeBytes32String(parentHist[1].reason)).to.equal("SUBDIVISION_OUT");

    // sub-parcel: new NFT (#2) owned by buyer, fresh title
    expect(await registry.ownerOf(2)).to.equal(buyer.address);
    const subT = await registry.getTitle(2);
    expect(subT.titleNumber).to.equal(SUB_TITLE);
    expect(subT.size).to.equal(30_000);
    const subHist = await registry.ownershipHistory(2);
    expect(subHist.length).to.equal(1);
    expect(ethers.decodeBytes32String(subHist[0].reason)).to.equal("SUBDIVISION_IN");
  });

  it("rejects zero residual size", async () => {
    const { sub, seller, buyer } = await setup();
    await expect(
      sub.connect(seller).initiateSubdivision(payload({ buyer: buyer.address, parentNewSize: 0 }))
    ).to.be.revertedWithCustomError(sub, "InvalidResidualSize");
  });

  it("reverts if residual >= parent size at execute time", async () => {
    const { registry, sub, seller, buyer, gov } = await setup();
    await sub.connect(seller).initiateSubdivision(payload({ buyer: buyer.address, parentNewSize: 100_000 }));
    await sub.connect(buyer).approveAsBuyer(1);
    await sub.connect(gov).approveAsGovOfficial(1);
    await expect(sub.executeSubdivision(1)).to.be.revertedWithCustomError(registry, "InvalidSubdivisionSize");
  });

  it("blocks a second active subdivision for the same parent", async () => {
    const { sub, seller, buyer, stranger } = await setup();
    await sub.connect(seller).initiateSubdivision(payload({ buyer: buyer.address }));
    await expect(
      sub.connect(seller).initiateSubdivision(payload({ buyer: stranger.address, newTitleNumber: "OTHER" }))
    ).to.be.revertedWithCustomError(sub, "AlreadyActive");
  });

  it("seller can cancel before execute", async () => {
    const { sub, seller, buyer } = await setup();
    await sub.connect(seller).initiateSubdivision(payload({ buyer: buyer.address }));
    await sub.connect(seller).cancelSubdivision(1, ethers.encodeBytes32String("CHANGED_MIND"));
    expect(await sub.activeSubdivisionOf(1)).to.equal(0);
  });

  it("rejects duplicate sub-parcel title number", async () => {
    const { sub, seller, buyer, gov } = await setup();
    await sub.connect(seller).initiateSubdivision(payload({ buyer: buyer.address }));
    await sub.connect(buyer).approveAsBuyer(1);
    await sub.connect(gov).approveAsGovOfficial(1);
    await sub.executeSubdivision(1);

    // try again with same sub title (parent size now 70k, attempt 60k carve-out)
    await sub.connect(seller).initiateSubdivision(payload({
      buyer: buyer.address, parentNewSize: 10_000, newSize: 60_000,
    }));
    await sub.connect(buyer).approveAsBuyer(2);
    await sub.connect(gov).approveAsGovOfficial(2);
    await expect(sub.executeSubdivision(2)).to.be.reverted; // TitleNumberAlreadyUsed in registry
  });
});
