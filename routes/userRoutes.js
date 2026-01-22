import express from "express";
import { auth } from "../middlewares/auth.js";
import {
  getMe,
  getUserCreations,
  getPublishedCreations,
  toggleLikeCreations,
  togglePublishCreation,
  upgradeToPremium,
} from "../controllers/userController.js";

const router = express.Router();

/**
 * 🔐 Logged-in user info (plan, usage)
 */
router.get("/me", auth, getMe);

/**
 * 📁 Logged-in user's creations
 */
router.get("/my-creations", auth, getUserCreations);

/**
 * 🌍 Community feed (public)
 */
router.get("/community", getPublishedCreations);

/**
 * ❤️ Like / Unlike creation
 */
router.post("/like", auth, toggleLikeCreations);

/**
 * 🌍 Publish / Unpublish creation (OWNER ONLY)
 */
router.post("/toggle-publish", auth, togglePublishCreation);

/**
 * ⭐ Upgrade to premium
 */
router.post("/upgrade", auth, upgradeToPremium);

export default router;
