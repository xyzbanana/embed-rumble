const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36";

export const ID_RE = /^[A-Za-z0-9]{3,20}$/;

/** Giữ đúng các field như data-id-xxxx.json */
export function shape(v: any) {
  return {
    title: v.title || "",
    i: v.i || "",
    ua: v.ua || {},
    u: v.u || {},
    cc: v.cc || {},
  };
}

export async function getVideoData(id: string) {
  const raw = await getVideoObject(id);
  const data = shape(raw);
  if (!Object.keys(data.ua).length) {
    throw new Error("Video restricted or has no sources");
  }
  return data;
}

async function getVideoObject(id: string): Promise<any> {
  const errors: string[] = [];

  // 1) trang embed (js embed)
  try {
    const res = await fetch(`https://rumble.com/embed/${encodeURIComponent(id)}/`, {
      headers: {
        "User-Agent": UA,
        Accept: "text/html,application/xhtml+xml,*/*;q=0.8",
        "Accept-Language": "en-US,en;q=0.9",
        Referer: "https://rumble.com/",
      },
      redirect: "follow",
    });
    if (!res.ok) throw new Error("embed HTTP " + res.status);
    return extractFromEmbed(await res.text(), id);
  } catch (e: any) {
    errors.push("embed: " + e.message);
  }

  // 2) fallback embedJS API
  try {
    const res = await fetch(
      `https://rumble.com/embedJS/u4/?request=video&ver=2&v=${encodeURIComponent(id)}`,
      {
        headers: {
          "User-Agent": UA,
          Accept: "application/json,*/*",
          Referer: `https://rumble.com/embed/${id}/`,
        },
      }
    );
    if (!res.ok) throw new Error("embedJS HTTP " + res.status);
    const obj = await res.json();
    if (!obj || typeof obj !== "object") throw new Error("embedJS bad json");
    return obj;
  } catch (e: any) {
    errors.push("embedJS: " + e.message);
  }

  throw new Error(errors.join(" | "));
}

/** Tìm  p.f["id"] = { ... }  và parse object literal */
export function extractFromEmbed(js: string, id: string) {
  const re = new RegExp(`\\.f\\[\\s*["']${id}["']\\s*\\]\\s*=\\s*\\{`);
  const m = re.exec(js);
  if (!m) throw new Error("data object not found in embed");

  const start = m.index + m[0].length - 1;
  const end = matchBrace(js, start);
  if (end < 0) throw new Error("unbalanced braces");

  const text = js
    .slice(start, end + 1)
    .replace(/([,{]\s*)loaded\s*:\s*v\(\)/g, '$1"loaded":1');

  return JSON.parse(text);
}

function matchBrace(s: string, start: number) {
  let depth = 0;
  let inStr = false;
  let quote = "";
  for (let i = start; i < s.length; i++) {
    const c = s[i];
    if (inStr) {
      if (c === "\\") i++;
      else if (c === quote) inStr = false;
      continue;
    }
    if (c === '"' || c === "'") {
      inStr = true;
      quote = c;
    } else if (c === "{") depth++;
    else if (c === "}") {
      depth--;
      if (depth === 0) return i;
    }
  }
  return -1;
}
