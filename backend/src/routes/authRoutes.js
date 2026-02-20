import express from "express";
import User, { USER_ROLES } from "../models/User.js";
import { signToken } from "../config/jwt.js";
import { authMiddleware } from "../middleware/authMiddleware.js";

const router = express.Router();

router.post("/register", async (req, res) => {
  try {
    const { name, email, password, role } = req.body;

    if (!name || !email || !password || !role) {
      return res.status(400).json({ message: "All fields are required" });
    }

    if (!USER_ROLES.includes(role)) {
      return res.status(400).json({ message: "Invalid role" });
    }

    const existing = await User.findOne({ email });
    if (existing) {
      return res.status(409).json({ message: "Email already in use" });
    }

    const hashedPassword = User.hashPassword(password);

    const approved = role === "CUSTOMER" ? false : true;

    const user = await User.create({
      name,
      email,
      password: hashedPassword,
      role,
      approved,
    });

    // For customers, an admin must approve before they can log in.
    if (!approved) {
      return res.status(201).json({
        message: "Registration successful. Waiting for admin approval.",
      });
    }

    const token = signToken(user);

    return res.status(201).json({
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        approved: user.approved,
      },
    });
  } catch (err) {
    console.error("Register error", err);
    return res.status(500).json({ message: "Internal server error" });
  }
});

router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: "Email and password are required" });
    }

    const user = await User.findOne({ email });
    if (!user || !user.verifyPassword(password)) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    if (user.role === "CUSTOMER" && !user.approved) {
      return res.status(403).json({
        message: "Customer account pending admin approval",
      });
    }

    const token = signToken(user);

    return res.json({
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        approved: user.approved,
      },
    });
  } catch (err) {
    console.error("Login error", err);
    return res.status(500).json({ message: "Internal server error" });
  }
});

router.get("/me", authMiddleware, async (req, res) => {
  return res.json({ user: req.user });
});

export default router;
