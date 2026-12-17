import { existsSync } from "node:fs";

if (existsSync(".env")) process.loadEnvFile(".env");

export function stagingUrl(): string {
  const url = process.env.STAGING_URL;
  if (!url) throw new Error("STAGING_URL is not set. Copy .env.example to .env and fill it in.");
  return url;
}

export const AUTH_STATE = ".auth/staging.json";
