/**
 * Chặn nhúng / gọi API từ domain không được phép.
 *  - Trang /play: kiểm tra Sec-Fetch-Dest + Referer, kèm CSP frame-ancestors (trình duyệt tự chặn).
 *  - API /?data-id: kiểm tra Origin (CORS) / Sec-Fetch-Site / Referer.
 * Lưu ý: đây là chặn ở mức trình duyệt. Client không phải trình duyệt (curl...) có thể giả header.
 */

export interface GuardEnv {
  ALLOWED_DOMAINS?: string;
  ALLOW_DIRECT?: string;
  CACHE_TTL?: string;
}

export function allowedList(env: GuardEnv): string[] {
  return (env.ALLOWED_DOMAINS || "")
    .split(",")
    .map((s) =>
      s
        .trim()
        .toLowerCase()
        .replace(/^https?:\/\//, "")
        .replace(/^\*\./, "")
        .replace(/\/.*$/, "")
    )
    .filter(Boolean);
}

export function hostAllowed(host: string, list: string[], selfHost = ""): boolean {
  host = host.toLowerCase();
  if (selfHost && host === selfHost.toLowerCase()) return true;
  return list.some((d) => host === d || host.endsWith("." + d));
}

function hostOf(url: string | null): string {
  if (!url) return "";
  try {
    return new URL(url).hostname;
  } catch {
    return "";
  }
}

export type Verdict = { ok: true } | { ok: false; reason: string };

/** Quyết định cho trang /play/{id} */
export function checkPlay(request: Request, env: GuardEnv, selfHost: string): Verdict {
  const list = allowedList(env);
  const dest = request.headers.get("sec-fetch-dest") || "";
  const refHost = hostOf(request.headers.get("referer"));

  if (dest === "iframe" || dest === "frame" || dest === "embed") {
    // Không có Referer (bị ẩn bởi referrer-policy): để CSP frame-ancestors quyết định
    if (!refHost) return { ok: true };
    return hostAllowed(refHost, list, selfHost)
      ? { ok: true }
      : { ok: false, reason: refHost };
  }

  // Mở trực tiếp / client khác
  if (env.ALLOW_DIRECT === "1") return { ok: true };
  if (refHost && hostAllowed(refHost, list, selfHost)) return { ok: true };
  return { ok: false, reason: refHost || "direct" };
}

/** Quyết định cho API /?data-id. Trả thêm origin để đặt CORS */
export function checkApi(
  request: Request,
  env: GuardEnv,
  selfHost: string
): (Verdict & { origin?: string }) {
  const list = allowedList(env);
  const origin = request.headers.get("origin");

  if (origin) {
    const h = hostOf(origin);
    return hostAllowed(h, list, selfHost)
      ? { ok: true, origin }
      : { ok: false, reason: h || origin };
  }

  const site = request.headers.get("sec-fetch-site");
  if (!site || site === "same-origin") return { ok: true };
  if (site === "none") {
    return env.ALLOW_DIRECT === "1" ? { ok: true } : { ok: false, reason: "direct" };
  }

  const refHost = hostOf(request.headers.get("referer"));
  return refHost && hostAllowed(refHost, list, selfHost)
    ? { ok: true }
    : { ok: false, reason: refHost || "cross-site" };
}

/** frame-ancestors cho trang player */
export function frameAncestors(env: GuardEnv): string {
  const parts = ["'self'"];
  for (const d of allowedList(env)) parts.push(`https://${d}`, `https://*.${d}`);
  return `frame-ancestors ${parts.join(" ")}`;
}
