import express from "express";
import cors from "cors";
import authRoutes from "./routes/authRoutes.js";
import adminRoutes from "./routes/adminRoutes.js";
import orderRoutes from "./routes/orderRoutes.js";
import medicineRoutes from "./routes/medicineRoutes.js";
import supplyChainRoutes from "./routes/supplyChainRoutes.js";
import rawMaterialRoutes from "./routes/rawMaterialRoutes.js";
import notificationRoutes from "./routes/notificationRoutes.js";

const app = express();

app.use(
  cors({
    origin: ["http://localhost:3000"],
    credentials: true,
  })
);
app.use(express.json());

app.get("/api/health", (req, res) => {
  res.json({ status: "ok" });
});

app.use("/api/auth", authRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/medicines", medicineRoutes);
app.use("/api/supply-chain", supplyChainRoutes);
app.use("/api/raw-materials", rawMaterialRoutes);
app.use("/api/notifications", notificationRoutes);

export default app;
