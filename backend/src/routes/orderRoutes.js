import express from "express";
import Order, { ORDER_STATUSES } from "../models/Order.js";
import OrderItem from "../models/OrderItem.js";
import Tablet from "../models/Tablet.js";
import RawMaterial from "../models/RawMaterial.js";
import { authMiddleware } from "../middleware/authMiddleware.js";
import { recordSupplyChainEvent } from "../utils/supplyChain.js";
import { createOrderNotification } from "../utils/notifications.js";

const router = express.Router();

const ALLOWED_STATUS_TRANSITIONS = {
  CREATED: ["VERIFIED"],
  VERIFIED: ["DISPATCHED"],
  DISPATCHED: ["DELIVERED"],
  DELIVERED: ["COMPLETED"],
  COMPLETED: [],
};

const getNextStageFromPath = ({ stagePath, stageIndex }) => {
  if (!Array.isArray(stagePath)) return null;
  const idx = typeof stageIndex === "number" ? stageIndex : 0;
  return stagePath[idx + 1] ?? null;
};

const ensureOrderItems = async ({ orderId, role }) => {
  const canSeeHarmful = role === "ADMIN" || role === "MANUFACTURER";

  const tabletPopulate = canSeeHarmful
    ? { path: "tabletId" }
    : {
        path: "tabletId",
        select: "name category batchNumber manufacturerId expiryDate manufacturingCost",
      };

  const items = await OrderItem.find({ orderId })
    .populate(tabletPopulate)
    .populate("rawMaterialId")
    .lean();
  return items;
};

const ensureOrderResponse = async ({ orderId, role }) => {
  const order = await Order.findById(orderId).lean();
  if (!order) return null;
  const items = await ensureOrderItems({ orderId, role });
  return { ...order, items };
};

router.use(authMiddleware);

router.post("/", async (req, res) => {
  try {
    const actorRole = req.user.role;
    const { orderType, items } = req.body;

    if (!orderType || !Array.isArray(items) || items.length === 0) {
      return res
        .status(400)
        .json({ message: "orderType and items[] are required" });
    }

    if (!ORDER_STATUSES.includes("CREATED")) {
      return res.status(500).json({ message: "Order status configuration error" });
    }

    let stagePath;
    let stageIndex;
    if (orderType === "RAW_MATERIAL") {
      if (actorRole !== "MANUFACTURER") {
        return res.status(403).json({
          message: "Only Manufacturer can create raw material orders",
        });
      }
      // Shipment flows SUPPLIER -> MANUFACTURER.
      stagePath = ["SUPPLIER", "MANUFACTURER"];
      stageIndex = 0;
    } else if (orderType === "TABLET") {
      // Strict waterfall: Supplier -> Manufacturer -> Distributor -> Wholesaler -> Customer
      // Creation depends on the role:
      // - MANUFACTURER: initiates supply to DISTRIBUTOR
      // - DISTRIBUTOR: initiates supply to WHOLESALER
      // - CUSTOMER: can initiate an order to WHOLESALER and receive it back
      if (actorRole === "MANUFACTURER") {
        stagePath = ["MANUFACTURER", "DISTRIBUTOR", "WHOLESALER", "CUSTOMER"];
        stageIndex = 1; // start at receiving role (DISTRIBUTOR)
      } else if (actorRole === "DISTRIBUTOR") {
        stagePath = ["DISTRIBUTOR", "WHOLESALER", "CUSTOMER"];
        stageIndex = 1;
      } else if (actorRole === "CUSTOMER") {
        // Customer places an order that is processed by Wholesaler and then
        // returned to Customer.
        stagePath = ["CUSTOMER", "WHOLESALER", "CUSTOMER"];
        stageIndex = 1; // start at receiving role (WHOLESALER)
      } else {
        return res.status(403).json({
          message: "This role is not allowed to create tablet orders",
        });
      }
    } else {
      return res.status(400).json({ message: "Invalid orderType" });
    }

    if (typeof stageIndex !== "number") {
      return res.status(500).json({ message: "Order stage configuration error" });
    }

    const stage = stagePath[stageIndex];
    const nextStage = getNextStageFromPath({ stagePath, stageIndex });
    if (!nextStage) {
      return res.status(500).json({ message: "Invalid stage path" });
    }

    const order = await Order.create({
      orderType,
      createdByRole: actorRole,
      stagePath,
      stageIndex,
      stage,
      fromRole: stage,
      toRole: nextStage,
      status: "CREATED",
    });

    const itemDocs = [];
    for (const it of items) {
      const qty = Number(it.quantity);
      if (!Number.isFinite(qty) || qty < 1) {
        return res.status(400).json({ message: "Invalid item quantity" });
      }

      if (orderType === "RAW_MATERIAL") {
        if (!it.rawMaterialId) {
          return res
            .status(400)
            .json({ message: "rawMaterialId is required" });
        }
        const rm = await RawMaterial.findById(it.rawMaterialId).lean();
        if (!rm) {
          return res.status(404).json({ message: "Raw material not found" });
        }

        itemDocs.push(
          await OrderItem.create({
            orderId: order._id,
            itemType: "RAW_MATERIAL",
            rawMaterialId: it.rawMaterialId,
            quantity: qty,
          })
        );
      } else {
        if (!it.tabletId) {
          return res.status(400).json({ message: "tabletId is required" });
        }
        const tab = await Tablet.findById(it.tabletId).lean();
        if (!tab) {
          return res.status(404).json({ message: "Tablet not found" });
        }
        if (tab.isHarmful === true && actorRole !== "ADMIN" && actorRole !== "MANUFACTURER") {
          return res.status(403).json({ message: "Harmful tablets cannot be ordered by this role" });
        }

        itemDocs.push(
          await OrderItem.create({
            orderId: order._id,
            itemType: "TABLET",
            tabletId: it.tabletId,
            quantity: qty,
          })
        );
      }
    }

    await recordSupplyChainEvent({ order, action: "CREATED" });
    await createOrderNotification({
      order,
      type: "STATUS_CHANGE",
      actorRole,
      message: `Order ${order._id} created`,
      previousValue: null,
      newValue: "CREATED",
    });

    const responseOrder = await ensureOrderResponse({ orderId: order._id, role: actorRole });
    return res.status(201).json({ order: responseOrder });
  } catch (err) {
    console.error("Create order error", err);
    return res.status(500).json({ message: "Internal server error" });
  }
});

