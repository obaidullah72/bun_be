import ActivityLog from "../models/ActivityLog.js";

export async function getActivityLogs(req, res, next) {
  try {
    const { module, page = 1, limit = 50 } = req.query;
    const filter = {};
    if (module) filter.module = module;
    const skip = (Number(page) - 1) * Number(limit);
    const [logs, total] = await Promise.all([
      ActivityLog.find(filter)
        .populate("user", "name email role")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(Number(limit)),
      ActivityLog.countDocuments(filter)
    ]);
    res.json({
      success: true,
      data: logs,
      pagination: { page: Number(page), limit: Number(limit), total }
    });
  } catch (error) {
    next(error);
  }
}
