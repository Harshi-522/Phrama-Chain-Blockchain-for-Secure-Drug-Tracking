import express from "express";
import User from "../models/User.js";
import Order from "../models/Order.js";
import OrderItem from "../models/OrderItem.js";
import SupplyChainEvent from "../models/SupplyChainEvent.js";
import { authMiddleware } from "../middleware/authMiddleware.js";
import { requireRoles } from "../middleware/roleMiddleware.js";
import { verifyOrderEvents } from "../utils/supplyChain.js";

const router = express.Router();

router.use(authMiddleware, requireRoles("ADMIN"));

router.get("/pending-users", async (req, res) => {
  try {
    const { role } = req.query;
    const filter = { approved: false };
    if (role) {
      filter.role = role;
    }

    const users = await User.find(filter).lean();
    return res.json({ users });
  } catch (err) {
    console.error("Fetch pending users error", err);
    return res.status(500).json({ message: "Internal server error" });
  }
});

router.patch("/users/:id/approve", async (req, res) => {
  try {
    const { id } = req.params;
    const user = await User.findByIdAndUpdate(
      id,
      { approved: true },
      { new: true }
    ).lean();

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    return res.json({ user });
  } catch (err) {
    console.error("Approve user error", err);
    return res.status(500).json({ message: "Internal server error" });
  }
});

router.get("/orders", async (req, res) => {
  try {
    const orders = await Order.find().sort({ createdAt: -1 }).lean();
    const enriched = [];
    for (const o of orders) {
      const items = await OrderItem.find({ orderId: o._id })
        .populate("tabletId")
        .populate("rawMaterialId")
        .lean();
      enriched.push({ ...o, items });
    }

    return res.json({ orders: enriched });
  } catch (err) {
    console.error("Fetch all orders error", err);
    return res.status(500).json({ message: "Internal server error" });
  }
});

router.get("/supply-chain/history", async (req, res) => {
  try {
    const events = await SupplyChainEvent.find()
      .populate({ path: "orderId" })
      .sort({ timestamp: -1 })
      .lean();

    return res.json({ events });
  } catch (err) {
    console.error("Fetch supply chain history error", err);
    return res.status(500).json({ message: "Internal server error" });
  }
});

router.get("/supply-chain/verify/:orderId", async (req, res) => {
  try {
    const { orderId } = req.params;
    const result = await verifyOrderEvents(orderId);

    return res.json(result);
  } catch (err) {
    console.error("Verify supply chain error", err);
    return res.status(500).json({ message: err.message || "Internal server error" });
  }
});

export default router;
