import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { ethers } from "ethers";
import { env } from "./env.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const abiDir = path.resolve(__dirname, "../abi");

function loadAbi(name) {
  const file = path.join(abiDir, `${name}.json`);
  if (!fs.existsSync(file)) {
    throw new Error(`ABI not found: ${file}. Run \`npm run sync-abis\` after compiling contracts.`);
  }
  return JSON.parse(fs.readFileSync(file, "utf8")).abi;
}

let _provider;
export function getProvider() {
  if (!_provider) _provider = new ethers.JsonRpcProvider(env.chain.rpcUrl);
  return _provider;
}

export function contract(name, address) {
  if (!address) throw new Error(`No address configured for contract ${name}`);
  return new ethers.Contract(address, loadAbi(name), getProvider());
}

export const contracts = {
  get title() { return contract("TitleRegistry",        env.chain.addresses.title); },
  get transfer() { return contract("TransferContract",  env.chain.addresses.transfer); },
  get subdivision() { return contract("SubdivisionContract", env.chain.addresses.subdivision); },
  get verification() { return contract("VerificationContract", env.chain.addresses.verification); },
};
