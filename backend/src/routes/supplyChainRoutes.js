import express from "express";
import { authMiddleware } from "../middleware/authMiddleware.js";
import { verifyOrderEvents } from "../utils/supplyChain.js";

const router = express.Router();

router.use(authMiddleware);

// Verify the integrity of a single order's supply chain events.
// This demonstrates the hybrid blockchain usage: the server recomputes the
// SHA-256 hash of each off-chain event and compares it with the stored hash
// that was (conceptually) written to a blockchain when the event occurred.
router.get("/verify/:orderId", async (req, res) => {
  try {
    const { orderId } = req.params;
    const result = await verifyOrderEvents(orderId);

    return res.json({
      order: result.order,
      events: result.events,
      hasTamperedEvents: result.hasTamperedEvents,
      verificationStatus: result.hasTamperedEvents ? "TAMPERED" : "VERIFIED",
    });
  } catch (err) {
    console.error("Verify order events error", err);
    return res.status(500).json({ message: err.message || "Internal server error" });
  }
});

export default router;
