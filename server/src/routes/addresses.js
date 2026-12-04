// ============================================================================
// OWNER: HABIBA — CLIENT: MAP & ADDRESSES ROUTES
// ============================================================================
import { Router } from "express";
import { requireAuth } from "../middleware/auth.js";
import {
  listAddresses,
  createAddress,
  updateAddress,
  deleteAddress,
} from "../controllers/addressesController.js";

const router = Router();
router.use(requireAuth);

router.get("/", listAddresses);
router.post("/", createAddress);
router.patch("/:id", updateAddress);
router.delete("/:id", deleteAddress);

export default router;
