import express from "express";
import { protect, authorize } from "../middleware/authMiddleware.js";
import { getDashboard } from "../controllers/dashboardcontroller.js";

const router = express.Router();

// GET /api/admin/ping  (admins only)
router.get("/ping", protect, authorize("admin"), (req, res) => {
  res.status(200).json({
    message: `Welcome, admin ${req.user.name}. The server confirms your role.`,
  });
});

// GET /api/admin/dashboard  (admins only)
router.get("/dashboard", protect, authorize("admin"), getDashboard);

export default router;