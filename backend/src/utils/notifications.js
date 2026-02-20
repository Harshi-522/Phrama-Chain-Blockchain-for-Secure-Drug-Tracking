import Notification from "../models/Notification.js";

const ensureRoleList = (roles) => {
  const unique = new Set(Array.isArray(roles) ? roles : []);
  return Array.from(unique);
};

export const createOrderNotification = async ({
  order,
  type,
  actorRole,
  message,
  previousValue,
  newValue,
}) => {
  const roles = ensureRoleList(order?.stagePath ?? []);

  const notification = await Notification.create({
    orderId: order._id,
    type,
    actorRole,
    roles,
    message,
    previousValue,
    newValue,
  });

  return notification;
};
