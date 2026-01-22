import express from "express";
import { auth } from "../middlewares/auth.js";
import upload from "../configs/multer.js";

import {
  generateAI,
  generateBlogTitle,
  generateArticle,
  generateImage,
  removeBackground,
  removeObject,
  reviewResume,
} from "../controllers/aiController.js";

const router = express.Router();

/**
 * 🚀 ALL TOOLS UNLOCKED (COLLEGE DEMO MODE)
 */

// TEXT / BLOG / ARTICLE
router.post("/generate", generateAI);
router.post("/blog-title",  generateBlogTitle);
router.post("/article",  generateArticle);

// IMAGE TOOLS
router.post("/generate-image",  generateImage);

router.post(
  "/remove-bg",
  
  upload.single("image"),
  removeBackground
);

router.post(
  "/remove-object",
  
  upload.single("image"),
  removeObject
);

// RESUME
router.post(
  "/resume-review",
  
  upload.single("resume"),
  reviewResume
);

export default router;
