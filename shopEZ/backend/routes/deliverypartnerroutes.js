import express from "express";
import {
  getPartners,
  createPartner,
  updatePartner,
  deletePartner,
} from "../controllers/deliveryPartnerController.js";
import { protect, authorize } from "../middleware/authMiddleware.js";

const router = express.Router();

// Everything here is for admins only
router.use(protect, authorize("admin"));

router.get("/", getPartners);
router.post("/", createPartner);
router.put("/:id", updatePartner);
router.delete("/:id", deletePartner);

export default router;