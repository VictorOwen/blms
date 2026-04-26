// Copies the contract ABIs from ../contracts/artifacts into src/abi/.
// Run after `cd ../contracts && npm run compile`.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "..");
const artifactsRoot = path.resolve(root, "../contracts/artifacts/contracts");

const targets = [
  path.resolve(root, "src/abi"),
  path.resolve(root, "../frontend/src/abi"),
];
const wanted = ["TitleRegistry", "TransferContract", "VerificationContract", "SubdivisionContract"];

for (const dir of targets) fs.mkdirSync(dir, { recursive: true });

for (const name of wanted) {
  const src = path.join(artifactsRoot, `${name}.sol`, `${name}.json`);
  if (!fs.existsSync(src)) {
    console.error(`Missing artifact: ${src}. Run \`npm run compile\` in /contracts first.`);
    process.exit(1);
  }
  const artifact = JSON.parse(fs.readFileSync(src, "utf8"));
  const out = { contractName: artifact.contractName, abi: artifact.abi };
  const json = JSON.stringify(out, null, 2);
  for (const dir of targets) fs.writeFileSync(path.join(dir, `${name}.json`), json);
  console.log(`synced ${name}.json (${artifact.abi.length} entries) → ${targets.length} target(s)`);
}
