import User from "../models/User.js";
import ActivityLog from "../models/ActivityLog.js";
import { hashPassword } from "../utils/password.js";
import { logActivity } from "../utils/activityLogger.js";
import { createRoleNotification } from "../services/notification.service.js";

export async function getUsers(req, res, next) {
  try {
    const users = await User.find().select("-password -refreshTokens").sort({ createdAt: -1 });
    res.json({ success: true, data: users });
  } catch (error) {
    next(error);
  }
}

export async function getUserById(req, res, next) {
  try {
    const user = await User.findById(req.params.id).select("-password -refreshTokens");
    if (!user) return res.status(404).json({ success: false, message: "User not found" });
    res.json({ success: true, data: user });
  } catch (error) {
    next(error);
  }
}

export async function createUser(req, res, next) {
  try {
    const { name, email, password, role, phone, isActive } = req.body;
    const existing = await User.findOne({ email });
    if (existing) return res.status(409).json({ success: false, message: "Email already exists" });
    const user = await User.create({
      name,
      email,
      password: await hashPassword(password),
      role,
      phone: phone || "",
      isActive: isActive !== false
    });
    await logActivity({
      user: req.user,
      action: "create",
      module: "users",
      description: `Created user ${user.email}`,
      ipAddress: req.ip
    });
    await createRoleNotification(["Admin"], {
      title: "New User Created",
      message: `User ${user.name} (${user.role}) was created`,
      type: "info",
      module: "user",
      actionUrl: `/users/${user._id}`,
      createdBy: req.user._id
    });
    res.status(201).json({
      success: true,
      message: "User created",
      data: { id: user._id, name: user.name, email: user.email, role: user.role }
    });
  } catch (error) {
    next(error);
  }
}

export async function updateUser(req, res, next) {
  try {
    const existing = await User.findById(req.params.id);
    const user = await User.findByIdAndUpdate(req.params.id, req.body, { new: true }).select(
      "-password -refreshTokens"
    );
    if (!user) return res.status(404).json({ success: false, message: "User not found" });
    if (req.body.role && existing && req.body.role !== existing.role) {
      await createRoleNotification(["Admin"], {
        title: "User Role Changed",
        message: `${user.name} role changed to ${user.role}`,
        type: "warning",
        module: "user",
        priority: "high",
        actionUrl: `/users/${user._id}`,
        createdBy: req.user._id
      });
    }
    res.json({ success: true, message: "User updated", data: user });
  } catch (error) {
    next(error);
  }
}

export async function getUserActivityLogs(req, res, next) {
  try {
    const logs = await ActivityLog.find({ user: req.params.id })
      .sort({ createdAt: -1 })
      .limit(30);
    res.json({ success: true, data: logs });
  } catch (error) {
    next(error);
  }
}

export async function deleteUser(req, res, next) {
  try {
    if (req.params.id === String(req.user._id)) {
      return res.status(400).json({ success: false, message: "Cannot delete your own account" });
    }
    const user = await User.findByIdAndDelete(req.params.id);
    if (!user) return res.status(404).json({ success: false, message: "User not found" });
    res.json({ success: true, message: "User deleted" });
  } catch (error) {
    next(error);
  }
}
