import "server-only";

function need(name: string) {
  const v = process.env[name];
  if (!v) throw new Error(`Missing environment variable ${name}. See .env.example.`);
  return v;
}
export const env = {
  get supabaseUrl() { return need("SUPABASE_URL"); },
  get publishableKey() { return need("SUPABASE_PUBLISHABLE_KEY"); },
  get secretKey() { return need("SUPABASE_SECRET_KEY"); },
  /** Keys the visitor, claim and form-timing hashes. Rotating it resets abuse history. */
  get appSecret() { return need("APP_SECRET"); },
  get siteUrl() { return (process.env.SITE_URL ?? "http://localhost:3000").replace(/\/$/, ""); },
  get cacheSeconds() { return Number(process.env.DATA_CACHE_SECONDS ?? 30); },
};
