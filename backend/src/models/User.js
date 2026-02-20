import mongoose from "mongoose";
import { sha256 } from "../utils/hashUtil.js";

const { Schema, model } = mongoose;

const USER_ROLES = [
  "ADMIN",
  "SUPPLIER",
  "MANUFACTURER",
  "WHOLESALER",
  "DISTRIBUTOR",
  "CUSTOMER",
];

const userSchema = new Schema(
  {
    name: { type: String, required: true },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: { type: String, required: true },
    role: { type: String, enum: USER_ROLES, required: true },
    approved: { type: Boolean, default: false },
  },
  { timestamps: true }
);

userSchema.statics.hashPassword = function (plainPassword) {
  return sha256(plainPassword);
};

userSchema.methods.verifyPassword = function (plainPassword) {
  const hashed = sha256(plainPassword);
  return this.password === hashed;
};

const User = model("User", userSchema);

export { USER_ROLES };
export default User;
