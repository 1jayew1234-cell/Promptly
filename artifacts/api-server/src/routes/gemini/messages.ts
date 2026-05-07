import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, conversations, messages } from "@workspace/db";
import {
  SendGeminiMessageBody,
  SendGeminiMessageParams,
  ListGeminiMessagesParams,
} from "@workspace/api-zod";
import { ai } from "@workspace/integrations-gemini-ai";

const router: IRouter = Router();

router.get("/conversations/:id/messages", async (req, res): Promise<void> => {
  const params = ListGeminiMessagesParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const msgs = await db
    .select()
    .from(messages)
    .where(eq(messages.conversationId, params.data.id))
    .orderBy(messages.createdAt);
  res.json(msgs);
});

router.post("/conversations/:id/messages", async (req, res): Promise<void> => {
  const params = SendGeminiMessageParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const parsed = SendGeminiMessageBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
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

  const [userMessage] = await db
    .insert(messages)
    .values({
      conversationId: conv.id,
      role: "user",
      content: parsed.data.content,
      attachments: parsed.data.attachments ?? null,
    })
    .returning();

  const chatHistory = await db
    .select()
    .from(messages)
    .where(eq(messages.conversationId, conv.id))
    .orderBy(messages.createdAt);

  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.setHeader("X-Accel-Buffering", "no");

  res.write(`data: ${JSON.stringify({ userMessageId: userMessage.id })}\n\n`);

  try {
    const contents = chatHistory.map((m) => {
      const parts: Array<{ text?: string; inlineData?: { mimeType: string; data: string } }> = [];

      if (m.attachments) {
        try {
          const attachmentData = JSON.parse(m.attachments) as Array<{
            mimeType: string;
            data: string;
          }>;
          for (const att of attachmentData) {
            parts.push({
              inlineData: { mimeType: att.mimeType, data: att.data },
            });
          }
        } catch {
          // ignore parse errors
        }
      }

      if (m.content) {
        parts.push({ text: m.content });
      }

      return {
        role: m.role === "assistant" ? "model" : "user",
        parts,
      };
    });

    const stream = await ai.models.generateContentStream({
      model: "gemini-2.5-flash",
      contents,
      config: {
        maxOutputTokens: 8192,
        systemInstruction:
          "You are Promptly, a helpful and knowledgeable AI assistant. Be concise, accurate, and friendly.",
      },
    });

    let fullResponse = "";
    for await (const chunk of stream) {
      const text = chunk.text;
      if (text) {
        fullResponse += text;
        res.write(`data: ${JSON.stringify({ content: text })}\n\n`);
      }
    }

    const [assistantMessage] = await db
      .insert(messages)
      .values({
        conversationId: conv.id,
        role: "assistant",
        content: fullResponse,
      })
      .returning();

    await db
      .update(conversations)
      .set({ updatedAt: new Date() })
      .where(eq(conversations.id, conv.id));

    res.write(
      `data: ${JSON.stringify({ done: true, assistantMessageId: assistantMessage.id })}\n\n`
    );
  } catch (err) {
    res.write(
      `data: ${JSON.stringify({ error: err instanceof Error ? err.message : "Unknown error" })}\n\n`
    );
  } finally {
    res.end();
  }
});

export default router;
