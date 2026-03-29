import { Router } from "express";
import { z } from "zod";
import { db } from "@workspace/db";
import { chatsTable, messagesTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { requireAuth, type AuthenticatedRequest } from "../middlewares/auth.js";

const router = Router();

router.get("/", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const chats = await db
      .select()
      .from(chatsTable)
      .where(eq(chatsTable.userId, req.userId!))
      .orderBy(chatsTable.createdAt);

    res.json({ success: true, data: chats });
  } catch (err) {
    req.log.error({ err }, "Get chats failed");
    res.status(500).json({ success: false, error: "Internal server error" });
  }
});

router.post("/", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const schema = z.object({ title: z.string().optional() });
    const parsed = schema.safeParse(req.body);
    const title = parsed.success ? parsed.data.title : undefined;

    const [chat] = await db
      .insert(chatsTable)
      .values({ userId: req.userId!, title: title ?? "New Chat" })
      .returning();

    res.json({ success: true, data: chat });
  } catch (err) {
    req.log.error({ err }, "Create chat failed");
    res.status(500).json({ success: false, error: "Internal server error" });
  }
});

router.delete("/:chatId", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const { chatId } = req.params;

    const [chat] = await db
      .select()
      .from(chatsTable)
      .where(and(eq(chatsTable.id, chatId), eq(chatsTable.userId, req.userId!)))
      .limit(1);

    if (!chat) {
      res.status(404).json({ success: false, error: "Chat not found" });
      return;
    }

    await db.delete(messagesTable).where(eq(messagesTable.chatId, chatId));
    await db.delete(chatsTable).where(eq(chatsTable.id, chatId));

    res.json({ success: true, message: "Chat deleted" });
  } catch (err) {
    req.log.error({ err }, "Delete chat failed");
    res.status(500).json({ success: false, error: "Internal server error" });
  }
});

export default router;
