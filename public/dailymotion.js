/*! dm-player.js v2.0.0 — Player UI tuỳ biến cho Dailymotion Player SDK (1 file, không phụ thuộc thư viện) */
;(() => {
  'use strict'

  const NS = 'DMPlayer'
  if (window[NS] && window[NS].version) return // tránh nạp file 2 lần
  const SCRIPT = document.currentScript

  /* ───────────────────────── CSS ───────────────────────── */
  const CSS = `
.player{--accent:#ff7f15;position:relative;width:100%;aspect-ratio:16/9;background:#000;overflow:hidden;color:#fff;font:14px/1.4 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Helvetica,Arial,sans-serif;user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent;outline:none}
.player *{box-sizing:border-box}
.player [hidden]{display:none!important}
.player button{font:inherit;color:inherit;background:none;border:0;padding:0;margin:0;cursor:pointer;-webkit-appearance:none;appearance:none}
.player.is-fullscreen{aspect-ratio:auto;width:100%;height:100%}
.player:fullscreen{width:100%;height:100%;aspect-ratio:auto}
.player:-webkit-full-screen{width:100%;height:100%;aspect-ratio:auto}

.dm-media{position:absolute;inset:0;z-index:0}
.dm-media>*,.dm-media iframe{position:absolute!important;inset:0!important;width:100%!important;height:100%!important;border:0!important;pointer-events:none}
.player.is-ad .dm-media>*,.player.is-ad .dm-media iframe{pointer-events:auto}
.dm-poster{position:absolute;inset:0;z-index:0;background:#000 center/cover no-repeat;transition:opacity .25s}
.dm-poster.gone{opacity:0;visibility:hidden}
.click-layer{position:absolute;inset:0;z-index:1}
.player.is-ad .click-layer,.player.is-ad .controls,.player.is-ad .stats-btn,.player.is-ad .dm-caption{display:none}

.dm-caption{position:absolute;left:5%;right:5%;bottom:14px;z-index:2;text-align:center;pointer-events:none;transition:bottom .25s}
.player:not(.controls-hidden) .dm-caption{bottom:68px}
.dm-caption span{display:inline-block;max-width:100%;padding:2px 8px;border-radius:4px;background:rgba(0,0,0,.72);font-size:clamp(14px,2.6vw,24px);line-height:1.35;white-space:pre-wrap}
.dm-caption:empty{display:none}

.buffering{display:none;}
.buffering.show{display:flex}
.spinner{width:52px;height:52px;animation:dm-spin .9s steps(8) infinite}
@keyframes dm-spin{to{transform:rotate(360deg)}}

.stats-btn{position:absolute;top:10px;left:10px;z-index:4;display:flex;align-items:center;gap:6px;padding:5px 10px;border-radius:999px;background:rgba(0,0,0,.55);font-size:11px;font-weight:700;letter-spacing:.06em;transition:opacity .25s}
.stats-btn svg{width:14px;height:14px}
.stats-btn.active{background:var(--accent);color:#000}
.stats-panel{position:absolute;top:44px;left:10px;z-index:4;display:none;min-width:210px;max-width:calc(100% - 20px);padding:8px 10px;border-radius:8px;background:rgba(0,0,0,.78);font-size:12px;pointer-events:none}
.stats-panel.open{display:block}
.stats-panel div{display:flex;justify-content:space-between;gap:12px;padding:1px 0}
.stats-panel span{opacity:.65}
.stats-panel b{font-weight:600;text-align:right;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:150px}
.player.controls-hidden .stats-btn{opacity:0;pointer-events:none}

.controls{position:absolute;left:0;right:0;bottom:0;z-index:3;display:flex;align-items:center;flex-wrap:nowrap;gap:2px;padding:30px 10px 8px;background:linear-gradient(to top,rgba(0,0,0,.78),transparent);transition:opacity .25s,transform .25s}
.player.controls-hidden .controls{opacity:0;pointer-events:none;transform:translateY(6px)}
.player.controls-hidden{cursor:none}
.media-button-group{display:flex;align-items:center;gap:2px}
.media-button{position:relative;display:flex;align-items:center;justify-content:center;width:36px;height:36px;border-radius:8px;opacity:.92;transition:background .15s,opacity .15s}
.media-button:hover{background:rgba(255,255,255,.16);opacity:1}
.media-button:focus-visible{outline:2px solid var(--accent);outline-offset:-2px}
.media-button svg{width:20px;height:20px;pointer-events:none}
.state-icon{display:none}
#playBtn[data-state=play] .play-icon,#playBtn[data-state=pause] .pause-icon,#playBtn[data-state=restart] .restart-icon{display:block}
#muteBtn[data-volume=off] .vol-off,#muteBtn[data-volume=low] .vol-low,#muteBtn[data-volume=high] .vol-high{display:block}
#ccBtn[data-captions=off] .cc-off,#ccBtn[data-captions=on] .cc-on{display:block}
#ccBtn[data-captions=on]{color:var(--accent)}
.seek10-num{font:700 7.5px/1 -apple-system,Segoe UI,Arial,sans-serif;fill:currentColor;text-anchor:middle}

.control-tip-wrap{position:relative;display:flex}
.control-tooltip{position:absolute;bottom:calc(100% + 8px);left:50%;transform:translateX(-50%);display:flex;gap:6px;align-items:center;padding:4px 8px;border-radius:6px;background:rgba(20,20,20,.95);font-size:12px;white-space:nowrap;opacity:0;pointer-events:none;transition:opacity .12s}
.tip-kbd{padding:0 5px;border-radius:4px;background:rgba(255,255,255,.18);font-size:11px}
@media (hover:hover){.control-tip-wrap:hover .control-tooltip{opacity:1}}
.controls>.control-tip-wrap:last-child .control-tooltip,.media-button-group:last-child .control-tip-wrap:last-child .control-tooltip{left:auto;right:0;transform:none}

.volume-wrap{display:flex;align-items:center}
.volume-pop{width:0;overflow:hidden;transition:width .2s;display:flex;align-items:center}
.volume-wrap:hover .volume-pop,.volume-wrap:focus-within .volume-pop{width:76px}
.volume-slider{width:64px;margin:0 6px;accent-color:var(--accent);cursor:pointer}
@media (hover:none){.volume-pop{display:none}}

.time-controls{flex:1;display:flex;align-items:center;gap:10px;min-width:0;padding:0 6px}
@container (max-width:560px){.controls{flex-wrap:wrap;row-gap:0;padding-top:34px}
.time-controls{order:-1;flex:1 0 100%;padding:0 4px}
.slider-wrap{height:36px}
.controls>:nth-child(5){margin-left:auto}
.settings-menu,.submenu{bottom:100px}
.player:not(.controls-hidden) .dm-caption{bottom:108px}}\n@supports not (container-type:inline-size){@media (max-width:560px){.controls{flex-wrap:wrap;row-gap:0;padding-top:34px}
.time-controls{order:-1;flex:1 0 100%;padding:0 4px}
.slider-wrap{height:36px}
.controls>:nth-child(5){margin-left:auto}
.settings-menu,.submenu{bottom:100px}
.player:not(.controls-hidden) .dm-caption{bottom:108px}}}
.media-time{font-variant-numeric:tabular-nums;font-size:13px;white-space:nowrap;opacity:.92}
.slider-wrap{position:relative;flex:1;min-width:60px;height:30px;display:flex;align-items:center}
.slider-track{position:absolute;left:0;right:0;height:4px;border-radius:3px;background:rgba(255,255,255,.28);overflow:hidden;transition:height .15s}
.slider-wrap:hover .slider-track,.slider-wrap.dragging .slider-track{height:6px}
.slider-buffer{display:none}
.slider-fill{position:absolute;left:0;top:0;bottom:0;width:0;background:var(--accent)}
.slider-thumb{position:absolute;top:50%;left:0;width:13px;height:13px;margin:-6.5px 0 0 -6.5px;border-radius:50%;background:#fff;transform:scale(0);transition:transform .15s;pointer-events:none}
.slider-wrap:hover .slider-thumb,.slider-wrap.dragging .slider-thumb{transform:scale(1)}
.slider-input{position:absolute;inset:0;width:100%;height:100%;margin:0;opacity:0;cursor:pointer;touch-action:none}
.preview{position:absolute;bottom:calc(100% - 2px);left:0;transform:translateX(-50%);padding:2px 7px;border-radius:5px;background:rgba(20,20,20,.95);font-size:12px;font-variant-numeric:tabular-nums;opacity:0;pointer-events:none;transition:opacity .12s}
.slider-wrap:hover .preview,.slider-wrap.dragging .preview{opacity:1}
@media (hover:none){.slider-wrap:not(.dragging) .preview{opacity:0}}

.settings-menu,.submenu{position:absolute;right:12px;bottom:60px;z-index:5;display:none;width:250px;max-width:calc(100% - 24px);max-height:calc(100% - 76px);padding:6px;border-radius:12px;background:rgba(28,28,28,.97);box-shadow:0 8px 30px rgba(0,0,0,.5);overflow:hidden}
.settings-menu.open,.submenu.open{display:flex;flex-direction:column}
.menu-scroll{overflow-y:auto;overscroll-behavior:contain}
.menu-row,.sub-item{display:flex;align-items:center;gap:12px;width:100%;padding:10px;border-radius:8px;text-align:left;cursor:pointer}
.menu-row:hover,.sub-item:hover{background:rgba(255,255,255,.1)}
.menu-row svg{width:20px;height:20px;flex:none}
.menu-row .val{margin-left:auto;opacity:.7;font-size:13px}
.menu-row .chev{opacity:.7;font-size:18px;line-height:1}
.sub-head{display:flex;align-items:center;gap:8px;padding:6px 6px 8px;border-bottom:1px solid rgba(255,255,255,.12);margin-bottom:4px;font-weight:600}
.sub-back{width:28px;height:28px;border-radius:6px;font-size:22px;line-height:1}
.sub-back:hover{background:rgba(255,255,255,.12)}
.sub-item .check{width:16px;flex:none;color:var(--accent);font-weight:700}
.sub-item.active{color:var(--accent)}
`

  /* ─────────────────────── Template HTML ─────────────────────── */
  const TEMPLATE = (mountId) => `
    <div class="dm-media"><div id="${mountId}"></div></div>
    <div class="dm-poster" id="dmPoster" hidden></div>
    <div class="click-layer" id="clickLayer"></div>
    <div class="dm-caption" id="dmCaption"></div>

    <button class="stats-btn" id="statsBtn" type="button">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
        <polyline points="22 12 18 12 15 21 9 3 6 12 2 12"></polyline>
      </svg>
      <span>STATS</span>
    </button>

    <div class="stats-panel" id="statsPanel"></div>

    <div class="buffering show" id="buffering">
      <!--<svg class="spinner" viewBox="0 0 18 18" fill="none" stroke="white" stroke-linecap="round" stroke-width="2">
        <path d="M9 1.5v3"/>
        <path d="m14.5 3.5-2 2"/>
        <path d="M16.5 9h-3"/>
        <path d="m14.5 14.5-2-2"/>
        <path d="M9 16.5v-3"/>
        <path d="m3.5 14.5 2-2"/>
        <path d="M1.5 9h3"/>
        <path d="m3.5 3.5 2 2"/>
      </svg>-->
    </div>

    <div class="settings-menu" id="settingsMenu">
      <div class="menu-scroll" id="settingsScroll">
        <div class="menu-row" data-menu="quality">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <rect x="3" y="5" width="18" height="14" rx="3"/>
            <path d="M7 9h10M7 13h6"/>
          </svg>
          <span>Quality</span><span class="val" id="qualityValue">Auto</span><span class="chev">›</span>
        </div>
        <div class="menu-row" data-menu="audio" hidden>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="9" cy="8" r="3"/><path d="M3 20c0-3.2 2.3-5 6-5"/><path d="M14 7h7M14 11h7"/>
          </svg>
          <span>Audio</span><span class="val" id="audioValue">Default</span><span class="chev">›</span>
        </div>
        <div class="menu-row" data-menu="speed">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="12" cy="12" r="8"/><path d="M12 12l4-3"/><path d="M7 18l-2 2M17 18l2 2"/>
          </svg>
          <span>Speed</span><span class="val" id="speedValue">1×</span><span class="chev">›</span>
        </div>
        <div class="menu-row" data-menu="captions">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <rect x="3" y="5" width="18" height="14" rx="3"/><path d="M6 11h4M14 11h4M6 15h6M15 15h3"/>
          </svg>
          <span>Captions</span><span class="val" id="captionValue">Off</span><span class="chev">›</span>
        </div>
      </div>
    </div>

    <div class="submenu" id="submenu"></div>

    <div class="controls" id="controls">
      <div class="media-button-group">
        <div class="control-tip-wrap" data-tip-for="playBtn">
          <button class="media-button" id="playBtn" data-state="play" aria-label="Play">
            <svg class="state-icon restart-icon" viewBox="0 0 18 18" fill="currentColor"><path d="M9 1a7.98 7.98 0 0 0-6.132 2.867l-1.441-1.44A.25.25 0 0 0 1 2.604V6.75c0 .138.112.25.25.25h4.146a.25.25 0 0 0 .177-.427L4.29 5.29A5.99 5.99 0 0 1 9 3a6 6 0 1 1-6 6H1a8 8 0 1 0 8-8"></path></svg>
            <svg class="state-icon play-icon" viewBox="0 0 18 18" fill="currentColor"><path d="m14.051 10.723-7.985 4.964a1.98 1.98 0 0 1-2.758-.638A2.06 2.06 0 0 1 3 13.964V4.036C3 2.91 3.895 2 5 2c.377 0 .747.109 1.066.313l7.985 4.964a2.057 2.057 0 0 1 .627 2.808c-.16.257-.373.475-.627.637"/></svg>
            <svg class="state-icon pause-icon" viewBox="0 0 18 18" fill="currentColor"><rect width="5" height="14" x="2" y="2" rx="1.75"/><rect width="5" height="14" x="11" y="2" rx="1.75"/></svg>
          </button>
          <div class="control-tooltip"><span id="playTipLabel">Play</span><span class="tip-kbd">K</span></div>
        </div>

        <div class="volume-wrap" id="volumeWrap">
          <button class="media-button" id="muteBtn" data-volume="high" aria-label="Mute">
            <svg class="state-icon vol-off" viewBox="0 0 18 18" fill="currentColor"><path d="M.714 6.008h3.072l4.071-3.857c.5-.376 1.143 0 1.143.601V15.28c0 .602-.643.903-1.143.602l-4.071-3.858H.714c-.428 0-.714-.3-.714-.752V6.76c0-.451.286-.752.714-.752M14.5 7.586l-1.768-1.768a1 1 0 1 0-1.414 1.414L13.085 9l-1.767 1.768a1 1 0 0 0 1.414 1.414l1.768-1.768 1.768 1.768a1 1 0 0 0 1.414-1.414L15.914 9l1.768-1.768a1 1 0 0 0-1.414-1.414z"/></svg>
            <svg class="state-icon vol-low" viewBox="0 0 18 18" fill="currentColor"><path d="M.714 6.008h3.072l4.071-3.857c.5-.376 1.143 0 1.143.601V15.28c0 .602-.643.903-1.143.602l-4.071-3.858H.714c-.428 0-.714-.3-.714-.752V6.76c0-.451.286-.752.714-.752m10.568.59a.91.91 0 0 1 0-1.316.91.91 0 0 1 1.316 0c1.203 1.203 1.47 2.216 1.522 3.208q.012.255.011.51c0 1.16-.358 2.733-1.533 3.803a.7.7 0 0 1-.298.156c-.382.106-.873-.011-1.018-.156a.91.91 0 0 1 0-1.316c.57-.57.995-1.551.995-2.487 0-.944-.26-1.667-.995-2.402"/></svg>
            <svg class="state-icon vol-high" viewBox="0 0 18 18" fill="currentColor"><path d="M15.6 3.3c-.4-.4-1-.4-1.4 0s-.4 1 0 1.4C15.4 5.9 16 7.4 16 9s-.6 3.1-1.8 4.3c-.4.4-.4 1 0 1.4.2.2.5.3.7.3.3 0 .5-.1.7-.3C17.1 13.2 18 11.2 18 9s-.9-4.2-2.4-5.7"/><path d="M.714 6.008h3.072l4.071-3.857c.5-.376 1.143 0 1.143.601V15.28c0 .602-.643.903-1.143.602l-4.071-3.858H.714c-.428 0-.714-.3-.714-.752V6.76c0-.451.286-.752.714-.752m10.568.59a.91.91 0 0 1 0-1.316.91.91 0 0 1 1.316 0c1.203 1.203 1.47 2.216 1.522 3.208q.012.255.011.51c0 1.16-.358 2.733-1.533 3.803a.7.7 0 0 1-.298.156c-.382.106-.873-.011-1.018-.156a.91.91 0 0 1 0-1.316c.57-.57.995-1.551.995-2.487 0-.944-.26-1.667-.995-2.402"/></svg>
          </button>
          <div class="volume-pop" id="volumePop">
            <input id="volumeSlider" class="volume-slider" type="range" min="0" max="100" step="1" value="100" aria-label="Volume">
          </div>
        </div>
      </div>

      <div class="control-tip-wrap" data-tip-for="back10Btn">
        <button class="media-button seek10-button" id="back10Btn" type="button" aria-label="Lùi 10 giây" aria-keyshortcuts="ArrowLeft">
          <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M7.2 7.4H3.8V4" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
            <path d="M4.2 7.1A8.2 8.2 0 1 1 4 16.6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
            <text class="seek10-num" x="12" y="12.4">10</text>
          </svg>
        </button>
        <div class="control-tooltip"><span>Lùi 10 giây</span><span class="tip-kbd">←</span></div>
      </div>

      <div class="control-tip-wrap" data-tip-for="forward10Btn">
        <button class="media-button seek10-button" id="forward10Btn" type="button" aria-label="Tới 10 giây" aria-keyshortcuts="ArrowRight">
          <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M16.8 7.4h3.4V4" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
            <path d="M19.8 7.1A8.2 8.2 0 1 0 20 16.6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
            <text class="seek10-num" x="12" y="12.4">10</text>
          </svg>
        </button>
        <div class="control-tooltip"><span>Tới 10 giây</span><span class="tip-kbd">→</span></div>
      </div>

      <div class="time-controls">
        <time class="media-time" id="currentTime">00:00</time>

        <div class="slider-wrap" id="sliderWrap">
          <div class="slider-track">
            <div class="slider-buffer" id="sliderBuffer"></div>
            <div class="slider-fill" id="sliderFill"></div>
          </div>
          <div class="slider-thumb" id="sliderThumb"></div>
          <input class="slider-input" id="seek" type="range" min="0" max="1000" value="0" aria-label="Seek">
          <output class="preview" id="preview">00:00</output>
        </div>

        <time class="media-time" id="remainingTime"><span>-</span>00:00</time>
      </div>

      <div class="media-button-group">
        <div class="control-tip-wrap" data-tip-for="ccBtn">
          <button class="media-button" id="ccBtn" data-captions="off" aria-label="Captions">
            <svg class="state-icon cc-off" viewBox="0 0 18 18" fill="none"><rect width="16" height="12" x="1" y="3" stroke="currentColor" stroke-width="2" rx="3"/><rect width="3" height="2" x="3" y="8" fill="currentColor" fill-opacity=".5" rx="1"/><rect width="2" height="2" x="13" y="8" fill="currentColor" fill-opacity=".5" rx="1"/><rect width="4" height="2" x="11" y="11" fill="currentColor" fill-opacity=".5" rx="1"/><rect width="5" height="2" x="7" y="8" fill="currentColor" fill-opacity=".5" rx="1"/><rect width="7" height="2" x="3" y="11" fill="currentColor" fill-opacity=".5" rx="1"/></svg>
            <svg class="state-icon cc-on" viewBox="0 0 18 18" fill="currentColor"><path d="M15 2a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3H3a3 3 0 0 1-3-3V5a3 3 0 0 1 3-3zM4 11a1 1 0 1 0 0 2h5a1 1 0 1 0 0-2zm8 0a1 1 0 1 0 0 2h2a1 1 0 1 0 0-2zM4 8a1 1 0 0 0 0 2h1a1 1 0 0 0 0-2zm4 0a1 1 0 0 0 0 2h3a1 1 0 1 0 0-2zm6 0a1 1 0 1 0 0 2 1 1 0 0 0 0-2"/></svg>
          </button>
          <div class="control-tooltip"><span id="ccTipLabel">Captions</span><span class="tip-kbd">C</span></div>
        </div>

        <div class="control-tip-wrap" data-tip-for="settingsBtn">
          <button class="media-button" id="settingsBtn" aria-label="Settings">
            <svg viewBox="0 0 18 18" fill="currentColor"><path d="M7.519 2.184c.357-1.578 2.605-1.579 2.962 0a1.518 1.518 0 0 0 2.292.949c1.368-.864 2.957.727 2.094 2.096-.56.886-.074 2.06.949 2.292 1.579.356 1.578 2.606 0 2.962a1.52 1.52 0 0 0-.95 2.293c.864 1.369-.725 2.96-2.093 2.095a1.52 1.52 0 0 0-2.292.95c-.357 1.578-2.606 1.578-2.962 0a1.52 1.52 0 0 0-2.292-.95c-1.368.864-2.957-.726-2.094-2.095a1.52 1.52 0 0 0-.949-2.293c-1.579-.356-1.579-2.606 0-2.962a1.52 1.52 0 0 0 .95-2.292c-.864-1.369.725-2.96 2.093-2.096.887.56 2.061.074 2.292-.95m1.48 3.474a3.343 3.343 0 1 0 .002 6.687 3.343 3.343 0 0 0-.002-6.687"/></svg>
          </button>
          <div class="control-tooltip"><span>Settings</span></div>
        </div>
      </div>

      <div class="media-button-group">
        <div class="control-tip-wrap" data-tip-for="pipBtn" hidden>
          <button class="media-button" id="pipBtn" aria-label="Picture in picture">
            <svg viewBox="0 0 18 18" fill="currentColor"><path d="M13 2a4 4 0 0 1 4 4v2.036A3.5 3.5 0 0 0 16.5 8H15V6.273C15 5.018 13.96 4 12.679 4H4.32C3.04 4 2 5.018 2 6.273v5.454C2 12.982 3.04 14 4.321 14H6v1.5q0 .255.036.5H4a4 4 0 0 1-4-4V6a4 4 0 0 1 4-4z"/><rect width="10" height="7" x="8" y="10" rx="2"/><path d="M7.129 5.547a.6.6 0 0 0-.656.13L3.677 8.473A.6.6 0 0 0 4.102 9.5h2.796c.332 0 .602-.27.602-.602V6.103a.6.6 0 0 0-.371-.556"/></svg>
          </button>
          <div class="control-tooltip"><span id="pipTipLabel">Picture in Picture</span></div>
        </div>

        <div class="control-tip-wrap" data-tip-for="fullBtn">
          <button class="media-button" id="fullBtn" aria-label="Fullscreen">
            <svg viewBox="0 0 18 18" fill="currentColor"><path d="M9.57 3.617A1 1 0 0 0 8.646 3H4c-.552 0-1 .449-1 1v4.646a.996.996 0 0 0 1.001 1 1 1 0 0 0 .706-.293l4.647-4.647a1 1 0 0 0 .216-1.089m4.812 4.812a1 1 0 0 0-1.089.217l-4.647 4.647a.998.998 0 0 0 .708 1.706H14c.552 0 1-.449 1-1V9.353a1 1 0 0 0-.618-.924"/></svg>
          </button>
          <div class="control-tooltip"><span id="fullTipLabel">Fullscreen</span><span class="tip-kbd">F</span></div>
        </div>
      </div>
    </div>

    <input id="subtitleFileInput" type="file" accept=".vtt,.srt,text/vtt,application/x-subrip,text/plain" hidden>
  `

  /* ─────────────────────── Tiện ích ─────────────────────── */
  const pad = (n) => (n < 10 ? '0' : '') + n
  const fmt = (sec) => {
    sec = Math.max(0, Math.floor(sec || 0))
    return `${Math.floor(sec / 3600)}:${pad(Math.floor((sec % 3600) / 60))}:${pad(sec % 60)}`
  }
  const esc = (v) =>
    String(v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
  const langName = (code) => {
    try {
      return new Intl.DisplayNames(['vi'], { type: 'language' }).of(code) || code
    } catch (e) {
      return code
    }
  }
  const SPEEDS = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2]
  const isTouch = () => window.matchMedia && window.matchMedia('(hover: none)').matches

  let cssInjected = false
  function injectCss() {
    if (cssInjected) return
    cssInjected = true
    const st = document.createElement('style')
    st.textContent = CSS
    document.head.appendChild(st)
  }

  // Phân tích phụ đề .srt / .vtt
  function parseSubs(text) {
    const toSec = (x) => {
      const p = x.replace(',', '.').split(':').map(parseFloat)
      return p.length === 3 ? p[0] * 3600 + p[1] * 60 + p[2] : p[0] * 60 + p[1]
    }
    const re = /((?:\d+:)?\d+:\d+[.,]\d+)\s*-->\s*((?:\d+:)?\d+:\d+[.,]\d+)/
    const cues = []
    String(text).replace(/^\uFEFF/, '').replace(/\r/g, '').split(/\n\n+/).forEach((block) => {
      const lines = block.split('\n')
      const i = lines.findIndex((l) => l.includes('-->'))
      if (i < 0) return
      const m = lines[i].match(re)
      if (!m) return
      const body = lines.slice(i + 1).join('\n').replace(/<[^>]+>/g, '').replace(/\{\\[^}]*\}/g, '').trim()
      if (body) cues.push({ s: toSec(m[1]), e: toSec(m[2]), t: body })
    })
    return cues
  }

  // Nạp SDK Dailymotion (chỉ 1 lần cho cả trang)
  let sdkPromise = null
  function loadSdk(playerId) {
    if (window.dailymotion && typeof window.dailymotion.createPlayer === 'function') return Promise.resolve(window.dailymotion)
    if (sdkPromise) return sdkPromise
    sdkPromise = new Promise((resolve, reject) => {
      if (!playerId) return reject(new Error('DMPlayer :: thiếu playerId (data-player-id hoặc opts.playerId)'))
      const s = document.createElement('script')
      s.async = true
      s.src = `https://geo.dailymotion.com/libs/player/${encodeURIComponent(playerId)}.js`
      s.onload = () => {
        const t0 = Date.now()
        ;(function wait() {
          if (window.dailymotion && window.dailymotion.createPlayer) resolve(window.dailymotion)
          else if (Date.now() - t0 > 8000) reject(new Error('DMPlayer :: SDK Dailymotion không khởi tạo được'))
          else setTimeout(wait, 50)
        })()
      }
      s.onerror = () => {
        sdkPromise = null
        reject(new Error('DMPlayer :: không tải được SDK Dailymotion'))
      }
      document.head.appendChild(s)
    })
    return sdkPromise
  }

  let uid = 0

  /* ─────────────────────── Player ─────────────────────── */
  function create(target, opts = {}) {
    const host = typeof target === 'string' ? document.querySelector(target) : target
    if (!host) throw new Error('DMPlayer :: không tìm thấy phần tử ' + target)
    if (host.__dmPlayer) return host.__dmPlayer // chống khởi tạo trùng

    const videoId = opts.videoId || host.dataset.dailymotionId
    const playerId = opts.playerId || host.dataset.playerId || (SCRIPT && SCRIPT.dataset.playerId)
    const poster = opts.poster || host.dataset.poster
    const autoplay = !!opts.autoplay || host.hasAttribute('data-autoplay')
    if (!videoId) throw new Error('DMPlayer :: thiếu videoId (data-dailymotion-id)')

    injectCss()
    const mountId = `dm-video-${++uid}`
    host.classList.add('player', 'controls-hidden')
    host.tabIndex = 0
    host.innerHTML = TEMPLATE(mountId)
    host.classList.remove('controls-hidden')

    const $ = (sel) => host.querySelector(sel)
    const el = {
      poster: $('#dmPoster'), click: $('#clickLayer'), caption: $('#dmCaption'),
      statsBtn: $('#statsBtn'), stats: $('#statsPanel'), buffering: $('#buffering'),
      menu: $('#settingsMenu'), sub: $('#submenu'),
      qualityValue: $('#qualityValue'), speedValue: $('#speedValue'), captionValue: $('#captionValue'),
      play: $('#playBtn'), playTip: $('#playTipLabel'),
      mute: $('#muteBtn'), vol: $('#volumeSlider'), volWrap: $('#volumeWrap'),
      back: $('#back10Btn'), fwd: $('#forward10Btn'),
      cur: $('#currentTime'), rem: $('#remainingTime'),
      wrap: $('#sliderWrap'), fill: $('#sliderFill'), thumb: $('#sliderThumb'), seek: $('#seek'), preview: $('#preview'),
      cc: $('#ccBtn'), ccTip: $('#ccTipLabel'), settings: $('#settingsBtn'),
      full: $('#fullBtn'), fullTip: $('#fullTipLabel'), file: $('#subtitleFileInput')
    }

    if (poster) {
      el.poster.style.backgroundImage = `url("${String(poster).replace(/"/g, '%22')}")`
      el.poster.hidden = false
    }

    const S = {
      ready: false, playing: false, ended: false, started: false, ad: false, buffering: true,
      time: 0, duration: 0, volume: 1, prevVolume: 1, muted: false,
      qualities: [], quality: 'Auto', subs: [], sub: '', lastSub: '', speed: 1,
      ext: null, extLabel: '', extOn: false, dragging: false, last: null
    }


    let wantPlay = false // người dùng bấm Play khi SDK chưa sẵn sàng
    const setPending = (v) => { S.pend = { v, until: Date.now() + 1500 } } // giữ trạng thái "lạc quan" cho tới khi SDK xác nhận
    let dm = null
    let destroyed = false
    let hideTimer = 0
    let subCtx = null
    const cleanups = []
    const emit = (type, detail) => host.dispatchEvent(new CustomEvent(type, { detail }))
    const call = (method, ...args) => {
      try {
        return dm && typeof dm[method] === 'function' ? dm[method](...args) : undefined
      } catch (e) {
        console.warn('DMPlayer :: lỗi gọi', method, e)
      }
    }
    const listen = (target, type, fn, o) => {
      target.addEventListener(type, fn, o)
      cleanups.push(() => target.removeEventListener(type, fn, o))
    }

    /* ----- Render ----- */
    /*function renderPlay() {
      const st = S.ended ? 'restart' : S.playing ? 'pause' : 'play'
      el.play.dataset.state = st
      const label = st === 'pause' ? 'Pause' : st === 'restart' ? 'Replay' : 'Play'
      el.play.setAttribute('aria-label', label)
      el.playTip.textContent = label
    }*/
    function setPlayUI(st) {
      el.play.dataset.state = st
      const label = st === 'pause' ? 'Pause' : st === 'restart' ? 'Replay' : 'Play'
      el.play.setAttribute('aria-label', label)
      el.playTip.textContent = label
    }

    function renderPlay() {
      setPlayUI(S.ended ? 'restart' : S.playing ? 'pause' : 'play')
    }

    function renderVolume() {
      const v = S.muted ? 0 : S.volume
      el.mute.dataset.volume = v === 0 ? 'off' : v < 0.5 ? 'low' : 'high'
      el.mute.setAttribute('aria-label', v === 0 ? 'Unmute' : 'Mute')
      if (document.activeElement !== el.vol) el.vol.value = Math.round(v * 100)
    }
    function renderProgress() {
      const d = S.duration || 0
      if (!S.dragging) {
        const pct = d ? clamp(S.time / d, 0, 1) * 100 : 0
        el.seek.value = String(Math.round(pct * 10))
        el.fill.style.width = pct + '%'
        el.thumb.style.left = pct + '%'
        el.cur.textContent = fmt(S.time)
      }
      el.rem.innerHTML = `<span>-</span>${fmt(Math.max(0, d - S.time))}`
    }
    function renderCaptions() {
      const on = S.extOn || !!S.sub
      el.cc.dataset.captions = on ? 'on' : 'off'
      el.ccTip.textContent = on ? 'Turn off captions' : 'Captions'
      el.captionValue.textContent = S.extOn ? S.extLabel || 'File' : S.sub ? langName(S.sub) : 'Off'
    }
    function renderMenuValues() {
      el.qualityValue.textContent = /^\d+$/.test(String(S.quality)) ? S.quality + 'p' : 'Auto'
      el.speedValue.textContent = S.speed === 1 ? 'Normal' : S.speed + '×'
      $('[data-menu="quality"]').hidden = S.qualities.length === 0
      renderCaptions()
    }
    function renderBuffering() {
      el.buffering.classList.toggle('show', !S.ready || (S.buffering && !S.ended))
    }
    function renderCaptionText() {
      el.caption.textContent = ''
      if (!S.extOn || !S.ext) return
      const c = S.ext.find((q) => S.time >= q.s && S.time < q.e)
      if (c) {
        const sp = document.createElement('span')
        sp.textContent = c.t
        el.caption.appendChild(sp)
      }
    }
    function renderStats(s) {
      if (!el.stats.classList.contains('open') || !s) return
      const rows = [
        ['Video ID', s.videoId], ['Title', s.videoTitle], ['Quality', s.videoQuality],
        ['Speed', (s.playerPlaybackSpeed || 1) + '×'], ['Volume', Math.round((s.playerVolume || 0) * 100) + '%'],
        ['Time', `${fmt(s.videoTime)} / ${fmt(s.videoDuration)}`], ['Buffering', s.playerIsBuffering ? 'yes' : 'no'],
        ['Mode', s.playerPresentationMode], ['Viewport', `${host.clientWidth}×${host.clientHeight}`],
        ['View ID', s.videoViewId]
      ]
      el.stats.innerHTML = rows.map(([k, v]) => `<div><span>${esc(k)}</span><b>${esc(v == null ? '—' : v)}</b></div>`).join('')
    }

    /* ----- Đồng bộ trạng thái từ SDK (events + polling) ----- */
    function apply(s) {
      const prev = { playing: S.playing, ended: S.ended, ad: S.ad, sub: S.sub, quality: S.quality }
      S.duration = Number(s.videoDuration) || S.duration
      S.time = Number(s.videoTime) || 0
      S.playing = !!s.playerIsPlaying
      S.ended = !!s.playerIsReplayScreen
      S.ad = !!s.adIsPlaying
      S.buffering = !!s.playerIsBuffering
      S.volume = typeof s.playerVolume === 'number' ? s.playerVolume : S.volume
      if (S.volume > 0) S.prevVolume = S.volume
      S.muted = !!s.playerIsMuted || S.volume === 0
      S.speed = s.playerPlaybackSpeed || S.speed
      S.qualities = (s.videoQualitiesList || []).map(String).filter((q) => /^\d+$/.test(q)).sort((a, b) => b - a)
      S.quality = s.videoQuality == null ? S.quality : String(s.videoQuality)
      S.subs = s.videoSubtitlesList || []
      S.sub = s.videoSubtitles || ''
      if (S.sub) {
        S.lastSub = S.sub
        if (S.extOn) S.extOn = false
      }
      if (!S.started && (S.playing || S.time > 0)) {
        S.started = true
        el.poster.classList.add('gone')
      }
      host.classList.toggle('is-ad', S.ad)
      /*renderPlay();*/ renderVolume(); renderProgress(); renderMenuValues(); renderBuffering(); renderCaptionText(); renderStats(s)
      if (prev.playing !== S.playing) {
        emit(S.playing ? 'play' : 'pause')
        S.playing ? showControls() : showControls(true)
      }
      if (!prev.ended && S.ended) emit('ended')
      if (prev.quality !== S.quality) emit('qualitychange', { quality: S.quality })
      if (prev.sub !== S.sub) emit('subtitlechange', { subtitle: S.sub })
      emit('timeupdate', { time: S.time, duration: S.duration })
    }
    let syncing = false
    async function sync() {
      if (!dm || destroyed || syncing) return
      syncing = true
      try {
        const s = await dm.getState()
        if (s && !destroyed) { S.last = s; apply(s) }
      } catch (e) { /* bỏ qua */ }
      syncing = false
    }
    let syncTimer = 0
    const scheduleSync = () => {
      if (syncTimer) return
      syncTimer = setTimeout(() => { syncTimer = 0; sync() }, 80)
    }

    /* ----- Hành động ----- */
    /*function togglePlay() {
      if (!dm) return
      if (S.ended) { call('seek', 0); call('play'); S.ended = false; S.playing = true }
      else if (S.playing) { call('pause'); S.playing = false }
      else { call('play'); S.playing = true }
      setPlayUI(); scheduleSync()
    }*/
		
function togglePlay() {
      const cur = el.play.dataset.state // 'play' | 'pause' | 'restart'
      /*if (!dm) { wantPlay = true; setPlayUI('pause'); return }*/ // SDK chưa sẵn sàng: phát ngay khi sẵn sàng
      if (cur === 'pause') {
        setPlayUI('play'); call('pause')
        S.playing = false; setPending(false)
      } else {
        setPlayUI('pause')
        if (cur === 'restart') call('seek', 0)
        call('play')
        S.playing = true; S.ended = false; setPending(true)
      }
      scheduleSync()
    }

    function seekTo(t) {
      if (!dm) return
      t = clamp(t, 0, S.duration || t)
      call('seek', t)
      S.time = t; S.ended = false
      renderProgress(); renderCaptionText(); scheduleSync()
    }
    const seekBy = (d) => seekTo(S.time + d)
    function setVolume(v) {
      v = clamp(v, 0, 1)
      call('setVolume', v)
      if (v > 0) { S.prevVolume = v; call('setMute', false) }
      S.volume = v; S.muted = v === 0
      renderVolume(); scheduleSync()
    }
    function toggleMute() {
      if (S.muted || S.volume === 0) setVolume(S.prevVolume || 1)
      else { S.prevVolume = S.volume; setVolume(0) }
    }
    function setQuality(q) { call('setQuality', String(q)); S.quality = q === 'default' ? 'Auto' : String(q); renderMenuValues(); scheduleSync() }
    function setSpeed(v) { call('setPlaybackSpeed', v); S.speed = v; renderMenuValues(); scheduleSync() }
    function setSubtitles(code) {
      S.extOn = false
      call('setSubtitles', code || '')
      S.sub = code || ''
      if (code) S.lastSub = code
      renderCaptions(); renderCaptionText(); scheduleSync()
    }
    function useExternal(on) {
      if (on && !S.ext) return
      S.extOn = !!on
      if (on) { call('setSubtitles', ''); S.sub = '' }
      renderCaptions(); renderCaptionText()
    }
    function loadSubtitleText(text, label) {
      const cues = parseSubs(text)
      if (!cues.length) return false
      S.ext = cues
      S.extLabel = label || 'Phụ đề tải lên'
      useExternal(true)
      emit('subtitleloaded', { label: S.extLabel, count: cues.length })
      return true
    }
    function toggleCaptions() {
      if (S.extOn) return useExternal(false)
      if (S.sub) return setSubtitles('')
      if (S.subs.length) {
        const pref = S.lastSub || S.subs.find((c) => (navigator.language || '').toLowerCase().startsWith(c.toLowerCase())) || S.subs[0]
        return setSubtitles(pref)
      }
      if (S.ext) return useExternal(true)
      openSub('captions') // chưa có phụ đề nào → mở menu để tải file
    }
    const fsEl = () => document.fullscreenElement || document.webkitFullscreenElement
    function toggleFullscreen() {
      if (fsEl() === host) {
        ;(document.exitFullscreen || document.webkitExitFullscreen).call(document)
        return
      }
      const req = host.requestFullscreen || host.webkitRequestFullscreen
      if (req) {
        Promise.resolve(req.call(host))
          .then(() => { try { if (isTouch() && screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(() => {}) } catch (e) {} })
          .catch(() => call('setFullscreen', true))
      } else call('setFullscreen', true) // iPhone Safari: chỉ fullscreen được iframe
    }
    function onFsChange() {
      const on = fsEl() === host
      host.classList.toggle('is-fullscreen', on)
      el.fullTip.textContent = on ? 'Exit fullscreen' : 'Fullscreen'
      if (!on) { try { screen.orientation && screen.orientation.unlock && screen.orientation.unlock() } catch (e) {} }
    }
    listen(document, 'fullscreenchange', onFsChange)
    listen(document, 'webkitfullscreenchange', onFsChange)

    /* ----- Menu cài đặt ----- */
    const menuOpen = () => el.menu.classList.contains('open') || el.sub.classList.contains('open')
    function closeMenus() {
      el.menu.classList.remove('open'); el.sub.classList.remove('open'); subCtx = null
      showControls()
    }
    function toggleMenu() {
      if (menuOpen()) return closeMenus()
      el.menu.classList.add('open')
      showControls()
    }
    function openSub(kind) {
      const items = []
      let title = ''
      if (kind === 'quality') {
        title = 'Quality'
        const auto = !/^\d+$/.test(String(S.quality))
        items.push({ label: 'Auto', value: 'default', active: auto })
        S.qualities.forEach((q) => items.push({ label: q + 'p', value: q, active: String(S.quality) === q }))
      } else if (kind === 'speed') {
        title = 'Speed'
        SPEEDS.forEach((v) => items.push({ label: v === 1 ? 'Normal' : v + '×', value: v, active: S.speed === v }))
      } else if (kind === 'captions') {
        title = 'Captions'
        items.push({ label: 'Off', value: '', active: !S.sub && !S.extOn })
        S.subs.forEach((c) => items.push({ label: langName(c), value: c, active: S.sub === c && !S.extOn }))
        if (S.ext) items.push({ label: S.extLabel, value: '__ext', active: S.extOn })
        items.push({ label: 'Tải phụ đề từ file (.srt / .vtt)…', value: '__file', active: false })
      } else return
      subCtx = { kind, items }
      el.sub.innerHTML =
        `<div class="sub-head"><button type="button" class="sub-back" aria-label="Back">‹</button><span>${esc(title)}</span></div>` +
        `<div class="menu-scroll">${items.map((it, i) =>
          `<button type="button" class="sub-item${it.active ? ' active' : ''}" data-i="${i}"><span class="check">${it.active ? '✓' : ''}</span><span>${esc(it.label)}</span></button>`).join('')}</div>`
      el.menu.classList.remove('open')
      el.sub.classList.add('open')
      showControls()
    }
    listen(el.settings, 'click', (e) => { e.stopPropagation(); toggleMenu() })
    listen(el.menu, 'click', (e) => {
      const row = e.target.closest('.menu-row')
      if (row && !row.hidden) openSub(row.dataset.menu)
    })
    listen(el.sub, 'click', (e) => {
      if (e.target.closest('.sub-back')) { el.sub.classList.remove('open'); el.menu.classList.add('open'); return }
      const b = e.target.closest('.sub-item')
      if (!b || !subCtx) return
      const it = subCtx.items[Number(b.dataset.i)]
      const kind = subCtx.kind
      if (kind === 'quality') setQuality(it.value)
      else if (kind === 'speed') setSpeed(it.value)
      else if (kind === 'captions') {
        if (it.value === '__file') { el.file.click(); return }
        if (it.value === '__ext') useExternal(true)
        else setSubtitles(it.value)
      }
      closeMenus()
    })
    listen(el.file, 'change', async () => {
      const f = el.file.files && el.file.files[0]
      el.file.value = ''
      if (!f) return
      try {
        const ok = loadSubtitleText(await f.text(), f.name)
        if (!ok) throw new Error('empty')
      } catch (e) {
        el.captionValue.textContent = 'File lỗi'
        setTimeout(renderCaptions, 2000)
        emit('subtitleerror', { file: f.name })
      }
    })
    listen(document, 'pointerdown', (e) => {
      if (menuOpen() && !el.menu.contains(e.target) && !el.sub.contains(e.target) && !el.settings.contains(e.target)) closeMenus()
    })

    /* ----- Ẩn/hiện thanh điều khiển ----- */
    function showControls(keep) {
      host.classList.remove('controls-hidden')
      clearTimeout(hideTimer)
      if (keep || !S.playing || menuOpen() || S.ad) return
      hideTimer = setTimeout(() => { if (S.playing && !menuOpen()) host.classList.add('controls-hidden') }, 3000)
    }
    listen(host, 'pointermove', () => showControls())
    listen(host, 'pointerdown', () => showControls())
    listen(host, 'pointerleave', () => { if (S.playing && !menuOpen()) { clearTimeout(hideTimer); hideTimer = setTimeout(() => host.classList.add('controls-hidden'), 800) } })

    /* ----- Sự kiện giao diện ----- */
    listen(el.click, 'click', () => {
      host.focus({ preventScroll: true })
      if (menuOpen()) return closeMenus()
      if (isTouch() && host.classList.contains('controls-hidden')) return showControls()
      togglePlay(); showControls()
    })
    listen(el.click, 'dblclick', () => { if (!isTouch()) toggleFullscreen() })
    listen(el.play, 'click', togglePlay)
    listen(el.mute, 'click', toggleMute)
    listen(el.vol, 'input', () => setVolume(Number(el.vol.value) / 100))
    listen(el.back, 'click', () => seekBy(-10))
    listen(el.fwd, 'click', () => seekBy(10))
    listen(el.cc, 'click', toggleCaptions)
    listen(el.full, 'click', toggleFullscreen)
    listen(el.statsBtn, 'click', (e) => {
      e.stopPropagation()
      el.stats.classList.toggle('open')
      el.statsBtn.classList.toggle('active', el.stats.classList.contains('open'))
      sync()
    })

    // Thanh tua
    const seekTime = () => (Number(el.seek.value) / 1000) * (S.duration || 0)
    listen(el.seek, 'pointerdown', () => { S.dragging = true; el.wrap.classList.add('dragging') })
    listen(el.seek, 'input', () => {
      const pct = Number(el.seek.value) / 10
      el.fill.style.width = pct + '%'
      el.thumb.style.left = pct + '%'
      el.cur.textContent = fmt(seekTime())
      el.preview.textContent = fmt(seekTime())
      el.preview.style.left = pct + '%'
      if (!S.dragging) seekTo(seekTime()) // dùng phím mũi tên trên thanh tua
    })
    const endDrag = () => {
      if (!S.dragging) return
      S.dragging = false
      el.wrap.classList.remove('dragging')
      seekTo(seekTime())
    }
    listen(el.seek, 'change', endDrag)
    listen(window, 'pointerup', endDrag)
    listen(el.wrap, 'pointermove', (e) => {
      const r = el.wrap.getBoundingClientRect()
      const x = clamp(e.clientX - r.left, 0, r.width)
      el.preview.style.left = x + 'px'
      el.preview.textContent = fmt((x / (r.width || 1)) * (S.duration || 0))
    })

    // Phím tắt
    listen(host, 'keydown', (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return
      const t = e.target
      const isRange = t.matches && t.matches('input[type=range]')
      const isBtn = t.matches && t.matches('button')
      const k = e.key
      if (k === 'Escape') { if (menuOpen()) { closeMenus(); e.preventDefault() } return }
      if (k.toLowerCase() === 'k' || (k === ' ' && !isBtn && !isRange)) togglePlay()
      else if (k === 'ArrowLeft' && !isRange) seekBy(-10)
      else if (k === 'ArrowRight' && !isRange) seekBy(10)
      else if (k === 'ArrowUp' && !isRange) setVolume(S.volume + 0.1)
      else if (k === 'ArrowDown' && !isRange) setVolume(S.volume - 0.1)
      else if (k.toLowerCase() === 'm') toggleMute()
      else if (k.toLowerCase() === 'c') toggleCaptions()
      else if (k.toLowerCase() === 'f') toggleFullscreen()
      else return
      e.preventDefault()
      showControls()
    })

    /* ----- Khởi tạo SDK ----- */
    const EVENTS = [
      'PLAYER_CRITICALPATHREADY', 'PLAYER_START', 'PLAYER_END', 'PLAYER_VIDEOCHANGE', 'PLAYER_VOLUMECHANGE',
      'PLAYER_PLAYBACKSPEEDCHANGE', 'PLAYER_PRESENTATIONMODECHANGE', 'PLAYER_ERROR',
      'VIDEO_PLAY', 'VIDEO_PLAYING', 'VIDEO_PAUSE', 'VIDEO_END', 'VIDEO_START', 'VIDEO_TIMECHANGE',
      'VIDEO_DURATIONCHANGE', 'VIDEO_BUFFERING', 'VIDEO_SEEKEND', 'VIDEO_QUALITIESREADY',
      'VIDEO_QUALITYCHANGE', 'VIDEO_SUBTITLESREADY', 'VIDEO_SUBTITLESCHANGE', 'AD_START', 'AD_END'
    ]
    const LEGACY = ['play', 'pause', 'playing', 'waiting', 'end', 'timeupdate', 'volumechange']
    function bindEvents() {
      const consts = (window.dailymotion && window.dailymotion.events) || {}
      const names = new Set(EVENTS.map((n) => consts[n] || n.toLowerCase()).concat(LEGACY))
      names.forEach((n) => { try { dm.on(n, scheduleSync) } catch (e) { /* tên event không hỗ trợ */ } })
    }

    const ready = loadSdk(playerId)
      .then((sdk) => {
        if (destroyed) return null
        const params = {}
        if (autoplay) params.autoplay = true
        if (opts.startTime) params.startTime = opts.startTime
        if (opts.loop) params.loop = true
        const cfg = { video: videoId }
        if (Object.keys(params).length) cfg.params = params
        return sdk.createPlayer(mountId, cfg)
      })
      /*.then((p) => {
        if (!p || destroyed) return api
        dm = p
        S.ready = true
        bindEvents()
        const iv = setInterval(() => { if (!document.hidden) sync() }, 500)
        cleanups.push(() => clearInterval(iv))
        return sync().then(() => {
          renderBuffering()
          if (wantPlay || autoplay) {
            wantPlay = false
            S.playing = true
            if (S.ended) { call('seek', 0); S.ended = false }
            call('play')
            renderPlay()
            scheduleSync()
          }
          emit('ready')
          if (typeof opts.onReady === 'function') opts.onReady(api)
          return api
        })
      })*/
      .then((p) => {
        if (!p || destroyed) return api
        dm = p
        S.ready = true
        bindEvents()
        const iv = setInterval(() => { if (!document.hidden) sync() }, 500)
        cleanups.push(() => clearInterval(iv))
        return sync().then(() => {
          renderBuffering()
          if (autoplay) call('play')
          emit('ready')
          if (typeof opts.onReady === 'function') opts.onReady(api)
          return api
        })
      })
      .catch((err) => {
        console.error(err)
        el.buffering.classList.remove('show')
        emit('error', { error: err })
        if (typeof opts.onError === 'function') opts.onError(err)
        throw err
      })
    ready.catch(() => {}) // tránh "unhandled rejection" nếu người dùng không bắt lỗi

    renderVolume(); renderProgress(); renderMenuValues()
    showControls(true)

    /* ----- API công khai ----- */
    function destroy() {
      destroyed = true
      clearTimeout(hideTimer); clearTimeout(syncTimer)
      cleanups.forEach((fn) => { try { fn() } catch (e) {} })
      try { dm && dm.destroy && dm.destroy() } catch (e) {}
      host.innerHTML = ''
      host.classList.remove('player', 'controls-hidden', 'is-ad', 'is-fullscreen')
      delete host.__dmPlayer
    }
    const api = {
      host, ready,
      get dm() { return dm },
      play: () => { call('play'); S.playing = true; renderPlay(); scheduleSync() },
      pause: () => { call('pause'); S.playing = false; renderPlay(); scheduleSync() },
      togglePlay, seekTo, seekBy, setVolume, setQuality, setSpeed, setSubtitles, loadSubtitleText,
      toggleFullscreen,
      setSource(id) {
        S.started = false; S.ended = false; S.ext = null; S.extOn = false
        el.poster.classList.remove('gone')
        call('loadContent', { video: id })
        renderCaptions(); renderCaptionText(); scheduleSync()
      },
      async getMediaInfo() {
        const s = (dm && (await dm.getState())) || {}
        return {
          qualities: s.videoQualitiesList || [], currentQuality: s.videoQuality,
          subtitles: s.videoSubtitlesList || [], currentSubtitle: s.videoSubtitles,
          speed: s.playerPlaybackSpeed, duration: s.videoDuration, time: s.videoTime
        }
      },
      getState: () => (dm ? dm.getState() : Promise.resolve(null)),
      on: (t, f) => host.addEventListener(t, f),
      off: (t, f) => host.removeEventListener(t, f),
      destroy
    }
    host.__dmPlayer = api
    return api
  }

  window[NS] = { version: '2.0.0', create }

  // Tự khởi tạo mọi phần tử [data-dailymotion-id] nếu thẻ script có data-player-id
  if (SCRIPT && SCRIPT.dataset.playerId) {
    const run = () => document.querySelectorAll('[data-dailymotion-id]').forEach((n) => {
      try { create(n) } catch (e) { console.error(e) }
    })
    document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', run) : run()
  }
	})()
