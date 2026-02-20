import mongoose from "mongoose";

const { Schema, model } = mongoose;

const tabletSchema = new Schema(
  {
    name: { type: String, required: true },
    category: { type: String, required: true },
    batchNumber: { type: String, required: true, unique: true },
    manufacturerId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    expiryDate: { type: Date, required: true },
    manufacturingCost: { type: Number, min: 0, default: 0 },
    isHarmful: { type: Boolean, default: false },
  },
  { timestamps: true }
);

const Tablet = model("Tablet", tabletSchema);

export default Tablet;
