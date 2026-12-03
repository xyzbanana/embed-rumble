/**
 * Rumble relay Worker (single file, dán thẳng vào Cloudflare dashboard được)
 *
 *   GET /?data-id=v7h3ahi   -> JSON { ok, data: { title, i, ua, u, cc } }
 *   GET /play/v7h3ahi       -> trang HTML jwplayer (dùng chính worker này làm RELAY)
 *
 * Cách lấy dữ liệu:
 *   1) Fetch https://rumble.com/embed/{id}/  (nội dung JS có  p.f["{id}"] = {...})
 *   2) Cắt object literal bằng brace-matching, parse JSON
 *   3) Fallback: https://rumble.com/embedJS/u4/?request=video&ver=2&v={id}
 *
 * Tuỳ chọn (Variables / bindings):
 *   ASSET_BASE : URL gốc chứa jw.js, player.css, player-skin.css, icon.png
 *                (mặc định "/" -> cùng domain; nếu có binding ASSETS thì worker tự phục vụ)
 *   CACHE_TTL  : giây cache kết quả JSON (mặc định 60)
 */

const ID_RE = /^[A-Za-z0-9]{3,20}$/;

const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "*",
};

export default {
  async fetch(request, env, ctx) {
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: CORS });
    }

    const url = new URL(request.url);
    const path = url.pathname.replace(/\/+$/, "") || "/";

    // ---------- Route 1: /?data-id=xxxx ----------
    if (path === "/" && url.searchParams.has("data-id")) {
      return handleData(request, env, ctx, url.searchParams.get("data-id"));
    }

    // ---------- Route 2: /play/xxxx ----------
    const m = path.match(/^\/play\/([^/]+)$/);
    if (m) {
      return handlePlay(url, env, decodeURIComponent(m[1]));
    }

    // Static assets (nếu có binding ASSETS)
    if (env.ASSETS) return env.ASSETS.fetch(request);

    return json({ ok: false, error: "Not found" }, 404);
  },
};

/* ======================= JSON route ======================= */

async function handleData(request, env, ctx, id) {
  if (!ID_RE.test(id || "")) {
    return json({ ok: false, error: "Invalid id" }, 400);
  }

  const ttl = parseInt(env.CACHE_TTL ?? "60", 10);
  const cache = caches.default;
  const cacheKey = new Request("https://cache.local/rumble/" + id);

  const hit = await cache.match(cacheKey);
  if (hit) {
    const res = new Response(hit.body, hit);
    res.headers.set("X-Cache", "HIT");
    return res;
  }

  try {
    const raw = await getVideoObject(id);
    const data = shape(raw);

    if (!data.ua || !Object.keys(data.ua).length) {
      throw new Error("Video restricted or has no sources");
    }

    const res = json({ ok: true, data }, 200, {
      "Cache-Control": `public, max-age=${ttl}`,
      "X-Cache": "MISS",
    });
    ctx.waitUntil(cache.put(cacheKey, res.clone()));
    return res;
  } catch (err) {
    return json({ ok: false, error: String(err && err.message || err) }, 502);
  }
}

/** Giữ đúng các field như data-id-v7h3ahi.json */
function shape(v) {
  return {
    title: v.title || "",
    i: v.i || "",
    ua: v.ua || {},
    u: v.u || {},
    cc: v.cc || {},
  };
}

async function getVideoObject(id) {
  const errors = [];

  // 1) trang embed (js embed)
  try {
    const res = await fetch(`https://rumble.com/embed/${encodeURIComponent(id)}/`, {
      headers: {
        "User-Agent": UA,
        "Accept": "text/html,application/xhtml+xml,*/*;q=0.8",
        "Accept-Language": "en-US,en;q=0.9",
        "Referer": "https://rumble.com/",
      },
      redirect: "follow",
    });
    if (!res.ok) throw new Error("embed HTTP " + res.status);
    const js = await res.text();
    return extractFromEmbed(js, id);
  } catch (e) {
    errors.push("embed: " + e.message);
  }

  // 2) fallback embedJS API
  try {
    const res = await fetch(
      `https://rumble.com/embedJS/u4/?request=video&ver=2&v=${encodeURIComponent(id)}`,
      {
        headers: {
          "User-Agent": UA,
          "Accept": "application/json,*/*",
          "Referer": `https://rumble.com/embed/${id}/`,
        },
      }
    );
    if (!res.ok) throw new Error("embedJS HTTP " + res.status);
    const obj = await res.json();
    if (!obj || typeof obj !== "object") throw new Error("embedJS bad json");
    return obj;
  } catch (e) {
    errors.push("embedJS: " + e.message);
  }

  throw new Error(errors.join(" | "));
}

