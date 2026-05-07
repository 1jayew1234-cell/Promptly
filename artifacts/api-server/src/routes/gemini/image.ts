import { Router, type IRouter } from "express";
import { GenerateGeminiImageBody } from "@workspace/api-zod";
import { generateImage } from "@workspace/integrations-gemini-ai";

const router: IRouter = Router();

router.post("/generate-image", async (req, res): Promise<void> => {
  const parsed = GenerateGeminiImageBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const { b64_json, mimeType } = await generateImage(parsed.data.prompt);
  res.json({ b64_json, mimeType });
});

export default router;
