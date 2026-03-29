import { Router, type IRouter } from "express";
import healthRouter from "./health.js";
import authRouter from "./auth.js";
import chatsRouter from "./chats.js";
import messagesRouter from "./messages.js";
import uploadsRouter from "./uploads.js";
import paymentsRouter from "./payments.js";

const router: IRouter = Router();

router.use(healthRouter);
router.use("/auth", authRouter);
router.use("/chats", chatsRouter);
router.use("/chats/:chatId/messages", messagesRouter);
router.use("/uploads", uploadsRouter);
router.use("/payments", paymentsRouter);

export default router;
