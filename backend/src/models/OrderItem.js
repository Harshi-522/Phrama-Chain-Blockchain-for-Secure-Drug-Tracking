import mongoose from "mongoose";

const { Schema, model } = mongoose;

const ORDER_ITEM_TYPES = ["RAW_MATERIAL", "TABLET"];

const orderItemSchema = new Schema(
  {
    orderId: { type: Schema.Types.ObjectId, ref: "Order", required: true },
    itemType: { type: String, enum: ORDER_ITEM_TYPES, required: true },
    rawMaterialId: { type: Schema.Types.ObjectId, ref: "RawMaterial" },
    tabletId: { type: Schema.Types.ObjectId, ref: "Tablet" },
    quantity: { type: Number, required: true, min: 1 },
  },
  { timestamps: true }
);

orderItemSchema.pre("validate", function (next) {
  if (this.itemType === "RAW_MATERIAL" && !this.rawMaterialId) {
    return next(new Error("rawMaterialId is required for RAW_MATERIAL order items"));
  }
  if (this.itemType === "TABLET" && !this.tabletId) {
    return next(new Error("tabletId is required for TABLET order items"));
  }
  return next();
});

const OrderItem = model("OrderItem", orderItemSchema);

export { ORDER_ITEM_TYPES };
export default OrderItem;
