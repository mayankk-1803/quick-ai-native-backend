import axios from "axios";
import fs from "fs";
import sql from "../configs/db.js";
import { v2 as cloudinary } from "cloudinary";
import FormData from "form-data";
import { createRequire } from "module";
const require = createRequire(import.meta.url);
const pdfParse = require("pdf-parse");



/* ======================================================
   🔑 GEMINI CONFIG (CONFIRMED MODEL)
====================================================== */
const GEMINI_URL =
  "https://generativelanguage.googleapis.com/v1/models/gemini-2.5-flash:generateContent";

const geminiRequest = async (text) => {
  const res = await axios.post(
    `${GEMINI_URL}?key=${process.env.GEMINI_API_KEY}`,
    {
      contents: [
        {
          role: "user",
          parts: [{ text }],
        },
      ],
    }
  );

  return res.data.candidates[0].content.parts[0].text;
};

/* ======================================================
   🧠 TEXT GENERATION
====================================================== */
export const generateAI = async (req, res) => {
  try {
    const { prompt } = req.body;
    if (!prompt) {
      return res.status(400).json({ success: false, message: "Prompt required" });
    }

    const content = await geminiRequest(prompt);
    const userId = req.user?.uid || "demo-user";

    await sql`
      INSERT INTO creations (user_id, type, prompt, content)
      VALUES (${userId}, 'text', ${prompt}, ${content})
    `;

    res.json({ success: true, data: content });
  } catch (err) {
    console.error("TEXT ERROR:", err.response?.data || err.message);
    res.status(500).json({ success: false });
  }
};

/* ======================================================
   📝 BLOG TITLE
====================================================== */
export const generateBlogTitle = async (req, res) => {
  try {
    const { prompt } = req.body;

    const content = await geminiRequest(
      `Generate a catchy blog title for: ${prompt}`
    );
    const userId = req.user?.uid || "demo-user";

    await sql`
      INSERT INTO creations (user_id, type, prompt, content)
      VALUES (${userId}, 'blog-title', ${prompt}, ${content})
    `;

    res.json({ success: true, data: content });
  } catch (err) {
    console.error("BLOG ERROR:", err.response?.data || err.message);
    res.status(500).json({ success: false });
  }
};

/* ======================================================
   📄 ARTICLE WRITER
====================================================== */
export const generateArticle = async (req, res) => {
  console.log("✅ API HIT: generateArticle");

  try {
    const { prompt, length = 500 } = req.body;

    const content = await geminiRequest(
      `Write a detailed article (~${length} words) on: ${prompt}`
    );
    const userId = req.user?.uid || "demo-user";

    await sql`
      INSERT INTO creations (user_id, type, prompt, content)
      VALUES (${userId}, 'article', ${prompt}, ${content})
    `;

    res.json({ success: true, data: content });
  } catch (err) {
    console.error("ARTICLE ERROR:", err.response?.data || err.message);
    res.status(500).json({ success: false });
  }
};

/* ======================================================
   🖼️ IMAGE GENERATION (CLIPDROP)
====================================================== */
export const generateImage = async (req, res) => {
  console.log("Api Hit: image generation");

  try {
    const { prompt, publish = false } = req.body;

    if (!prompt) {
      return res.status(400).json({
        success: false,
        message: "Prompt is required",
      });
    }

    // 1️⃣ Prepare form data for Clipdrop
    const formData = new FormData();
    formData.append("prompt", prompt);

    // 2️⃣ Generate image from Clipdrop
    const response = await axios.post(
      "https://clipdrop-api.co/text-to-image/v1",
      formData,
      {
        headers: {
          "x-api-key": process.env.CLIPDROP_API_KEY,
          ...formData.getHeaders(),
        },
        responseType: "arraybuffer",
      }
    );

    // 3️⃣ Convert buffer → base64
    const base64Image = Buffer.from(response.data).toString("base64");
    const base64Data = `data:image/png;base64,${base64Image}`;

    // 4️⃣ Upload to Cloudinary
    const upload = await cloudinary.uploader.upload(base64Data, {
      folder: "ai-images",
    });

    // 5️⃣ Save to DB
    const userId = req.user?.uid || "demo-user";

    await sql`
      INSERT INTO creations (user_id, type, prompt, content, publish)
      VALUES (${userId}, 'image', ${prompt}, ${upload.secure_url}, ${publish})
    `;

    // ✅ 6️⃣ IMPORTANT: RETURN EXACT FORMAT FRONTEND EXPECTS
    return res.status(200).json({
      success: true,
      data: upload.secure_url, // 👈 MUST BE STRING
    });

  } catch (err) {
    console.error("IMAGE ERROR:", err);
    return res.status(500).json({
      success: false,
      message: "Image generation failed",
    });
  }
};


