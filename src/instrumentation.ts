import type { Instrumentation } from "next";
/** Unhandled server errors show up on the admin overview. Only the route and message are kept. */
export const onRequestError: Instrumentation.onRequestError = async (error, _request, context) => {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { logError } = await import("@/lib/server/supabase");
  await logError(`render:${context.routePath}`, error);
};
