import express from "express";
import { auth } from "../middlewares/auth.js";
import { upgradeToPremium } from "../controllers/billingController.js";

const router = express.Router();

// Called AFTER successful payment
router.post("/upgrade", auth, upgradeToPremium);

export default router;
