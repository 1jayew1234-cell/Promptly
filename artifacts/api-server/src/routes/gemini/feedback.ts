import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, messages } from "@workspace/db";
import { SubmitGeminiMessageFeedbackBody } from "@workspace/api-zod";

const router: IRouter = Router();

router.post("/conversations/:id/feedback", async (req, res): Promise<void> => {
  const parsed = SubmitGeminiMessageFeedbackBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [updated] = await db
    .update(messages)
    .set({ feedback: parsed.data.feedback })
    .where(eq(messages.id, parsed.data.messageId))
    .returning();
  if (!updated) {
    res.status(404).json({ error: "Message not found" });
    return;
  }
  res.json(updated);
});

export default router;
