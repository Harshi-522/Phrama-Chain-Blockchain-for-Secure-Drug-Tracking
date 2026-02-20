import express from "express";
import Notification from "../models/Notification.js";
import { authMiddleware } from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(authMiddleware);

router.get("/", async (req, res) => {
  try {
    const filter = {};

    if (req.user.role !== "ADMIN") {
      filter.roles = req.user.role;
    }

    const notifications = await Notification.find(filter)
      .sort({ createdAt: -1 })
      .limit(200)
      .lean();

    return res.json({ notifications });
  } catch (err) {
    console.error("List notifications error", err);
    return res.status(500).json({ message: "Internal server error" });
  }
});

export default router;
