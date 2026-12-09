import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import { User } from "../models/User.js";

export async function requireAuth(req, res, next) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) {
    return res.status(401).json({ message: "Please sign in" });
  }
  const token = header.slice("Bearer ".length);

  let userId;
  try {
    userId = jwt.verify(token, process.env.JWT_SECRET).userId;
  } catch {
    return res.status(401).json({ message: "Please sign in again" });
  }

  if (!mongoose.isValidObjectId(userId)) {
    return res.status(401).json({ message: "Please sign in again" });
  }

  const user = await User.findById(userId);
  if (!user) {
    return res.status(401).json({ message: "Please sign in again" });
  }

  req.user = user;
  next();
}
