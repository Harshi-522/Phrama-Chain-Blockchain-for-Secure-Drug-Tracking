import { USER_ROLES } from "../models/User.js";

const WATERFALL_STAGES = [
  "SUPPLIER",
  "MANUFACTURER",
  "DISTRIBUTOR",
  "WHOLESALER",
  "CUSTOMER",
];

const ORDER_TYPES = ["RAW_MATERIAL", "TABLET"];

const ORDER_STATUSES = [
  "CREATED",
  "VERIFIED",
  "DISPATCHED",
  "DELIVERED",
  "COMPLETED",
];

const getNextStage = (stage) => {
  const idx = WATERFALL_STAGES.indexOf(stage);
  if (idx === -1) return null;
  return WATERFALL_STAGES[idx + 1] ?? null;
};

const getSegmentForStage = (stage) => {
  const next = getNextStage(stage);
  if (!next) return null;
  return { fromRole: stage, toRole: next };
};

const isValidRole = (role) => USER_ROLES.includes(role);

export {
  WATERFALL_STAGES,
  ORDER_TYPES,
  ORDER_STATUSES,
  getNextStage,
  getSegmentForStage,
  isValidRole,
};
