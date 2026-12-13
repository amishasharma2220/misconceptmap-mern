import { Router } from "express";
import protect from "../middleware/auth.js";
import validate from "../middleware/validate.js";
import asyncHandler from "../utils/asyncHandler.js";
import { registerBody, loginBody, updateMeBody } from "../validators/schemas.js";
import { register, login, getMe, updateMe } from "../controllers/authController.js";

const router = Router();

router.post("/register", validate({ body: registerBody }), asyncHandler(register));
router.post("/login", validate({ body: loginBody }), asyncHandler(login));
router.get("/me", protect, asyncHandler(getMe));
router.put("/me", protect, validate({ body: updateMeBody }), asyncHandler(updateMe));

export default router;