/** Tìm  p.f["id"] = { ... }  và parse object literal */
function extractFromEmbed(js, id) {
  const re = new RegExp(`\\.f\\[\\s*["']${id}["']\\s*\\]\\s*=\\s*\\{`);
  const m = re.exec(js);
  if (!m) throw new Error("data object not found in embed");

  const start = m.index + m[0].length - 1; // vị trí dấu {
  const end = matchBrace(js, start);
  if (end < 0) throw new Error("unbalanced braces");

  let text = js.slice(start, end + 1);
  // phần không phải JSON:  loaded: v()
  text = text.replace(/([,{]\s*)loaded\s*:\s*v\(\)/g, '$1"loaded":1');

  return JSON.parse(text);
}

function matchBrace(s, start) {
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

/* ======================= Player route ======================= */

function handlePlay(url, env, id) {
  if (!ID_RE.test(id)) return new Response("Invalid id", { status: 400 });

  let base = env.ASSET_BASE || "/";
  if (!base.endsWith("/")) base += "/";

  const html = PLAYER_HTML
    .replaceAll("__ID__", id)
    .replaceAll("__ASSETS__", base)
    .replaceAll("__RELAY__", url.origin + "/");

  return new Response(html, {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "public, max-age=300",
      ...CORS,
    },
  });
}

/* ======================= helpers ======================= */

function json(obj, status = 200, extra = {}) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      ...CORS,
      ...extra,
    },
  });
}

/* ======================= Player HTML ======================= */
// String.raw để giữ nguyên \d, không cần escape. Không dùng backtick / ${} bên trong.

