// Shared 3-Pane Interactive Studio Shell for the @holtjs/stage 3D Examples (each example picks its own backend with `createEngine()`).
// - Left Pane: Collapsible searchable directory of all 3D examples (`./manifest.json`) for instant 1-click switching.
// - Center Pane: Live 60 FPS WebGPU (or automatic 30 FPS Z-buffered Canvas2D 3D fallback) viewport with OrbitControls3D,
//   Play/Pause toggle, Reset View (`R`), and drag-vs-click disambiguation.
// - Right Pane: Built-in syntax-highlighted Source Code Inspector (`Scene JS` + `Full HTML` tabs, 1-click Copy & GitHub link).
// - `?capture=1` mode: Bypasses all studio chrome to preserve the exact 800x450 CSS (1600x900 @2x) headless capture frame.
import { isSoftwareWebGpuAdapter3D, OrbitControls3D } from "@holtjs/stage/entity";
const params = new URLSearchParams(window.location.search);
const IS_CAPTURE = params.get("capture") === "1" || params.get("capture") === "true";
const SHOW_HUD_PARAM = params.get("hud") === "1" || params.get("hud") === "true";
const FORCE_FALLBACK = params.get("fallback") === "1" || params.get("fallback") === "true";
if (IS_CAPTURE && !SHOW_HUD_PARAM) {
	const cleanCaptureStyle = document.createElement("style");
	cleanCaptureStyle.textContent = "body > :not(canvas):not(script):not(style):not([data-holt-canvas-ui]) { display: none !important; }";
	(document.head || document.documentElement).appendChild(cleanCaptureStyle);
}
// `?backend=webgpu|webgl2|software` (or `?fallback=1`) forces a backend for every `createEngine()` on the page; without
// it each example's `createEngine()` picks one itself. The shell never stands in for `navigator.gpu`: an example runs
// here exactly as its code runs when copied into a page of your own.
const BACKEND_PARAM = (params.get("backend") || "").toLowerCase();
if (FORCE_FALLBACK || BACKEND_PARAM === "software") {
	window.__HOLT_STAGE_BACKEND_PREFERENCE__ = "software";
} else if (BACKEND_PARAM === "webgl2" || BACKEND_PARAM === "webgpu") {
	window.__HOLT_STAGE_BACKEND_PREFERENCE__ = BACKEND_PARAM;
}
// The engine's automatic backend selection skips software WebGPU adapters in favour of WebGL2. Headless captures
// (`?capture=1`) run Chromium on a software adapter on purpose to verify the WebGPU path, so they opt back in.
if (IS_CAPTURE) {
	window.__HOLT_STAGE_ALLOW_SOFTWARE_WEBGPU__ = true;
}
// The engine says once, on the console, when a scene uses something the active backend does not have (a filter WebGL2
// lacks, a material written in WGSL only, a compute kernel). The studio repeats those lines on the page, so a visitor
// whose browser has no WebGPU reads what is missing from the picture instead of guessing.
const backendGaps = {
	backend: "",
	items: []
};
function describeBackendGap(text) {
	let m = /^\[@holtjs\/stage\] (.+?) has no effect: the (\w+) backend does not implement it/.exec(text);
	if (m) return {
		backend: m[2],
		item: m[1]
	};
	m = /^\[(?:@holtjs\/)?stage\] .*\bthe (\w+) backend (does not draw|cannot run compute)/.exec(text);
	if (!m) return null;
	if (m[2] === "cannot run compute") return {
		backend: m[1],
		item: "compute kernels"
	};
	if (text.includes("gpuInstanceBuffer")) return {
		backend: m[1],
		item: "instances moved by a compute kernel"
	};
	return {
		backend: m[1],
		item: "a material written in WGSL only"
	};
}
function renderBackendGaps() {
	const pane = document.getElementById("holt-center-pane");
	if (IS_CAPTURE || !pane || backendGaps.items.length === 0) return;
	let strip = document.getElementById("holt-backend-gaps");
	if (!strip) {
		strip = document.createElement("div");
		strip.id = "holt-backend-gaps";
		strip.setAttribute("data-needs-webgpu", "");
		strip.style.cssText = "position:absolute;left:12px;right:12px;bottom:10px;z-index:70;padding:8px 12px;border-radius:8px;cursor:pointer;" + "background:rgba(15,23,42,0.94);border:1px solid rgba(251,191,36,0.55);color:#fde68a;" + "font:600 11.5px/1.45 system-ui,-apple-system,sans-serif;";
		strip.title = "Click to hide";
		strip.addEventListener("click", () => strip.remove());
		pane.appendChild(strip);
	}
	const name = backendGaps.backend === "webgl2" ? "WebGL2" : backendGaps.backend === "software" ? "the software rasterizer" : backendGaps.backend;
	strip.textContent = `Running on ${name}, which does not have everything this example uses. Not shown here: ${backendGaps.items.join(", ")}. ` + "A browser with WebGPU draws all of it.";
}
if (!IS_CAPTURE) {
	const originalWarn = console.warn.bind(console);
	console.warn = (...args) => {
		originalWarn(...args);
		const gap = describeBackendGap(args.map(String).join(" "));
		if (gap && !backendGaps.items.includes(gap.item)) {
			backendGaps.backend = gap.backend;
			backendGaps.items.push(gap.item);
			renderBackendGaps();
		}
	};
}
let currentStageScale = 1;
let activeResetFn = null;
let activeTogglePlayFn = null;
let activeToggleFxFn = null;
let mountedInteractive = false;
let updateScaleFn = null;
function readMeta(name, fallback = "") {
	const el = document.querySelector(`meta[name="${name}"]`);
	return el && el.getAttribute("content") || fallback;
}
function resolveCurrentSlug() {
	const fromMeta = readMeta("holt-example-slug", "");
	if (fromMeta) return fromMeta;
	const m = /\/([^/?#]+)\.html$/i.exec(window.location.pathname);
	return m ? m[1] : "";
}
function escapeHtml(str) {
	return String(str).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}
const JS_KEYWORDS = new Set([
	"import",
	"from",
	"export",
	"default",
	"const",
	"let",
	"var",
	"function",
	"async",
	"await",
	"return",
	"if",
	"else",
	"for",
	"while",
	"do",
	"switch",
	"case",
	"break",
	"continue",
	"new",
	"class",
	"extends",
	"try",
	"catch",
	"finally",
	"throw",
	"typeof",
	"instanceof",
	"in",
	"of",
	"true",
	"false",
	"null",
	"undefined",
	"this",
	"super",
	"void"
]);
const TOKEN_RE = /(\/\*[\s\S]*?\*\/|<!--[\s\S]*?-->|\/\/[^\n]*)|(`(?:\\[\s\S]|[^`])*`|'(?:\\.|[^'\n])*'|"(?:\\.|[^"\n])*")|\b(\d+(?:\.\d+)?(?:e[+-]?\d+)?|0x[0-9a-fA-F]+)\b|\b([A-Za-z_$][A-Za-z0-9_$]*)\b/g;
function highlightCodeLine(line) {
	let out = "";
	let last = 0;
	TOKEN_RE.lastIndex = 0;
	let m;
	while ((m = TOKEN_RE.exec(line)) !== null) {
		if (m.index > last) {
			out += escapeHtml(line.slice(last, m.index));
		}
		const [full, commentTok, strTok, numTok, idTok] = m;
		if (commentTok !== undefined) {
			out += `<span class="hl-com">${escapeHtml(full)}</span>`;
		} else if (strTok !== undefined) {
			out += `<span class="hl-str">${escapeHtml(full)}</span>`;
		} else if (numTok !== undefined) {
			out += `<span class="hl-num">${escapeHtml(full)}</span>`;
		} else if (idTok !== undefined) {
			if (JS_KEYWORDS.has(idTok)) {
				out += `<span class="hl-kw">${escapeHtml(full)}</span>`;
			} else if (/3D$/.test(idTok) || /^[A-Z]/.test(idTok) || idTok === "createEngine") {
				out += `<span class="hl-ty">${escapeHtml(full)}</span>`;
			} else {
				out += escapeHtml(full);
			}
		} else {
			out += escapeHtml(full);
		}
		last = m.index + full.length;
	}
	if (last < line.length) {
		out += escapeHtml(line.slice(last));
	}
	return out;
}
function renderHighlightedCode(codeText) {
	const normalized = String(codeText || "").replace(/\r\n/g, "\n").replace(/\s+$/, "");
	const lines = normalized.split("\n");
	const htmlLines = new Array(lines.length);
	for (let i = 0; i < lines.length; i++) {
		htmlLines[i] = `<div class="holt-code-line"><span class="holt-ln">${i + 1}</span>` + `<span class="holt-lc">${highlightCodeLine(lines[i]) || " "}</span></div>`;
	}
	return htmlLines.join("");
}
function extractInlineSceneModule(htmlSource) {
	const scriptRe = /<script\b([^>]*)>([\s\S]*?)<\/script>/gi;
	let best = "";
	let m;
	while ((m = scriptRe.exec(htmlSource)) !== null) {
		const attrs = m[1] || "";
		const body = m[2] || "";
		if (/\bsrc\s*=/i.test(attrs)) continue;
		if (/type\s*=\s*["']importmap["']/i.test(attrs)) continue;
		if (body.trim().length > best.length) {
			best = body;
		}
	}
	if (!best) return htmlSource;
	const rawLines = best.replace(/\r\n/g, "\n").replace(/^\n+/, "").replace(/\s+$/, "").split("\n");
	let minIndent = Infinity;
	for (const ln of rawLines) {
		if (!ln.trim()) continue;
		const lm = /^(\s*)/.exec(ln);
		const lead = lm && lm[1] ? lm[1].length : 0;
		if (lead < minIndent) minIndent = lead;
	}
	if (!Number.isFinite(minIndent) || minIndent <= 0) return rawLines.join("\n");
	return rawLines.map((ln) => ln.length >= minIndent ? ln.slice(minIndent) : ln).join("\n");
}
function updateRuntimeBadge({ backend, isFallback, reason, fps, paused }) {
	const pill = document.getElementById("holt-runtime-pill");
	if (!pill) return;
	const fpsStr = paused ? "Paused" : fps > 0 ? `${Math.round(fps)} FPS` : "Live";
	if (isFallback || backend === "software") {
		pill.className = "holt-runtime-pill is-fallback";
		pill.textContent = `2D Fallback · ${fpsStr}`;
		pill.title = `Interactive CPU/Canvas2D 3D Software Fallback — ${reason || "WebGPU & WebGL2 unavailable"}`;
	} else if (backend === "webgl2") {
		pill.className = "holt-runtime-pill is-webgl2";
		pill.textContent = `WebGL2 · ${fpsStr}`;
		pill.title = reason ? `Hardware WebGL2 3D PBR Renderer Active (${reason})` : "Hardware WebGL2 3D PBR Renderer Active";
	} else {
		pill.className = "holt-runtime-pill is-webgpu";
		pill.textContent = `WebGPU · ${fpsStr}`;
		pill.title = "Hardware WebGPU 3D Renderer Active";
	}
}
function updatePlayButtonUi(isPlaying) {
	const btn = document.getElementById("holt-play-btn");
	if (!btn) return;
	btn.textContent = isPlaying ? "❚❚ Pause" : "▶ Play";
	btn.classList.toggle("is-active", Boolean(isPlaying));
}
function showDiagnosticBanner(message) {
	if (IS_CAPTURE) return;
	setupStudioChrome();
	const box = document.getElementById("holt-stage-box") || document.body;
	let banner = document.getElementById("holt-fallback-diagnostic");
	if (!banner) {
		banner = document.createElement("div");
		banner.id = "holt-fallback-diagnostic";
		banner.style.cssText = "position:absolute;left:16px;right:16px;top:50%;transform:translateY(-50%);z-index:80;" + "padding:14px 18px;border-radius:10px;background:rgba(15,23,42,0.95);" + "border:1px solid rgba(251,191,36,0.55);color:#f8fafc;" + "font:600 12px/1.45 system-ui,-apple-system,sans-serif;";
		box.appendChild(banner);
	}
	banner.textContent = `3D Scene Notice: ${message}`;
	updateRuntimeBadge({
		isFallback: true,
		reason: message,
		fps: 0,
		paused: false
	});
}
function readDrawerPref(key, defaultOpen) {
	try {
		const v = window.sessionStorage.getItem(key);
		if (v === "1") return true;
		if (v === "0") return false;
	} catch {}
	return defaultOpen;
}
function writeDrawerPref(key, isOpen) {
	try {
		window.sessionStorage.setItem(key, isOpen ? "1" : "0");
	} catch {}
}
function buildExampleHref(slug) {
	const q = new URLSearchParams();
	if (FORCE_FALLBACK) q.set("fallback", "1");
	if (BACKEND_PARAM) q.set("backend", BACKEND_PARAM);
	const qs = q.toString();
	return `./${slug}.html${qs ? `?${qs}` : ""}`;
}
async function populateExamplesSidebar(currentSlug) {
	const listEl = document.getElementById("holt-ex-list");
	const countEl = document.getElementById("holt-ex-count");
	const filterEl = document.getElementById("holt-ex-filter");
	const prevBtn = document.getElementById("holt-prev-ex");
	const nextBtn = document.getElementById("holt-next-ex");
	if (!listEl) return;
	let items = [];
	try {
		const res = await fetch("./manifest.json");
		if (res.ok) {
			const parsed = await res.json();
			if (Array.isArray(parsed)) items = parsed;
		}
	} catch {}
	if (items.length === 0) {
		listEl.innerHTML = `<div class="holt-ex-empty">Run via HTTP server to browse all examples.</div>`;
		return;
	}
	// Sort newest wave first (#45 -> #01) so latest capabilities sit at the top.
	const ordered = [...items].sort((a, b) => Number(b.number || 0) - Number(a.number || 0));
	if (countEl) countEl.textContent = String(ordered.length);
	const curIdx = ordered.findIndex((it) => it.slug === currentSlug);
	if (prevBtn) {
		const newer = curIdx > 0 ? ordered[curIdx - 1] : ordered[ordered.length - 1];
		if (newer) {
			prevBtn.href = buildExampleHref(newer.slug);
			prevBtn.title = `Previous in list: #${newer.number} ${newer.title}`;
		}
	}
	if (nextBtn) {
		const older = curIdx >= 0 && curIdx + 1 < ordered.length ? ordered[curIdx + 1] : ordered[0];
		if (older) {
			nextBtn.href = buildExampleHref(older.slug);
			nextBtn.title = `Next in list: #${older.number} ${older.title}`;
		}
	}
	const renderList = (query) => {
		const q = String(query || "").trim().toLowerCase();
		const filtered = !q ? ordered : ordered.filter((it) => {
			const hay = `${it.number} ${it.slug} ${it.title} ${it.category || ""} ${(it.subpaths || []).join(" ")} ${it.summary || ""}`.toLowerCase();
			return hay.includes(q);
		});
		if (filtered.length === 0) {
			listEl.innerHTML = `<div class="holt-ex-empty">No examples matching "${escapeHtml(query)}".</div>`;
			return;
		}
		listEl.innerHTML = filtered.map((it) => {
			const active = it.slug === currentSlug;
			const shortSubs = (it.subpaths || []).slice(0, 3).map((s) => s.replace("@holtjs/stage", ".")).join(" · ");
			return `<a class="holt-ex-item${active ? " is-active" : ""}" href="${escapeHtml(buildExampleHref(it.slug))}" data-slug="${escapeHtml(it.slug)}">` + `<div class="holt-ex-item-top">` + `<span class="holt-ex-num">#${escapeHtml(it.number)}</span>` + `<span class="holt-ex-ver">${escapeHtml(it.version || "")}</span>` + `<span class="holt-ex-subs">${escapeHtml(shortSubs)}</span>` + `</div>` + `<div class="holt-ex-title">${escapeHtml(it.title)}</div>` + `</a>`;
		}).join("");
	};
	renderList("");
	// Restore sidebar scroll position across clicks, or center active item on initial visit.
	try {
		const savedScroll = window.sessionStorage.getItem("holt_studio_ex_scroll");
		if (savedScroll !== null) {
			listEl.scrollTop = Number(savedScroll) || 0;
			const activeEl = listEl.querySelector(".holt-ex-item.is-active");
			if (activeEl) {
				const er = activeEl.getBoundingClientRect();
				const lr = listEl.getBoundingClientRect();
				if (er.top < lr.top || er.bottom > lr.bottom) {
					activeEl.scrollIntoView({ block: "nearest" });
				}
			}
		} else {
			const act = listEl.querySelector(".holt-ex-item.is-active");
			if (act) act.scrollIntoView({ block: "center" });
		}
	} catch {
		const act = listEl.querySelector(".holt-ex-item.is-active");
		if (act) act.scrollIntoView({ block: "center" });
	}
	listEl.addEventListener("scroll", () => {
		try {
			window.sessionStorage.setItem("holt_studio_ex_scroll", String(Math.round(listEl.scrollTop)));
		} catch {}
	}, { passive: true });
	if (filterEl) {
		filterEl.addEventListener("input", () => {
			renderList(filterEl.value);
		});
	}
}
async function populateSourceDrawer(currentSlug, githubHref) {
	const codeBody = document.getElementById("holt-code-body");
	const tabJs = document.getElementById("holt-tab-js");
	const tabHtml = document.getElementById("holt-tab-html");
	const copyBtn = document.getElementById("holt-copy-code");
	const ghLink = document.getElementById("holt-gh-link");
	if (!codeBody) return;
	if (ghLink) ghLink.href = githubHref;
	let fullHtml = "";
	try {
		const cleanUrl = window.location.pathname || `./${currentSlug}.html`;
		const res = await fetch(cleanUrl);
		if (res.ok) {
			fullHtml = await res.text();
		}
	} catch {}
	if (!fullHtml) {
		fullHtml = "<!doctype html>\n" + document.documentElement.outerHTML;
	}
	const sceneJs = extractInlineSceneModule(fullHtml);
	let activeTab = "js";
	const cachedHtml = {
		js: "",
		html: ""
	};
	const applyTab = (tab) => {
		activeTab = tab;
		if (tabJs) tabJs.classList.toggle("is-active", tab === "js");
		if (tabHtml) tabHtml.classList.toggle("is-active", tab === "html");
		if (!cachedHtml[tab]) {
			cachedHtml[tab] = renderHighlightedCode(tab === "js" ? sceneJs : fullHtml);
		}
		codeBody.innerHTML = cachedHtml[tab];
		codeBody.scrollTop = 0;
	};
	if (tabJs) tabJs.addEventListener("click", () => applyTab("js"));
	if (tabHtml) tabHtml.addEventListener("click", () => applyTab("html"));
	if (copyBtn) {
		copyBtn.addEventListener("click", async () => {
			const raw = activeTab === "js" ? sceneJs : fullHtml;
			try {
				await navigator.clipboard.writeText(raw);
				copyBtn.textContent = "Copied ✓";
				setTimeout(() => {
					copyBtn.textContent = "Copy";
				}, 1400);
			} catch {
				copyBtn.textContent = "Unavailable";
				setTimeout(() => {
					copyBtn.textContent = "Copy";
				}, 1400);
			}
		});
	}
	applyTab("js");
}
function setupStudioChrome() {
	if (IS_CAPTURE) return;
	if (document.getElementById("holt-studio-shell")) return;
	const title = readMeta("holt-example-title", document.title || "3D WebGPU Example");
	const version = readMeta("holt-example-version", "v0.83.0");
	const slug = resolveCurrentSlug();
	const onDocsSite = window.location.pathname.includes("/stage/examples/");
	const docsHref = onDocsSite ? "/stage/examples/#3d-webgpu-gallery" : "./index.html";
	const sourceHref = slug ? `https://github.com/botiverse-play/stage/blob/main/examples/3d/${slug}.html` : "https://github.com/botiverse-play/stage/tree/main/examples/3d";
	const isDesktopLeft = window.innerWidth >= 960;
	const isDesktopRight = window.innerWidth >= 1180;
	let leftOpen = isDesktopLeft ? readDrawerPref("holt_studio_left_open", true) : false;
	let rightOpen = isDesktopRight ? readDrawerPref("holt_studio_right_open", true) : false;
	const style = document.createElement("style");
	style.textContent = `
    html.holt-interactive, html.holt-interactive body {
      margin: 0 !important;
      padding: 0 !important;
      width: 100vw !important;
      height: 100vh !important;
      overflow: hidden !important;
      background: #080c14 !important;
      display: flex !important;
      flex-direction: column !important;
      font-family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif !important;
      color: #e2e8f0;
    }
    #holt-studio-bar {
      flex: 0 0 44px;
      height: 44px;
      padding: 0 12px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      background: #0e1422;
      border-bottom: 1px solid rgba(148, 163, 184, 0.16);
      font: 600 12.5px/1 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
      color: #e2e8f0;
      z-index: 9999;
      user-select: none;
    }
    .holt-bar-left, .holt-bar-right {
      display: flex;
      align-items: center;
      gap: 6px;
      min-width: 0;
    }
    .holt-bar-left {
      flex: 1 1 auto;
    }
    .holt-bar-right {
      flex: 0 0 auto;
    }
    .holt-bar-title {
      font-weight: 700;
      color: #f8fafc;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      margin-left: 2px;
    }
    .holt-bar-ver {
      padding: 3px 7px;
      border-radius: 999px;
      background: rgba(166, 226, 54, 0.14);
      border: 1px solid rgba(166, 226, 54, 0.42);
      color: #b6ef48;
      font: 800 11px/1 ui-monospace, SFMono-Regular, Menlo, monospace;
      flex-shrink: 0;
    }
    .holt-runtime-pill {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      padding: 4px 9px;
      border-radius: 999px;
      font: 700 11px/1 ui-monospace, SFMono-Regular, Menlo, monospace;
      white-space: nowrap;
      flex-shrink: 0;
    }
    .holt-runtime-pill.is-webgpu {
      background: rgba(16, 185, 129, 0.16);
      border: 1px solid rgba(52, 211, 153, 0.48);
      color: #a7f3d0;
    }
    .holt-runtime-pill.is-webgl2 {
      background: rgba(14, 165, 233, 0.18);
      border: 1px solid rgba(56, 189, 248, 0.56);
      color: #bae6fd;
    }
    .holt-runtime-pill.is-fallback {
      background: rgba(245, 158, 11, 0.18);
      border: 1px solid rgba(251, 191, 36, 0.62);
      color: #fde68a;
    }
    .holt-bar-btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 5px;
      height: 28px;
      padding: 0 10px;
      border-radius: 7px;
      background: #151d2e;
      border: 1px solid rgba(148, 163, 184, 0.22);
      color: #e2e8f0;
      text-decoration: none;
      font: 600 12px/1 system-ui, -apple-system, sans-serif;
      cursor: pointer;
      flex-shrink: 0;
      transition: border-color 0.12s ease, background 0.12s ease, color 0.12s ease;
    }
    .holt-bar-btn:hover {
      border-color: rgba(182, 239, 72, 0.6);
      color: #f8fafc;
      background: #1b253b;
    }
    .holt-bar-btn.is-active {
      background: rgba(166, 226, 54, 0.15);
      border-color: rgba(182, 239, 72, 0.55);
      color: #d9f99d;
    }
    .holt-bar-btn-icon {
      padding: 0 7px;
      font-weight: 700;
    }
    .holt-count-pill {
      padding: 1.5px 5.5px;
      border-radius: 999px;
      background: rgba(148, 163, 184, 0.18);
      color: #cbd5e1;
      font: 700 10.5px/1 ui-monospace, SFMono-Regular, Menlo, monospace;
    }
    #holt-studio-shell {
      flex: 1 1 auto;
      min-height: 0;
      position: relative;
      display: flex;
      overflow: hidden;
      background: #080c14;
    }
    /* Left Examples Explorer Sidebar */
    #holt-left-drawer {
      flex: 0 0 252px;
      width: 252px;
      display: flex;
      flex-direction: column;
      min-height: 0;
      background: #0c121e;
      border-right: 1px solid rgba(148, 163, 184, 0.16);
      z-index: 60;
    }
    #holt-left-drawer.is-closed {
      display: none;
    }
    .holt-drawer-head {
      flex: 0 0 auto;
      padding: 9px 10px;
      border-bottom: 1px solid rgba(148, 163, 184, 0.14);
      display: flex;
      flex-direction: column;
      gap: 7px;
    }
    .holt-drawer-title-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      font-size: 11px;
      font-weight: 700;
      letter-spacing: 0.04em;
      text-transform: uppercase;
      color: #94a3b8;
    }
    .holt-docs-link {
      color: #7dd3fc;
      text-decoration: none;
      font-weight: 600;
      text-transform: none;
      letter-spacing: 0;
      font-size: 11.5px;
    }
    .holt-docs-link:hover {
      text-decoration: underline;
    }
    #holt-ex-filter {
      width: 100%;
      height: 29px;
      padding: 0 9px;
      border-radius: 6px;
      border: 1px solid rgba(148, 163, 184, 0.22);
      background: #131b2c;
      color: #f8fafc;
      font: 500 12px/1 system-ui, -apple-system, sans-serif;
      outline: none;
    }
    #holt-ex-filter:focus {
      border-color: rgba(56, 189, 248, 0.68);
    }
    #holt-ex-list {
      flex: 1 1 auto;
      min-height: 0;
      overflow-y: auto;
      padding: 6px;
      display: flex;
      flex-direction: column;
      gap: 3px;
    }
    .holt-ex-item {
      display: block;
      padding: 7px 9px;
      border-radius: 7px;
      border: 1px solid transparent;
      text-decoration: none;
      color: #cbd5e1;
      transition: background 0.1s ease, border-color 0.1s ease;
    }
    .holt-ex-item:hover {
      background: rgba(30, 41, 59, 0.72);
      color: #f8fafc;
    }
    .holt-ex-item.is-active {
      background: rgba(166, 226, 54, 0.11);
      border-color: rgba(182, 239, 72, 0.42);
      color: #f8fafc;
    }
    .holt-ex-item-top {
      display: flex;
      align-items: center;
      gap: 5px;
      margin-bottom: 4px;
      font: 700 10.5px/1 ui-monospace, SFMono-Regular, Menlo, monospace;
    }
    .holt-ex-num {
      color: #b6ef48;
    }
    .holt-ex-ver {
      color: #64748b;
    }
    .holt-ex-subs {
      color: #38bdf8;
      margin-left: auto;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .holt-ex-title {
      font-size: 12px;
      font-weight: 600;
      line-height: 1.32;
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }
    .holt-ex-empty {
      padding: 18px 10px;
      text-align: center;
      font-size: 12px;
      color: #64748b;
    }
    /* Center Live 3D Stage Pane */
    #holt-center-pane {
      flex: 1 1 auto;
      min-width: 0;
      min-height: 0;
      position: relative;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      overflow: hidden;
      background: radial-gradient(circle at 50% 45%, #131c2e 0%, #080c14 78%);
    }
    #holt-stage-box {
      position: relative;
      width: 800px;
      height: 450px;
      flex: 0 0 auto;
      overflow: hidden;
      border-radius: 10px;
      border: 1px solid rgba(248, 250, 252, 0.15);
      transform-origin: center center;
      cursor: grab;
    }
    #holt-stage-box:active {
      cursor: grabbing;
    }
    html.holt-clean-canvas #holt-stage-box > :not(canvas):not(script):not(style):not([data-holt-canvas-ui]) {
      display: none !important;
    }
    /* Right Source Code Inspector Drawer */
    #holt-right-drawer {
      flex: 0 0 388px;
      width: 388px;
      display: flex;
      flex-direction: column;
      min-height: 0;
      background: #0b101b;
      border-left: 1px solid rgba(148, 163, 184, 0.16);
      z-index: 60;
    }
    #holt-right-drawer.is-closed {
      display: none;
    }
    .holt-code-head {
      flex: 0 0 38px;
      height: 38px;
      padding: 0 10px;
      border-bottom: 1px solid rgba(148, 163, 184, 0.14);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 6px;
      background: #0e1524;
    }
    .holt-code-tabs, .holt-code-actions {
      display: flex;
      align-items: center;
      gap: 5px;
    }
    .holt-code-tab {
      height: 25px;
      padding: 0 9px;
      border-radius: 5px;
      border: 1px solid transparent;
      background: transparent;
      color: #94a3b8;
      font: 600 11.5px/1 system-ui, -apple-system, sans-serif;
      cursor: pointer;
    }
    .holt-code-tab:hover {
      color: #f8fafc;
    }
    .holt-code-tab.is-active {
      background: #172236;
      border-color: rgba(56, 189, 248, 0.42);
      color: #e0f2fe;
    }
    .holt-mini-btn {
      display: inline-flex;
      align-items: center;
      height: 24px;
      padding: 0 8px;
      border-radius: 5px;
      border: 1px solid rgba(148, 163, 184, 0.22);
      background: #141d2f;
      color: #cbd5e1;
      text-decoration: none;
      font: 600 11px/1 system-ui, -apple-system, sans-serif;
      cursor: pointer;
    }
    .holt-mini-btn:hover {
      border-color: rgba(182, 239, 72, 0.55);
      color: #f8fafc;
    }
    #holt-code-body {
      flex: 1 1 auto;
      min-height: 0;
      overflow: auto;
      padding: 8px 0;
      font: 400 11.5px/1.55 ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
      color: #e2e8f0;
      tab-size: 2;
    }
    .holt-code-line {
      display: flex;
      padding: 0 12px 0 0;
      white-space: pre;
    }
    .holt-code-line:hover {
      background: rgba(30, 41, 59, 0.36);
    }
    .holt-ln {
      flex: 0 0 38px;
      width: 38px;
      padding-right: 10px;
      text-align: right;
      color: #475569;
      user-select: none;
    }
    .holt-lc {
      flex: 1 1 auto;
    }
    .hl-com { color: #64748b; font-style: italic; }
    .hl-str { color: #a3e635; }
    .hl-num { color: #c084fc; }
    .hl-kw  { color: #38bdf8; }
    .hl-ty  { color: #fbbf24; }
    #holt-mobile-backdrop {
      display: none;
    }
    @media (max-width: 1280px) {
      #holt-right-drawer {
        flex-basis: 360px;
        width: 360px;
      }
      #holt-left-drawer {
        flex-basis: 244px;
        width: 244px;
      }
    }
    @media (max-width: 959px) {
      #holt-left-drawer, #holt-right-drawer {
        position: absolute;
        top: 0;
        bottom: 0;
        max-width: 86vw;
      }
      #holt-left-drawer { left: 0; width: 288px; }
      #holt-right-drawer { right: 0; width: 340px; }
      #holt-mobile-backdrop.is-open {
        display: block;
        position: absolute;
        inset: 0;
        background: rgba(2, 6, 23, 0.62);
        z-index: 50;
      }
      .holt-bar-ver, #holt-reset-cam, #holt-prev-ex, #holt-next-ex {
        display: none;
      }
      .holt-bar-title {
        font-size: 11.5px;
      }
    }
    @media (max-width: 560px) {
      #holt-studio-bar {
        padding: 0 8px;
        gap: 4px;
      }
      .holt-bar-left {
        flex: 0 1 auto;
      }
      .holt-bar-title, .holt-runtime-pill {
        display: none;
      }
      .holt-bar-btn {
        padding: 0 8px;
        font-size: 11px;
      }
    }
  `;
	document.head.appendChild(style);
	document.documentElement.classList.add("holt-interactive");
	const bar = document.createElement("header");
	bar.id = "holt-studio-bar";
	bar.innerHTML = `
    <div class="holt-bar-left">
      <button type="button" class="holt-bar-btn" id="holt-toggle-left" title="Toggle Examples Directory">
        <span>☰ Examples</span>
        <span class="holt-count-pill" id="holt-ex-count">46</span>
      </button>
      <a class="holt-bar-btn holt-bar-btn-icon" id="holt-prev-ex" href="${docsHref}" title="Previous Example">‹</a>
      <a class="holt-bar-btn holt-bar-btn-icon" id="holt-next-ex" href="${docsHref}" title="Next Example">›</a>
      <span class="holt-bar-ver">${escapeHtml(version)}</span>
      <span class="holt-bar-title"></span>
    </div>
    <div class="holt-bar-right">
      <span class="holt-runtime-pill is-webgpu" id="holt-runtime-pill">Booting…</span>
      <button type="button" class="holt-bar-btn" id="holt-hud-btn" style="display:none" title="Toggle Scene Controls Overlay (H)">🎛 Controls</button>
      <button type="button" class="holt-bar-btn" id="holt-fx-btn" style="display:none" title="Toggle Post-FX Stylization Filter (F)">✦ Filter: Off</button>
      <button type="button" class="holt-bar-btn is-active" id="holt-play-btn" title="Pause / Play Live Loop (Space)">❚❚ Pause</button>
      <button type="button" class="holt-bar-btn" id="holt-reset-cam" title="Reset Camera (R)">Reset View</button>
      <button type="button" class="holt-bar-btn" id="holt-toggle-right" title="Toggle Built-In Source Code Drawer">&lt;/&gt; Source</button>
    </div>
  `;
	bar.querySelector(".holt-bar-title").textContent = title;
	const shell = document.createElement("div");
	shell.id = "holt-studio-shell";
	const leftDrawer = document.createElement("aside");
	leftDrawer.id = "holt-left-drawer";
	leftDrawer.innerHTML = `
    <div class="holt-drawer-head">
      <div class="holt-drawer-title-row">
        <span>3D Examples</span>
        <a class="holt-docs-link" href="${escapeHtml(docsHref)}">Gallery ↗</a>
      </div>
      <input type="search" id="holt-ex-filter" placeholder="Filter examples (rain, helicopter, gi…)" autocomplete="off" spellcheck="false" />
    </div>
    <div id="holt-ex-list" role="navigation" aria-label="3D Examples Directory"></div>
  `;
	const centerPane = document.createElement("main");
	centerPane.id = "holt-center-pane";
	const box = document.createElement("div");
	box.id = "holt-stage-box";
	const rightDrawer = document.createElement("aside");
	rightDrawer.id = "holt-right-drawer";
	rightDrawer.innerHTML = `
    <div class="holt-code-head">
      <div class="holt-code-tabs">
        <button type="button" class="holt-code-tab is-active" id="holt-tab-js">Scene Code</button>
        <button type="button" class="holt-code-tab" id="holt-tab-html">Full HTML</button>
      </div>
      <div class="holt-code-actions">
        <button type="button" class="holt-mini-btn" id="holt-copy-code">Copy</button>
        <a class="holt-mini-btn" id="holt-gh-link" href="${escapeHtml(sourceHref)}" target="_blank" rel="noopener">GitHub ↗</a>
      </div>
    </div>
    <div id="holt-code-body"><div class="holt-ex-empty">Loading source…</div></div>
  `;
	const backdrop = document.createElement("div");
	backdrop.id = "holt-mobile-backdrop";
	while (document.body.firstChild) {
		box.appendChild(document.body.firstChild);
	}
	centerPane.appendChild(box);
	shell.appendChild(leftDrawer);
	shell.appendChild(centerPane);
	shell.appendChild(rightDrawer);
	shell.appendChild(backdrop);
	document.body.appendChild(bar);
	document.body.appendChild(shell);
	const toggleLeftBtn = document.getElementById("holt-toggle-left");
	const toggleRightBtn = document.getElementById("holt-toggle-right");
	const syncDrawerState = () => {
		const mobile = window.innerWidth < 960;
		leftDrawer.classList.toggle("is-closed", !leftOpen);
		rightDrawer.classList.toggle("is-closed", !rightOpen);
		if (toggleLeftBtn) toggleLeftBtn.classList.toggle("is-active", leftOpen);
		if (toggleRightBtn) toggleRightBtn.classList.toggle("is-active", rightOpen);
		backdrop.classList.toggle("is-open", mobile && (leftOpen || rightOpen));
		if (updateScaleFn) updateScaleFn();
	};
	if (toggleLeftBtn) {
		toggleLeftBtn.addEventListener("click", () => {
			const mobile = window.innerWidth < 960;
			leftOpen = !leftOpen;
			if (mobile && leftOpen) rightOpen = false;
			if (!mobile) writeDrawerPref("holt_studio_left_open", leftOpen);
			syncDrawerState();
		});
	}
	if (toggleRightBtn) {
		toggleRightBtn.addEventListener("click", () => {
			const mobile = window.innerWidth < 960;
			rightOpen = !rightOpen;
			if (mobile && rightOpen) leftOpen = false;
			if (!mobile) writeDrawerPref("holt_studio_right_open", rightOpen);
			syncDrawerState();
		});
	}
	backdrop.addEventListener("click", () => {
		leftOpen = false;
		rightOpen = false;
		syncDrawerState();
	});
	updateScaleFn = () => {
		const rect = centerPane.getBoundingClientRect();
		const availW = Math.max(240, (rect.width || window.innerWidth) - 20);
		const availH = Math.max(160, (rect.height || window.innerHeight - 44) - 20);
		currentStageScale = Math.max(.25, Math.min(availW / 800, availH / 450));
		// Always keep translateZ(0) so position:fixed HUD children inside #holt-stage-box stay contained even at scale(1)!
		box.style.transform = `translateZ(0) scale(${currentStageScale.toFixed(4)})`;
	};
	if (typeof ResizeObserver === "function") {
		new ResizeObserver(() => updateScaleFn()).observe(centerPane);
	}
	let wasMobileViewport = window.innerWidth < 960;
	window.addEventListener("resize", () => {
		const nowMobile = window.innerWidth < 960;
		if (nowMobile && !wasMobileViewport) {
			leftOpen = false;
			rightOpen = false;
			syncDrawerState();
		}
		wasMobileViewport = nowMobile;
		updateScaleFn();
	});
	syncDrawerState();
	renderBackendGaps();
	void populateExamplesSidebar(slug);
	void populateSourceDrawer(slug, sourceHref);
	const resetBtn = document.getElementById("holt-reset-cam");
	if (resetBtn) {
		resetBtn.addEventListener("click", () => {
			if (activeResetFn) activeResetFn();
		});
	}
	const playBtn = document.getElementById("holt-play-btn");
	if (playBtn) {
		playBtn.addEventListener("click", () => {
			if (activeTogglePlayFn) activeTogglePlayFn();
		});
	}
	const fxBtn = document.getElementById("holt-fx-btn");
	if (fxBtn) {
		fxBtn.addEventListener("click", () => {
			if (activeToggleFxFn) activeToggleFxFn();
		});
	}
	const hudBtn = document.getElementById("holt-hud-btn");
	let hasSceneHudNodes = false;
	for (let i = 0; i < box.children.length; i++) {
		const ch = box.children[i];
		const tn = ch && ch.tagName ? ch.tagName.toUpperCase() : "";
		if (tn && tn !== "CANVAS" && tn !== "SCRIPT" && tn !== "STYLE") {
			hasSceneHudNodes = true;
			break;
		}
	}
	let hudOpen = slug.indexOf("49-") === 0 || SHOW_HUD_PARAM;
	const syncHudVisibility = () => {
		document.documentElement.classList.toggle("holt-clean-canvas", !hudOpen);
		if (hudBtn) {
			hudBtn.style.display = hasSceneHudNodes ? "" : "none";
			hudBtn.classList.toggle("is-active", hudOpen);
		}
	};
	syncHudVisibility();
	if (hudBtn) {
		hudBtn.addEventListener("click", () => {
			hudOpen = !hudOpen;
			syncHudVisibility();
		});
	}
	window.addEventListener("keydown", (ev) => {
		const tag = ev.target && ev.target.tagName ? ev.target.tagName.toLowerCase() : "";
		if (tag === "input" || tag === "textarea" || ev.target && ev.target.isContentEditable) return;
		if ((ev.key === "r" || ev.key === "R") && !ev.metaKey && !ev.ctrlKey && !ev.altKey) {
			if (activeResetFn) activeResetFn();
		} else if ((ev.key === "f" || ev.key === "F") && !ev.metaKey && !ev.ctrlKey && !ev.altKey) {
			if (activeToggleFxFn) activeToggleFxFn();
		} else if ((ev.key === "h" || ev.key === "H") && !ev.metaKey && !ev.ctrlKey && !ev.altKey) {
			if (hasSceneHudNodes) {
				hudOpen = !hudOpen;
				syncHudVisibility();
			}
		} else if (ev.code === "Space" && !ev.metaKey && !ev.ctrlKey && !ev.altKey) {
			if (activeTogglePlayFn) {
				ev.preventDefault();
				activeTogglePlayFn();
			}
		}
	});
}
if (document.readyState === "loading") {
	document.addEventListener("DOMContentLoaded", setupStudioChrome, { once: true });
} else {
	setupStudioChrome();
}
window.addEventListener("unhandledrejection", (ev) => {
	if (!mountedInteractive) {
		const r = ev && ev.reason;
		showDiagnosticBanner(String(r && r.message || r || "Unhandled promise rejection"));
	}
});
window.addEventListener("error", (ev) => {
	if (!mountedInteractive && ev && ev.message) {
		showDiagnosticBanner(String(ev.message));
	}
});
const FULLSCREEN_OVERLAY_FX = [
	["halftone", "Halftone"],
	["stainedGlass", "Stained-Glass"],
	["woodblock", "Woodblock"],
	["crosshatch", "Crosshatch"],
	["kuwahara", "Oil-Paint"],
	["retroCrt", "Retro CRT"],
	["duotone", "Duotone"],
	["dithering", "Dithering"],
	["tacticalVision", "Sensor FX"],
	["colorBlindness", "CVD Sim"],
	["speedLines", "Speed-Lines"],
	["celShade", "Cel-Shade"]
];
const SUBTLE_OPTICAL_FX = [
	["rainLens", "Rain-Lens"],
	["wetSurface", "Wet-Surface"],
	["heatHaze", "Heat-Haze"],
	["tiltShift", "Tilt-Shift"],
	["halation", "Halation"]
];
function sceneHasNativeMotion(engine, hasBeforeHook) {
	if (hasBeforeHook) return true;
	const scn = engine && engine.activeScene;
	if (!scn) return false;
	const cm = scn.componentsManager;
	const hasLen = (arr) => Boolean(arr && arr.length > 0);
	if (cm && (hasLen(cm.weatherRenderers) || hasLen(cm.waterRenderers) || hasLen(cm.foliageRenderers) || hasLen(cm.clothRenderers) || hasLen(cm.particleSystems) || hasLen(cm.trailRenderers) || hasLen(cm.catenaryCableRenderers) || hasLen(cm.crowdRenderers) || hasLen(cm.scripts))) {
		return true;
	}
	const pp = scn.postProcessing || {};
	return Boolean(scn.sky && scn.sky.clouds && scn.sky.clouds.enabled || pp.rainLens && pp.rainLens.enabled || pp.speedLines && pp.speedLines.enabled || pp.heatHaze && pp.heatHaze.enabled);
}
window.__HOLT_MOUNT_INTERACTIVE__ = function mountInteractiveExample({ engine, canvas, onBeforeRender, onAfterRender, autoPlay }) {
	if (!engine || !canvas) return;
	mountedInteractive = true;
	if (IS_CAPTURE) return;
	setupStudioChrome();
	const ctx2d = canvas.getContext("2d");
	const cam = engine.activeScene && typeof engine.activeScene.getActiveCamera === "function" ? engine.activeScene.getActiveCamera() : null;
	if (!cam) return;
	const slug = resolveCurrentSlug();
	const isUiStudio = slug === "05-isomorphic-sdl3-gpui-studio";
	const hasBeforeHook = typeof onBeforeRender === "function";
	const hasNativeMotion = sceneHasNativeMotion(engine, hasBeforeHook);
	// Every 3D showcase plays live at 60/120Hz (static pedestals gently turntable-orbit unless paused)
	const useShowroomTurntable = !isUiStudio && !hasNativeMotion;
	let isPlaying = autoPlay !== undefined ? Boolean(autoPlay) : !isUiStudio;
	let smoothedFps = engine.isSoftwareFallback ? 30 : 60;
	// Clean 3D PBR Default: automatically disable heavy full-screen 2D stylization overlays on interactive load
	// (unless `?fx=1` is passed) and expose a 1-click `#holt-fx-btn` toggle in the top bar!
	const forceFxOn = params.get("fx") === "1" || params.get("fx") === "true";
	let detectedFxKey = null;
	let detectedFxLabel = "";
	let savedFxSpec = null;
	const initPp = engine.activeScene && engine.activeScene.postProcessing;
	if (initPp && typeof initPp === "object") {
		for (const [k, label] of FULLSCREEN_OVERLAY_FX) {
			if (initPp[k] && initPp[k].enabled !== false) {
				detectedFxKey = k;
				detectedFxLabel = label;
				savedFxSpec = {
					...initPp[k],
					enabled: true
				};
				if (!forceFxOn) {
					engine.activeScene.postProcessing = {
						...initPp,
						[k]: {
							...initPp[k],
							enabled: false
						}
					};
				}
				break;
			}
		}
		if (!detectedFxKey) {
			for (const [k, label] of SUBTLE_OPTICAL_FX) {
				if (initPp[k] && initPp[k].enabled !== false) {
					detectedFxKey = k;
					detectedFxLabel = label;
					savedFxSpec = {
						...initPp[k],
						enabled: true
					};
					break;
				}
			}
		}
	}
	function syncFxButtonUi() {
		const fxBtn = document.getElementById("holt-fx-btn");
		if (!fxBtn) return;
		if (!detectedFxKey) {
			fxBtn.style.display = "none";
			return;
		}
		fxBtn.style.display = "";
		// A filter the active backend does not implement cannot be switched on: say so on the button instead of toggling nothing.
		if (typeof engine.supports === "function" && !engine.supports(detectedFxKey)) {
			fxBtn.textContent = `✦ ${detectedFxLabel}: not on ${engine.backendLabel}`;
			fxBtn.title = `The ${detectedFxLabel} filter is not implemented by the ${engine.backendLabel} backend; the scene is shown without it. It runs on WebGPU.`;
			fxBtn.classList.remove("is-active");
			fxBtn.disabled = true;
			fxBtn.setAttribute("data-needs-webgpu", "");
			return;
		}
		fxBtn.disabled = false;
		fxBtn.removeAttribute("data-needs-webgpu");
		const curPp = engine.activeScene && engine.activeScene.postProcessing || {};
		const isOn = Boolean(curPp[detectedFxKey] && curPp[detectedFxKey].enabled !== false);
		fxBtn.textContent = `✦ ${detectedFxLabel}: ${isOn ? "On" : "Off"}`;
		fxBtn.classList.toggle("is-active", isOn);
	}
	syncFxButtonUi();
	const isWebGl2 = engine.backend === "webgl2" || Boolean(engine.isWebGl2);
	// WebGPU on a CPU adapter (only reachable when forced with `?backend=webgpu`) presents through the readback path below.
	const gpuDevice = engine.backend === "webgpu" && engine.renderer ? engine.renderer.device : null;
	const detectedSoftwareWebGpuAdapter = Boolean(gpuDevice && isSoftwareWebGpuAdapter3D({ info: gpuDevice.adapterInfo }));
	const needs2dHudOverlay = typeof onAfterRender === "function" && onAfterRender.length >= 1;
	let wgpuCanvas = null;
	if (!engine.isSoftwareFallback && (isWebGl2 || !detectedSoftwareWebGpuAdapter) && typeof engine.renderToCanvas === "function" && canvas.parentNode) {
		const ownGlCanvas = isWebGl2 && engine.renderer && engine.renderer.canvas && engine.renderer.canvas.tagName === "CANVAS" && !engine.renderer.canvas.parentNode ? engine.renderer.canvas : null;
		const wc = ownGlCanvas || document.createElement("canvas");
		wc.id = "holt-webgpu-canvas";
		if (!ownGlCanvas) {
			wc.width = engine.width || canvas.width || 800;
			wc.height = engine.height || canvas.height || 450;
		}
		wc.style.cssText = "position:absolute;left:0;top:0;width:800px;height:450px;display:block;pointer-events:none;";
		canvas.parentNode.insertBefore(wc, canvas);
		try {
			engine.renderToCanvas(wc);
			// Verify the browser compositor can import this WebGPU swapchain (guards Linux VMs without Vulkan-GLES SharedImage interop; not needed on native WebGL2)
			let swapchainValid = true;
			if (!isWebGl2) {
				try {
					const probe = document.createElement("canvas");
					probe.width = 4;
					probe.height = 4;
					const pctx = probe.getContext("2d");
					if (pctx) {
						pctx.drawImage(wc, 0, 0, 4, 4);
						const d = pctx.getImageData(0, 0, 4, 4).data;
						let nonEmpty = false;
						for (let i = 0; i < d.length; i += 4) {
							if (d[i + 3] > 0 && (d[i] < 252 || d[i + 1] < 252 || d[i + 2] < 252)) {
								nonEmpty = true;
								break;
							}
						}
						if (!nonEmpty) swapchainValid = false;
					}
				} catch {}
			}
			if (!swapchainValid) {
				throw new Error("Browser compositor returned blank WebGPU swapchain SharedImage");
			}
			wgpuCanvas = wc;
			if (needs2dHudOverlay && ctx2d) {
				canvas.style.pointerEvents = "none";
				ctx2d.clearRect(0, 0, canvas.width, canvas.height);
				onAfterRender(ctx2d);
			} else {
				canvas.style.opacity = "0";
				if (typeof onAfterRender === "function") onAfterRender();
			}
		} catch (err) {
			console.warn("[Holt Studio] Zero-copy swapchain setup fallback:", err);
			wc.remove();
			wgpuCanvas = null;
			canvas.style.opacity = "";
		}
	}
	updatePlayButtonUi(isPlaying);
	updateRuntimeBadge({
		backend: engine.backend,
		isFallback: Boolean(engine.isSoftwareFallback),
		reason: engine.fallbackReason,
		fps: isPlaying ? smoothedFps : 0,
		paused: !isPlaying
	});
	const tf = cam.entity.transform;
	const initPos = [...tf.position];
	const initQuat = [...tf.getWorldRotationQuaternion()];
	const initLookAt = cam.lookAtTarget ? [...cam.lookAtTarget] : null;
	const initOrthoSize = cam.orthoSize;
	const initProjMode = cam.projectionMode;
	let orbit = null;
	let isPointerDragging = false;
	let userManuallyOrbited = false;
	let rendering = false;
	let dirty = false;
	let rafId = 0;
	let lastTickMs = 0;
	let lastBadgeUpdateMs = 0;
	function ensureOrbit() {
		if (orbit) return orbit;
		const wp = tf.getWorldPosition();
		let target;
		if (cam.lookAtTarget) {
			target = [...cam.lookAtTarget];
		} else {
			const wm = tf.worldMatrix;
			let fx = -wm[8];
			let fy = -wm[9];
			let fz = -wm[10];
			const fl = Math.hypot(fx, fy, fz) || 1;
			fx /= fl;
			fy /= fl;
			fz /= fl;
			const d = Math.max(3, Math.min(26, Math.hypot(wp[0], wp[1], wp[2]) || 8));
			target = [
				wp[0] + fx * d,
				wp[1] + fy * d,
				wp[2] + fz * d
			];
		}
		orbit = new OrbitControls3D({
			camera: cam,
			target,
			enableDamping: false,
			minDistance: .8,
			maxDistance: 220
		});
		return orbit;
	}
	function stepSimulationAndOrbit(stepDt) {
		if (stepDt > 0) {
			if (hasBeforeHook) {
				onBeforeRender(stepDt);
			} else if (typeof engine.update === "function") {
				engine.update(stepDt);
			}
			if (useShowroomTurntable && !isPointerDragging && !userManuallyOrbited) {
				const ctrl = ensureOrbit();
				ctrl.azimuth += stepDt * .18;
			}
		}
		if (orbit) orbit.update(0);
	}
	async function renderSingleFrame(stepDt = 0) {
		// Fast synchronous zero-copy WebGPU swapchain path: 0 mapAsync, 0 copyTextureToBuffer, 0 putImageData, locked 60/120Hz!
		if (wgpuCanvas && !engine.isSoftwareFallback) {
			stepSimulationAndOrbit(stepDt);
			engine.renderToCanvas(wgpuCanvas);
			if (needs2dHudOverlay && ctx2d) {
				ctx2d.clearRect(0, 0, canvas.width, canvas.height);
				onAfterRender(ctx2d);
			} else if (typeof onAfterRender === "function") {
				onAfterRender();
			}
			return;
		}
		if (rendering) {
			dirty = true;
			return;
		}
		rendering = true;
		try {
			do {
				dirty = false;
				if (stepDt > 0) {
					stepSimulationAndOrbit(stepDt);
					stepDt = 0;
				} else if (orbit) {
					orbit.update(0);
				}
				const rgba = await engine.renderFrameAsync();
				if (ctx2d && rgba) {
					ctx2d.putImageData(new ImageData(new Uint8ClampedArray(rgba.buffer, rgba.byteOffset, rgba.byteLength), canvas.width, canvas.height), 0, 0);
					if (typeof onAfterRender === "function") onAfterRender(ctx2d);
				}
			} while (dirty && !isPlaying);
		} finally {
			rendering = false;
		}
	}
	function requestRender() {
		if (isPlaying) {
			dirty = true;
			return;
		}
		void renderSingleFrame(0);
	}
	function scheduleLoop() {
		if (rafId || !isPlaying || document.visibilityState === "hidden") return;
		lastTickMs = performance.now();
		const tick = (nowMs) => {
			rafId = 0;
			if (!isPlaying || document.visibilityState === "hidden") return;
			rafId = window.requestAnimationFrame(tick);
			const minIntervalMs = engine.isSoftwareFallback ? 32 : 0;
			const elapsedMs = nowMs - lastTickMs;
			if (rendering || elapsedMs < minIntervalMs) return;
			lastTickMs = nowMs;
			if (elapsedMs > 2 && elapsedMs < 500) {
				const instFps = 1e3 / elapsedMs;
				smoothedFps = smoothedFps * .86 + instFps * .14;
			}
			if (nowMs - lastBadgeUpdateMs > 320) {
				lastBadgeUpdateMs = nowMs;
				updateRuntimeBadge({
					backend: engine.backend,
					isFallback: Boolean(engine.isSoftwareFallback),
					reason: engine.fallbackReason,
					fps: smoothedFps,
					paused: false
				});
			}
			const dt = Math.min(.05, Math.max(1 / 240, elapsedMs / 1e3));
			void renderSingleFrame(dt);
		};
		rafId = window.requestAnimationFrame(tick);
	}
	function stopLoop() {
		if (rafId) {
			window.cancelAnimationFrame(rafId);
			rafId = 0;
		}
	}
	document.addEventListener("visibilitychange", () => {
		if (document.visibilityState === "hidden") {
			stopLoop();
		} else if (isPlaying) {
			scheduleLoop();
		}
	});
	activeToggleFxFn = () => {
		if (!detectedFxKey || !engine.activeScene) return;
		const curPp = engine.activeScene.postProcessing || {};
		const curSpec = curPp[detectedFxKey];
		const isCurrentlyOn = Boolean(curSpec && curSpec.enabled !== false);
		if (isCurrentlyOn) {
			savedFxSpec = {
				...curSpec,
				enabled: true
			};
			engine.activeScene.postProcessing = {
				...curPp,
				[detectedFxKey]: {
					...curSpec,
					enabled: false
				}
			};
		} else {
			engine.activeScene.postProcessing = {
				...curPp,
				[detectedFxKey]: {
					...savedFxSpec || curSpec || {},
					enabled: true
				}
			};
		}
		syncFxButtonUi();
		requestRender();
	};
	activeTogglePlayFn = () => {
		isPlaying = !isPlaying;
		updatePlayButtonUi(isPlaying);
		updateRuntimeBadge({
			backend: engine.backend,
			isFallback: Boolean(engine.isSoftwareFallback),
			reason: engine.fallbackReason,
			fps: isPlaying ? smoothedFps : 0,
			paused: !isPlaying
		});
		if (isPlaying) {
			scheduleLoop();
		} else {
			stopLoop();
		}
	};
	const stageBox = document.getElementById("holt-stage-box") || canvas;
	const toStageCoords = (ev) => {
		const rect = stageBox.getBoundingClientRect();
		const scale = Math.max(.1, currentStageScale);
		return {
			x: (ev.clientX - rect.left) / scale,
			y: (ev.clientY - rect.top) / scale
		};
	};
	let downX = 0;
	let downY = 0;
	let maxDragDistSq = 0;
	// Suppress synthetic click after an orbit/pan drag (> 5px) so orbiting never accidentally cycles click-to-toggle modes!
	stageBox.addEventListener("click", (ev) => {
		if (maxDragDistSq > 25) {
			ev.stopImmediatePropagation();
			ev.stopPropagation();
			ev.preventDefault();
			maxDragDistSq = 0;
			return;
		}
		queueMicrotask(() => {
			syncFxButtonUi();
			requestRender();
		});
	}, true);
	stageBox.addEventListener("contextmenu", (ev) => ev.preventDefault());
	stageBox.addEventListener("pointerdown", (ev) => {
		downX = ev.clientX;
		downY = ev.clientY;
		maxDragDistSq = 0;
		isPointerDragging = true;
		const ctrl = ensureOrbit();
		const pt = toStageCoords(ev);
		if (typeof stageBox.setPointerCapture === "function") {
			stageBox.setPointerCapture(ev.pointerId);
		}
		ctrl.onPointerDown({
			x: pt.x,
			y: pt.y,
			button: ev.button
		});
	});
	stageBox.addEventListener("pointermove", (ev) => {
		if (ev.buttons !== 0) {
			const dx = ev.clientX - downX;
			const dy = ev.clientY - downY;
			const d2 = dx * dx + dy * dy;
			if (d2 > maxDragDistSq) maxDragDistSq = d2;
			if (d2 > 16) userManuallyOrbited = true;
		}
		if (!orbit) return;
		const pt = toStageCoords(ev);
		orbit.onPointerMove({
			x: pt.x,
			y: pt.y,
			viewportHeight: 450
		});
		if (ev.buttons !== 0) requestRender();
	});
	const endDrag = () => {
		isPointerDragging = false;
		if (orbit) orbit.onPointerUp();
	};
	stageBox.addEventListener("pointerup", endDrag);
	stageBox.addEventListener("pointercancel", endDrag);
	stageBox.addEventListener("wheel", (ev) => {
		ev.preventDefault();
		userManuallyOrbited = true;
		const ctrl = ensureOrbit();
		ctrl.onWheel(ev.deltaY);
		requestRender();
	}, { passive: false });
	activeResetFn = () => {
		orbit = null;
		userManuallyOrbited = false;
		tf.setPosition(initPos[0], initPos[1], initPos[2]);
		tf.setRotationQuaternion(initQuat[0], initQuat[1], initQuat[2], initQuat[3]);
		cam.lookAtTarget = initLookAt ? [...initLookAt] : null;
		cam.orthoSize = initOrthoSize;
		cam.projectionMode = initProjMode;
		requestRender();
	};
	// Ensure initial interactive frame reflects Clean 3D PBR when an overlay filter was auto-disabled
	if (!wgpuCanvas && detectedFxKey && !forceFxOn) {
		void renderSingleFrame(0);
	}
	if (isPlaying) {
		scheduleLoop();
	}
};
