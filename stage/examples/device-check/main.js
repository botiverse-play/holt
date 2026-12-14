// The page logic of examples/device-check.html.
//
// This file imports nothing at the top: the engine is loaded stage by stage with `import()`, inside the wrapper that
// turns a failure into a line of text. A stage that throws, never answers, or cannot even load its part of the engine
// is shown as failed with the error, and the stages after it still run. The page makes no network request of its own.
const params = new URLSearchParams(location.search);
const SPEED_SECONDS = Math.max(.2, Number(params.get("speed")) || 3);
const STAGE_TIMEOUT_MS = Math.max(1e3, Number(params.get("timeout")) * 1e3 || 6e4);
const TOOL_MODE = params.get("tool") === "1";
const BACKEND_NAMES = {
	webgpu: "WebGPU",
	webgl2: "WebGL2",
	software: "软件绘制 CPU"
};
const BACKEND_TEXT = {
	webgpu: "WebGPU",
	webgl2: "WebGL2",
	software: "CPU"
};
// ---------------------------------------------------------------------------------------------------------------
// Small DOM helpers (text only: nothing here parses markup)
// ---------------------------------------------------------------------------------------------------------------
function el(tag, props, ...kids) {
	const node = document.createElement(tag);
	for (const key in props || {}) {
		const value = props[key];
		if (value === undefined || value === null || value === false) continue;
		if (key === "class") node.className = value;
		else if (key.startsWith("on")) node.addEventListener(key.slice(2), value);
		else node.setAttribute(key, value === true ? "" : value);
	}
	node.append(...kids.flat().filter((kid) => kid !== null && kid !== undefined && kid !== false));
	return node;
}
/** Chinese, with the English beside it in small type. */
const bi = (zh, en) => [
	zh,
	" ",
	el("span", { class: "en" }, en)
];
const byId = (id) => document.getElementById(id);
const body = (sectionId) => document.querySelector(`#${sectionId} .body`);
const clear = (node) => node.replaceChildren();
const errorText = (err) => String(err && (err.message || err.reason) || err || "unknown error").split("\n")[0].slice(0, 400);
const round = (value, digits = 1) => Number(Number(value).toFixed(digits));
const MARK = {
	pass: "✓",
	fail: "✗",
	warn: "!",
	none: "–",
	wait: "…"
};
// ---------------------------------------------------------------------------------------------------------------
// State: everything the summary shows. `window.__DEVICE_CHECK__` is this object (tests read it).
// ---------------------------------------------------------------------------------------------------------------
const state = {
	phase: "starting",
	facts: {
		browser: "",
		os: "",
		screen: "",
		webgpu: null,
		webgl2: null
	},
	pick: null,
	backends: [],
	scenes: [],
	picture: {},
	difference: {},
	speed: {},
	sound: {
		status: "wait",
		state: "",
		measured: {},
		heard: {},
		stacked: {},
		error: ""
	},
	input: {
		tap: "",
		drag: "",
		key: "",
		keyStatus: "wait",
		pointerTypes: [],
		touches: 0,
		maxTouchPoints: 0,
		gamepadApi: false,
		gamepads: 0
	},
	stages: {},
	problems: [],
	tolerance: null
};
window.__DEVICE_CHECK__ = state;
// ---------------------------------------------------------------------------------------------------------------
// Warnings and errors: whatever the engine says while a stage runs is kept with that stage, in words.
// ---------------------------------------------------------------------------------------------------------------
let sink = null;
function note(kind, text) {
	const line = `${kind}: ${String(text).slice(0, 500)}`;
	if (sink) {
		if (!sink.includes(line) && sink.length < 12) sink.push(line);
	} else if (!state.problems.includes(line) && state.problems.length < 12) {
		state.problems.push(line);
		byId("problems").append(el("p", { class: "problem" }, line));
	}
}
for (const level of ["warn", "error"]) {
	const original = console[level].bind(console);
	console[level] = (...args) => {
		note(level === "warn" ? "警告 warning" : "错误 error", args.map((a) => a instanceof Error ? a.message : typeof a === "string" ? a : safeJson(a)).join(" "));
		original(...args);
	};
}
function safeJson(value) {
	try {
		return JSON.stringify(value);
	} catch {
		return String(value);
	}
}
window.addEventListener("error", (ev) => note("错误 error", ev.message || errorText(ev.error)));
window.addEventListener("unhandledrejection", (ev) => note("错误 error", errorText(ev.reason)));
/** Run `fn` with the engine's warnings and errors collected into the returned list. */
async function collecting(fn) {
	const previous = sink;
	const lines = [];
	sink = lines;
	try {
		return {
			value: await fn(),
			lines
		};
	} catch (error) {
		return {
			error,
			lines
		};
	} finally {
		// A WebGPU validation error arrives a moment after the call that caused it.
		await new Promise((resolve) => setTimeout(resolve, 30));
		sink = previous;
	}
}
function withTimeout(promise, what) {
	let timer;
	return Promise.race([promise, new Promise((_, reject) => {
		timer = setTimeout(() => reject(new Error(`no answer within ${STAGE_TIMEOUT_MS / 1e3} s (${what})`)), STAGE_TIMEOUT_MS);
	})]).finally(() => clearTimeout(timer));
}
/** One stage of the page. A failure is written into its section and into the summary; the next stage still runs. */
async function stage(id, sectionId, fn) {
	try {
		await fn();
	} catch (error) {
		state.stages[id] = errorText(error);
		body(sectionId).append(el("p", { class: "problem" }, ...bi(`这一步出错了（${id}）：`, `this stage failed (${id}): `), errorText(error)));
	}
	refreshSummary();
}
// ---------------------------------------------------------------------------------------------------------------
// 1. Device facts
// ---------------------------------------------------------------------------------------------------------------
function parseBrowser(ua, uaData) {
	var _uaData$brands;
	const inApp = [
		[/MicroMessenger\/([\d.]+)/, "WeChat"],
		[/SamsungBrowser\/([\d.]+)/, "Samsung Internet"],
		[/HuaweiBrowser\/([\d.]+)/, "Huawei Browser"],
		[/MiuiBrowser\/([\d.]+)/, "Mi Browser"],
		[/QQBrowser\/([\d.]+)/, "QQ Browser"],
		[/UCBrowser\/([\d.]+)/, "UC Browser"],
		[/OPR\/([\d.]+)/, "Opera"]
	];
	const tail = [
		[/Edg(?:A|iOS)?\/([\d.]+)/, "Edge"],
		[/FxiOS\/([\d.]+)/, "Firefox (iOS)"],
		[/Firefox\/([\d.]+)/, "Firefox"],
		[/CriOS\/([\d.]+)/, "Chrome (iOS)"],
		[/Chrome\/([\d.]+)/, "Chrome"],
		[/Version\/([\d.]+).*Safari/, "Safari"]
	];
	const match = (rules) => {
		for (const [pattern, name] of rules) {
			const m = pattern.exec(ua);
			if (m) return `${name} ${m[1]}`;
		}
		return "";
	};
	const wrapped = match(inApp);
	const engine = match(tail);
	if (wrapped) return engine && !engine.startsWith("Safari") ? `${wrapped} (${engine})` : wrapped;
	const brands = ((_uaData$brands = uaData === null || uaData === void 0 ? void 0 : uaData.brands) !== null && _uaData$brands !== void 0 ? _uaData$brands : []).filter((b) => !/not.?a.?brand/i.test(b.brand));
	const named = brands.find((b) => !/^chromium$/i.test(b.brand));
	if (named && !engine) return `${named.brand} ${named.version}`;
	return engine || (named ? `${named.brand} ${named.version}` : ua.slice(0, 80));
}
function parseOs(ua) {
	let m;
	if (m = /(?:OpenHarmony|HarmonyOS)[ /]?([\d.]*)/.exec(ua)) return `HarmonyOS ${m[1]}`.trim();
	if (m = /Android ([\d.]+)/.exec(ua)) return `Android ${m[1]}`;
	if (m = /(iPhone|iPad|iPod).*? OS ([\d_]+)/.exec(ua)) return `${m[1] === "iPad" ? "iPadOS" : "iOS"} ${m[2].replace(/_/g, ".")}`;
	if (m = /Mac OS X ([\d_.]+)/.exec(ua)) return navigator.maxTouchPoints > 1 ? "iPadOS (desktop mode)" : `macOS ${m[1].replace(/_/g, ".")}`;
	if (m = /Windows NT ([\d.]+)/.exec(ua)) return m[1] === "10.0" ? "Windows 10/11" : `Windows NT ${m[1]}`;
	if (/CrOS/.test(ua)) return "ChromeOS";
	if (/Linux/.test(ua)) return "Linux";
	return navigator.platform || "unknown";
}
function probeWebGl2() {
	const canvas = document.createElement("canvas");
	let gl = null;
	try {
		gl = canvas.getContext("webgl2");
	} catch {}
	if (!gl) return { available: false };
	const info = { available: true };
	try {
		const dbg = gl.getExtension("WEBGL_debug_renderer_info");
		info.renderer = String(dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER));
		info.maxTextureSize = gl.getParameter(gl.MAX_TEXTURE_SIZE);
		info.maxSamples = gl.getParameter(gl.MAX_SAMPLES);
		info.highpFragment = gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER, gl.HIGH_FLOAT).precision > 0;
		const ext = gl.getExtension("EXT_color_buffer_float") || gl.getExtension("EXT_color_buffer_half_float");
		info.floatLinear = Boolean(gl.getExtension("OES_texture_float_linear"));
		// The extension being listed is not enough: draw into a half-float texture and ask whether it is complete.
		let complete = false;
		if (ext) {
			const texture = gl.createTexture();
			const framebuffer = gl.createFramebuffer();
			gl.bindTexture(gl.TEXTURE_2D, texture);
			gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, 4, 4, 0, gl.RGBA, gl.HALF_FLOAT, null);
			gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
			gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
			complete = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
			gl.deleteFramebuffer(framebuffer);
			gl.deleteTexture(texture);
		}
		info.floatTarget = complete;
	} catch (error) {
		info.error = errorText(error);
	}
	try {
		var _gl$getExtension;
		(_gl$getExtension = gl.getExtension("WEBGL_lose_context")) === null || _gl$getExtension === void 0 ? void 0 : _gl$getExtension.loseContext();
	} catch {}
	return info;
}
async function probeWebGpu() {
	if (!navigator.gpu || typeof navigator.gpu.requestAdapter !== "function") return {
		available: false,
		why: window.isSecureContext ? "navigator.gpu is missing" : "not a secure (https) page"
	};
	let adapter = null;
	try {
		adapter = await withTimeout(navigator.gpu.requestAdapter({ powerPreference: "high-performance" }), "WebGPU adapter") || await withTimeout(navigator.gpu.requestAdapter(), "WebGPU adapter");
	} catch (error) {
		return {
			available: false,
			why: errorText(error)
		};
	}
	if (!adapter) return {
		available: false,
		why: "no adapter"
	};
	const info = { available: true };
	try {
		var _adapter$isFallbackAd, _adapter$limits, _adapter$features, _adapter$features$has;
		const raw = adapter.info || (typeof adapter.requestAdapterInfo === "function" ? await adapter.requestAdapterInfo() : {});
		info.adapter = [
			raw.vendor,
			raw.architecture,
			raw.device,
			raw.description
		].filter(Boolean).join(" · ") || "(not exposed)";
		info.softwareAdapter = Boolean((_adapter$isFallbackAd = adapter.isFallbackAdapter) !== null && _adapter$isFallbackAd !== void 0 ? _adapter$isFallbackAd : raw.isFallbackAdapter);
		info.maxTextureSize = (_adapter$limits = adapter.limits) === null || _adapter$limits === void 0 ? void 0 : _adapter$limits.maxTextureDimension2D;
		info.floatFilterable = Boolean((_adapter$features = adapter.features) === null || _adapter$features === void 0 || (_adapter$features$has = _adapter$features.has) === null || _adapter$features$has === void 0 ? void 0 : _adapter$features$has.call(_adapter$features, "float32-filterable"));
	} catch (error) {
		info.error = errorText(error);
	}
	return info;
}
async function runFacts() {
	const facts = state.facts;
	const ua = navigator.userAgent;
	facts.browser = parseBrowser(ua, navigator.userAgentData);
	facts.os = parseOs(ua);
	const dpr = window.devicePixelRatio || 1;
	facts.dpr = round(dpr, 2);
	facts.screen = `${screen.width}×${screen.height}`;
	facts.window = `${window.innerWidth}×${window.innerHeight}`;
	facts.pixels = `${Math.round(screen.width * dpr)}×${Math.round(screen.height * dpr)}`;
	state.input.maxTouchPoints = navigator.maxTouchPoints || 0;
	state.input.gamepadApi = typeof navigator.getGamepads === "function";
	try {
		var _navigator$userAgentD, _navigator$userAgentD2;
		const high = await ((_navigator$userAgentD = navigator.userAgentData) === null || _navigator$userAgentD === void 0 || (_navigator$userAgentD2 = _navigator$userAgentD.getHighEntropyValues) === null || _navigator$userAgentD2 === void 0 ? void 0 : _navigator$userAgentD2.call(_navigator$userAgentD, [
			"platformVersion",
			"model",
			"architecture"
		]));
		if (high) {
			// A browser may hand out a frozen platform version in the address string and the real one only here.
			if (high.platformVersion && /Windows/.test(facts.os)) facts.os = Number(high.platformVersion.split(".")[0]) >= 13 ? "Windows 11" : "Windows 10";
			else if (high.platformVersion && /^(macOS|Android|Linux|ChromeOS)/.test(facts.os)) facts.os = `${facts.os.split(" ")[0]} ${high.platformVersion}`;
			facts.model = [high.model, high.architecture].filter(Boolean).join(" · ");
		}
	} catch {}
	facts.webgl2 = probeWebGl2();
	facts.webgpu = await probeWebGpu();
	renderFacts();
}
function renderFacts() {
	var _f$webgpu, _f$webgpu2, _f$webgpu3, _f$webgpu$maxTextureS, _f$webgl, _f$webgl2, _f$webgl2$maxTextureS, _f$webgl3, _f$webgl4;
	const f = state.facts;
	const yes = (v) => v ? "有 yes" : "没有 no";
	const rows = [
		[bi("浏览器", "browser"), f.browser],
		[bi("系统", "system"), [f.os, f.model ? ` (${f.model})` : ""]],
		[bi("屏幕", "screen"), `${f.screen} × ${f.dpr} = ${f.pixels}`],
		[bi("窗口", "window"), f.window],
		[bi("WebGPU", ""), ((_f$webgpu = f.webgpu) === null || _f$webgpu === void 0 ? void 0 : _f$webgpu.available) ? `有 yes — ${f.webgpu.adapter}${f.webgpu.softwareAdapter ? " (软件模拟 software adapter)" : ""}` : `没有 no${((_f$webgpu2 = f.webgpu) === null || _f$webgpu2 === void 0 ? void 0 : _f$webgpu2.why) ? ` — ${f.webgpu.why}` : ""}`],
		((_f$webgpu3 = f.webgpu) === null || _f$webgpu3 === void 0 ? void 0 : _f$webgpu3.available) && [bi("WebGPU 最大贴图", "max texture"), String((_f$webgpu$maxTextureS = f.webgpu.maxTextureSize) !== null && _f$webgpu$maxTextureS !== void 0 ? _f$webgpu$maxTextureS : "?")],
		[bi("WebGL2", ""), ((_f$webgl = f.webgl2) === null || _f$webgl === void 0 ? void 0 : _f$webgl.available) ? `有 yes — ${f.webgl2.renderer}` : "没有 no"],
		((_f$webgl2 = f.webgl2) === null || _f$webgl2 === void 0 ? void 0 : _f$webgl2.available) && [bi("WebGL2 最大贴图", "max texture"), String((_f$webgl2$maxTextureS = f.webgl2.maxTextureSize) !== null && _f$webgl2$maxTextureS !== void 0 ? _f$webgl2$maxTextureS : "?")],
		((_f$webgl3 = f.webgl2) === null || _f$webgl3 === void 0 ? void 0 : _f$webgl3.available) && [bi("浮点画布", "float render target"), `${yes(f.webgl2.floatTarget)}${f.webgl2.floatLinear ? "" : "，不能平滑取样 no linear filtering"}`],
		((_f$webgl4 = f.webgl2) === null || _f$webgl4 === void 0 ? void 0 : _f$webgl4.available) && [bi("高精度像素计算", "highp in pixel programs"), yes(f.webgl2.highpFragment)],
		[bi("引擎自己选的", "createEngine() picked"), state.pick ? state.pick.error ? `出错 error: ${state.pick.error}` : `${BACKEND_NAMES[state.pick.backend]}${state.pick.reason ? ` — ${state.pick.reason}` : ""}` : "…"]
	].filter(Boolean);
	const list = el("dl", { class: "facts" });
	for (const [label, value] of rows) list.append(el("dt", null, label), el("dd", null, value));
	body("s-facts").replaceChildren(list);
}
async function runPick(mods) {
	const { value, error, lines } = await collecting(async () => {
		const engine = await withTimeout(mods.entity.createEngine({
			width: 64,
			height: 36
		}), "createEngine()");
		const picked = {
			backend: engine.backend,
			reason: engine.fallbackReason || ""
		};
		engine.destroy();
		return picked;
	});
	state.pick = error ? { error: errorText(error) } : value;
	renderFacts();
	for (const line of lines) if (!/software rasterizer/.test(line)) body("s-facts").append(el("p", { class: "note" }, line));
}
// ---------------------------------------------------------------------------------------------------------------
// 2. Picture
// ---------------------------------------------------------------------------------------------------------------
const shots = {};
function buildPictureSection(mods) {
	const root = body("s-picture");
	clear(root);
	root.append(el("p", null, ...bi(`每个画面在这台设备上画一次，分成 ${mods.scenes.REGION_COLS}×${mods.scenes.REGION_ROWS} 块，每块的平均颜色和参考值比较（满值 255）：相差不超过 ${state.tolerance} 通过（绿），超过 ${mods.references.FAIL_ABOVE} 不通过（红），两者之间请看图（黄）。`, `Each scene is drawn here, cut into ${mods.scenes.REGION_COLS}×${mods.scenes.REGION_ROWS} regions, and the mean colour of each region is compared with a reference (of 255): within ${state.tolerance} passes (green), beyond ${mods.references.FAIL_ABOVE} fails (red), in between look at the picture (yellow).`)));
	for (const scene of mods.scenes.SCENES) {
		const row = el("div", { class: "shots" });
		for (const backend of state.backends) {
			var _shots$backend;
			// An image, not a live canvas: a browser short of graphics memory may empty a canvas it thinks is idle.
			const canvas = el("img", {
				width: mods.scenes.SCENE_WIDTH,
				height: mods.scenes.SCENE_HEIGHT,
				alt: `${scene.en} (${BACKEND_TEXT[backend]})`
			});
			const verdict = el("div", { class: "verdict wait" }, `${BACKEND_NAMES[backend]} …`);
			const detail = el("div", { class: "detail" });
			(_shots$backend = shots[backend]) !== null && _shots$backend !== void 0 ? _shots$backend : shots[backend] = {};
			shots[backend][scene.id] = {
				canvas,
				verdict,
				detail,
				rgba: null
			};
			row.append(el("div", { class: "shot" }, canvas, verdict, detail));
		}
		const difference = el("div", {
			class: "detail",
			id: `diff-${scene.id}`
		});
		root.append(el("div", { class: "scene" }, el("h3", null, ...bi(scene.zh, scene.en)), row, difference));
	}
}
async function runScene(mods, backend, scene) {
	var _mods$references$KNOW;
	const S = mods.scenes;
	const slot = shots[backend][scene.id];
	const result = {
		status: "fail",
		worst: null,
		region: null,
		text: "",
		warnings: []
	};
	state.picture[backend][scene.id] = result;
	const known = (_mods$references$KNOW = mods.references.KNOWN_FAILURES) === null || _mods$references$KNOW === void 0 ? void 0 : _mods$references$KNOW[`${backend}:${scene.id}`];
	const began = performance.now();
	const { value, error, lines } = await collecting(() => withTimeout(S.renderReferenceScene(backend, scene.id), `${backend} ${scene.id}`));
	result.warnings = lines;
	result.ms = Math.round(performance.now() - began);
	slot.detail.append(`${result.ms} ms`);
	if (error) {
		result.text = errorText(error);
		slot.verdict.replaceChildren(...bi(`${BACKEND_NAMES[backend]} ✗ 画不出来`, "could not draw"));
	} else {
		var _mods$references$REFE;
		slot.rgba = value.rgba;
		// The thumbnail shows the colours; what a backend leaves in the alpha channel is not part of the picture.
		const opaque = new Uint8ClampedArray(value.rgba);
		for (let i = 3; i < opaque.length; i += 4) opaque[i] = 255;
		const paper = document.createElement("canvas");
		paper.width = value.width;
		paper.height = value.height;
		paper.getContext("2d").putImageData(new ImageData(opaque, value.width, value.height), 0, 0);
		slot.canvas.src = paper.toDataURL("image/png");
		const means = S.regionMeans(value.rgba, value.width, value.height);
		result.means = means;
		const range = S.lumaRange(value.rgba);
		const reference = (_mods$references$REFE = mods.references.REFERENCES[backend]) === null || _mods$references$REFE === void 0 ? void 0 : _mods$references$REFE[scene.id];
		if (range.max - range.min < 1) {
			result.text = "one flat colour";
			slot.verdict.replaceChildren(...bi(`${BACKEND_NAMES[backend]} ✗ 一片纯色`, "one flat colour"));
		} else if (!reference) {
			result.status = "none";
			result.text = "no reference";
			slot.verdict.replaceChildren(...bi(`${BACKEND_NAMES[backend]} – 没有参考值`, "drawn, no reference to compare with"));
		} else {
			const { worst, region } = S.worstRegion(means, reference);
			result.worst = worst;
			result.region = region;
			// Three answers: within the tolerance; beyond it but still the same picture (yellow: look at the thumbnail);
			// so far off that a part of the picture is missing or wrong (red).
			result.status = worst <= state.tolerance ? "pass" : worst <= mods.references.FAIL_ABOVE ? "warn" : "fail";
			const where = `${Math.floor(region / S.REGION_COLS) + 1}-${region % S.REGION_COLS + 1}`;
			if (result.status === "pass" && lines.length) {
				// The numbers agree with the reference, but the engine said something while drawing (on the CPU backend: that
				// it does not draw a part of this scene at all). That is not a clean pass.
				result.status = "warn";
				result.text = "the engine had something to say";
				slot.verdict.replaceChildren(...bi(`${BACKEND_NAMES[backend]} ! 画出来了，但引擎有提示（见下）`, `drawn and off by ${worst}, but the engine had something to say (below)`));
			} else if (result.status === "pass") slot.verdict.replaceChildren(...bi(`${BACKEND_NAMES[backend]} ✓ 差 ${worst}`, `off by ${worst}`));
			else if (result.status === "warn") {
				result.text = `region ${where} off by ${worst}`;
				slot.verdict.replaceChildren(...bi(`${BACKEND_NAMES[backend]} ! 第 ${where} 块差 ${worst}，请看图`, `region ${where} (row-column) off by ${worst}: more than ${state.tolerance}, less than ${mods.references.FAIL_ABOVE}; look at the picture`));
			} else {
				result.text = `region ${where} off by ${worst}`;
				slot.verdict.replaceChildren(...bi(`${BACKEND_NAMES[backend]} ✗ 第 ${where} 块差 ${worst}`, `region ${where} (row-column) off by ${worst}, limit ${state.tolerance}`));
			}
		}
	}
	if (result.status !== "pass" && known) {
		result.status = "warn";
		result.text = `known: ${known}`;
		slot.detail.append(el("div", { class: "note" }, ...bi("已知问题：", "known problem: "), known));
	}
	slot.verdict.className = `verdict ${result.status}`;
	if (error) slot.detail.append(el("div", { class: "problem" }, errorText(error)));
	for (const line of lines) slot.detail.append(el("div", { class: "note" }, line));
}
async function runPictures(mods) {
	buildPictureSection(mods);
	for (const backend of state.backends) state.picture[backend] = {};
	refreshSummary();
	for (const backend of state.backends) {
		for (const scene of mods.scenes.SCENES) {
			setProgress(`${BACKEND_NAMES[backend]} · ${scene.zh}`, scene.en);
			try {
				await runScene(mods, backend, scene);
			} catch (error) {
				state.picture[backend][scene.id] = {
					status: "fail",
					text: errorText(error),
					warnings: []
				};
			}
			refreshSummary();
			await new Promise((resolve) => setTimeout(resolve, 0));
		}
	}
	if (shots.webgpu && shots.webgl2) {
		for (const scene of mods.scenes.SCENES) {
			const a = shots.webgl2[scene.id].rgba;
			const b = shots.webgpu[scene.id].rgba;
			if (!a || !b) continue;
			const mean = round(mods.scenes.meanDifference(a, b), 2);
			state.difference[scene.id] = mean;
			byId(`diff-${scene.id}`).append(...bi(`两种画法之间平均相差 ${mean}（满值 255）`, `mean difference between WebGL2 and WebGPU: ${mean} of 255`));
		}
	}
}
// ---------------------------------------------------------------------------------------------------------------
// 3. Speed
// ---------------------------------------------------------------------------------------------------------------
async function measureSpeed(mods, backend) {
	const stageBox = el("div", { class: "stage" });
	const overlay = el("div", { class: "speed-overlay" }, stageBox, el("div", { class: "label" }, ...bi(`测速中 ${BACKEND_NAMES[backend]}，请等 ${SPEED_SECONDS} 秒`, `measuring speed, ${SPEED_SECONDS} s`)));
	document.body.append(overlay);
	let engine = null;
	try {
		engine = await withTimeout(mods.entity.createEngine(mods.scenes.engineOptionsFor(backend)), `${backend} engine`);
		const tick = mods.scenes.buildSpeedScene(engine.activeScene);
		engine.attach(stageBox, { maxPixelRatio: Math.max(1, window.devicePixelRatio || 1) });
		const WARM_FRAMES = 3;
		const times = [];
		const early = [];
		let seen = 0;
		let last = 0;
		let begin = 0;
		await new Promise((resolve) => {
			// A device that needs seconds per frame still gets an answer: the measuring stops at the limit with what it has.
			const giveUp = setTimeout(resolve, SPEED_SECONDS * 1e3 + STAGE_TIMEOUT_MS);
			engine.start((dt, time) => {
				tick(time);
				const now = performance.now();
				seen++;
				if (seen <= WARM_FRAMES) {
					if (seen > 1) early.push(now - last);
					begin = last = now;
					return;
				}
				times.push(now - last);
				last = now;
				if (now - begin >= SPEED_SECONDS * 1e3 && times.length >= 2) {
					clearTimeout(giveUp);
					resolve();
				}
			});
		});
		engine.stop();
		if (engine.backend !== backend) throw new Error(`asked for ${backend}, the engine is on ${engine.backend}`);
		const used = times.length >= 2 ? times : [...early, ...times];
		if (used.length < 1) throw new Error(document.hidden ? "the page was not visible, no frames were drawn" : `fewer than two frames were drawn in ${Math.round(SPEED_SECONDS + STAGE_TIMEOUT_MS / 1e3)} s`);
		const sorted = [...used].sort((a, b) => a - b);
		const total = used.reduce((sum, t) => sum + t, 0);
		const fps = used.length / total * 1e3;
		return {
			fps: round(fps, fps < 1 ? 2 : 1),
			median: round(sorted[sorted.length >> 1]),
			worst: round(sorted[sorted.length - 1]),
			frames: used.length,
			width: engine.width,
			height: engine.height,
			warmedUp: times.length >= 2
		};
	} finally {
		try {
			engine === null || engine === void 0 ? void 0 : engine.destroy();
		} catch {}
		overlay.remove();
	}
}
async function runSpeed(mods) {
	const root = body("s-speed");
	clear(root);
	root.append(el("p", null, ...bi(`一个中等复杂的画面，按这块屏幕自己的分辨率连续画 ${SPEED_SECONDS} 秒。`, `One medium scene drawn for ${SPEED_SECONDS} s at this screen's own resolution.`)));
	for (const backend of state.backends) {
		setProgress(`${BACKEND_NAMES[backend]} · 测速`, "speed");
		const { value, error, lines } = await collecting(() => measureSpeed(mods, backend));
		const row = el("div", { class: "speed-row" });
		if (error) {
			state.speed[backend] = {
				status: "fail",
				error: errorText(error),
				warnings: lines
			};
			row.className = "speed-row fail";
			row.append(...bi(`${BACKEND_NAMES[backend]} ✗ 测不了：`, "could not measure: "), errorText(error));
		} else {
			// No pass mark on speed: how fast is fast enough depends on the game. Below 20 is flagged for the reader.
			state.speed[backend] = {
				status: value.fps >= 20 ? "pass" : "warn",
				...value,
				warnings: lines
			};
			row.className = `speed-row ${state.speed[backend].status}`;
			row.append(...bi(`${BACKEND_NAMES[backend]}：每秒 ${value.fps} 帧；一帧通常 ${value.median} 毫秒，最慢 ${value.worst} 毫秒；${value.width}×${value.height} 像素，${value.frames} 帧${value.warmedUp ? "" : "（太慢，只量到这几帧，数字很粗）"}`, `${value.fps} frames per second; frame time median ${value.median} ms, worst ${value.worst} ms; ${value.width}×${value.height} px, ${value.frames} frames${value.warmedUp ? "" : " (too slow to measure properly: only these frames, a rough number)"}`));
		}
		root.append(row);
		for (const line of lines) root.append(el("div", { class: "note" }, line));
		refreshSummary();
	}
	root.append(el("p", { class: "en" }, "浏览器最快只按屏幕刷新率出帧（常见 60 或 120），所以这个数字有上限。 A browser draws no faster than the screen refreshes (often 60 or 120), so the number has a ceiling."));
}
// ---------------------------------------------------------------------------------------------------------------
// 4. Sound
// ---------------------------------------------------------------------------------------------------------------
const TONES = [
	{
		id: "left",
		zh: "第 1 声（应该在左边）",
		en: "tone 1 (should be on the left)",
		hz: 440,
		pan: -1
	},
	{
		id: "right",
		zh: "第 2 声（应该在右边）",
		en: "tone 2 (should be on the right)",
		hz: 660,
		pan: 1
	},
	{
		id: "both",
		zh: "第 3 声（应该两边都有）",
		en: "tone 3 (should be on both sides)",
		hz: 550,
		pan: 0
	}
];
const ANSWERS = [
	{
		id: "left",
		zh: "听到了左边",
		en: "heard it on the left"
	},
	{
		id: "right",
		zh: "听到了右边",
		en: "heard it on the right"
	},
	{
		id: "both",
		zh: "两边都有",
		en: "on both sides"
	},
	{
		id: "none",
		zh: "没听到",
		en: "heard nothing"
	}
];
const STATE_WORDS = {
	silent: [
		"这里没有声音设备",
		"there is no sound output here",
		"fail"
	],
	locked: [
		"还没打开：要先按一下",
		"not open yet: it needs a press first",
		"wait"
	],
	running: [
		"已打开",
		"open and running",
		"pass"
	],
	suspended: [
		"被暂停了（页面在后台）",
		"held (the page is hidden)",
		"warn"
	]
};
/**
* A phone held upright has its two loudspeakers one above the other (earpiece on top, main one below): there is no
* left and no right to hear, whatever is sent. Only with the device on its side, or with headphones, can the question
* "which side" be answered.
*/
function speakersStacked() {
	const touch = (navigator.maxTouchPoints || 0) > 0;
	const upright = typeof matchMedia === "function" ? matchMedia("(orientation: portrait)").matches : innerHeight > innerWidth;
	return touch && upright;
}
/** `stacked`: the answer was given on an upright phone (see `speakersStacked`). */
function heardVerdict(toneId, answer, stacked = false) {
	if (!answer) return "wait";
	if (answer === "none") return "fail";
	if (answer === toneId) return "pass";
	if (stacked) return "warn";
	if (answer === "both" || toneId === "both") return "warn";
	return "fail";
}
function soundStatus() {
	const s = state.sound;
	if (s.error || s.state === "silent") return "fail";
	const verdicts = TONES.map((tone) => heardVerdict(tone.id, s.heard[tone.id], s.stacked[tone.id]));
	const measured = TONES.map((tone) => {
		var _s$measured$tone$id;
		return (_s$measured$tone$id = s.measured[tone.id]) === null || _s$measured$tone$id === void 0 ? void 0 : _s$measured$tone$id.ok;
	});
	if (verdicts.includes("fail") || measured.includes(false)) return "fail";
	if (verdicts.includes("wait")) return "wait";
	return verdicts.includes("warn") ? "warn" : "pass";
}
async function runSound() {
	const root = body("s-sound");
	clear(root);
	const { createAudioOutput } = await import("@holtjs/stage/audio-output");
	const { renderVoices } = await import("@holtjs/stage/audio");
	const stateLine = el("div", { class: "state-line wait" });
	const measuredLine = el("div", { class: "state-line none" });
	const playButton = el("button", {
		class: "primary",
		type: "button",
		id: "play-tones"
	}, ...bi("播放测试音", "Play test sound"));
	const nowLine = el("p", { id: "sound-now" });
	const questions = el("div");
	// Shown only while the phone is upright: there the two loudspeakers are one above the other.
	const stackedNote = el("p", {
		id: "sound-stacked",
		class: "state-line warn"
	}, ...bi("手机现在是竖着的：两个喇叭一上一下，听不出左右。请把手机横过来，或者戴上耳机，再做这一项。", "The phone is upright: its two loudspeakers are one above the other, so left and right cannot be told apart. Turn it on its side, or put on headphones, for this part."));
	const showStacked = () => {
		stackedNote.hidden = !speakersStacked();
	};
	showStacked();
	addEventListener("resize", showStacked);
	const showState = () => {
		var _context$destination$, _context$destination;
		const words = STATE_WORDS[audio.state] || [
			audio.state,
			audio.state,
			"warn"
		];
		state.sound.state = audio.state;
		stateLine.className = `state-line ${words[2]}`;
		const context = audio.context;
		stateLine.replaceChildren(...bi(`声音输出：${words[0]}`, `sound output: ${words[1]}`), context ? ` · ${context.sampleRate} Hz · ${(_context$destination$ = (_context$destination = context.destination) === null || _context$destination === void 0 ? void 0 : _context$destination.maxChannelCount) !== null && _context$destination$ !== void 0 ? _context$destination$ : "?"} ch` : "");
		state.sound.status = soundStatus();
		refreshSummary();
	};
	const audio = createAudioOutput({ onStateChange: showState });
	window.__deviceCheckAudio = audio;
	// 0.5 s of tone and 0.25 s of rest, as one clip: the next tone starts when this clip has ended on the audio device's
	// own clock (`onEnd`), never after a timer.
	const clips = {};
	for (const tone of TONES) {
		const clip = new Float32Array(Math.round(44100 * .85));
		clip.set(renderVoices([{
			w: "sin",
			f: tone.hz,
			a: .02,
			h: .5,
			d: .08,
			vol: .5
		}]).subarray(0, clip.length));
		clips[tone.id] = clip;
	}
	// What the program can know: the signal on each side at the last point before the loudspeaker. Not what is heard.
	let meter = null;
	const openMeter = () => {
		if (meter || !audio.context || !audio.output) return;
		const context = audio.context;
		const splitter = context.createChannelSplitter(2);
		const mute = context.createGain();
		mute.gain.value = 0;
		const sides = [0, 1].map((channel) => {
			const analyser = context.createAnalyser();
			analyser.fftSize = 2048;
			splitter.connect(analyser, channel);
			analyser.connect(mute);
			return {
				analyser,
				data: new Float32Array(analyser.fftSize)
			};
		});
		audio.output.connect(splitter);
		mute.connect(context.destination);
		meter = {
			sides,
			current: null,
			timer: 0
		};
		meter.timer = setInterval(() => {
			if (!meter.current) return;
			sides.forEach((side, channel) => {
				side.analyser.getFloatTimeDomainData(side.data);
				let top = 0;
				for (let i = 0; i < side.data.length; i++) top = Math.max(top, Math.abs(side.data[i]));
				meter.current[channel] = Math.max(meter.current[channel], top);
			});
		}, 20);
	};
	const showMeasured = () => {
		const parts = [];
		let all = true;
		let any = false;
		for (const tone of TONES) {
			const m = state.sound.measured[tone.id];
			if (!m) {
				all = false;
				continue;
			}
			any = true;
			parts.push(`${tone.id === "left" ? "左" : tone.id === "right" ? "右" : "两边"} ${m.ok ? "✓" : "✗"} (L ${m.l} R ${m.r})`);
		}
		if (!any) return;
		const ok = all && TONES.every((tone) => state.sound.measured[tone.id].ok);
		measuredLine.className = `state-line ${!all ? "wait" : ok ? "pass" : "fail"}`;
		measuredLine.replaceChildren(...bi(`程序在送往喇叭之前测到的信号：${parts.join("，")}`, "signal measured just before the loudspeaker (what was sent, not what was heard)"));
	};
	const playTone = (tone) => new Promise((resolve) => {
		openMeter();
		const levels = [0, 0];
		if (meter) meter.current = levels;
		nowLine.replaceChildren(...bi(`正在播放：${tone.zh}`, `now playing: ${tone.en}`));
		audio.play(clips[tone.id], {
			pan: tone.pan,
			volume: .9,
			onEnd: () => {
				if (meter) meter.current = null;
				const l = round(levels[0], 2);
				const r = round(levels[1], 2);
				const loud = (v) => v > .1;
				const quiet = (v) => v < .02;
				const ok = !meter ? null : tone.id === "left" ? loud(l) && quiet(r) : tone.id === "right" ? loud(r) && quiet(l) : loud(l) && loud(r);
				if (meter) state.sound.measured[tone.id] = {
					l,
					r,
					ok
				};
				showMeasured();
				resolve();
			}
		});
	});
	let playing = false;
	const play = async (tones) => {
		if (playing) return;
		playing = true;
		playButton.disabled = true;
		state.sound.error = "";
		try {
			// The press that got us here switches sound on; this waits for that to have happened.
			const on = await audio.unlock();
			showState();
			if (!on) {
				state.sound.error = `sound did not switch on (${audio.state})`;
				nowLine.replaceChildren(el("span", { class: "problem" }, ...bi("声音没有打开。", `Sound did not switch on (${audio.state}).`)));
				return;
			}
			for (const tone of tones) await playTone(tone);
			nowLine.replaceChildren(...bi("播完了。请回答下面三个问题。", "Done. Please answer the three questions below."));
			state.sound.played = true;
		} catch (error) {
			state.sound.error = errorText(error);
			nowLine.replaceChildren(el("span", { class: "problem" }, errorText(error)));
		} finally {
			playing = false;
			playButton.disabled = false;
			state.sound.status = soundStatus();
			refreshSummary();
		}
	};
	playButton.addEventListener("click", () => play(TONES));
	for (const tone of TONES) {
		const buttons = ANSWERS.map((answer) => el("button", {
			type: "button",
			"data-tone": tone.id,
			"data-answer": answer.id,
			onclick: (ev) => {
				const stacked = speakersStacked();
				state.sound.heard[tone.id] = answer.id;
				state.sound.stacked[tone.id] = stacked;
				for (const b of buttons) b.classList.toggle("chosen", b === ev.currentTarget);
				const v = heardVerdict(tone.id, answer.id, stacked);
				verdict.className = `state-line ${v}`;
				verdict.replaceChildren(...v === "pass" ? bi("✓ 对", "as expected") : v === "warn" && stacked ? bi("! 能听到；手机竖着时两个喇叭是一上一下，这里判断不了左右。横过来或戴耳机再答一次才算数", "heard; an upright phone has its loudspeakers one above the other, so the side cannot be judged here. Turn it on its side or use headphones and answer again") : v === "warn" ? bi("! 能听到，但分不出左右（一个喇叭的设备是这样的；戴耳机再试更准）", "heard, but left and right are not told apart (normal with one loudspeaker; headphones tell more)") : answer.id === "none" ? bi("✗ 没有声音", "no sound") : bi("✗ 左右反了", "left and right are swapped"));
				state.sound.status = soundStatus();
				refreshSummary();
			}
		}, ...bi(answer.zh, answer.en)));
		const verdict = el("div", { class: "state-line none" }, ...bi("还没回答", "not answered yet"));
		questions.append(el("div", { class: "question" }, el("div", null, ...bi(`${tone.zh}，你听到的是？`, `${tone.en}: what did you hear?`), " ", el("button", {
			class: "small",
			type: "button",
			onclick: () => play([tone])
		}, ...bi("再放一次", "again"))), el("div", { class: "answers" }, buttons), verdict));
	}
	root.append(el("p", null, ...bi("先把音量开大（最好戴耳机），然后按下面的按钮：会依次响三声，左、右、两边。", "Turn the volume up (headphones are best), then press the button: three tones, left, right, both.")), playButton, stateLine, stackedNote, nowLine, measuredLine, questions);
	showState();
}
// ---------------------------------------------------------------------------------------------------------------
// 5. Input
// ---------------------------------------------------------------------------------------------------------------
function runInput() {
	const root = body("s-input");
	clear(root);
	const input = state.input;
	const knob = el("div", { id: "knob" });
	const pad = el("div", { id: "pad" }, knob);
	const steps = {
		tap: el("li", { class: "wait" }),
		drag: el("li", { class: "wait" }),
		key: el("li", { class: "wait" }),
		touches: el("li", { class: "none" }),
		gamepad: el("li", { class: "none" })
	};
	const typeWord = (type) => ({
		mouse: "鼠标 mouse",
		touch: "手指 touch",
		pen: "笔 pen"
	})[type] || type || "?";
	const skipKey = el("button", {
		class: "small",
		type: "button",
		id: "skip-key",
		onclick: () => (input.keyStatus = "none", show())
	}, ...bi("这台设备没有键盘", "no keyboard here"));
	const show = () => {
		steps.tap.className = input.tap ? "pass" : "wait";
		steps.tap.replaceChildren(...input.tap ? bi(`✓ 点到了：${typeWord(input.tap)}`, "tap arrived") : bi("① 点一下蓝色圆", "tap or click the blue circle"));
		steps.drag.className = input.drag ? "pass" : "wait";
		steps.drag.replaceChildren(...input.drag ? bi(`✓ 拖动了：${typeWord(input.drag)}`, "drag arrived") : bi("② 按住蓝色圆拖到别处", "press the blue circle and drag it somewhere else"));
		steps.key.className = input.keyStatus;
		if (input.key) steps.key.replaceChildren(...bi(`✓ 按键到了：${input.key}`, "key arrived"));
		else if (input.keyStatus === "none") steps.key.replaceChildren(...bi("– 没有键盘，跳过", "no keyboard, skipped"));
		else steps.key.replaceChildren(...bi("③ 有键盘的话，按任意一个键", "if there is a keyboard, press any key"), " ", skipKey);
		steps.touches.replaceChildren(...bi(`同时按住的手指最多 ${input.touches} 个（设备自称最多 ${input.maxTouchPoints} 个）；到过的种类：${input.pointerTypes.map(typeWord).join("、") || "还没有"}`, `most fingers down at once: ${input.touches} (the device reports up to ${input.maxTouchPoints}); pointer types seen: ${input.pointerTypes.join(", ") || "none yet"}. Put two fingers in the box to test multi-touch.`));
		steps.gamepad.replaceChildren(...bi(`手柄接口：${input.gamepadApi ? "有" : "没有"}；已连接 ${input.gamepads} 个`, `gamepad interface: ${input.gamepadApi ? "present" : "missing"}; ${input.gamepads} connected`));
		refreshSummary();
	};
	const down = new Map();
	let grab = null;
	const seeType = (type) => {
		if (type && !input.pointerTypes.includes(type)) input.pointerTypes.push(type);
	};
	pad.addEventListener("pointerdown", (ev) => {
		seeType(ev.pointerType);
		const onKnob = ev.target === knob;
		down.set(ev.pointerId, {
			type: ev.pointerType,
			x: ev.clientX,
			y: ev.clientY,
			onKnob,
			moved: 0
		});
		const fingers = [...down.values()].filter((p) => p.type === "touch").length;
		if (fingers > input.touches) input.touches = fingers;
		if (onKnob && !grab) {
			grab = {
				id: ev.pointerId,
				dx: ev.clientX - knob.offsetLeft,
				dy: ev.clientY - knob.offsetTop
			};
			knob.classList.add("down");
			try {
				pad.setPointerCapture(ev.pointerId);
			} catch {}
		}
		ev.preventDefault();
		show();
	});
	pad.addEventListener("pointermove", (ev) => {
		const p = down.get(ev.pointerId);
		if (!p) return;
		p.moved = Math.max(p.moved, Math.hypot(ev.clientX - p.x, ev.clientY - p.y));
		if (grab && grab.id === ev.pointerId) {
			knob.style.left = `${Math.max(0, Math.min(pad.clientWidth - knob.offsetWidth, ev.clientX - grab.dx))}px`;
			knob.style.top = `${Math.max(0, Math.min(pad.clientHeight - knob.offsetHeight, ev.clientY - grab.dy))}px`;
		}
	});
	const up = (ev) => {
		const p = down.get(ev.pointerId);
		if (!p) return;
		down.delete(ev.pointerId);
		if (grab && grab.id === ev.pointerId) {
			grab = null;
			knob.classList.remove("down");
			if (ev.type === "pointerup") {
				if (p.moved < 10) input.tap = p.type || "unknown";
				else if (p.moved >= 40) input.drag = p.type || "unknown";
			}
		}
		show();
	};
	pad.addEventListener("pointerup", up);
	pad.addEventListener("pointercancel", up);
	window.addEventListener("keydown", (ev) => {
		if (input.key) return;
		input.key = ev.key === " " ? "Space" : ev.key || ev.code || "key";
		input.keyStatus = "pass";
		show();
	});
	const countPads = () => {
		try {
			var _navigator$getGamepad, _navigator$getGamepad2, _navigator;
			input.gamepads = [...(_navigator$getGamepad = (_navigator$getGamepad2 = (_navigator = navigator).getGamepads) === null || _navigator$getGamepad2 === void 0 ? void 0 : _navigator$getGamepad2.call(_navigator)) !== null && _navigator$getGamepad !== void 0 ? _navigator$getGamepad : []].filter(Boolean).length;
		} catch {
			input.gamepads = 0;
		}
		show();
	};
	window.addEventListener("gamepadconnected", countPads);
	window.addEventListener("gamepaddisconnected", countPads);
	root.append(pad, el("ul", { class: "steps" }, steps.tap, steps.drag, steps.key, steps.touches, steps.gamepad));
	countPads();
}
// ---------------------------------------------------------------------------------------------------------------
// Summary
// ---------------------------------------------------------------------------------------------------------------
function setProgress(zh, en) {
	byId("progress").replaceChildren(...bi(zh, en));
}
function inputStatus() {
	const i = state.input;
	if (!i.tap || !i.drag || i.keyStatus === "wait") return "wait";
	return "pass";
}
function summaryText() {
	const f = state.facts;
	const lines = [];
	lines.push(`stage device-check · ${f.browser} · ${f.os}${f.model ? ` (${f.model})` : ""}`);
	lines.push(`screen ${f.screen} x${f.dpr} = ${f.pixels} · window ${f.window} · touch points ${state.input.maxTouchPoints}`);
	lines.push(`webgpu: ${f.webgpu ? f.webgpu.available ? `yes, ${f.webgpu.adapter}${f.webgpu.softwareAdapter ? " (software)" : ""}, max texture ${f.webgpu.maxTextureSize}` : `no${f.webgpu.why ? ` (${f.webgpu.why})` : ""}` : "?"}`);
	lines.push(`webgl2: ${f.webgl2 ? f.webgl2.available ? `yes, ${f.webgl2.renderer}, max texture ${f.webgl2.maxTextureSize}, float target ${f.webgl2.floatTarget ? "yes" : "no"}` : "no" : "?"}`);
	lines.push(`createEngine() picked: ${state.pick ? state.pick.error ? `ERROR ${state.pick.error}` : state.pick.backend : "?"}`);
	for (const backend of state.backends) {
		const cells = state.scenes.map((scene) => {
			var _state$picture$backen;
			const r = (_state$picture$backen = state.picture[backend]) === null || _state$picture$backen === void 0 ? void 0 : _state$picture$backen[scene.id];
			if (!r) return `${scene.id} ...`;
			const word = {
				pass: "OK",
				fail: "FAIL",
				warn: "WARN",
				none: "NOREF"
			}[r.status];
			return `${scene.id} ${word}${r.worst !== null && r.worst !== undefined ? `(${r.worst})` : ""}${r.status !== "pass" && r.text ? `[${r.text}]` : ""}`;
		});
		lines.push(`picture ${backend} (limit ${state.tolerance}): ${cells.join(" ")}`);
		const warned = state.scenes.filter((scene) => {
			var _state$picture$backen2;
			return (_state$picture$backen2 = state.picture[backend]) === null || _state$picture$backen2 === void 0 || (_state$picture$backen2 = _state$picture$backen2[scene.id]) === null || _state$picture$backen2 === void 0 || (_state$picture$backen2 = _state$picture$backen2.warnings) === null || _state$picture$backen2 === void 0 ? void 0 : _state$picture$backen2.length;
		}).map((scene) => `${scene.id}: ${state.picture[backend][scene.id].warnings.join(" | ")}`);
		for (const w of warned) lines.push(`  said ${backend} ${w.slice(0, 300)}`);
	}
	if (Object.keys(state.difference).length) lines.push(`webgl2 vs webgpu, mean of 255: ${state.scenes.map((scene) => {
		var _state$difference$sce;
		return `${scene.id} ${(_state$difference$sce = state.difference[scene.id]) !== null && _state$difference$sce !== void 0 ? _state$difference$sce : "-"}`;
	}).join(" ")}`);
	for (const backend of state.backends) {
		var _s$warnings;
		const s = state.speed[backend];
		if (!s) lines.push(`speed ${backend}: ...`);
		else if (s.error) lines.push(`speed ${backend}: FAIL [${s.error}]${((_s$warnings = s.warnings) === null || _s$warnings === void 0 ? void 0 : _s$warnings.length) ? ` said ${s.warnings.join(" | ").slice(0, 300)}` : ""}`);
		else lines.push(`speed ${backend}: ${s.fps} fps, median ${s.median} ms, worst ${s.worst} ms, ${s.width}x${s.height}, ${s.frames} frames${s.warmedUp ? "" : " (too few to trust)"}`);
	}
	const snd = state.sound;
	const measured = TONES.map((tone) => snd.measured[tone.id] ? `${tone.id} ${snd.measured[tone.id].ok ? "OK" : "FAIL"}` : `${tone.id} -`).join(" ");
	const heard = TONES.map((tone) => `${tone.id}→${snd.heard[tone.id] || "?"}`).join(" ");
	const upright = TONES.some((tone) => snd.stacked[tone.id]) ? " (answered with the phone upright: sides cannot be judged)" : "";
	lines.push(`sound: output ${snd.state || "?"}${snd.error ? ` ERROR [${snd.error}]` : ""} · sent: ${measured} · heard: ${heard}${upright}`);
	const inp = state.input;
	lines.push(`input: tap ${inp.tap || "?"} · drag ${inp.drag || "?"} · key ${inp.key || (inp.keyStatus === "none" ? "no keyboard" : "?")} · pointers ${inp.pointerTypes.join("+") || "?"} · fingers at once ${inp.touches} · gamepad interface ${inp.gamepadApi ? "yes" : "no"}`);
	for (const id in state.stages) lines.push(`STAGE FAILED ${id}: ${state.stages[id]}`);
	for (const p of state.problems) lines.push(`PROBLEM ${p.slice(0, 300)}`);
	return lines.join("\n");
}
function refreshSummary() {
	var _STATE_WORDS$snd$stat, _STATE_WORDS$snd$stat2;
	const f = state.facts;
	byId("summary-device").replaceChildren(el("b", null, `${f.browser || "…"} · ${f.os || ""}`), ` · ${f.screen || ""} ×${f.dpr || ""}`, el("br"), ...bi("引擎自己选", "engine picks"), ": ", el("b", null, state.pick ? state.pick.error ? "✗" : BACKEND_NAMES[state.pick.backend] : "…"), ` · WebGPU ${f.webgpu ? f.webgpu.available ? f.webgpu.softwareAdapter ? "有(软件)" : "有" : "没有" : "…"} · WebGL2 ${f.webgl2 ? f.webgl2.available ? "有" : "没有" : "…"}`);
	const table = byId("summary-table");
	const cell = (status, text, extra) => el("td", { class: `${status}${extra ? ` ${extra}` : ""}` }, text);
	const rows = [];
	const columns = state.backends.length ? state.backends : ["webgl2"];
	const showDifference = state.backends.includes("webgpu") && state.backends.includes("webgl2");
	rows.push(el("tr", null, el("th", null, ...bi("项目", "item")), ...columns.map((b) => el("th", null, BACKEND_TEXT[b])), showDifference ? el("th", null, ...bi("两者差", "difference")) : null));
	for (const scene of state.scenes) {
		rows.push(el(
			"tr",
			null,
			// A wide screen gets the full name; a phone the short one with the scene's id, so the table stays one screen.
			el("td", { class: "label" }, el("span", { class: "long" }, ...bi(scene.zh, scene.en)), el("span", { class: "short" }, ...bi(scene.short, scene.id))),
			...columns.map((b) => {
				var _state$picture$b;
				const r = (_state$picture$b = state.picture[b]) === null || _state$picture$b === void 0 ? void 0 : _state$picture$b[scene.id];
				if (!r) return cell("wait", MARK.wait);
				return cell(r.status, `${MARK[r.status]}${r.worst !== null && r.worst !== undefined ? ` ${r.worst}` : ""}`);
			}),
			showDifference ? cell("none", state.difference[scene.id] !== undefined ? String(state.difference[scene.id]) : MARK.wait) : null
		));
	}
	rows.push(el("tr", null, el("td", { class: "label" }, el("span", { class: "long" }, ...bi("速度 帧/秒", "frames per second")), el("span", { class: "short" }, ...bi("帧/秒", "fps"))), ...columns.map((b) => {
		const s = state.speed[b];
		if (!s) return cell("wait", MARK.wait);
		return s.error ? cell("fail", MARK.fail) : cell(s.status, `${s.fps}`);
	}), showDifference ? cell("none", "") : null));
	const span = columns.length + (showDifference ? 1 : 0);
	const snd = state.sound;
	const soundWords = snd.error ? `✗ ${snd.error}` : `${(_STATE_WORDS$snd$stat = (_STATE_WORDS$snd$stat2 = STATE_WORDS[snd.state]) === null || _STATE_WORDS$snd$stat2 === void 0 ? void 0 : _STATE_WORDS$snd$stat2[0]) !== null && _STATE_WORDS$snd$stat !== void 0 ? _STATE_WORDS$snd$stat : "…"} · 送出 ${TONES.map((tone) => snd.measured[tone.id] ? snd.measured[tone.id].ok ? "✓" : "✗" : "…").join("")} · 听到 ${TONES.map((tone) => MARK[heardVerdict(tone.id, snd.heard[tone.id], snd.stacked[tone.id])]).join("")}`;
	rows.push(el("tr", null, el("td", { class: "label" }, el("span", { class: "long" }, ...bi("声音 左/右/两边", "sound left/right/both")), el("span", { class: "short" }, ...bi("声音", "sound"))), el("td", {
		class: `wide ${soundStatus()}`,
		colspan: span
	}, soundWords)));
	const inp = state.input;
	const inputWords = `点 ${inp.tap ? "✓" : "…"} 拖 ${inp.drag ? "✓" : "…"} 键 ${inp.key ? "✓" : inp.keyStatus === "none" ? "–" : "…"} · ${inp.pointerTypes.join("+") || "…"} · 手指 ${inp.touches}/${inp.maxTouchPoints} · 手柄接口 ${inp.gamepadApi ? "有" : "没有"}`;
	rows.push(el("tr", null, el("td", { class: "label" }, ...bi("操作", "input")), el("td", {
		class: `wide ${inputStatus()}`,
		colspan: span
	}, inputWords)));
	const failedStages = Object.keys(state.stages);
	if (failedStages.length) rows.push(el("tr", null, el("td", { class: "label" }, ...bi("出错的步骤", "failed stages")), el("td", {
		class: "wide fail",
		colspan: span
	}, failedStages.map((id) => `${id}: ${state.stages[id]}`).join(" · "))));
	table.replaceChildren(...rows);
	byId("summary-text").textContent = summaryText();
}
function wireCopy() {
	byId("copy").addEventListener("click", async () => {
		const text = summaryText();
		const said = byId("copy-state");
		try {
			await navigator.clipboard.writeText(text);
			said.textContent = "已复制 copied";
		} catch {
			// No clipboard permission (or not an https page): select the text so that one more gesture copies it.
			const range = document.createRange();
			range.selectNodeContents(byId("summary-text"));
			const selection = window.getSelection();
			selection.removeAllRanges();
			selection.addRange(range);
			let done = false;
			try {
				done = document.execCommand("copy");
			} catch {}
			said.textContent = done ? "已复制 copied" : "已选中下面的文字，请手动复制 the text below is selected: copy it by hand";
		}
	});
	byId("to-top").addEventListener("click", () => window.scrollTo({ top: 0 }));
}
// ---------------------------------------------------------------------------------------------------------------
// The run
// ---------------------------------------------------------------------------------------------------------------
async function loadEngine() {
	const [entity, scenes, references] = await Promise.all([
		import("@holtjs/stage/entity"),
		import("./scenes.js"),
		import("./references.js")
	]);
	return {
		entity,
		scenes,
		references
	};
}
/** For the tool that writes references.js and measures the tolerance (scripts/check-device-page.mjs): render and measure only. */
async function toolMode() {
	const scenes = await import("./scenes.js");
	window.__deviceCheckTool = {
		scenes: scenes.SCENES.map((s) => s.id),
		async render(backend, sceneId, variant, withPicture) {
			const shot = await scenes.renderReferenceScene(backend, sceneId, { variant });
			const rgba = variant === "double" ? scenes.halve(shot.rgba, shot.width, shot.height) : shot.rgba;
			const result = {
				means: scenes.regionMeans(rgba, scenes.SCENE_WIDTH, scenes.SCENE_HEIGHT),
				flat: scenes.lumaRange(rgba).max - scenes.lumaRange(rgba).min < 1
			};
			if (withPicture) {
				const paper = document.createElement("canvas");
				paper.width = scenes.SCENE_WIDTH;
				paper.height = scenes.SCENE_HEIGHT;
				const opaque = new Uint8ClampedArray(rgba);
				for (let i = 3; i < opaque.length; i += 4) opaque[i] = 255;
				paper.getContext("2d").putImageData(new ImageData(opaque, paper.width, paper.height), 0, 0);
				result.png = paper.toDataURL("image/png");
			}
			return result;
		}
	};
	setProgress("参考值工具模式", "reference tool mode");
}
async function main() {
	window.__deviceCheckBooted = true;
	wireCopy();
	refreshSummary();
	if (TOOL_MODE) return toolMode();
	// The parts a person does are there from the first moment and do not wait for the automatic ones.
	await stage("input", "s-input", async () => runInput());
	await stage("sound", "s-sound", runSound);
	setProgress("正在看这台设备…", "reading the device…");
	await stage("facts", "s-facts", runFacts);
	let mods = null;
	await stage("engine", "s-picture", async () => {
		setProgress("正在加载引擎…", "loading the engine…");
		mods = await withTimeout(loadEngine(), "loading the engine");
		state.tolerance = mods.references.TOLERANCE;
		state.scenes = mods.scenes.SCENES.map(({ id, zh, en, short }) => ({
			id,
			zh,
			en,
			short
		}));
	});
	if (mods) {
		var _state$facts$webgpu, _state$facts$webgl;
		const asked = (params.get("backends") || "").split(",").filter((b) => b in BACKEND_NAMES);
		const found = [((_state$facts$webgpu = state.facts.webgpu) === null || _state$facts$webgpu === void 0 ? void 0 : _state$facts$webgpu.available) && "webgpu", ((_state$facts$webgl = state.facts.webgl2) === null || _state$facts$webgl === void 0 ? void 0 : _state$facts$webgl.available) && "webgl2"].filter(Boolean);
		state.backends = asked.length ? asked : found.length ? found : ["software"];
		await stage("pick", "s-facts", () => runPick(mods));
		await stage("picture", "s-picture", () => runPictures(mods));
		await stage("speed", "s-speed", () => runSpeed(mods));
	}
	state.phase = "auto-done";
	setProgress("自动检查做完了。请做下面的“声音”和“操作”两项，然后回到顶部截图。", "The automatic part is done. Please do “Sound” and “Input” below, then screenshot the top of this page.");
	refreshSummary();
}
main().catch((error) => {
	var _window$__deviceCheck, _window;
	state.phase = "crashed";
	state.stages.page = errorText(error);
	(_window$__deviceCheck = (_window = window).__deviceCheckSay) === null || _window$__deviceCheck === void 0 ? void 0 : _window$__deviceCheck.call(_window, `页面出错 / page error: ${errorText(error)}`);
	try {
		refreshSummary();
	} catch {}
});
