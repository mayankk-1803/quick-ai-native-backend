import admin from "../configs/firebaseAdmin.js";
import sql from "../configs/db.js";

export const auth = async (req, res, next) => {
  console.log("AUTH HEADER:", req.headers.authorization);

  try {
    // 1️⃣ Read Authorization header
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        success: false,
        message: "Authorization token missing",
      });
    }

    const token = authHeader.split(" ")[1];

    // 2️⃣ Verify Firebase ID token
    const decodedToken = await admin.auth().verifyIdToken(token);

    const uid = decodedToken.uid;

    // 3️⃣ Ensure user exists in DB
    const [user] = await sql`
      SELECT user_id, plan, free_usage
      FROM users
      WHERE user_id = ${uid}
    `;

    if (!user) {
      await sql`
        INSERT INTO users (user_id, plan, free_usage)
        VALUES (${uid}, 'free', 0)
      `;
    }

    // 4️⃣ Attach user to request
    req.user = {
      uid,
      email: decodedToken.email || null,
      name: decodedToken.name || null,
      plan: user?.plan || "free",
      free_usage: user?.free_usage || 0,
    };

    next();
  } catch (error) {
    // 🔥 MOST IMPORTANT LINE
    console.error("❌ FULL TOKEN VERIFY ERROR:", error);

    return res.status(401).json({
      success: false,
      message: "Invalid or expired token",
    });
  }
};
