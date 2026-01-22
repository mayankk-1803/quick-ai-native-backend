import sql from "../configs/db.js";

/**
 * GET: Logged-in user info (frontend plan logic)
 */
export const getMe = async (req, res) => {
  try {
    res.json({
      success: true,
      user: {
        uid: req.user.uid,
        email: req.user.email,
        name: req.user.name,
        plan: req.user.plan,
        free_usage: req.user.free_usage,
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

/**
 * GET: Logged-in user's creations
 */
export const getUserCreations = async (req, res) => {
  try {
    const creations = await sql`
      SELECT *
      FROM creations
      WHERE user_id = ${req.user.uid}
      ORDER BY created_at DESC
    `;

    res.json({ success: true, creations });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

/**
 * GET: Community (published creations)
 * PUBLIC
 */
export const getPublishedCreations = async (req, res) => {
  try {
    const creations = await sql`
      SELECT *
      FROM creations
      WHERE publish = TRUE
      ORDER BY created_at DESC
    `;

    res.json({ success: true, creations });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

/**
 * POST: Like / Unlike a creation
 */
export const toggleLikeCreations = async (req, res) => {
  try {
    const { id } = req.body;
    const userId = String(req.user.uid);

    const [creation] = await sql`
      SELECT likes FROM creations WHERE id = ${id}
    `;

    if (!creation) {
      return res.status(404).json({
        success: false,
        message: "Creation not found",
      });
    }

    const likes = creation.likes || [];

    const updatedLikes = likes.includes(userId)
      ? likes.filter((u) => u !== userId)
      : [...likes, userId];

    await sql`
      UPDATE creations
      SET likes = ${updatedLikes}::text[]
      WHERE id = ${id}
    `;

    res.json({
      success: true,
      message: likes.includes(userId)
        ? "Creation unliked"
        : "Creation liked",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

/**
 * POST: Publish / Unpublish creation (OWNER ONLY)
 */
export const togglePublishCreation = async (req, res) => {
  try {
    const { id } = req.body;
    const userId = req.user.uid;

    const [creation] = await sql`
      SELECT publish
      FROM creations
      WHERE id = ${id} AND user_id = ${userId}
    `;

    if (!creation) {
      return res.status(404).json({
        success: false,
        message: "Creation not found or unauthorized",
      });
    }

    const newPublishState = !creation.publish;

    await sql`
      UPDATE creations
      SET publish = ${newPublishState}
      WHERE id = ${id}
    `;

    res.json({
      success: true,
      publish: newPublishState,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

/**
 * POST: Upgrade user to premium
 * (Payment webhook will call this in future)
 */
export const upgradeToPremium = async (req, res) => {
  try {
    await sql`
      UPDATE users
      SET plan = 'premium', free_usage = 0
      WHERE user_id = ${req.user.uid}
    `;

    res.json({
      success: true,
      message: "Upgraded to premium successfully",
      plan: "premium",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Upgrade failed",
    });
  }
};
