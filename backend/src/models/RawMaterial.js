import mongoose from "mongoose";

const { Schema, model } = mongoose;

const rawMaterialSchema = new Schema(
  {
    name: { type: String, required: true, unique: true, trim: true },
    unit: { type: String, required: true, trim: true },
    supplierId: { type: Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true }
);

const RawMaterial = model("RawMaterial", rawMaterialSchema);

export default RawMaterial;
