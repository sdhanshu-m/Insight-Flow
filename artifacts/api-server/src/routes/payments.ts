import { Router } from "express";
import Razorpay from "razorpay";
import crypto from "crypto";
import { z } from "zod";
import { db } from "@workspace/db";
import { paymentsTable, usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { requireAuth, type AuthenticatedRequest } from "../middlewares/auth.js";
import { env } from "../lib/env.js";

const router = Router();

const PREMIUM_AMOUNT_PAISE = 49900;

function getRazorpay(): Razorpay | null {
  if (!env.RAZORPAY_KEY_ID || !env.RAZORPAY_KEY_SECRET) {
    return null;
  }
  return new Razorpay({
    key_id: env.RAZORPAY_KEY_ID,
    key_secret: env.RAZORPAY_KEY_SECRET,
  });
}

router.post("/order", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const [user] = await db
      .select()
      .from(usersTable)
      .where(eq(usersTable.id, req.userId!))
      .limit(1);

    if (!user) {
      res.status(401).json({ success: false, error: "User not found" });
      return;
    }

    if (user.isPremium) {
      res.status(400).json({ success: false, error: "Already a premium member" });
      return;
    }

    const razorpay = getRazorpay();
    if (!razorpay) {
      res.status(503).json({
        success: false,
        error: "Payment service not configured. Please add RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET.",
      });
      return;
    }

    const order = await razorpay.orders.create({
      amount: PREMIUM_AMOUNT_PAISE,
      currency: "INR",
      receipt: `upgrade_${req.userId}_${Date.now()}`,
    });

    res.json({
      success: true,
      data: {
        orderId: order.id,
        amount: PREMIUM_AMOUNT_PAISE,
        currency: "INR",
        keyId: env.RAZORPAY_KEY_ID,
      },
    });
  } catch (err) {
    req.log.error({ err }, "Create order failed");
    res.status(500).json({ success: false, error: "Failed to create payment order" });
  }
});

router.post("/verify", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const schema = z.object({
      razorpayOrderId: z.string().min(1),
      razorpayPaymentId: z.string().min(1),
      razorpaySignature: z.string().min(1),
    });

    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ success: false, error: "Invalid payment data" });
      return;
    }

    const { razorpayOrderId, razorpayPaymentId, razorpaySignature } = parsed.data;

    if (!env.RAZORPAY_KEY_SECRET) {
      res.status(503).json({ success: false, error: "Payment service not configured" });
      return;
    }

    const expectedSignature = crypto
      .createHmac("sha256", env.RAZORPAY_KEY_SECRET)
      .update(`${razorpayOrderId}|${razorpayPaymentId}`)
      .digest("hex");

    if (expectedSignature !== razorpaySignature) {
      res.status(400).json({ success: false, error: "Payment verification failed: invalid signature" });
      return;
    }

    const existing = await db
      .select()
      .from(paymentsTable)
      .where(eq(paymentsTable.razorpayPaymentId, razorpayPaymentId))
      .limit(1);

    if (existing.length > 0) {
      res.status(400).json({ success: false, error: "Payment already processed" });
      return;
    }

    await db.insert(paymentsTable).values({
      userId: req.userId!,
      razorpayPaymentId,
      status: "success",
    });

    await db.update(usersTable).set({ isPremium: true }).where(eq(usersTable.id, req.userId!));

    res.json({ success: true, message: "Payment verified. Welcome to Premium!" });
  } catch (err) {
    req.log.error({ err }, "Verify payment failed");
    res.status(500).json({ success: false, error: "Internal server error" });
  }
});

export default router;
