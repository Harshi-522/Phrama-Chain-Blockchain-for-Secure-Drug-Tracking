import mongoose from "mongoose";

const { Schema, model } = mongoose;

const supplyChainEventSchema = new Schema(
  {
    orderId: { type: Schema.Types.ObjectId, ref: "Order", required: true },
    action: { type: String, required: true },
    timestamp: { type: Date, default: Date.now },
    dataHash: { type: String, required: true },
    blockchainTransactionHash: { type: String, required: true },
    smartContractAddress: { type: String, required: true },
  },
  { timestamps: true }
);

const SupplyChainEvent = model("SupplyChainEvent", supplyChainEventSchema);

export default SupplyChainEvent;
