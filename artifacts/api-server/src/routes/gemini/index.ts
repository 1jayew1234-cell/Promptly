import { Router, type IRouter } from "express";
import conversationsRouter from "./conversations";
import messagesRouter from "./messages";
import shareRouter from "./share";
import imageRouter from "./image";
import feedbackRouter from "./feedback";

const router: IRouter = Router();

router.use("/gemini", conversationsRouter);
router.use("/gemini", messagesRouter);
router.use("/gemini", shareRouter);
router.use("/gemini", imageRouter);
router.use("/gemini", feedbackRouter);

export default router;
