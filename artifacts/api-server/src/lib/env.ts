function requireEnv(key: string): string {
  const value = process.env[key];
  if (!value) {
    throw new Error(`Missing environment variable: ${key}`);
  }
  return value;
}

export const env = {
  DATABASE_URL: requireEnv("DATABASE_URL"),
  JWT_SECRET: process.env["JWT_SECRET"] ?? "dev-jwt-secret-change-in-production",
  GROQ_API_KEY: process.env["GROQ_API_KEY"] ?? "",
  GROQ_MODEL: process.env["GROQ_MODEL"] ?? "llama3-8b-8192",
  RAZORPAY_KEY_ID: process.env["RAZORPAY_KEY_ID"] ?? "",
  RAZORPAY_KEY_SECRET: process.env["RAZORPAY_KEY_SECRET"] ?? "",
  NODE_ENV: process.env["NODE_ENV"] ?? "development",
  PORT: process.env["PORT"] ?? "5000",
};
