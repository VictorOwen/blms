// Mints a single sample land title to the deployer so the Verify page has data.
const hre = require("hardhat");

async function main() {
  const addr = process.env.TITLE_CONTRACT_ADDRESS;
  if (!addr) throw new Error("Set TITLE_CONTRACT_ADDRESS in env first.");

  const [deployer] = await hre.ethers.getSigners();
  const registry = await hre.ethers.getContractAt("TitleRegistry", addr, deployer);

  const titleNumber = "WKS-2024-001";
  if (await registry.titleNumberExists(titleNumber)) {
    console.log(`Title ${titleNumber} already minted — skipping.`);
    return;
  }

  const SQM = 0;
  const tx = await registry.mintTitle(
    deployer.address,
    titleNumber,
    50_000,           // size
    SQM,              // sizeUnit (0=SQM, 1=HECTARES, 2=ACRES)
    327500n,          // latitude × 1e6
    32_5800000n,      // longitude × 1e6
    1_200_000n,       // altitude × 1e6
    "Kira",
    "QmSampleCidForDemo000000000000000000000000000"
  );
  await tx.wait();
  console.log(`Minted ${titleNumber} → ${deployer.address}`);
}

main().catch((e) => { console.error(e); process.exitCode = 1; });
