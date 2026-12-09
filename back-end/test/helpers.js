import jwt from "jsonwebtoken";
import { User } from "../models/User.js";

export async function createTestUser(fields = {}) {
  const id = crypto.randomUUID();
  return User.create({
    subId: `test-${id}`,
    email: `test-${id}@nyu.edu`,
    firstName: "Test",
    lastInitial: "U",
    ...fields,
  });
}

export function authHeader(user) {
  const token = jwt.sign(
    { userId: user._id.toString() },
    process.env.JWT_SECRET,
    { expiresIn: "1h" },
  );
  return { Authorization: `Bearer ${token}` };
}

export async function deleteTestUsers() {
  await User.deleteMany({ subId: /^test-/ });
}