// Allow Distributor to set an additional distributionCost (margin) for
// CUSTOMER -> DISTRIBUTOR orders without affecting status workflow.
router.patch("/:id/distribution-cost", async (req, res) => {
  try {
    const { id } = req.params;
    const { distributionCost } = req.body;

    const role = req.user.role;
    if (role !== "DISTRIBUTOR") {
      return res
        .status(403)
        .json({ message: "Only Distributor can set distribution cost" });
    }

    const order = await Order.findById(id);
    if (!order) {
      return res.status(404).json({ message: "Order not found" });
    }

    if (order.orderType !== "TABLET") {
      return res.status(403).json({ message: "Distribution cost is only applicable to tablet orders" });
    }

    if (order.stage !== "DISTRIBUTOR") {
      return res.status(403).json({
        message: "Distribution cost can only be set while order is at Distributor stage",
      });
    }

    const numericCost =
      typeof distributionCost === "number"
        ? distributionCost
        : Number(distributionCost);

    if (!Number.isFinite(numericCost) || numericCost < 0) {
      return res.status(400).json({
        message: "distributionCost must be a non-negative number",
      });
    }

    order.distributionCost = numericCost;
    await order.save();

    await recordSupplyChainEvent({ order, action: "DISTRIBUTION_COST_SET" });

    const responseOrder = await ensureOrderResponse({ orderId: order._id, role });
    return res.json({ order: responseOrder });
  } catch (err) {
    console.error("Update distribution cost error", err);
    return res.status(500).json({ message: "Internal server error" });
  }
});

router.get("/", async (req, res) => {
  try {
    const filter = {};
    if (req.user.role !== "ADMIN") {
      filter.stagePath = req.user.role;
    }

    const orders = await Order.find(filter).sort({ createdAt: -1 }).lean();
    const enriched = [];
    for (const o of orders) {
      const items = await ensureOrderItems({ orderId: o._id, role: req.user.role });
      enriched.push({ ...o, items });
    }

    return res.json({ orders: enriched });
  } catch (err) {
    console.error("List orders error", err);
    return res.status(500).json({ message: "Internal server error" });
  }
});

// Role-based history: all users of the same role see the same history.
router.get("/history/role", async (req, res) => {
  try {
    const role = req.user.role;

    const filter = role === "ADMIN" ? {} : { stagePath: role };

    const orders = await Order.find(filter).sort({ createdAt: -1 }).lean();
    const payload = [];

    for (const o of orders) {
      const items = await ensureOrderItems({ orderId: o._id, role });
      const primaryName =
        items[0]?.tabletId?.name || items[0]?.rawMaterialId?.name || "-";
      const qty = items.reduce((sum, it) => sum + (it.quantity || 0), 0);

      payload.push({
        orderId: o._id,
        productName: primaryName,
        quantity: qty,
        stage: o.stage,
        status: o.status,
        date: o.createdAt,
      });
    }

    return res.json({ history: payload });
  } catch (err) {
    console.error("Role history error", err);
    return res.status(500).json({ message: "Internal server error" });
  }
});

router.get("/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const order = await ensureOrderResponse({ orderId: id, role: req.user.role });

    if (!order) {
      return res.status(404).json({ message: "Order not found" });
    }

    if (
      req.user.role !== "ADMIN" &&
      !(Array.isArray(order.stagePath) && order.stagePath.includes(req.user.role))
    ) {
      return res.status(403).json({ message: "Forbidden" });
    }

    return res.json({ order });
  } catch (err) {
    console.error("Get order error", err);
    return res.status(500).json({ message: "Internal server error" });
  }
});

