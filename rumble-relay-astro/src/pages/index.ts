import type { APIRoute } from "astro";
import { env } from "cloudflare:workers";
import { getVideoData, ID_RE } from "../lib/rumble";
import { checkApi } from "../lib/guard";

export const prerender = false;

function json(obj: unknown, status = 200, headers: Record<string, string> = {}) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", Vary: "Origin", ...headers },
  });
}

function cors(origin?: string): Record<string, string> {
  return origin
    ? { "Access-Control-Allow-Origin": origin, "Access-Control-Allow-Methods": "GET, OPTIONS" }
    : {};
}

export const OPTIONS: APIRoute = ({ request, url }) => {
  const v = checkApi(request, env as any, url.hostname);
  if (!v.ok) return new Response(null, { status: 403 });
  return new Response(null, {
    status: 204,
    headers: { ...cors(v.origin), "Access-Control-Allow-Headers": "*" },
  });
};

export const GET: APIRoute = async ({ request, url, locals }) => {
  const id = url.searchParams.get("data-id");
  if (id === null) return json({ ok: false, error: "Not found" }, 404);

  const verdict = checkApi(request, env as any, url.hostname);
  if (!verdict.ok) return json({ ok: false, error: "Forbidden domain" }, 403);
  const corsHeaders = cors(verdict.origin);

  if (!ID_RE.test(id)) return json({ ok: false, error: "Invalid id" }, 400, corsHeaders);

  const ttl = parseInt((env as any).CACHE_TTL ?? "60", 10);
  const cache = (caches as any).default as Cache;
  const cacheKey = new Request("https://cache.local/rumble/" + id);

  const hit = await cache.match(cacheKey);
  if (hit) {
    return json(await hit.json(), 200, {
      ...corsHeaders,
      "X-Cache": "HIT",
      "Cache-Control": `private, max-age=${ttl}`,
    });
  }

  try {
    const data = await getVideoData(id);
    const body = { ok: true, data };

    const toCache = new Response(JSON.stringify(body), {
      headers: { "Content-Type": "application/json", "Cache-Control": `public, max-age=${ttl}` },
    });
    (locals as any).cfContext?.waitUntil(cache.put(cacheKey, toCache));

    return json(body, 200, {
      ...corsHeaders,
      "X-Cache": "MISS",
      "Cache-Control": `private, max-age=${ttl}`,
    });
  } catch (err: any) {
    return json({ ok: false, error: String(err?.message || err) }, 502, corsHeaders);
  }
};
