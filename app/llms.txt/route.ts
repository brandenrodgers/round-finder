import { buildLlmsTxt } from "@/lib/llms";

// Built once with the site: it only changes when the course list does.
export const dynamic = "force-static";

/** GET /llms.txt: the site described for AI tools. See `lib/llms.ts`. */
export function GET() {
  return new Response(buildLlmsTxt(), {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
