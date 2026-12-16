import { Router } from "express";
import { getDailySummary, saveMealEntry} from "../controllers/meals.controller.js";

const router = Router();

router.get("/summary", getDailySummary);
router.post("/meals", saveMealEntry);

export default router;