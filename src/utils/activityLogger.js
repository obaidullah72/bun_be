import ActivityLog from "../models/ActivityLog.js";

export async function logActivity({
  user,
  action,
  module,
  description,
  metadata = {},
  ipAddress = ""
}) {
  try {
    await ActivityLog.create({
      user: user?._id || user,
      action,
      module,
      description,
      metadata,
      ipAddress
    });
  } catch {
    // Activity logging should not break main flow
  }
}
