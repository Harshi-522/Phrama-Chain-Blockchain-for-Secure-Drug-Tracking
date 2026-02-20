import crypto from "crypto";

// Simulates writing the event hash to a blockchain and returning tx + contract info.
// In a real deployment, blockchainTransactionHash and smartContractAddress would
// come from an on-chain transaction that stores the SHA-256 hash immutably.
export const generateBlockchainMetadata = (dataHash) => {
  const random = crypto.randomBytes(16).toString("hex");

  return {
    blockchainTransactionHash: `0x${random}${dataHash.slice(0, 8)}`,
    smartContractAddress: `0x${crypto.randomBytes(20).toString("hex")}`,
  };
};
