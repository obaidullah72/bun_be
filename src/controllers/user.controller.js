import User from "../models/User.js";
import { hashPassword } from "../utils/password.js";
import { logActivity } from "../utils/activityLogger.js";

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
    const user = await User.findByIdAndUpdate(req.params.id, req.body, { new: true }).select(
      "-password -refreshTokens"
    );
    if (!user) return res.status(404).json({ success: false, message: "User not found" });
    res.json({ success: true, message: "User updated", data: user });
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
