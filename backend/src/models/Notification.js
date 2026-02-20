import mongoose from "mongoose";

const { Schema, model } = mongoose;

const NOTIFICATION_TYPES = ["STATUS_CHANGE", "STAGE_CHANGE"];

const notificationSchema = new Schema(
  {
    orderId: { type: Schema.Types.ObjectId, ref: "Order", required: true },
    type: { type: String, enum: NOTIFICATION_TYPES, required: true },
    actorRole: { type: String, required: true },
    roles: { type: [String], default: [] },
    message: { type: String, required: true },
    previousValue: { type: String },
    newValue: { type: String },
  },
  { timestamps: true }
);

const Notification = model("Notification", notificationSchema);

export { NOTIFICATION_TYPES };
export default Notification;
