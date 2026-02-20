import mongoose from "mongoose";
import { USER_ROLES } from "./User.js";

const { Schema, model } = mongoose;

const ORDER_TYPES = ["RAW_MATERIAL", "TABLET"];

const ORDER_STATUSES = [
  "CREATED",
  "VERIFIED",
  "DISPATCHED",
  "DELIVERED",
  "COMPLETED",
];

const orderSchema = new Schema(
  {
    orderType: { type: String, enum: ORDER_TYPES, required: true },
    createdByRole: { type: String, enum: USER_ROLES, required: true },

    stagePath: {
      type: [{ type: String, enum: USER_ROLES }],
      required: true,
      validate: {
        validator: (v) => Array.isArray(v) && v.length >= 1,
        message: "stagePath must contain at least one role",
      },
    },
    stageIndex: { type: Number, required: true, min: 0, default: 0 },

    // Convenience fields used for filtering/history.
    stage: { type: String, enum: USER_ROLES, required: true },
    fromRole: { type: String, enum: USER_ROLES, required: true },
    toRole: { type: String, enum: USER_ROLES },
    status: { type: String, enum: ORDER_STATUSES, default: "CREATED" },
    distributionCost: { type: Number, min: 0, default: 0 },
  },
  { timestamps: true }
);

const Order = model("Order", orderSchema);

export { ORDER_STATUSES, ORDER_TYPES };
export default Order;
