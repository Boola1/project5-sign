import { ethers } from "https://cdn.jsdelivr.net/npm/ethers@6.7.0/+esm";

const CONTRACT = "0x9892C5AA9bA44c10FD5589F797c79c9436836ebC";

const ABI = [
  "function createDocument(string _hash, address[] _signers)",
  "function signDocument(uint256 id)",
  "function isAllowed(uint256 id, address user) view returns (bool)",
  "function isSigned(uint256 id, address user) view returns (bool)",
  "function isCompleted(uint256 id) view returns (bool)"
];

let provider, signer, contract;

const statusDisplay = document.getElementById("status");

async function getHash(file) {
  const buffer = await file.arrayBuffer();
  const hash = await crypto.subtle.digest("SHA-256", buffer);
  return Array.from(new Uint8Array(hash))
    .map(b => b.toString(16).padStart(2, "0"))
    .join("");
}

async function connect() {
  if (!window.ethereum) {
    statusDisplay.innerText = "MetaMask not found";
    return;
  }

  provider = new ethers.BrowserProvider(window.ethereum);
  await provider.send("eth_requestAccounts", []);
  signer = await provider.getSigner();
  contract = new ethers.Contract(CONTRACT, ABI, signer);

  statusDisplay.innerText = "Wallet connected ✅";
}

async function createDoc() {
  const fileInput = document.getElementById("fileInput");
  const rawValue = document.getElementById("signers").value.trim();

  if (!fileInput.files || fileInput.files.length === 0) {
    statusDisplay.innerText = "Select file ❌";
    return;
  }

  const signers = rawValue
    .split(",")
    .map(s => s.trim())
    .filter(Boolean);

  if (signers.length === 0) {
    statusDisplay.innerText = "Enter signers ❌";
    return;
  }

  try {
    const file = fileInput.files[0];
    const hash = await getHash(file);

    statusDisplay.innerText = "Creating document...";
    const tx = await contract.createDocument(hash, signers);
    await tx.wait();

    statusDisplay.innerText = "Created ✅";
  } catch (error) {
    console.error(error);
    statusDisplay.innerText = "Error: " + (error.reason || error.message);
  }
}

async function signDoc() {
  const docIdInput = document.getElementById("docId");

  try {
    const id = docIdInput.value.trim();

    if (!id) {
      statusDisplay.innerText = "Enter Document ID ❌";
      return;
    }

    statusDisplay.innerText = "Checking permissions...";
    const addr = await signer.getAddress();

    const ok = await contract.isAllowed(id, addr);
    if (!ok) {
      statusDisplay.innerText = "Not allowed ❌";
      return;
    }

    statusDisplay.innerText = "Signing... Confirm in wallet";
    const tx = await contract.signDocument(id);

    statusDisplay.innerText = "Waiting for block confirmation...";
    await tx.wait();

    statusDisplay.innerText = "Signed successfully! ✅";
  } catch (error) {
    console.error(error);
    statusDisplay.innerText = "Error: " + (error.reason || error.message);
  }
}

document.getElementById("connect").onclick = connect;
document.getElementById("create").onclick = createDoc;
document.getElementById("sign").onclick = signDoc;