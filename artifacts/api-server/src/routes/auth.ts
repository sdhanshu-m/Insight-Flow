import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { z } from "zod";
import { db } from "@workspace/db";
import { usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { env } from "../lib/env.js";
import { requireAuth, type AuthenticatedRequest } from "../middlewares/auth.js";
import { authRateLimit } from "../middlewares/rateLimit.js";

const router = Router();

const RegisterSchema = z.object({
  name: z.string().min(1, "Name is required").max(100, "Name is too long"),
  email: z.string().email("Invalid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

const LoginSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

function signToken(userId: string): string {
  return jwt.sign({ userId }, env.JWT_SECRET, { expiresIn: "7d" });
}

function formatUser(user: typeof usersTable.$inferSelect) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    isPremium: user.isPremium,
    createdAt: user.createdAt,
  };
}

router.post("/register", authRateLimit, async (req, res) => {
  try {
    const parsed = RegisterSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ success: false, error: parsed.error.errors[0]?.message ?? "Invalid input" });
      return;
    }

    const { name, email, password } = parsed.data;

    const existing = await db.select().from(usersTable).where(eq(usersTable.email, email)).limit(1);
    if (existing.length > 0) {
      res.status(400).json({ success: false, error: "Email already registered" });
      return;
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const [user] = await db
      .insert(usersTable)
      .values({ name, email, passwordHash })
      .returning();

    if (!user) {
      res.status(500).json({ success: false, error: "Failed to create user" });
      return;
    }

    const token = signToken(user.id);
    res.json({ success: true, data: { token, user: formatUser(user) } });
  } catch (err) {
    req.log.error({ err }, "Registration failed");
    res.status(500).json({ success: false, error: "Internal server error" });
  }
});

router.post("/login", authRateLimit, async (req, res) => {
  try {
    const parsed = LoginSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ success: false, error: parsed.error.errors[0]?.message ?? "Invalid input" });
      return;
    }

    const { email, password } = parsed.data;

    const [user] = await db.select().from(usersTable).where(eq(usersTable.email, email)).limit(1);
    if (!user) {
      res.status(401).json({ success: false, error: "Invalid credentials" });
      return;
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      res.status(401).json({ success: false, error: "Invalid credentials" });
      return;
    }

    const token = signToken(user.id);
    res.json({ success: true, data: { token, user: formatUser(user) } });
  } catch (err) {
    req.log.error({ err }, "Login failed");
    res.status(500).json({ success: false, error: "Internal server error" });
  }
});

router.get("/me", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const [user] = await db.select().from(usersTable).where(eq(usersTable.id, req.userId!)).limit(1);
    if (!user) {
      res.status(401).json({ success: false, error: "User not found" });
      return;
    }

    res.json({ success: true, data: formatUser(user) });
  } catch (err) {
    req.log.error({ err }, "Get me failed");
    res.status(500).json({ success: false, error: "Internal server error" });
  }
});

export default router;