const PLAYER_HTML = String.raw`<!DOCTYPE html>
<html lang="vi">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Video Player</title>

    <link rel="icon" href="__ASSETS__icon.png">
    <link rel="stylesheet" href="__ASSETS__player.css">
    <link rel="stylesheet" href="__ASSETS__player-skin.css">
</head>
<body>

    <div id="player"></div>

    <script src="__ASSETS__jw.js"></script>

    <script>
        const RELAY = "__RELAY__";
        const ID = "__ID__";
        const ASSETS = "__ASSETS__";

        function startPlayer(sources, tracks, image) {
            const player = jwplayer("player").setup({
                controls: true,
                sharing: false,
                displaytitle: false,
                displaydescription: false,
                autostart: false,
                mute: false,

                skin: { name: "player-skin" },

                playbackRateControls: [0.25, 0.5, 0.75, 1, 1.25, 1.5, 2],

                playlist: [{ sources, tracks, image }],

                logo: {
                    file: ASSETS + "icon.png",
                    link: "https://donghuaworld.com",
                    hide: true,
                    position: "top-left"
                },

                captions: JSON.parse(
                    localStorage.getItem("jwplayer.captions")
                ) || {
                    color: "#ffffff",
                    fontFamily: "Arial",
                    fontOpacity: 100,
                    edgeStyle: "none",
                    backgroundColor: "#000000",
                    windowColor: "#ffffff",
                    windowOpacity: 0,
                    backgroundOpacity: 100,
                    fontSize: 15
                }
            });

            player.on("ready", function () {
                const savedTime = localStorage.getItem(ID);

                if (savedTime) {
                    player.seek(parseFloat(savedTime));
                    player.pause();
                }

                const container = player.getContainer();
                const buttons = container.querySelector(".jw-button-container");
                const spacer = buttons.querySelector(".jw-spacer");

                const rewind = buttons.querySelector(".jw-icon-rewind");
                const forward = rewind.cloneNode(true);

                rewind.setAttribute("aria-label", "Backward 10 Seconds");

                forward.classList.replace("jw-icon-rewind", "jw-icon-forward");
                forward.setAttribute("aria-label", "Forward 10 Seconds");

                spacer.insertAdjacentElement("afterend", forward);

                rewind.onclick = () => player.seek(player.getPosition() - 10);
                forward.onclick = () => player.seek(player.getPosition() + 10);

                const rewindDisplay = container.querySelector(".jw-display-icon-rewind");
                const forwardDisplay = rewindDisplay.cloneNode(true);
                const forwardIcon = forwardDisplay.querySelector(".jw-icon-rewind");

                forwardIcon.classList.replace("jw-icon-rewind", "jw-icon-forward");

                const next = container.querySelector(".jw-display-icon-next");

                next.parentNode.insertBefore(forwardDisplay, next);
                next.style.display = "none";

                const displayIcon = forwardIcon.querySelector("svg");

                if (displayIcon) {
                    displayIcon.classList.replace("jw-svg-icon-rewind", "jw-svg-icon-forward");
                }

                forwardIcon.onclick = () => player.seek(player.getPosition() + 10);

                if (!localStorage.getItem("jwplayer.captions")) {
                    player.setCaptions({
                        backgroundOpacity: innerWidth < 800 ? 75 : 100,
                        fontSize: innerWidth < 800 && innerWidth > 450 ? 18 : 15
                    });
                }

                const defaultIndex = tracks.findIndex(
                    track => track.label.trim() === "English"
                );

                player.setCurrentCaptions(defaultIndex + 1);

                resizePlayer();
            });

            player.on("time", event => {
                localStorage.setItem(ID, event.position);
            });

            function resizePlayer() {
                player.resize(innerWidth, innerHeight);
            }

            window.addEventListener("resize", resizePlayer);
        }

        function fallback() {
            document.body.innerHTML =
                '<iframe src="https://rumble.com/embed/' + encodeURIComponent(ID) + '/"' +
                ' style="border:0;width:100%;height:100vh"' +
                ' allow="autoplay; fullscreen; picture-in-picture" allowfullscreen></iframe>';

            document.body.style.cssText = "margin:0;background:#000;overflow:hidden";
        }

        function collect(node, label, output, seen) {
            if (!node || typeof node !== "object") return;

            if (typeof node.url === "string" && node.url) {
                if (seen[node.url]) return;

                seen[node.url] = true;

                const isMp4 =
                    node.url.toLowerCase().includes(".mp4") &&
                    !node.url.toLowerCase().includes("r_file");

                const height = node.meta && node.meta.h;

                output.push({
                    file: node.url,
                    type: isMp4 ? "video/mp4" : "application/x-mpegURL",
                    label: height ? height + "p" : label
                });

                return;
            }

            Object.keys(node).forEach(key => {
                collect(node[key], /^\d+$/.test(key) ? key + "p" : label, output, seen);
            });
        }

        async function loadVideo() {
            try {
                const response = await fetch(RELAY + "?data-id=" + encodeURIComponent(ID));
                const json = await response.json();

                if (!json.ok || !json.data) throw new Error("No data");

                const data = json.data;
                const ua = Object.keys(data.ua || {}).length ? data.ua : (data.u || {});

                const sources = [];
                const seen = {};

                collect(ua.hls, "Auto", sources, seen);
                collect(ua.mp4, "MP4", sources, seen);
                collect(ua.tar, "HD", sources, seen);

                if (!sources.length) throw new Error("No sources");

                sources.sort((a, b) => {
                    if (a.label === "Auto") return -1;
                    if (b.label === "Auto") return 1;
                    return (parseInt(b.label) || 0) - (parseInt(a.label) || 0);
                });

                const tracks = [];

                if (data.cc && typeof data.cc === "object") {
                    Object.values(data.cc).forEach(track => {
                        if (track && track.path) {
                            tracks.push({
                                file: track.path.replace("1a-1791.com", "hugh.cdn.rumble.cloud"),
                                label: track.language || "English"
                            });
                        }
                    });
                }

                if (data.title) document.title = data.title;

                startPlayer(sources, tracks, data.i || ASSETS + "icon.png");

            } catch (error) {
                console.error("Relay/player error:", error);

                if (/[?&]debug=1/.test(location.search)) {
                    document.body.style.cssText =
                        "margin:0;background:#000;color:#0f0;font:14px monospace;padding:12px";
                    document.body.textContent = "ERROR: " + error.stack;
                } else {
                    fallback();
                }
            }
        }

        loadVideo();
    </script>

</body>
</html>`;