/* ======================================================
   ✂️ BACKGROUND REMOVAL
====================================================== */


export const removeBackground = async (req, res) => {
  console.log("Api Hit: background removal");

  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "No image file provided",
      });
    }

    // 1️⃣ Upload image with background removal
    const result = await cloudinary.uploader.upload(req.file.path, {
      transformation: [{ effect: "background_removal" }],
      folder: "bg-removed",
    });

    // 2️⃣ Remove local temp file
    fs.unlinkSync(req.file.path);

    // 3️⃣ Save to DB
    const userId = req.user?.uid || "demo-user";

    await sql`
      INSERT INTO creations (user_id, type, prompt, content)
      VALUES (${userId}, 'bg-remove', 'remove background', ${result.secure_url})
    `;

    // ✅ 4️⃣ IMPORTANT: SAME RESPONSE CONTRACT AS IMAGE GENERATOR
    return res.status(200).json({
      success: true,
      data: result.secure_url, // 👈 MUST be `data`
    });

  } catch (err) {
    console.error("BG REMOVE ERROR:", err);
    return res.status(500).json({
      success: false,
      message: "Background removal failed",
    });
  }
};


/* ======================================================
   🧽 OBJECT REMOVAL
====================================================== */


export const removeObject = async (req, res) => {
  console.log("Api Hit: object removal");

  try {
    const { object } = req.body;
    const image = req.file;

    if (!object || !image) {
      return res.status(400).json({
        success: false,
        message: "Object name and image are required",
      });
    }

    // 1️⃣ Upload original image
    const uploadResult = await cloudinary.uploader.upload(image.path, {
      folder: "object-remove",
    });

    // 2️⃣ Remove local temp file
    fs.unlinkSync(image.path);

    // 3️⃣ Generate transformed image URL (object removal)
    const transformedImageUrl = cloudinary.url(uploadResult.public_id, {
      transformation: [{ effect: `gen_remove:${object}` }],
      resource_type: "image",
      secure: true,
    });

    // 4️⃣ Save to DB
    const userId = req.user?.uid || "demo-user";

    await sql`
      INSERT INTO creations (user_id, type, prompt, content)
      VALUES (${userId}, 'object-remove', ${object}, ${transformedImageUrl})
    `;

    // ✅ 5️⃣ SAME RESPONSE FORMAT AS ALL AI TOOLS
    return res.status(200).json({
      success: true,
      data: transformedImageUrl, // 👈 MUST be `data`
    });

  } catch (err) {
    console.error("OBJECT REMOVE ERROR:", err);
    return res.status(500).json({
      success: false,
      message: "Object removal failed",
    });
  }
};


/* ======================================================
   📄 RESUME REVIEW
====================================================== */
export const reviewResume = async (req, res) => {
  try {
    const buffer = fs.readFileSync(req.file.path);

    const pdfData = await pdfParse(buffer);

    fs.unlinkSync(req.file.path);

    const content = await geminiRequest(
      `Review this resume and suggest improvements:\n${pdfData.text}`
    );
    const userId = req.user?.uid || "demo-user";

    await sql`
      INSERT INTO creations (user_id, type, prompt, content)
      VALUES (${userId}, 'resume-review', 'resume', ${content})
    `;

    res.json({
      success: true,
      feedback: content,
    });
  } catch (err) {
    console.error("RESUME ERROR:", err);
    res.status(500).json({
      success: false,
      message: "Resume review failed",
    });
  }
};
