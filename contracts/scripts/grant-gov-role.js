// Grant the gov-official role to a wallet on every contract that gates by it
// (TitleRegistry + TransferContract + SubdivisionContract). The contract
// admin (Hardhat account #0 in dev) is the one allowed to call this.
//
// Usage:
//   TITLE_CONTRACT_ADDRESS=0x... \
//   TRANSFER_CONTRACT_ADDRESS=0x... \
//   SUBDIVISION_CONTRACT_ADDRESS=0x... \
//   GRANT_TO=0x... \
//   npx hardhat run scripts/grant-gov-role.js --network localhost
//
// Any of TRANSFER_CONTRACT_ADDRESS / SUBDIVISION_CONTRACT_ADDRESS may be
// omitted and that contract will be skipped.
const hre = require("hardhat");

async function grantOn(name, address, grantTo, signer) {
  if (!address) {
    console.log(`(skipped ${name} — no address provided)`);
    return;
  }
  const contract = await hre.ethers.getContractAt(name, address, signer);
  const role = await contract.GOV_OFFICIAL_ROLE();
  if (await contract.hasRole(role, grantTo)) {
    console.log(`${name}: ${grantTo} already has GOV_OFFICIAL_ROLE`);
    return;
  }
  const tx = await contract.grantRole(role, grantTo);
  await tx.wait();
  console.log(`${name}: granted GOV_OFFICIAL_ROLE → ${grantTo}`);
}

async function main() {
  const grantTo = process.env.GRANT_TO;
  if (!grantTo) throw new Error("Set GRANT_TO=0x...");

  const [admin] = await hre.ethers.getSigners();
  console.log(`Admin: ${admin.address}`);

  await grantOn("TitleRegistry",       process.env.TITLE_CONTRACT_ADDRESS,       grantTo, admin);
  await grantOn("TransferContract",    process.env.TRANSFER_CONTRACT_ADDRESS,    grantTo, admin);
  await grantOn("SubdivisionContract", process.env.SUBDIVISION_CONTRACT_ADDRESS, grantTo, admin);
}

main().catch((e) => { console.error(e); process.exitCode = 1; });
