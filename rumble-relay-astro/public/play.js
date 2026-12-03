/* Player jwplayer. ID và dữ liệu (window.__ID, window.__DATA) được trang /play/[videoId] khởi tạo trong <head>. */
(function () {
  var ID = window.__ID;
  var dataPromise = window.__DATA;

  function startPlayer(sources, tracks, image) {
    var player = jwplayer("player").setup({
      controls: true,
      sharing: false,
      displaytitle: false,
      displaydescription: false,
      autostart: false,
      mute: false,

      skin: { name: "player-skin" },

      playbackRateControls: [0.25, 0.5, 0.75, 1, 1.25, 1.5, 2],

      playlist: [{ sources: sources, tracks: tracks, image: image }],

      logo: {
        file: "/icon.png",
        link: "https://donghuaworld.com",
        hide: true,
        position: "top-left"
      },

      captions: JSON.parse(localStorage.getItem("jwplayer.captions")) || {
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
      var savedTime = localStorage.getItem(ID);

      if (savedTime) {
        player.seek(parseFloat(savedTime));
        player.pause();
      }

      var container = player.getContainer();
      var buttons = container.querySelector(".jw-button-container");
      var spacer = buttons.querySelector(".jw-spacer");

      var rewind = buttons.querySelector(".jw-icon-rewind");
      var forward = rewind.cloneNode(true);

      rewind.setAttribute("aria-label", "Backward 10 Seconds");

      forward.classList.replace("jw-icon-rewind", "jw-icon-forward");
      forward.setAttribute("aria-label", "Forward 10 Seconds");

      spacer.insertAdjacentElement("afterend", forward);

      rewind.onclick = function () { player.seek(player.getPosition() - 10); };
      forward.onclick = function () { player.seek(player.getPosition() + 10); };

      var rewindDisplay = container.querySelector(".jw-display-icon-rewind");
      var forwardDisplay = rewindDisplay.cloneNode(true);
      var forwardIcon = forwardDisplay.querySelector(".jw-icon-rewind");

      forwardIcon.classList.replace("jw-icon-rewind", "jw-icon-forward");

      var next = container.querySelector(".jw-display-icon-next");

      next.parentNode.insertBefore(forwardDisplay, next);
      next.style.display = "none";

      var displayIcon = forwardIcon.querySelector("svg");

      if (displayIcon) {
        displayIcon.classList.replace("jw-svg-icon-rewind", "jw-svg-icon-forward");
      }

      forwardIcon.onclick = function () { player.seek(player.getPosition() + 10); };

      if (!localStorage.getItem("jwplayer.captions")) {
        player.setCaptions({
          backgroundOpacity: innerWidth < 800 ? 75 : 100,
          fontSize: innerWidth < 800 && innerWidth > 450 ? 18 : 15
        });
      }

      var defaultIndex = tracks.findIndex(function (track) {
        return track.label.trim() === "English";
      });

      player.setCurrentCaptions(defaultIndex + 1);

      resizePlayer();
    });

    player.on("time", function (event) {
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

      var lower = node.url.toLowerCase();
      var isMp4 = lower.indexOf(".mp4") !== -1 && lower.indexOf("r_file") === -1;
      var height = node.meta && node.meta.h;

      output.push({
        file: node.url,
        type: isMp4 ? "video/mp4" : "application/x-mpegURL",
        label: height ? height + "p" : label
      });

      return;
    }

    Object.keys(node).forEach(function (key) {
      collect(node[key], /^\d+$/.test(key) ? key + "p" : label, output, seen);
    });
  }

  async function loadVideo() {
    try {
      var json = await dataPromise;

      if (!json.ok || !json.data) throw new Error("No data");

      var data = json.data;
      var ua = Object.keys(data.ua || {}).length ? data.ua : (data.u || {});

      var sources = [];
      var seen = {};

      collect(ua.hls, "Auto", sources, seen);
      collect(ua.mp4, "MP4", sources, seen);
      collect(ua.tar, "HD", sources, seen);

      if (!sources.length) throw new Error("No sources");

      sources.sort(function (a, b) {
        if (a.label === "Auto") return -1;
        if (b.label === "Auto") return 1;
        return (parseInt(b.label) || 0) - (parseInt(a.label) || 0);
      });

      var tracks = [];

      if (data.cc && typeof data.cc === "object") {
        Object.values(data.cc).forEach(function (track) {
          if (track && track.path) {
            tracks.push({
              file: track.path.replace("1a-1791.com", "hugh.cdn.rumble.cloud"),
              label: track.language || "English"
            });
          }
        });
      }

      if (data.title) document.title = data.title;

      startPlayer(sources, tracks, data.i || "/icon.png");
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
})();
