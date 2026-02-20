import express from "express";
import Tablet from "../models/Tablet.js";
import { authMiddleware } from "../middleware/authMiddleware.js";
import { requireRoles } from "../middleware/roleMiddleware.js";

const router = express.Router();

router.use(authMiddleware);

router.post("/", requireRoles("MANUFACTURER"), async (req, res) => {
  try {
    const { name, category, batchNumber, expiryDate, manufacturingCost, isHarmful } =
      req.body;

    if (!name || !category || !batchNumber || !expiryDate) {
      return res.status(400).json({ message: "All fields are required" });
    }

    const existing = await Tablet.findOne({ batchNumber });
    if (existing) {
      return res.status(409).json({ message: "Batch number already exists" });
    }

    const numericCost =
      typeof manufacturingCost === "number"
        ? manufacturingCost
        : Number(manufacturingCost);

    const medicine = await Tablet.create({
      name,
      category,
      batchNumber,
      expiryDate,
      manufacturerId: req.user.id,
      manufacturingCost:
        Number.isFinite(numericCost) && numericCost >= 0 ? numericCost : 0,
      isHarmful: Boolean(isHarmful),
    });

    return res.status(201).json({ medicine });
  } catch (err) {
    console.error("Create medicine error", err);
    return res.status(500).json({ message: "Internal server error" });
  }
});

router.get("/", async (req, res) => {
  try {
    const { q, category } = req.query;
    const filter = {};

    if (q) {
      filter.name = { $regex: q, $options: "i" };
    }

    if (category) {
      filter.category = { $regex: category, $options: "i" };
    }

    if (req.user.role === "MANUFACTURER") {
      filter.manufacturerId = req.user.id;
    }

    if (req.user.role !== "ADMIN" && req.user.role !== "MANUFACTURER") {
      filter.isHarmful = { $ne: true };
    }

    const medicines = await Tablet.find(filter).lean();
    return res.json({ medicines });
  } catch (err) {
    console.error("List medicines error", err);
    return res.status(500).json({ message: "Internal server error" });
  }
});

router.patch("/:id/harmful", requireRoles("ADMIN"), async (req, res) => {
  try {
    const { id } = req.params;
    const { isHarmful } = req.body;

    const medicine = await Tablet.findById(id);
    if (!medicine) {
      return res.status(404).json({ message: "Medicine not found" });
    }

    medicine.isHarmful = Boolean(isHarmful);
    await medicine.save();

    return res.json({ medicine: medicine.toObject() });
  } catch (err) {
    console.error("Update medicine harmful flag error", err);
    return res.status(500).json({ message: "Internal server error" });
  }
});

router.get("/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const medicine = await Tablet.findById(id).lean();

    if (!medicine) {
      return res.status(404).json({ message: "Medicine not found" });
    }

    return res.json({ medicine });
  } catch (err) {
    console.error("Get medicine error", err);
    return res.status(500).json({ message: "Internal server error" });
  }
});

export default router;
