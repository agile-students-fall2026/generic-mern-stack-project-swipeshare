import express from "express";
import { OAuth2Client } from "google-auth-library";
import jwt from "jsonwebtoken";
import { errorMessage, loginSchema } from "../../shared/schemas.js";
import { requireAuth } from "../middleware/requireAuth.js";
import { saveGoogleUser } from "../models/User.js";

const router = express.Router();
const googleClient = new OAuth2Client();

router.post("/api/auth/login", async (req, res) => {
  const result = loginSchema.safeParse(req.body ?? {});
  if (!result.success) {
    return res.status(400).json({ message: errorMessage(result.error) });
  }
  const { credential } = result.data;

  let profile;
  try {
    const ticket = await googleClient.verifyIdToken({
      idToken: credential,
      audience: process.env.GOOGLE_CLIENT_ID,
    });
    profile = ticket.getPayload();
  } catch (e) {
    console.error(e);
    return res.status(401).json({ message: "Google sign in failed" });
  }

  const user = await saveGoogleUser(profile);

  const token = jwt.sign({ userId: user.subId }, process.env.JWT_SECRET, {
    expiresIn: "7d",
  });

  res.json({ token, user });
});

router.get("/api/me", requireAuth, (req, res) => {
  res.json(req.user);
});

router.post("/api/me/phone", requireAuth, async (req, res) => {
  const { phone } = req.body ?? {};
  if (typeof phone !== "string") {
    return res.status(400).json({ message: "Phone must be a string" });
  }
  req.user.phone = phone;
  await req.user.save();
  res.json(req.user);
});

export default router;
