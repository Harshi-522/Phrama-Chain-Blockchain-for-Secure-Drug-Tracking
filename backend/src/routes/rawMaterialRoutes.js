import express from "express";
import RawMaterial from "../models/RawMaterial.js";
import { authMiddleware } from "../middleware/authMiddleware.js";
import { requireRoles } from "../middleware/roleMiddleware.js";

const router = express.Router();

router.use(authMiddleware);

router.post("/", requireRoles("SUPPLIER"), async (req, res) => {
  try {
    const { name, unit } = req.body;

    if (!name || !unit) {
      return res.status(400).json({ message: "name and unit are required" });
    }

    const existing = await RawMaterial.findOne({ name: name.trim() });
    if (existing) {
      return res.status(409).json({ message: "Raw material already exists" });
    }

    const material = await RawMaterial.create({
      name: name.trim(),
      unit: unit.trim(),
      supplierId: req.user.id,
    });

    return res.status(201).json({ rawMaterial: material.toObject() });
  } catch (err) {
    console.error("Create raw material error", err);
    return res.status(500).json({ message: "Internal server error" });
  }
});

router.get("/", async (req, res) => {
  try {
    const filter = {};

    if (req.user.role === "SUPPLIER") {
      filter.supplierId = req.user.id;
    }

    const rawMaterials = await RawMaterial.find(filter).sort({ name: 1 }).lean();
    return res.json({ rawMaterials });
  } catch (err) {
    console.error("List raw materials error", err);
    return res.status(500).json({ message: "Internal server error" });
  }
});

export default router;
