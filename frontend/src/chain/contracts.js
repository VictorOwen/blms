import { BrowserProvider, Contract } from "ethers";
import TitleRegistryAbi from "../abi/TitleRegistry.json";
import TransferAbi from "../abi/TransferContract.json";
import VerificationAbi from "../abi/VerificationContract.json";
import SubdivisionAbi from "../abi/SubdivisionContract.json";

// These addresses are populated at deploy time and surfaced to the FE via Vite env.
// Add to frontend/.env:
//   VITE_TITLE_CONTRACT_ADDRESS=0x...
//   VITE_TRANSFER_CONTRACT_ADDRESS=0x...
//   VITE_VERIFICATION_CONTRACT_ADDRESS=0x...
export const ADDRESSES = {
  title: import.meta.env.VITE_TITLE_CONTRACT_ADDRESS ?? "",
  transfer: import.meta.env.VITE_TRANSFER_CONTRACT_ADDRESS ?? "",
  subdivision: import.meta.env.VITE_SUBDIVISION_CONTRACT_ADDRESS ?? "",
  verification: import.meta.env.VITE_VERIFICATION_CONTRACT_ADDRESS ?? "",
};

export async function getSigner() {
  if (!window.ethereum) throw new Error("MetaMask not detected");
  const provider = new BrowserProvider(window.ethereum);
  await provider.send("eth_requestAccounts", []);
  return provider.getSigner();
}

export async function getTitleRegistry() {
  if (!ADDRESSES.title) throw new Error("VITE_TITLE_CONTRACT_ADDRESS not configured");
  const signer = await getSigner();
  return new Contract(ADDRESSES.title, TitleRegistryAbi.abi, signer);
}

export async function getTransferContract() {
  if (!ADDRESSES.transfer) throw new Error("VITE_TRANSFER_CONTRACT_ADDRESS not configured");
  const signer = await getSigner();
  return new Contract(ADDRESSES.transfer, TransferAbi.abi, signer);
}

export async function getSubdivisionContract() {
  if (!ADDRESSES.subdivision) throw new Error("VITE_SUBDIVISION_CONTRACT_ADDRESS not configured");
  const signer = await getSigner();
  return new Contract(ADDRESSES.subdivision, SubdivisionAbi.abi, signer);
}

export const SIZE_UNIT = { SQM: 0, HECTARES: 1, ACRES: 2 };
