import type { Response } from "express";
import { queryDB } from "../database/db.ts";
import type { MutatedRequest } from "../types/auth.types.ts";
import { io } from "../websockets/board.socket.ts";

const COLOR_RE = /^#[0-9a-fA-F]{6}$/;
const MAX_NAME = 50;

const isBoardMember = async (userId: number, boardId: number) => {
    const res = await queryDB(
        "SELECT 1 FROM board_users WHERE user_id = $1 AND board_id = $2",
        [userId, boardId]
    );
    return !!res?.rows.length;
};

export const getBoardTags = async (boardId: number) => {
    const res = await queryDB(
        "SELECT id, board_id, name, color FROM tags WHERE board_id = $1 ORDER BY name",
        [boardId]
    );
    return res?.rows || [];
};

const broadcastTags = async (boardId: number) => {
    io.to(`board_${boardId}`).emit("tagsUpdated", await getBoardTags(boardId));
};

export const createTag = async (req: MutatedRequest, res: Response) => {
    try {
        const userId = req.user?.id;
        const boardId = Number(req.body.boardId);
        const name = String(req.body.name ?? "").trim();
        const color = String(req.body.color ?? "#6366f1");

        if (!userId) return res.status(401).json({ message: "Unauthorized" });
        if (!boardId || !name)
            return res
                .status(400)
                .json({ message: "boardId and name are required" });
        if (name.length > MAX_NAME)
            return res
                .status(400)
                .json({ message: `Tag name must be ${MAX_NAME} characters or less` });
        if (!COLOR_RE.test(color))
            return res.status(400).json({ message: "Invalid color" });
        if (!(await isBoardMember(userId, boardId)))
            return res.status(403).json({ message: "Not your board" });

        const existing = await queryDB(
            "SELECT 1 FROM tags WHERE board_id = $1 AND lower(name) = lower($2)",
            [boardId, name]
        );
        if (existing?.rows.length)
            return res.status(400).json({ message: "Tag already exists" });

        const result = await queryDB(
            "INSERT INTO tags (board_id, name, color) VALUES ($1, $2, $3) RETURNING id, board_id, name, color",
            [boardId, name, color]
        );

        await broadcastTags(boardId);
        res.status(201).json({ message: "Tag created", tag: result?.rows[0] });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Internal server error" });
    }
};

const loadTagForUser = async (userId: number, tagId: number) => {
    const tagRes = await queryDB(
        "SELECT id, board_id FROM tags WHERE id = $1",
        [tagId]
    );
    const tag = tagRes?.rows[0];
    if (!tag) return { status: 404 as const };
    if (!(await isBoardMember(userId, tag.board_id)))
        return { status: 403 as const };
    return { status: 200 as const, tag };
};

export const updateTag = async (req: MutatedRequest, res: Response) => {
    try {
        const userId = req.user?.id;
        const tagId = Number(req.params.id);
        if (!userId) return res.status(401).json({ message: "Unauthorized" });

        const found = await loadTagForUser(userId, tagId);
        if (found.status === 404)
            return res.status(404).json({ message: "Tag not found" });
        if (found.status === 403)
            return res.status(403).json({ message: "Not your board" });

        const updates: string[] = [];
        const values: any[] = [];
        if (req.body.name !== undefined) {
            const name = String(req.body.name).trim();
            if (!name || name.length > MAX_NAME)
                return res.status(400).json({ message: "Invalid tag name" });
            updates.push(`name = $${values.push(name)}`);
        }
        if (req.body.color !== undefined) {
            if (!COLOR_RE.test(String(req.body.color)))
                return res.status(400).json({ message: "Invalid color" });
            updates.push(`color = $${values.push(req.body.color)}`);
        }
        if (!updates.length)
            return res.status(400).json({ message: "Nothing to update" });

        values.push(tagId);
        await queryDB(
            `UPDATE tags SET ${updates.join(", ")} WHERE id = $${values.length}`,
            values
        );

        await broadcastTags(found.tag.board_id);
        res.status(200).json({ message: "Tag updated" });
    } catch (error: any) {
        if (error?.code === "23505")
            return res.status(400).json({ message: "Tag already exists" });
        console.error(error);
        res.status(500).json({ message: "Internal server error" });
    }
};

export const deleteTag = async (req: MutatedRequest, res: Response) => {
    try {
        const userId = req.user?.id;
        const tagId = Number(req.params.id);
        if (!userId) return res.status(401).json({ message: "Unauthorized" });

        const found = await loadTagForUser(userId, tagId);
        if (found.status === 404)
            return res.status(404).json({ message: "Tag not found" });
        if (found.status === 403)
            return res.status(403).json({ message: "Not your board" });

        await queryDB("DELETE FROM tags WHERE id = $1", [tagId]);

        await broadcastTags(found.tag.board_id);
        res.status(200).json({ message: "Tag deleted" });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Internal server error" });
    }
};
