import dotenv from "dotenv";
import app from "./app.js";
import connectDB from "./config/db.js";
import User from "./models/User.js";

dotenv.config();

const PORT = process.env.PORT || 4000;

const ensureDefaultAdmin = async () => {
  const email = process.env.ADMIN_EMAIL;
  const password = process.env.ADMIN_PASSWORD;
  const name = process.env.ADMIN_NAME || "Admin User";

  if (!email || !password) {
    console.warn(
      "ADMIN_EMAIL / ADMIN_PASSWORD not set. Skipping default admin bootstrap."
    );
    return;
  }

  const existing = await User.findOne({ email });
  if (existing) {
    if (existing.role !== "ADMIN" || existing.approved !== true) {
      await User.updateOne(
        { _id: existing._id },
        { $set: { role: "ADMIN", approved: true } }
      );
    }
    return;
  }

  await User.create({
    name,
    email,
    password: User.hashPassword(password),
    role: "ADMIN",
    approved: true,
  });
};

const start = async () => {
  try {
    await connectDB();
    await ensureDefaultAdmin();
    app.listen(PORT, () => {
      // Backend API server for the hybrid Web3 pharma supply chain system
      console.log(`API server listening on port ${PORT}`);
    });
  } catch (err) {
    console.error("Failed to start server", err);
    process.exit(1);
  }
};

start();
