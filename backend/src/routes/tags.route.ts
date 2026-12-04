import { Router } from "express";
import { authMiddleware } from "../middleware/auth.middleware.ts";
import { createTag, updateTag, deleteTag } from "../controllers/tags.controller.ts";

const router = Router();

router.post("/create", authMiddleware, createTag);
router.put("/update/:id", authMiddleware, updateTag);
router.delete("/delete/:id", authMiddleware, deleteTag);

export default router;
