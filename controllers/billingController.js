import sql from "../configs/db.js";

export const upgradeToPremium = async (req, res) => {
  try {
    const userId = req.user.uid;

    await sql`
      UPDATE users
      SET plan = 'premium',
          free_usage = 0
      WHERE user_id = ${userId}
    `;

    res.json({
      success: true,
      message: "Upgraded to premium successfully",
      plan: "premium",
    });
  } catch (error) {
    console.error("Upgrade error:", error.message);
    res.status(500).json({
      success: false,
      message: "Upgrade failed",
    });
  }
};
