import { Router } from "express";
import { z } from "zod";
import { db } from "@workspace/db";
import { chatsTable, messagesTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { requireAuth, type AuthenticatedRequest } from "../middlewares/auth.js";
import { analyzeFinancialContent } from "../lib/ai.js";
import { env } from "../lib/env.js";

const router = Router({ mergeParams: true });

router.get("/", requireAuth, async (req: AuthenticatedRequest, res) => {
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

    const messages = await db
      .select()
      .from(messagesTable)
      .where(eq(messagesTable.chatId, chatId))
      .orderBy(messagesTable.createdAt);

    res.json({ success: true, data: messages });
  } catch (err) {
    req.log.error({ err }, "Get messages failed");
    res.status(500).json({ success: false, error: "Internal server error" });
  }
});

router.post("/", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const { chatId } = req.params;

    const schema = z.object({ content: z.string().min(1, "Message cannot be empty").max(10000) });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ success: false, error: parsed.error.errors[0]?.message ?? "Invalid input" });
      return;
    }

    const [chat] = await db
      .select()
      .from(chatsTable)
      .where(and(eq(chatsTable.id, chatId), eq(chatsTable.userId, req.userId!)))
      .limit(1);

    if (!chat) {
      res.status(404).json({ success: false, error: "Chat not found" });
      return;
    }

    const [userMessage] = await db
      .insert(messagesTable)
      .values({ chatId, role: "user", content: parsed.data.content })
      .returning();

    if (chat.title === "New Chat") {
      const shortTitle = parsed.data.content.slice(0, 50);
      await db.update(chatsTable).set({ title: shortTitle }).where(eq(chatsTable.id, chatId));
    }

    let analysis = null;
    let assistantContent = "";

    if (!env.GROQ_API_KEY) {
      assistantContent = "AI analysis is not available. Please configure GROQ_API_KEY to enable AI features.";
    } else {
      const existingMessages = await db
        .select()
        .from(messagesTable)
        .where(eq(messagesTable.chatId, chatId))
        .orderBy(messagesTable.createdAt);

      const contextText = existingMessages
        .slice(-10)
        .map((m) => `${m.role}: ${m.content}`)
        .join("\n");

      analysis = await analyzeFinancialContent(contextText);

      if (analysis) {
        assistantContent = `**Analysis Complete**\n\n${analysis.summary}\n\n**Key Insights:**\n${analysis.insights.map((i) => `• ${i}`).join("\n")}`;
      } else {
        assistantContent = "I encountered an issue analyzing your financial data. Please try again.";
      }
    }

    const [assistantMessage] = await db
      .insert(messagesTable)
      .values({ chatId, role: "assistant", content: assistantContent })
      .returning();

    res.json({
      success: true,
      data: {
        userMessage,
        assistantMessage,
        analysis,
      },
    });
  } catch (err) {
    req.log.error({ err }, "Send message failed");
    res.status(500).json({ success: false, error: "Internal server error" });
  }
});

export default router;