// Advance to the next stage in the waterfall model.
router.patch("/:id/stage", async (req, res) => {
  try {
    const { id } = req.params;
    const role = req.user.role;

    if (role === "ADMIN") {
      return res.status(403).json({
        message: "Admin can monitor but cannot bypass the flow",
      });
    }

    const order = await Order.findById(id);
    if (!order) {
      return res.status(404).json({ message: "Order not found" });
    }

    if (!Array.isArray(order.stagePath) || order.stagePath.length < 2) {
      return res.status(400).json({ message: "Order stage path is invalid" });
    }

    if (order.stage !== role) {
      return res.status(403).json({ message: "Only current stage role can advance stage" });
    }

    if (order.status !== "COMPLETED") {
      return res
        .status(400)
        .json({ message: "Stage can only advance after status is COMPLETED" });
    }

    if (order.orderType === "TABLET" && (role === "DISTRIBUTOR" || role === "WHOLESALER")) {
      const items = await OrderItem.find({ orderId: order._id })
        .populate("tabletId")
        .lean();
      const hasHarmful = items.some((it) => it.tabletId?.isHarmful === true);
      if (hasHarmful) {
        return res.status(403).json({
          message: "Distributor/Wholesaler cannot sell harmful tablets",
        });
      }
    }

    const currentIndex = order.stageIndex;
    const nextIndex = currentIndex + 1;
    if (nextIndex >= order.stagePath.length) {
      return res.status(400).json({ message: "Order is already at final stage" });
    }

    const previousStage = order.stage;
    const nextStage = order.stagePath[nextIndex];
    const nextTo = order.stagePath[nextIndex + 1] ?? null;

    const shouldResetStatus =
      !(
        (order.orderType === "RAW_MATERIAL" && nextStage === "MANUFACTURER") ||
        (order.orderType === "TABLET" && nextStage === "CUSTOMER")
      );

    order.stageIndex = nextIndex;
    order.stage = nextStage;
    order.fromRole = nextStage;
    order.toRole = nextTo;
    if (shouldResetStatus) {
      order.status = "CREATED";
    }
    await order.save();

    await recordSupplyChainEvent({ order, action: `STAGE_ADVANCED_TO_${nextStage}` });
    await createOrderNotification({
      order,
      type: "STAGE_CHANGE",
      actorRole: role,
      message: `Order ${order._id} moved from ${previousStage} to ${nextStage}`,
      previousValue: previousStage,
      newValue: nextStage,
    });

    if (shouldResetStatus) {
      await createOrderNotification({
        order,
        type: "STATUS_CHANGE",
        actorRole: role,
        message: `Order ${order._id} status reset to CREATED for stage ${nextStage}`,
        previousValue: "COMPLETED",
        newValue: "CREATED",
      });
    }

    const responseOrder = await ensureOrderResponse({ orderId: order._id, role });
    return res.json({ order: responseOrder });
  } catch (err) {
    console.error("Advance stage error", err);
    return res.status(500).json({ message: "Internal server error" });
  }
});

router.patch("/:id/status", async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!status || !ORDER_STATUSES.includes(status)) {
      return res.status(400).json({ message: "Invalid status" });
    }

    const order = await Order.findById(id);
    if (!order) {
      return res.status(404).json({ message: "Order not found" });
    }
    const role = req.user.role;

    // Admin and end roles cannot change status; they only view/approve/verify.
    if (role === "ADMIN") {
      return res.status(403).json({
        message: "Admin can inspect and verify integrity but cannot change order status",
      });
    }

    if (order.orderType === "RAW_MATERIAL" && role === "MANUFACTURER") {
      return res.status(403).json({
        message: "Manufacturer cannot change raw material order statuses",
      });
    }

    if (order.stage !== role) {
      return res.status(403).json({ message: "Only current stage role can change status" });
    }

    const currentStatus = order.status;

    // First enforce the global linear status progression:
    const allowedNext = ALLOWED_STATUS_TRANSITIONS[currentStatus] || [];
    if (!allowedNext.includes(status)) {
      return res.status(400).json({ message: "Invalid status transition in linear workflow" });
    }

    const prevStatus = order.status;
    order.status = status;
    await order.save();

    // Every valid status change still creates a SupplyChainEvent, which is later
    // used for hash-based integrity verification in the hybrid blockchain layer.
    await recordSupplyChainEvent({ order, action: `STATUS_UPDATED_TO_${status}` });

    await createOrderNotification({
      order,
      type: "STATUS_CHANGE",
      actorRole: role,
      message: `Order ${order._id} status changed from ${prevStatus} to ${status}`,
      previousValue: prevStatus,
      newValue: status,
    });

    const responseOrder = await ensureOrderResponse({ orderId: order._id, role });
    return res.json({ order: responseOrder });
  } catch (err) {
    console.error("Update order status error", err);
    return res.status(500).json({ message: "Internal server error" });
  }
});

export default router;
