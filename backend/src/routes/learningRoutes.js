import { Router } from "express";
import protect from "../middleware/auth.js";
import validate from "../middleware/validate.js";
import asyncHandler from "../utils/asyncHandler.js";
import { subjectParam, nextQuery, answerBody } from "../validators/schemas.js";
import {
  listSubjects,
  subjectConcepts,
  nextQuestion,
  submitAnswer,
  myMisconceptions,
  dashboard,
} from "../controllers/learningController.js";

// protect is added per route (not router.use) because this router is mounted
// at "/api", and a router level guard would turn every unknown /api URL into 401.
const router = Router();

router.get("/subjects", protect, asyncHandler(listSubjects));
router.get("/subjects/:code/concepts", protect, validate({ params: subjectParam }), asyncHandler(subjectConcepts));
router.get("/practice/next", protect, validate({ query: nextQuery }), asyncHandler(nextQuestion));
router.post("/practice/answer", protect, validate({ body: answerBody }), asyncHandler(submitAnswer));
router.get("/misconceptions", protect, asyncHandler(myMisconceptions));
router.get("/dashboard", protect, asyncHandler(dashboard));

export default router;
