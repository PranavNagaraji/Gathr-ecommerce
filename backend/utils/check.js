import { verifyToken, createClerkClient } from "@clerk/backend";
import dotenv from "dotenv";
dotenv.config();
const CLERK_SECRET_KEY= process.env.CLERK_SECRET_KEY;
const clerk = createClerkClient({ secretKey: CLERK_SECRET_KEY });

// Users blocked by the admin (Clerk publicMetadata.blocked) are refused on authenticated routes.
// The flag is cached briefly so each request doesn't call Clerk; the admin block action clears the entry.
const BLOCK_TTL_MS = 60 * 1000;
const blockCache = new Map(); // clerkId -> { blocked, at }

export const forgetBlockStatus = (clerkId) => blockCache.delete(clerkId);

const isBlocked = async (clerkId) => {
    if (!clerkId) return false;
    const hit = blockCache.get(clerkId);
    if (hit && Date.now() - hit.at < BLOCK_TTL_MS) return hit.blocked;
    try {
        const u = await clerk.users.getUser(clerkId);
        const blocked = !!u?.publicMetadata?.blocked;
        blockCache.set(clerkId, { blocked, at: Date.now() });
        return blocked;
    } catch (e) {
        // Fail open: a Clerk outage must not lock every user out
        console.error("Block status check failed:", e?.message);
        return false;
    }
};

let requireAuth = async (req, res, next) =>{
    const token = req.headers.authorization?.split(" ")[1];
    if (!token) {
        return res.status(401).json({ message: "Unauthorized" });
    }
    
    try {
        const user = await verifyToken(token,  {
      secretKey: process.env.CLERK_SECRET_KEY,
    });
        req.user = user;
    } catch (error) {
        console.error("Authentication error:", error);
        return res.status(401).json({ message: "Unauthorized" });
    }
    if (await isBlocked(req.user?.sub)) {
        return res.status(403).json({ message: "Your account has been blocked by the admin", blocked: true });
    }
    next();
}

export default requireAuth;

export const adminEmailGate = (req, res, next) => {
    try {
        const headerEmail = req.headers["x-admin-email"] || req.headers["x-admin"];
        const qEmail = req.query?.adminEmail;
        const bEmail = req.body?.adminEmail;
        const email = String(headerEmail || qEmail || bEmail || "").toLowerCase();
        if (email === "admin@gmail.com") {
            return next();
        }
        return res.status(401).json({ message: "Unauthorized" });
    } catch (e) {
        return res.status(401).json({ message: "Unauthorized" });
    }
}