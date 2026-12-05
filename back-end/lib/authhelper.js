import jwt from "jsonwebtoken";
import { mongoose } from "mongoose";
import { userSchema } from "../lib/db.js";

export function getCurrentUser(authHeader) {
    if (!authHeader || !authHeader.startsWith("Bearer ") || !authHeader.split(" ")[1]) {
        throw new Error("Missing or invalid Authorization header");
    }
    const token = authHeader.split(" ")[1];
    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const userId = decoded.userId;
        const dbUserModel = mongoose.models.user || mongoose.model('user', userSchema);
        const dbUser = dbUserModel.findOne({ subId: userId }).exec();
        if (!dbUser) {
            throw new Error("User not found");
        }
        return dbUser;
    } catch (err) {
        console.error(err);
        throw new Error("Invalid token");
    }
}