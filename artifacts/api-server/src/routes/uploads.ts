import { Router } from "express";
import multer from "multer";
import { db } from "@workspace/db";
import { uploadsTable, usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { requireAuth, type AuthenticatedRequest } from "../middlewares/auth.js";
import { uploadRateLimit } from "../middlewares/rateLimit.js";
import { extractTextFromBuffer, cleanExtractedText, analyzeFinancialContent } from "../lib/ai.js";
import { env } from "../lib/env.js";

const router = Router();

const ALLOWED_TYPES = ["application/pdf", "image/jpeg", "image/png"];
const MAX_SIZE_BYTES = 5 * 1024 * 1024;

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_SIZE_BYTES },
  fileFilter: (_req, file, cb) => {
    if (ALLOWED_TYPES.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error("Invalid file type. Only PDF, JPEG, and PNG are allowed."));
    }
  },
});

router.post(
  "/",
  uploadRateLimit,
  requireAuth,
  (req: AuthenticatedRequest, res, next) => {
    upload.single("file")(req, res, (err) => {
      if (err instanceof multer.MulterError) {
        if (err.code === "LIMIT_FILE_SIZE") {
          res.status(400).json({ success: false, error: "File too large. Maximum size is 5MB." });
          return;
        }
        res.status(400).json({ success: false, error: err.message });
        return;
      }
      if (err) {
        res.status(400).json({ success: false, error: (err as Error).message });
        return;
      }
      next();
    });
  },
  async (req: AuthenticatedRequest, res) => {
    try {
      if (!req.file) {
        res.status(400).json({ success: false, error: "No file uploaded" });
        return;
      }

      const [user] = await db
        .select()
        .from(usersTable)
        .where(eq(usersTable.id, req.userId!))
        .limit(1);

      if (!user) {
        res.status(401).json({ success: false, error: "User not found" });
        return;
      }

      if (!user.isPremium) {
        res.status(403).json({ success: false, error: "Premium subscription required for file uploads" });
        return;
      }

      const { buffer, mimetype } = req.file;

      let extractedText: string | null = null;
      let analysis = null;

      if (!env.GROQ_API_KEY) {
        extractedText = "OCR not available — GROQ_API_KEY not configured.";
      } else {
        try {
          const rawText = await extractTextFromBuffer(buffer, mimetype);
          extractedText = cleanExtractedText(rawText);

          if (extractedText && extractedText.length > 20) {
            analysis = await analyzeFinancialContent(extractedText);
          }
        } catch (aiErr) {
          req.log.warn({ err: aiErr }, "OCR/AI processing failed, continuing with null");
          extractedText = "Text extraction failed. The file may be corrupted or unreadable.";
        }
      }

      const [uploadRecord] = await db
        .insert(uploadsTable)
        .values({
          userId: req.userId!,
          extractedText,
        })
        .returning();

      res.json({
        success: true,
        data: {
          id: uploadRecord.id,
          extractedText,
          analysis,
        },
      });
    } catch (err) {
      req.log.error({ err }, "Upload processing failed");
      res.status(500).json({ success: false, error: "Internal server error" });
    }
  }
);

export default router;
