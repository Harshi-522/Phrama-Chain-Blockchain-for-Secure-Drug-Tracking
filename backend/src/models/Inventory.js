import mongoose from "mongoose";
import { USER_ROLES } from "./User.js";

const { Schema, model } = mongoose;

const INVENTORY_ITEM_TYPES = ["RAW_MATERIAL", "TABLET"];

const inventorySchema = new Schema(
  {
    role: { type: String, enum: USER_ROLES, required: true },
    itemType: { type: String, enum: INVENTORY_ITEM_TYPES, required: true },
    rawMaterialId: { type: Schema.Types.ObjectId, ref: "RawMaterial" },
    tabletId: { type: Schema.Types.ObjectId, ref: "Tablet" },
    quantity: { type: Number, required: true, min: 0, default: 0 },
  },
  { timestamps: true }
);

inventorySchema.index({ role: 1, itemType: 1, rawMaterialId: 1, tabletId: 1 }, { unique: true });

const Inventory = model("Inventory", inventorySchema);

export { INVENTORY_ITEM_TYPES };
export default Inventory;
