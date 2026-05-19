import Notification from "../models/Notification.js";

const ROLE_MODULES = {
  Admin: null,
  Manager: ["product", "inventory", "purchase", "sales", "report"],
  Staff: ["product", "inventory", "shelf"],
  Cashier: ["pos", "sales"]
};

export function buildUserNotificationFilter(user) {
  if (user.role === "Admin") return {};

  const userId = user._id;
  const or = [{ targetUsers: userId }, { targetRoles: user.role }];

  const modules = ROLE_MODULES[user.role];
  if (modules) {
    or.push({ module: { $in: modules } });
  }

  if (user.role === "Cashier") {
    return {
      $or: [
        { targetUsers: userId },
        { targetRoles: "Cashier" },
        { module: "pos" },
        { module: "sales", createdBy: userId },
        { module: "sales", "metadata.cashierId": String(userId) }
      ]
    };
  }

  return { $or: or };
}

function isReadForUser(notification, userId) {
  return notification.readBy?.some(function (id) {
    return String(id) === String(userId);
  });
}

export async function createNotification(payload) {
  const notification = await Notification.create({
    title: payload.title,
    message: payload.message,
    type: payload.type || "info",
    module: payload.module || "system",
    priority: payload.priority || "medium",
    targetRoles: payload.targetRoles || [],
    targetUsers: payload.targetUsers || [],
    metadata: payload.metadata || {},
    actionUrl: payload.actionUrl || "",
    createdBy: payload.createdBy || null
  });
  return notification;
}

export async function createRoleNotification(roles, payload) {
  return createNotification({ ...payload, targetRoles: roles });
}

export async function createUserNotification(userIds, payload) {
  return createNotification({ ...payload, targetUsers: userIds });
}

export async function markAsRead(notificationId, userId) {
  const notification = await Notification.findById(notificationId);
  if (!notification) return null;
  if (!isReadForUser(notification, userId)) {
    notification.readBy.push(userId);
    if (notification.readBy.length > 0) notification.isRead = true;
    await notification.save();
  }
  return notification;
}

export async function markAllAsRead(user) {
  const filter = buildUserNotificationFilter(user);
  const notifications = await Notification.find({
    ...filter,
    readBy: { $nin: [user._id] }
  });
  await Promise.all(
    notifications.map(async function (n) {
      if (!isReadForUser(n, user._id)) {
        n.readBy.push(user._id);
        n.isRead = true;
        await n.save();
      }
    })
  );
  return notifications.length;
}

export async function getUnreadCount(user) {
  const filter = buildUserNotificationFilter(user);
  const notifications = await Notification.find(filter).select("readBy priority");
  const unread = notifications.filter(function (n) {
    return !isReadForUser(n, user._id);
  });
  const critical = unread.filter(function (n) {
    return n.priority === "critical";
  });
  return {
    unreadCount: unread.length,
    criticalCount: critical.length
  };
}

export async function deleteNotification(notificationId, user) {
  const notification = await Notification.findById(notificationId);
  if (!notification) return null;
  if (user.role !== "Admin") {
    const filter = buildUserNotificationFilter(user);
    const allowed = await Notification.findOne({ _id: notificationId, ...filter });
    if (!allowed) return null;
  }
  await notification.deleteOne();
  return notification;
}

export async function checkStockAndNotify(product, createdBy) {
  const productId = String(product._id);
  const stock = product.stockQuantity;
  const min = product.minStockLevel;

  if (stock === 0) {
    const existing = await Notification.findOne({
      "metadata.productId": productId,
      "metadata.alertType": "out_of_stock",
      readBy: { $size: 0 }
    });
    if (!existing) {
      await createRoleNotification(["Admin", "Manager", "Staff"], {
        title: "Out of Stock",
        message: `${product.name} (${product.sku}) is out of stock`,
        type: "danger",
        module: "inventory",
        priority: "critical",
        metadata: { productId, alertType: "out_of_stock", sku: product.sku },
        actionUrl: `/products/${productId}`,
        createdBy
      });
    }
    return;
  }

  if (stock <= min) {
    const existing = await Notification.findOne({
      "metadata.productId": productId,
      "metadata.alertType": "low_stock",
      readBy: { $size: 0 }
    });
    if (!existing) {
      await createRoleNotification(["Admin", "Manager", "Staff"], {
        title: "Low Stock Warning",
        message: `${product.name} (${product.sku}) stock is ${stock}, minimum is ${min}`,
        type: "warning",
        module: "inventory",
        priority: "high",
        metadata: { productId, alertType: "low_stock", sku: product.sku, stock, minStock: min },
        actionUrl: `/products/${productId}`,
        createdBy
      });
    }
  }
}

export async function clearStockAlertOnRestock(productId) {
  await Notification.updateMany(
    {
      "metadata.productId": String(productId),
      "metadata.alertType": { $in: ["low_stock", "out_of_stock"] },
      readBy: { $size: 0 }
    },
    { $set: { isRead: true }, $push: { readBy: null } }
  );
}

export { isReadForUser, ROLE_MODULES };
