import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, conversations, messages } from "@workspace/db";
import { ShareGeminiConversationParams, GetSharedConversationParams } from "@workspace/api-zod";
import crypto from "crypto";

const router: IRouter = Router();

router.post("/conversations/:id/share", async (req, res): Promise<void> => {
  const params = ShareGeminiConversationParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [conv] = await db
    .select()
    .from(conversations)
    .where(eq(conversations.id, params.data.id));
  if (!conv) {
    res.status(404).json({ error: "Conversation not found" });
    return;
  }

  const token = conv.shareToken ?? crypto.randomBytes(16).toString("hex");

  if (!conv.shareToken) {
    await db
      .update(conversations)
      .set({ shareToken: token })
      .where(eq(conversations.id, conv.id));
  }

  const host = req.headers.host ?? "localhost";
  const protocol = req.headers["x-forwarded-proto"] ?? "https";
  const shareUrl = `${String(protocol)}://${host}/shared/${token}`;

  res.json({ shareToken: token, shareUrl });
});

router.get("/shared/:token", async (req, res): Promise<void> => {
  const params = GetSharedConversationParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [conv] = await db
    .select()
    .from(conversations)
    .where(eq(conversations.shareToken, params.data.token));
  if (!conv) {
    res.status(404).json({ error: "Shared conversation not found" });
    return;
  }
  const msgs = await db
    .select()
    .from(messages)
    .where(eq(messages.conversationId, conv.id))
    .orderBy(messages.createdAt);
  res.json({ ...conv, messages: msgs });
});

export default router;
