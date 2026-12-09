import express from "express";
import { OAuth2Client } from "google-auth-library";
import jwt from "jsonwebtoken";
import { errorMessage, loginSchema } from "../../shared/schemas.js";
import { requireAuth } from "../middleware/requireAuth.js";
import { formatUser, saveGoogleUser } from "../models/User.js";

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

  const token = jwt.sign(
    { userId: user._id.toString() },
    process.env.JWT_SECRET,
    { expiresIn: "7d" },
  );

  res.json({ token, user: formatUser(user) });
});

router.get("/api/me", requireAuth, (req, res) => {
  res.json(formatUser(req.user));
});

export default router;
