import SupplyChainEvent from "../models/SupplyChainEvent.js";
import Order from "../models/Order.js";
import { sha256 } from "./hashUtil.js";
import { generateBlockchainMetadata } from "./blockchainMock.js";

const buildEventData = (order, action, timestamp) => {
  // Always hash only immutable fields. In particular, we avoid using mutable
  // fields like status or any UI labels. We also normalise medicineId so that
  // the hash is the same whether the order document has been populated or not.

  const ts = timestamp instanceof Date ? timestamp : new Date(timestamp);

  return {
    orderId: order._id.toString(),
    fromRole: order.fromRole,
    toRole: order.toRole,
    orderType: order.orderType,
    action,
    timestamp: ts.toISOString(),
  };
};

const getInitialStageIndex = (order) => {
  if (order?.orderType === "RAW_MATERIAL") return 0;
  if (order?.orderType === "TABLET") return 1;
  return typeof order?.stageIndex === "number" ? order.stageIndex : 0;
};

const computeEventDataForVerification = ({
  order,
  action,
  timestamp,
  stage,
  toRole,
}) => {
  const ts = timestamp instanceof Date ? timestamp : new Date(timestamp);

  return {
    orderId: order._id.toString(),
    fromRole: stage,
    toRole,
    orderType: order.orderType,
    action,
    timestamp: ts.toISOString(),
  };
};

export const recordSupplyChainEvent = async ({ order, action }) => {
  const timestamp = new Date();
  const eventData = buildEventData(order, action, timestamp);
  const dataHash = sha256(JSON.stringify(eventData));
  const { blockchainTransactionHash, smartContractAddress } =
    generateBlockchainMetadata(dataHash);

  // This models the hybrid pattern: business state is stored off-chain in MongoDB,
  // while an immutable hash of the event is (conceptually) written to a blockchain.
  const event = await SupplyChainEvent.create({
    orderId: order._id,
    action,
    timestamp,
    dataHash,
    blockchainTransactionHash,
    smartContractAddress,
  });

  return event;
};

export const verifyOrderEvents = async (orderId) => {
  const order = await Order.findById(orderId);
  if (!order) {
    throw new Error("Order not found");
  }

  const events = await SupplyChainEvent.find({ orderId })
    .sort({ timestamp: 1 })
    .lean();

  const stagePath = Array.isArray(order.stagePath) ? order.stagePath : null;
  let stageIndex = getInitialStageIndex(order);
  let stage = stagePath?.[stageIndex] ?? order.fromRole;
  let toRole = stagePath?.[stageIndex + 1] ?? order.toRole;

  const verifiedEvents = events.map((event) => {
    if (
      stagePath &&
      typeof event.action === "string" &&
      event.action.startsWith("STAGE_ADVANCED_TO_")
    ) {
      const nextStage = event.action.replace("STAGE_ADVANCED_TO_", "");
      const expectedNextIndex = stageIndex + 1;
      const expectedNextStage = stagePath[expectedNextIndex];

      if (expectedNextStage === nextStage) {
        stageIndex = expectedNextIndex;
        stage = nextStage;
        toRole = stagePath[stageIndex + 1] ?? null;
      } else {
        // Fallback: if stagePath contains duplicate roles (or drift), find the
        // next matching stage after the current index.
        const idx = stagePath.findIndex(
          (r, i) => i > stageIndex && r === nextStage
        );
        if (idx >= 0) {
          stageIndex = idx;
          stage = nextStage;
          toRole = stagePath[stageIndex + 1] ?? null;
        }
      }
    }

    const eventData = computeEventDataForVerification({
      order,
      action: event.action,
      timestamp: event.timestamp,
      stage,
      toRole,
    });
    const recomputedHash = sha256(JSON.stringify(eventData));
    const isTampered = recomputedHash !== event.dataHash;

    return {
      ...event,
      isTampered,
    };
  });

  const hasTamperedEvents = verifiedEvents.some((e) => e.isTampered);

  return { order, events: verifiedEvents, hasTamperedEvents };
};
