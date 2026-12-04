import express from "express";
import {
    createTaskComment,
    updateTaskComment,
    deleteTaskComment,
    uploadCommentImage,
} from "../controllers/task.comments.controller.ts";
import { authMiddleware } from "../middleware/auth.middleware.ts";
import { upload } from "../middleware/upload.middleware.ts";

const router = express.Router();

router.post("/create", authMiddleware, createTaskComment);
router.post(
    "/upload-image",
    authMiddleware,
    (req, res, next) =>
        upload.single("image")(req, res, (err: any) =>
            err
                ? res.status(400).json({
                      message:
                          err.code === "LIMIT_FILE_SIZE"
                              ? "Image must be 5 MB or smaller"
                              : err.message || "Upload failed",
                  })
                : next()
        ),
    uploadCommentImage
);
router.put("/update/:commentId", authMiddleware, updateTaskComment);
router.delete("/delete/:commentId", authMiddleware, deleteTaskComment);

export default router;
