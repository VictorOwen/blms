const hre = require("hardhat");

async function main() {
  const [deployer] = await hre.ethers.getSigners();
  console.log("Deploying with:", deployer.address);

  const Registry = await hre.ethers.getContractFactory("TitleRegistry");
  const registry = await Registry.deploy(deployer.address);
  await registry.waitForDeployment();
  const registryAddr = await registry.getAddress();
  console.log("TitleRegistry        ->", registryAddr);

  const Transfer = await hre.ethers.getContractFactory("TransferContract");
  const transfer = await Transfer.deploy(registryAddr, deployer.address);
  await transfer.waitForDeployment();
  const transferAddr = await transfer.getAddress();
  console.log("TransferContract     ->", transferAddr);

  const Subdivision = await hre.ethers.getContractFactory("SubdivisionContract");
  const subdivision = await Subdivision.deploy(registryAddr, deployer.address);
  await subdivision.waitForDeployment();
  const subdivisionAddr = await subdivision.getAddress();
  console.log("SubdivisionContract  ->", subdivisionAddr);

  const Verification = await hre.ethers.getContractFactory("VerificationContract");
  const verification = await Verification.deploy(registryAddr);
  await verification.waitForDeployment();
  const verificationAddr = await verification.getAddress();
  console.log("VerificationContract ->", verificationAddr);

  // Allow TransferContract to move titles via TitleRegistry.recordedTransfer.
  const transferRole = await registry.TRANSFER_CONTRACT_ROLE();
  await (await registry.grantRole(transferRole, transferAddr)).wait();
  console.log("Granted TRANSFER_CONTRACT_ROLE to TransferContract");

  // Allow SubdivisionContract to call TitleRegistry.subdivideTitle.
  const subRole = await registry.SUBDIVISION_CONTRACT_ROLE();
  await (await registry.grantRole(subRole, subdivisionAddr)).wait();
  console.log("Granted SUBDIVISION_CONTRACT_ROLE to SubdivisionContract");

  console.log("\nAdd these to backend/.env:");
  console.log(`TITLE_CONTRACT_ADDRESS=${registryAddr}`);
  console.log(`TRANSFER_CONTRACT_ADDRESS=${transferAddr}`);
  console.log(`SUBDIVISION_CONTRACT_ADDRESS=${subdivisionAddr}`);
  console.log(`VERIFICATION_CONTRACT_ADDRESS=${verificationAddr}`);
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
