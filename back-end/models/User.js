import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    subId: { type: String, required: true, unique: true },
    email: { type: String, required: true },
    firstName: { type: String, required: true },
    lastInitial: { type: String, default: "" },
    avatarUrl: String,
    rating: { type: Number, default: null },
    phone: String,
    lastLogin: Date,
  },
  { timestamps: true },
);

export const User = mongoose.models.user || mongoose.model("user", userSchema);

export async function saveGoogleUser(profile) {
  return User.findOneAndUpdate(
    { subId: profile.sub },
    {
      email: profile.email,
      firstName: profile.given_name || profile.email.split("@")[0],
      lastInitial: profile.family_name ? profile.family_name[0] : "",
      avatarUrl: profile.picture,
      lastLogin: new Date(),
    },
    { upsert: true, returnDocument: "after", runValidators: true },
  );
}

export function formatUser(user) {
  return {
    id: user._id.toString(),
    firstName: user.firstName,
    lastInitial: user.lastInitial,
    email: user.email,
    avatarUrl: user.avatarUrl,
    rating: user.rating,
  };
}
