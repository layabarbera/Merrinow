import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

export async function proxy(request: NextRequest) {
  const dev = process.env.NODE_ENV === "development";
  const nonce = btoa(crypto.randomUUID());
  const supabase = process.env.SUPABASE_URL ?? "";
  // Cashfree's payment window is a frame of its own. On this computer, tests may use a stand-in.
  const pay = "https://*.cashfree.com" + (/^http:\/\/127\.0\.0\.1:\d+\//.test(process.env.CASHFREE_LOCAL ?? "") ? ` ${new URL(process.env.CASHFREE_LOCAL!).origin}` : "");
  const csp = [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${dev ? " 'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline'",
    `img-src 'self' blob: data: ${supabase} ${pay}`,
    "font-src 'self'",
    `frame-src ${pay} https://buymeacoffee.com https://www.buymeacoffee.com`,
    `connect-src 'self' blob: data: ${pay}${dev ? " ws:" : ""}`,
    "worker-src 'self' blob:",
    "object-src 'none'", "base-uri 'self'", `form-action 'self' https://*.cashfree.com`, "frame-ancestors 'none'",
  ].join("; ");

  const pending: { name: string; value: string; options: Record<string, unknown> }[] = [];
  const secure = !dev && !process.env.ALLOW_HTTP_COOKIES;

  if (!request.cookies.has("wid")) {
    const id = crypto.randomUUID();
    request.cookies.set("wid", id);
    pending.push({ name: "wid", value: id, options: { httpOnly: true, sameSite: "lax", secure, path: "/", maxAge: 31536000 } });
  }
  // Refresh an expiring session here, because Server Components cannot write cookies.
  if (supabase && request.cookies.getAll().some((c) => c.name.startsWith("sb-"))) {
    const client = createServerClient(supabase, process.env.SUPABASE_PUBLISHABLE_KEY!, {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (list) => list.forEach(({ name, value, options }) => {
          request.cookies.set(name, value);
          pending.push({ name, value, options: { ...options, httpOnly: true, sameSite: "lax", secure, path: "/" } });
        }),
      },
    });
    try { await client.auth.getSession(); } catch { /* treated as signed out downstream */ }
  }

  const headers = new Headers(request.headers);
  headers.set("content-security-policy", csp);
  headers.set("x-nonce", nonce);
  const response = NextResponse.next({ request: { headers } });
  response.headers.set("Content-Security-Policy", csp);
  for (const c of pending) response.cookies.set(c.name, c.value, c.options);
  return response;
}

export const config = { matcher: [{ source: "/((?!_next/static|_next/image|favicon.ico|manifest.webmanifest|gifts/|.*\\.(?:webp|png|svg|woff2)$).*)" }] };
