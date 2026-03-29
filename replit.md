# FinanceAI — Full-Stack SaaS

## Overview

AI-powered financial document analysis SaaS. Users upload receipts/PDFs, chat with an AI assistant that analyzes their spending, and can upgrade to Premium via Razorpay payments.

## Stack

- **Monorepo**: pnpm workspaces
- **Node.js**: v24
- **Package manager**: pnpm
- **TypeScript**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM (Replit built-in)
- **Validation**: Zod
- **API codegen**: Orval (OpenAPI → React Query hooks + Zod schemas)
- **Build**: esbuild (ESM bundle)
- **Frontend**: React 19 + Vite + Tailwind CSS v4 + Framer Motion
- **AI**: Groq API (llama3-8b-8192 + vision for OCR)
- **Auth**: JWT (jsonwebtoken + bcryptjs)
- **Payments**: Razorpay (test mode)

## Structure

```text
├── artifacts/
│   ├── api-server/         # Express API server
│   │   ├── src/lib/        # env.ts, ai.ts, logger.ts
│   │   ├── src/middlewares/ # auth.ts, rateLimit.ts
│   │   └── src/routes/     # auth, chats, messages, uploads, payments
│   └── web-app/            # React Vite frontend (served at /)
├── lib/
│   ├── api-spec/           # OpenAPI spec + Orval codegen config
│   ├── api-client-react/   # Generated React Query hooks
│   ├── api-zod/            # Generated Zod schemas
│   └── db/src/schema/      # Drizzle tables: users, chats, messages, uploads, payments
└── scripts/
```

## Database Schema

- **users** — id, email, passwordHash, isPremium, createdAt
- **chats** — id, userId, title, createdAt
- **messages** — id, chatId, role (user|assistant), content, createdAt
- **uploads** — id, userId, fileUrl, extractedText, createdAt
- **payments** — id, userId, razorpayPaymentId, status, createdAt

## API Endpoints

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | /api/healthz | No | Health check |
| POST | /api/auth/register | No | Register user |
| POST | /api/auth/login | No | Login |
| GET | /api/auth/me | JWT | Current user |
| GET | /api/chats | JWT | List chats |
| POST | /api/chats | JWT | Create chat |
| DELETE | /api/chats/:id | JWT | Delete chat |
| GET | /api/chats/:id/messages | JWT | Get messages |
| POST | /api/chats/:id/messages | JWT | Send message + AI response |
| POST | /api/uploads | JWT + Premium | Upload file (OCR + AI) |
| POST | /api/payments/order | JWT | Create Razorpay order |
| POST | /api/payments/verify | JWT | Verify payment |

## AI Response Schema (strict)

```json
{
  "summary": "string",
  "categories": [{ "name": "string", "amount": number }],
  "total_spent": number,
  "insights": ["string"],
  "confidence": number
}
```

AI calls Groq with retry up to 3 times. Validated with Zod before returning to client.

## Environment Variables

### Backend (artifacts/api-server/.env.example)
```
DATABASE_URL=your_neon_database_url
JWT_SECRET=your_jwt_secret
GROQ_API_KEY=your_groq_api_key
GROQ_MODEL=llama3-8b-8192
RAZORPAY_KEY_ID=your_key
RAZORPAY_KEY_SECRET=your_secret
```

### Frontend (artifacts/web-app/.env.example)
```
VITE_API_BASE_URL=http://localhost:5000
VITE_RAZORPAY_KEY=your_key
```

## Key Features

- JWT auth with localStorage token; axios interceptor for auto-attach + auto-logout on 401
- `/api/auth/me` called on app load for session restore
- Chat sessions with per-message AI analysis stored in DB
- File upload: multer memoryStorage, 5MB limit, PDF/JPEG/PNG only
- OCR via Groq vision model; PDF text extraction fallback
- Razorpay order creation + HMAC signature verification
- Premium check before file uploads (403 if not premium)
- Idempotent payment: duplicate razorpayPaymentId rejected
- Rate limiting: 100 req/15min general, 20 auth req/15min, 20 uploads/hour
- Streaming UX: typing indicator + typewriter effect for AI responses
- Skeleton loading, toast notifications, drag-and-drop upload
- Premium lock blur overlay for non-premium users

## Commands

```bash
# Run full dev stack
pnpm --filter @workspace/api-server run dev
pnpm --filter @workspace/web-app run dev

# Push DB schema
pnpm --filter @workspace/db run push

# Regenerate API client from OpenAPI spec
pnpm --filter @workspace/api-spec run codegen

# Build API server
pnpm --filter @workspace/api-server run build
```
