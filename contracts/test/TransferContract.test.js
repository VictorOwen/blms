const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("TransferContract", function () {
  const SQM = 0;
  const TITLE_NUMBER = "WKS-2024-100";

  async function setup() {
    const [admin, gov, seller, buyer, stranger] = await ethers.getSigners();

    const Registry = await ethers.getContractFactory("TitleRegistry");
    const registry = await Registry.deploy(admin.address);
    await registry.waitForDeployment();

    const Transfer = await ethers.getContractFactory("TransferContract");
    const xfer = await Transfer.deploy(await registry.getAddress(), admin.address);
    await xfer.waitForDeployment();

    // wire roles
    const govRole = await registry.GOV_OFFICIAL_ROLE();
    await registry.connect(admin).grantRole(govRole, gov.address);
    const xferRole = await registry.TRANSFER_CONTRACT_ROLE();
    await registry.connect(admin).grantRole(xferRole, await xfer.getAddress());

    const xferGovRole = await xfer.GOV_OFFICIAL_ROLE();
    await xfer.connect(admin).grantRole(xferGovRole, gov.address);

    // mint a title to seller
    await registry
      .connect(gov)
      .mintTitle(seller.address, TITLE_NUMBER, 50_000, SQM, 327500n, 32_5800000n, 1_200_000n, "Kira", "QmCid");

    return { registry, xfer, admin, gov, seller, buyer, stranger };
  }

  it("only the current owner can initiate", async () => {
    const { xfer, stranger, buyer } = await setup();
    await expect(
      xfer.connect(stranger).initiateTransfer(1, buyer.address, ethers.parseEther("1"))
    ).to.be.revertedWithCustomError(xfer, "NotSeller");
  });

  it("rejects selling to self", async () => {
    const { xfer, seller } = await setup();
    await expect(
      xfer.connect(seller).initiateTransfer(1, seller.address, 0)
    ).to.be.revertedWithCustomError(xfer, "CannotSellToSelf");
  });

  it("requires both buyer and gov approvals before execute", async () => {
    const { xfer, seller, buyer, gov } = await setup();
    const tx = await xfer.connect(seller).initiateTransfer(1, buyer.address, ethers.parseEther("1"));
    await tx.wait();
    const transferId = 1;

    await expect(xfer.executeTransfer(transferId)).to.be.revertedWithCustomError(xfer, "NotApproved");

    await xfer.connect(buyer).approveAsBuyer(transferId);
    await expect(xfer.executeTransfer(transferId)).to.be.revertedWithCustomError(xfer, "NotApproved");

    await xfer.connect(gov).approveAsGovOfficial(transferId);
    // now executable by anyone
    await xfer.executeTransfer(transferId);

    const t = await xfer.getTransfer(transferId);
    expect(t.status).to.equal(2); // Status.Executed
  });

  it("executes transfer end-to-end and updates registry + history", async () => {
    const { registry, xfer, seller, buyer, gov } = await setup();
    await xfer.connect(seller).initiateTransfer(1, buyer.address, ethers.parseEther("1"));
    await xfer.connect(buyer).approveAsBuyer(1);
    await xfer.connect(gov).approveAsGovOfficial(1);
    await expect(xfer.executeTransfer(1))
      .to.emit(xfer, "TransferExecuted")
      .withArgs(1, 1, seller.address, buyer.address);

    expect(await registry.ownerOf(1)).to.equal(buyer.address);
    const history = await registry.ownershipHistory(1);
    expect(history.length).to.equal(2);
    expect(history[1].owner).to.equal(buyer.address);
    expect(ethers.decodeBytes32String(history[1].reason)).to.equal("SALE");
  });

  it("non-buyer cannot approve as buyer", async () => {
    const { xfer, seller, buyer, stranger } = await setup();
    await xfer.connect(seller).initiateTransfer(1, buyer.address, 0);
    await expect(xfer.connect(stranger).approveAsBuyer(1)).to.be.revertedWithCustomError(xfer, "NotBuyer");
  });

  it("non-gov cannot approve as gov", async () => {
    const { xfer, seller, buyer, stranger } = await setup();
    await xfer.connect(seller).initiateTransfer(1, buyer.address, 0);
    await expect(
      xfer.connect(stranger).approveAsGovOfficial(1)
    ).to.be.revertedWithCustomError(xfer, "AccessControlUnauthorizedAccount");
  });

  it("seller can cancel before execute", async () => {
    const { xfer, seller, buyer } = await setup();
    await xfer.connect(seller).initiateTransfer(1, buyer.address, 0);
    await xfer.connect(seller).cancelTransfer(1, ethers.encodeBytes32String("CHANGED_MIND"));
    expect(await xfer.activeTransferOf(1)).to.equal(0);
  });

  it("blocks a second active transfer for the same token", async () => {
    const { xfer, seller, buyer, stranger } = await setup();
    await xfer.connect(seller).initiateTransfer(1, buyer.address, 0);
    await expect(
      xfer.connect(seller).initiateTransfer(1, stranger.address, 0)
    ).to.be.revertedWithCustomError(xfer, "AlreadyActive");
  });

  it("reverts execute if seller no longer owns the token", async () => {
    const { registry, xfer, admin, seller, buyer, gov } = await setup();
    await xfer.connect(seller).initiateTransfer(1, buyer.address, 0);
    await xfer.connect(buyer).approveAsBuyer(1);
    await xfer.connect(gov).approveAsGovOfficial(1);

    // sneak the token out from under it via direct admin transfer-role move
    const xferRole = await registry.TRANSFER_CONTRACT_ROLE();
    await registry.connect(admin).grantRole(xferRole, admin.address);
    await registry
      .connect(admin)
      .recordedTransfer(1, seller.address, gov.address, ethers.encodeBytes32String("MANUAL"));

    await expect(xfer.executeTransfer(1)).to.be.revertedWithCustomError(xfer, "SellerNoLongerOwner");
  });
});
