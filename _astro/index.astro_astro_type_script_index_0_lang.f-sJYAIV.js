import { t as e } from "./preload-helper.EIKO61-x.js";
function t(e) {
	"@babel/helpers - typeof";
	return t = typeof Symbol == `function` && typeof Symbol.iterator == `symbol` ? function(e) {
		return typeof e;
	} : function(e) {
		return e && typeof Symbol == `function` && e.constructor === Symbol && e !== Symbol.prototype ? `symbol` : typeof e;
	}, t(e);
}
function n(e, n) {
	if (t(e) != `object` || !e) return e;
	var r;
	if (typeof Symbol < `u` && (r = e[Symbol.toPrimitive]) !== void 0) {
		var i = r.call(e, n || `default`);
		if (t(i) != `object`) return i;
		throw TypeError(`@@toPrimitive must return a primitive value.`);
	}
	return (n === `string` ? String : Number)(e);
}
function r(e) {
	var r = n(e, `string`);
	return t(r) == `symbol` ? r : r + ``;
}
function i(e, t, n) {
	return (t = r(t)) in e ? Object.defineProperty(e, t, {
		value: n,
		enumerable: !0,
		configurable: !0,
		writable: !0
	}) : e[t] = n, e;
}
var a = {
	NORMAL: 0,
	ADD: 1,
	MULTIPLY: 2,
	SCREEN: 3
}, o = {
	MULTIPLY: 0,
	FILL: 1
}, s = {
	LINEAR: 0,
	NEAREST: 1
}, c = {
	NONE: 0,
	FIT: 1,
	RESIZE: 2
}, l = {
	PENDING: 0,
	INIT: 1,
	START: 2,
	LOADING: 3,
	CREATING: 4,
	RUNNING: 5,
	PAUSED: 6,
	SLEEPING: 7,
	SHUTDOWN: 8,
	DESTROYED: 9
}, u = 0xffffff, d = 0xffffff;
function f() {
	return {
		a: 1,
		b: 0,
		c: 0,
		d: 1,
		tx: 0,
		ty: 0,
		scaleX: 1,
		scaleY: 1
	};
}
function p(e, t = 1) {
	if (typeof e == `number` && Number.isFinite(e)) {
		let n = e >>> 0;
		return {
			r: (n >> 16 & 255) / 255,
			g: (n >> 8 & 255) / 255,
			b: (n & 255) / 255,
			a: t
		};
	}
	if (typeof e == `string`) {
		let n = e.trim();
		if (n.startsWith(`#`)) {
			let e = n.slice(1);
			if (e.length === 3 || e.length === 4) return {
				r: parseInt(e[0] + e[0], 16) / 255,
				g: parseInt(e[1] + e[1], 16) / 255,
				b: parseInt(e[2] + e[2], 16) / 255,
				a: e.length === 4 ? parseInt(e[3] + e[3], 16) / 255 : t
			};
			if (e.length === 6 || e.length === 8) return {
				r: parseInt(e.slice(0, 2), 16) / 255,
				g: parseInt(e.slice(2, 4), 16) / 255,
				b: parseInt(e.slice(4, 6), 16) / 255,
				a: e.length === 8 ? parseInt(e.slice(6, 8), 16) / 255 : t
			};
		}
		let r = /^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*,\s*([\d.]+))?\s*\)$/i.exec(n);
		if (r) return {
			r: Math.min(1, Math.max(0, Number(r[1]) / 255)),
			g: Math.min(1, Math.max(0, Number(r[2]) / 255)),
			b: Math.min(1, Math.max(0, Number(r[3]) / 255)),
			a: r[4] === void 0 ? t : Math.min(1, Math.max(0, Number(r[4])))
		};
	}
	return {
		r: 0,
		g: 0,
		b: 0,
		a: 0
	};
}
function m(e, t = 1) {
	let n = e >> 16 & 255, r = e >> 8 & 255, i = e & 255;
	return t >= 1 ? `rgb(${n},${r},${i})` : `rgba(${n},${r},${i},${t})`;
}
function h(e, t) {
	let n = t <= 0 ? 0 : t >= 1 ? 255 : t * 255 + .5 | 0, r = e >> 16 & 255, i = e >> 8 & 255, a = e & 255;
	return (n << 24 | a << 16 | i << 8 | r) >>> 0;
}
var g = class {
	constructor() {
		i(this, `map`, new Map());
	}
	on(e, t, n) {
		let r = this.map.get(e);
		return r || (r = [], this.map.set(e, r)), r.push({
			fn: t,
			ctx: n,
			once: !1
		}), this;
	}
	once(e, t, n) {
		let r = this.map.get(e);
		return r || (r = [], this.map.set(e, r)), r.push({
			fn: t,
			ctx: n,
			once: !0
		}), this;
	}
	off(e, t, n) {
		if (!t) return this.map.delete(e), this;
		let r = this.map.get(e);
		if (!r) return this;
		for (let e = r.length - 1; e >= 0; e--) {
			let i = r[e];
			i.fn === t && (n === void 0 || i.ctx === n) && r.splice(e, 1);
		}
		return r.length || this.map.delete(e), this;
	}
	emit(e, ...t) {
		let n = this.map.get(e);
		if (!n || !n.length) return !1;
		let r = n.slice();
		for (let n = 0; n < r.length; n++) {
			let i = r[n];
			i.once && this.off(e, i.fn, i.ctx), i.ctx === void 0 ? i.fn(...t) : i.fn.apply(i.ctx, t);
		}
		return !0;
	}
	removeAllListeners(e) {
		return e === void 0 ? this.map.clear() : this.map.delete(e), this;
	}
}, _ = /^(?:idle|walk|run|move|jog|sprint|fly|swim|hover|burn|burning|loop|breathe|patrol)$/i, v = {
	e: {
		idx4: 0,
		idx8: 0
	},
	east: {
		idx4: 0,
		idx8: 0
	},
	right: {
		idx4: 0,
		idx8: 0
	},
	se: { idx8: 1 },
	southeast: { idx8: 1 },
	s: {
		idx4: 1,
		idx8: 2
	},
	south: {
		idx4: 1,
		idx8: 2
	},
	down: {
		idx4: 1,
		idx8: 2
	},
	front: {
		idx4: 1,
		idx8: 2
	},
	sw: { idx8: 3 },
	southwest: { idx8: 3 },
	w: {
		idx4: 2,
		idx8: 4
	},
	west: {
		idx4: 2,
		idx8: 4
	},
	left: {
		idx4: 2,
		idx8: 4
	},
	nw: { idx8: 5 },
	northwest: { idx8: 5 },
	n: {
		idx4: 3,
		idx8: 6
	},
	north: {
		idx4: 3,
		idx8: 6
	},
	up: {
		idx4: 3,
		idx8: 6
	},
	back: {
		idx4: 3,
		idx8: 6
	},
	ne: { idx8: 7 },
	northeast: { idx8: 7 }
};
function y(e) {
	return e ? typeof e == `string` ? [e] : [...e] : [];
}
function b(e) {
	let t = e.lastIndexOf(`/`);
	return t >= 0 ? e.slice(t + 1) : e;
}
function x(e, t) {
	if (!e || !t) return null;
	if (Object.prototype.hasOwnProperty.call(t, e)) return t[e];
	let n = b(e);
	if (n !== e && Object.prototype.hasOwnProperty.call(t, n)) return t[n];
	let r = null, i = -1;
	for (let [n, a] of Object.entries(t)) {
		if (!n.endsWith(`*`)) continue;
		let t = n.slice(0, -1);
		e.startsWith(t) && t.length > i && (i = t.length, r = a);
	}
	return r;
}
function S(e) {
	var _e$actor;
	let t = String(e.name);
	if (t === `__BASE`) return null;
	if (e.clip && e.animFrameIndex !== null) return {
		frameName: t,
		actor: (_e$actor = e.actor) !== null && _e$actor !== void 0 ? _e$actor : ``,
		baseActor: e.baseActor,
		clip: e.clip,
		dir: e.dir,
		frameIdx: e.animFrameIndex,
		loop: e.animLoop
	};
	let n = /^(.+)\/([^/]+)\/d?(\d+|east|south|west|north|down|up|left|right|front|back|se|sw|ne|nw)\/f?(\d+)$/i.exec(t);
	if (n) {
		let r = n[3], i = /^\d+$/.test(r) ? Number(r) : r.toLowerCase();
		return {
			frameName: t,
			actor: n[1],
			baseActor: e.baseActor,
			clip: n[2],
			dir: i,
			frameIdx: Number(n[4])
		};
	}
	let r = /^(.+)\/([^/]+)\/f?(\d+)$/i.exec(t);
	if (r) return {
		frameName: t,
		actor: r[1],
		baseActor: e.baseActor,
		clip: r[2],
		dir: null,
		frameIdx: Number(r[3])
	};
	let i = /^(.+?)_([a-zA-Z0-9]+)_d?(\d+|east|south|west|north|down|up|left|right|front|back|se|sw|ne|nw)_f?(\d+)$/i.exec(t);
	if (i) {
		let n = i[3], r = /^\d+$/.test(n) ? Number(n) : n.toLowerCase();
		return {
			frameName: t,
			actor: i[1],
			baseActor: e.baseActor,
			clip: i[2],
			dir: r,
			frameIdx: Number(i[4])
		};
	}
	let a = /^(.+?)_([a-zA-Z]+)_f?(\d+)$/.exec(t);
	if (a) return {
		frameName: t,
		actor: a[1],
		baseActor: e.baseActor,
		clip: a[2],
		dir: null,
		frameIdx: Number(a[3])
	};
	let o = /^([a-zA-Z0-9/-]+)[_/-]f?(\d+)$/.exec(t);
	return o ? {
		frameName: t,
		actor: ``,
		baseActor: e.baseActor,
		clip: o[1],
		dir: null,
		frameIdx: Number(o[2])
	} : null;
}
var C = class {
	constructor(e) {
		i(this, `textures`, void 0), i(this, `anims`, new Map()), i(this, `aliases`, new Map()), i(this, `dirGroups`, new Map()), this.textures = e;
	}
	exists(e) {
		return this.anims.has(e) || this.aliases.has(e);
	}
	get(e) {
		var _ref, _this$anims$get;
		return (_ref = (_this$anims$get = this.anims.get(e)) !== null && _this$anims$get !== void 0 ? _this$anims$get : this.aliases.get(e)) !== null && _ref !== void 0 ? _ref : null;
	}
	resolveOrThrow(e) {
		if (typeof e != `string`) return e;
		let t = this.get(e);
		if (t) return t;
		let n = this.listKeys().slice(0, 12).join(`, `);
		throw Error(`Stage anims: unknown animation "${e}"${n ? ` (registered: ${n}${this.anims.size > 12 ? `, ...` : ``})` : ` (no animations registered)`}`);
	}
	getDirectionalGroup(e) {
		var _this$dirGroups$get;
		return (_this$dirGroups$get = this.dirGroups.get(e)) !== null && _this$dirGroups$get !== void 0 ? _this$dirGroups$get : null;
	}
	resolveDirectionalOrThrow(e) {
		let t = this.dirGroups.get(e);
		if (t) return t;
		let n = this.listDirectionalGroups().slice(0, 12).join(`, `);
		throw Error(`Stage anims: unknown directional clip group "${e}"${n ? ` (registered groups: ${n}${this.dirGroups.size > 12 ? `, ...` : ``})` : ` (call scene.anims.createFromAtlas(textureKey) first)`}`);
	}
	listKeys() {
		return Array.from(this.anims.keys());
	}
	listDirectionalGroups() {
		let e = new Set(), t = [];
		for (let [n, r] of this.dirGroups.entries()) n === r.baseKey && !e.has(r) && (e.add(r), t.push(n));
		return t;
	}
	create(e) {
		return this._createInternal(e, !1);
	}
	_createInternal(e, t) {
		var _e$repeat;
		if (!e.frames || e.frames.length === 0) throw Error(`Stage anims.create("${e.key}"): frames array must not be empty`);
		if (!t && !e.overwrite && this.anims.has(e.key)) {
			var _this$anims$get$frame, _this$anims$get$frame2, _ref2, _e$frames$0$key, _e$frames$;
			let t = (_this$anims$get$frame = (_this$anims$get$frame2 = this.anims.get(e.key).frames[0]) === null || _this$anims$get$frame2 === void 0 ? void 0 : _this$anims$get$frame2.textureKey) !== null && _this$anims$get$frame !== void 0 ? _this$anims$get$frame : `unknown`, n = (_ref2 = (_e$frames$0$key = (_e$frames$ = e.frames[0]) === null || _e$frames$ === void 0 ? void 0 : _e$frames$.key) !== null && _e$frames$0$key !== void 0 ? _e$frames$0$key : e.defaultTextureKey) !== null && _ref2 !== void 0 ? _ref2 : `unknown`;
			console.warn(`Stage anims.create("${e.key}"): overwriting existing clip from texture "${t}" with "${n}" (pass { overwrite: true } to silence)`);
		}
		let n = e.frames.length, r = e.frameRate !== void 0 && e.frameRate > 0 ? e.frameRate : e.duration !== void 0 && e.duration > 0 ? n * 1e3 / e.duration : 10, i = 1e3 / r, a = Array(n), o = 0;
		for (let t = 0; t < n; t++) {
			var _n$key, _e$events;
			let n = e.frames[t], r = (_n$key = n.key) !== null && _n$key !== void 0 ? _n$key : e.defaultTextureKey;
			if (!r) throw Error(`Stage anims.create("${e.key}"): frame ${t} missing texture key`);
			let s = n.duration !== void 0 && n.duration > 0 ? n.duration : i, c = [...y((_e$events = e.events) === null || _e$events === void 0 ? void 0 : _e$events[t]), ...y(n.events)];
			a[t] = {
				index: t,
				textureKey: r,
				frameName: n.frame,
				durationMs: s,
				offsetMs: o,
				events: c
			}, o += s;
		}
		let s = {
			key: e.key,
			frames: a,
			frameRate: r,
			msPerFrame: i,
			totalDurationMs: Math.max(.001, o),
			repeat: (_e$repeat = e.repeat) !== null && _e$repeat !== void 0 ? _e$repeat : 0,
			yoyo: !!e.yoyo
		};
		return this.anims.set(e.key, s), s;
	}
	registerAlias(e, t) {
		this.anims.has(e) || this.aliases.set(e, t);
	}
	registerDirectionalGroup(e, t = []) {
		let n = this.dirGroups.get(e.baseKey);
		this.dirGroups.set(e.baseKey, e);
		for (let r of t) {
			let t = this.dirGroups.get(r);
			t && t !== n || this.dirGroups.set(r, e);
		}
	}
	remove(e) {
		return this.aliases.delete(e), this.anims.delete(e);
	}
	clear() {
		this.anims.clear(), this.aliases.clear(), this.dirGroups.clear();
	}
	generateFrameNames(e, t = {}) {
		var _t$prefix, _t$suffix, _t$zeroPad, _t$start, _t$end;
		let n = [], r = (_t$prefix = t.prefix) !== null && _t$prefix !== void 0 ? _t$prefix : ``, i = (_t$suffix = t.suffix) !== null && _t$suffix !== void 0 ? _t$suffix : ``, a = (_t$zeroPad = t.zeroPad) !== null && _t$zeroPad !== void 0 ? _t$zeroPad : 0;
		if (t.frames) {
			for (let o of t.frames) {
				let t = typeof o == `number` && a > 0 ? String(o).padStart(a, `0`) : String(o);
				n.push({
					key: e,
					frame: `${r}${t}${i}`
				});
			}
			return n;
		}
		let o = (_t$start = t.start) !== null && _t$start !== void 0 ? _t$start : 0, s = (_t$end = t.end) !== null && _t$end !== void 0 ? _t$end : o, c = o <= s ? 1 : -1;
		for (let t = o; c > 0 ? t <= s : t >= s; t += c) {
			let o = a > 0 ? String(t).padStart(a, `0`) : String(t);
			n.push({
				key: e,
				frame: `${r}${o}${i}`
			});
		}
		return n;
	}
	generateFrameNumbers(e, t = {}) {
		var _t$start2, _t$end2;
		if (t.frames) return t.frames.map((t) => ({
			key: e,
			frame: t
		}));
		let n = this.textures.get(e), r = Object.keys(n.frames).filter((e) => /^\d+$/.test(e)).reduce((e, t) => Math.max(e, Number(t)), -1), i = (_t$start2 = t.start) !== null && _t$start2 !== void 0 ? _t$start2 : 0, a = (_t$end2 = t.end) !== null && _t$end2 !== void 0 ? _t$end2 : Math.max(i, r), o = [];
		for (let t = i; t <= a; t++) o.push({
			key: e,
			frame: t
		});
		return o;
	}
	createFromAtlas(e, t = {}) {
		var _t$defaultFrameRate, _t$clips, _n$atlasYaw;
		let n = this.textures.get(e), r = (_t$defaultFrameRate = t.defaultFrameRate) !== null && _t$defaultFrameRate !== void 0 ? _t$defaultFrameRate : 10, i = (_t$clips = t.clips) !== null && _t$clips !== void 0 ? _t$clips : {}, a = [];
		for (let e of Object.values(n.frames)) {
			let t = S(e);
			t && a.push(t);
		}
		let o = new Map();
		for (let e of a) {
			if (!e.actor) continue;
			let t = b(e.actor), n = o.get(t);
			n || (n = new Set(), o.set(t, n)), n.add(e.actor);
		}
		let s = (e, t) => {
			var _ref3, _i2, _i3;
			if (!e) return;
			let n = b(e), r = (_ref3 = (_i2 = i[`${e}/${t}`]) !== null && _i2 !== void 0 ? _i2 : i[`${e}_${t}`]) !== null && _ref3 !== void 0 ? _ref3 : n && n !== e ? (_i3 = i[`${n}/${t}`]) !== null && _i3 !== void 0 ? _i3 : i[`${n}_${t}`] : void 0;
			if (r) return r;
			let a = o.get(n);
			if (a && a.size === 1) {
				var _i4;
				let n = Array.from(a)[0];
				if (n !== e) return (_i4 = i[`${n}/${t}`]) !== null && _i4 !== void 0 ? _i4 : i[`${n}_${t}`];
			}
		}, c = (e, n, r) => {
			var _x;
			let a = s(e, n);
			if (a) return a;
			let o = (_x = x(e, t.inheritFrom)) !== null && _x !== void 0 ? _x : r;
			if (o && o !== e) {
				let e = s(o, n);
				if (e) return e;
			}
			return i[n];
		}, l = new Map();
		for (let e of a) {
			let t = `${e.actor}\u0000${e.clip}`, n = l.get(t);
			n ? (n.loopHint === void 0 && e.loop !== void 0 && (n.loopHint = e.loop), n.baseActor === null && e.baseActor !== null && (n.baseActor = e.baseActor)) : (n = {
				actor: e.actor,
				baseActor: e.baseActor,
				clip: e.clip,
				byDir: new Map(),
				loopHint: e.loop
			}, l.set(t, n));
			let r = n.byDir.get(e.dir);
			r || (r = [], n.byDir.set(e.dir, r)), r.push(e);
		}
		let u = [], d = (_n$atlasYaw = n.atlasYaw) !== null && _n$atlasYaw !== void 0 ? _n$atlasYaw : 0, f = t.prefix ? t.prefix.replace(/\/+$/, ``) : ``, p = (e) => f ? `${f}/${e}` : e, m = [], h = null, g = (e) => {
			var _n$frames$0$textureKe, _n$frames$;
			let n = this.anims.get(e.key);
			n && !t.overwrite && (m.push(e.key), h || (h = (_n$frames$0$textureKe = (_n$frames$ = n.frames[0]) === null || _n$frames$ === void 0 ? void 0 : _n$frames$.textureKey) !== null && _n$frames$0$textureKe !== void 0 ? _n$frames$0$textureKe : `unknown`));
			let r = this._createInternal(e, !0);
			if (n) for (let [e, t] of this.aliases.entries()) t === n && this.aliases.set(e, r);
			return r;
		};
		for (let n of l.values()) {
			var _i$frameRate, _o$get$size, _o$get;
			let i = c(n.actor, n.clip, n.baseActor), a = (i === null || i === void 0 ? void 0 : i.repeat) === void 0 ? t.defaultRepeat === void 0 ? n.loopHint === void 0 ? _.test(n.clip) ? -1 : 0 : n.loopHint ? -1 : 0 : t.defaultRepeat : i.repeat, s = (_i$frameRate = i === null || i === void 0 ? void 0 : i.frameRate) !== null && _i$frameRate !== void 0 ? _i$frameRate : r, l = n.actor ? b(n.actor) : ``, f = !!(l && l !== n.actor && ((_o$get$size = (_o$get = o.get(l)) === null || _o$get === void 0 ? void 0 : _o$get.size) !== null && _o$get$size !== void 0 ? _o$get$size : 0) === 1);
			if (n.byDir.size === 1 && n.byDir.has(null)) {
				let r = n.byDir.get(null).sort((e, t) => e.frameIdx - t.frameIdx), o = g({
					key: p(n.actor ? `${n.actor}/${n.clip}` : n.clip),
					defaultTextureKey: e,
					frames: r.map((t) => ({
						key: e,
						frame: t.frameName
					})),
					frameRate: s,
					duration: i === null || i === void 0 ? void 0 : i.duration,
					repeat: a,
					yoyo: i === null || i === void 0 ? void 0 : i.yoyo,
					events: i === null || i === void 0 ? void 0 : i.events,
					overwrite: t.overwrite
				});
				u.push(o), n.actor && this.registerAlias(p(`${n.actor}_${n.clip}`), o), f && (this.registerAlias(p(`${l}/${n.clip}`), o), this.registerAlias(p(`${l}_${n.clip}`), o));
				continue;
			}
			let m = Array.from(n.byDir.entries()).filter(([e]) => e !== null), h = m.length > 4 && m.every(([e]) => {
				var _v$e;
				return typeof e == `string` && ((_v$e = v[e]) === null || _v$e === void 0 ? void 0 : _v$e.idx8) !== void 0;
			}), y = !h && m.every(([e]) => {
				var _v$e2;
				return typeof e == `string` && ((_v$e2 = v[e]) === null || _v$e2 === void 0 ? void 0 : _v$e2.idx4) !== void 0;
			}), x = m.map(([e, t]) => {
				var _r$idx, _r$idx2;
				let n = t.sort((e, t) => e.frameIdx - t.frameIdx);
				if (typeof e == `number`) return {
					dirIdx: e,
					label: `d${e}`,
					frames: n
				};
				let r = v[e];
				return {
					dirIdx: h ? (_r$idx = r === null || r === void 0 ? void 0 : r.idx8) !== null && _r$idx !== void 0 ? _r$idx : 0 : y ? (_r$idx2 = r === null || r === void 0 ? void 0 : r.idx4) !== null && _r$idx2 !== void 0 ? _r$idx2 : 0 : 0,
					label: String(e),
					frames: n
				};
			});
			x.sort((e, t) => e.dirIdx - t.dirIdx);
			let S = [];
			for (let r of x) {
				let o = p(n.actor ? `${n.actor}/${n.clip}` : n.clip), c = p(n.actor ? `${n.actor}_${n.clip}` : n.clip), d = g({
					key: `${o}/d${r.dirIdx}`,
					defaultTextureKey: e,
					frames: r.frames.map((t) => ({
						key: e,
						frame: t.frameName
					})),
					frameRate: s,
					duration: i === null || i === void 0 ? void 0 : i.duration,
					repeat: a,
					yoyo: i === null || i === void 0 ? void 0 : i.yoyo,
					events: i === null || i === void 0 ? void 0 : i.events,
					overwrite: t.overwrite
				});
				u.push(d), S.push(d), this.registerAlias(`${o}/${r.dirIdx}`, d), this.registerAlias(`${c}_${r.dirIdx}`, d), r.label !== `d${r.dirIdx}` && (this.registerAlias(`${o}/${r.label}`, d), this.registerAlias(`${c}_${r.label}`, d)), f && (this.registerAlias(p(`${l}/${n.clip}/d${r.dirIdx}`), d), this.registerAlias(p(`${l}/${n.clip}/${r.dirIdx}`), d), this.registerAlias(p(`${l}_${n.clip}_${r.dirIdx}`), d));
			}
			if (S.length > 0) {
				let t = p(n.actor ? `${n.actor}/${n.clip}` : n.clip), r = p(n.actor ? `${n.actor}_${n.clip}` : n.clip), i = [r];
				f && i.push(p(`${l}/${n.clip}`), p(`${l}_${n.clip}`)), this.registerAlias(t, S[0]), this.registerAlias(r, S[0]), f && (this.registerAlias(p(`${l}/${n.clip}`), S[0]), this.registerAlias(p(`${l}_${n.clip}`), S[0])), this.registerDirectionalGroup({
					baseKey: t,
					actor: n.actor,
					clip: n.clip,
					textureKey: e,
					dirClips: S,
					directions: S.length,
					atlasYaw: d
				}, i);
			}
		}
		if (m.length > 0 && !t.overwrite) {
			var _h;
			let t = m.slice(0, 3).join(`, `);
			console.warn(`Stage anims.createFromAtlas("${e}"): overwrote ${m.length} existing animation key(s) from "${(_h = h) !== null && _h !== void 0 ? _h : `unknown`}" (${t}${m.length > 3 ? `, ...` : ``}); pass { prefix } to namespace or { overwrite: true } to silence.`);
		}
		return u;
	}
}, w = class {
	constructor(e, t, n = !1, r) {
		i(this, `x`, 0), i(this, `y`, 0), i(this, `width`, void 0), i(this, `height`, void 0), i(this, `scrollX`, 0), i(this, `scrollY`, 0), i(this, `zoom`, 1), i(this, `dpr`, 1), i(this, `alpha`, 1), i(this, `originX`, .5), i(this, `originY`, .5), i(this, `roundPixels`, !1), i(this, `useBounds`, !1), i(this, `boundsX`, 0), i(this, `boundsY`, 0), i(this, `boundsWidth`, 0), i(this, `boundsHeight`, 0), i(this, `backgroundColor`, void 0), i(this, `transparent`, void 0), i(this, `worldView`, {
			x: 0,
			y: 0,
			width: 0,
			height: 0,
			right: 0,
			bottom: 0
		}), i(this, `matrixCombined`, f()), i(this, `followTarget`, null), i(this, `followLerpX`, 1), i(this, `followLerpY`, 1), i(this, `followOffsetX`, 0), i(this, `followOffsetY`, 0), i(this, `deadzoneW`, 0), i(this, `deadzoneH`, 0), this.width = Math.max(1, e), this.height = Math.max(1, t), this.transparent = n, this.backgroundColor = r === void 0 ? {
			r: 0,
			g: 0,
			b: 0,
			a: +!n
		} : p(r, +!n), this.syncMetrics();
	}
	get displayWidth() {
		return this.width / (this.zoom || 1);
	}
	get displayHeight() {
		return this.height / (this.zoom || 1);
	}
	setBackgroundColor(e) {
		return this.backgroundColor = p(e, 1), this.transparent = this.backgroundColor.a <= 0, this;
	}
	setRoundPixels(e) {
		return this.roundPixels = !!e, this;
	}
	setOrigin(e = .5, t = e) {
		return this.originX = e, this.originY = t, this.syncMetrics(), this;
	}
	setZoom(e) {
		return this.zoom = e > 0 ? e : 1, this.useBounds && (this.scrollX = this.clampX(this.scrollX), this.scrollY = this.clampY(this.scrollY)), this.syncMetrics(), this;
	}
	setScroll(e, t) {
		return this.scrollX = this.useBounds ? this.clampX(e) : e, this.scrollY = this.useBounds ? this.clampY(t) : t, this.syncMetrics(), this;
	}
	setViewport(e, t, n, r) {
		return this.x = e, this.y = t, this.width = Math.max(1, n), this.height = Math.max(1, r), this.useBounds && (this.scrollX = this.clampX(this.scrollX), this.scrollY = this.clampY(this.scrollY)), this.syncMetrics(), this;
	}
	setSize(e, t) {
		return this.width = Math.max(1, e), this.height = Math.max(1, t), this.useBounds && (this.scrollX = this.clampX(this.scrollX), this.scrollY = this.clampY(this.scrollY)), this.syncMetrics(), this;
	}
	setAlpha(e) {
		return this.alpha = Math.max(0, Math.min(1, e)), this;
	}
	setBounds(e, t, n, r) {
		return this.useBounds = !0, this.boundsX = e, this.boundsY = t, this.boundsWidth = n, this.boundsHeight = r, this.scrollX = this.clampX(this.scrollX), this.scrollY = this.clampY(this.scrollY), this.syncMetrics(), this;
	}
	clearBounds() {
		return this.useBounds = !1, this;
	}
	removeBounds() {
		return this.clearBounds();
	}
	clampX(e) {
		if (!this.useBounds || this.boundsWidth <= 0) return e;
		let t = this.zoom || 1, n = this.width * this.originX, r = this.width / t;
		if (r >= this.boundsWidth) return this.boundsX + this.boundsWidth * .5 - r * .5 - n + n / t;
		let i = this.boundsX - n + n / t, a = this.boundsX + this.boundsWidth - r - n + n / t;
		return e < i ? i : e > a ? a : e;
	}
	clampY(e) {
		if (!this.useBounds || this.boundsHeight <= 0) return e;
		let t = this.zoom || 1, n = this.height * this.originY, r = this.height / t;
		if (r >= this.boundsHeight) return this.boundsY + this.boundsHeight * .5 - r * .5 - n + n / t;
		let i = this.boundsY - n + n / t, a = this.boundsY + this.boundsHeight - r - n + n / t;
		return e < i ? i : e > a ? a : e;
	}
	centerOn(e, t) {
		let n = this.zoom || 1, r = this.width * this.originX, i = this.height * this.originY, a = this.width / n, o = this.height / n;
		return this.setScroll(e - a * .5 - r + r / n, t - o * .5 - i + i / n);
	}
	configureHiDpi(e, t, n, r = typeof window < `u` && window.devicePixelRatio || 1, i = 2, a) {
		var _e$canvas;
		let o = Math.min(Math.max(1, i), Math.max(1, Number.isFinite(r) ? r : 1)), s = Math.max(1, Math.round(t)), c = Math.max(1, Math.round(n));
		this.dpr = o, e.logicalWidth = s, e.logicalHeight = c, e.zoom = 1 / o;
		let l = this.useBounds;
		this.useBounds = !1, e.resize(Math.round(s * o), Math.round(c * o)), ((a === null || a === void 0 ? void 0 : a.fit) || e.mode === 1) && typeof e.fitToContainer == `function` ? e.fitToContainer(a === null || a === void 0 ? void 0 : a.containerWidth, a === null || a === void 0 ? void 0 : a.containerHeight) : ((_e$canvas = e.canvas) === null || _e$canvas === void 0 ? void 0 : _e$canvas.style) && (e.canvas.style.width = `${s}px`, e.canvas.style.height = `${c}px`);
		let u = this.width * this.originX, d = this.height * this.originY;
		return this.zoom = o, this.useBounds = l, this.setScroll(u / o - u, d / o - d), o;
	}
	screenToWorld(e, t, n = {
		x: 0,
		y: 0
	}) {
		let r = this.matrixCombined;
		return n.x = (e - r.tx) / (r.a || 1), n.y = (t - r.ty) / (r.d || 1), n;
	}
	worldToScreen(e, t, n = {
		x: 0,
		y: 0
	}) {
		let r = this.matrixCombined;
		return n.x = e * r.a + r.tx, n.y = t * r.d + r.ty, n;
	}
	logicalToWorld(e, t, n = {
		x: 0,
		y: 0
	}) {
		return this.screenToWorld(e * this.dpr, t * this.dpr, n);
	}
	worldToLogical(e, t, n = {
		x: 0,
		y: 0
	}) {
		this.worldToScreen(e, t, n);
		let r = 1 / (this.dpr || 1);
		return n.x *= r, n.y *= r, n;
	}
	clientToWorld(e, t, n, r = {
		x: 0,
		y: 0
	}) {
		let i = n.getBoundingClientRect(), a = (e - i.left) * n.width / (i.width || 1), o = (t - i.top) * n.height / (i.height || 1);
		return this.screenToWorld(a, o, r);
	}
	startFollow(e, t = {}) {
		var _t$lerpX, _t$lerpY, _t$offsetX, _t$offsetY, _t$deadzoneWidth, _t$deadzoneHeight;
		return this.followTarget = e, this.followLerpX = Math.max(.001, Math.min(1, (_t$lerpX = t.lerpX) !== null && _t$lerpX !== void 0 ? _t$lerpX : 1)), this.followLerpY = Math.max(.001, Math.min(1, (_t$lerpY = t.lerpY) !== null && _t$lerpY !== void 0 ? _t$lerpY : this.followLerpX)), this.followOffsetX = (_t$offsetX = t.offsetX) !== null && _t$offsetX !== void 0 ? _t$offsetX : 0, this.followOffsetY = (_t$offsetY = t.offsetY) !== null && _t$offsetY !== void 0 ? _t$offsetY : 0, this.deadzoneW = Math.max(0, (_t$deadzoneWidth = t.deadzoneWidth) !== null && _t$deadzoneWidth !== void 0 ? _t$deadzoneWidth : 0), this.deadzoneH = Math.max(0, (_t$deadzoneHeight = t.deadzoneHeight) !== null && _t$deadzoneHeight !== void 0 ? _t$deadzoneHeight : 0), t.bounds && this.setBounds(t.bounds.x, t.bounds.y, t.bounds.width, t.bounds.height), this;
	}
	stopFollow() {
		return this.followTarget = null, this;
	}
	stepFollow(e) {
		let t = this.followTarget;
		if (!t) return;
		let n = t.x + this.followOffsetX, r = t.y + this.followOffsetY, i = this.worldView.x + this.worldView.width * .5, a = this.worldView.y + this.worldView.height * .5, o = i, s = a, c = this.deadzoneW * .5, l = this.deadzoneH * .5;
		n < i - c ? o = n + c : n > i + c && (o = n - c), r < a - l ? s = r + l : r > a + l && (s = r - l);
		let u = Math.max(.1, e / (1e3 / 60)), d = this.followLerpX >= 1 ? 1 : 1 - (1 - this.followLerpX) ** u, f = this.followLerpY >= 1 ? 1 : 1 - (1 - this.followLerpY) ** u, p = i + (o - i) * d, m = a + (s - a) * f, h = this.width * this.originX, g = this.height * this.originY, _ = this.zoom || 1, v = p - this.worldView.width * .5 - h + h / _, y = m - this.worldView.height * .5 - g + g / _;
		this.setScroll(v, y);
	}
	syncMetrics() {
		let e = this.zoom || 1, t = this.width * this.originX, n = this.height * this.originY, r = this.roundPixels ? Math.round(this.scrollX) : this.scrollX, i = this.roundPixels ? Math.round(this.scrollY) : this.scrollY, a = this.width / e, o = this.height / e, s = r + t - t / e, c = i + n - n / e;
		this.worldView.x = s, this.worldView.y = c, this.worldView.width = a, this.worldView.height = o, this.worldView.right = s + a, this.worldView.bottom = c + o;
		let l = this.matrixCombined;
		l.a = e, l.b = 0, l.c = 0, l.d = e, l.tx = (-r - t) * e + t + this.x, l.ty = (-i - n) * e + n + this.y, l.scaleX = e, l.scaleY = e;
	}
	matrixForScrollFactor(e, t, n) {
		let r = this.zoom || 1, i = this.dpr > 0 ? this.dpr : 1, a = this.width * this.originX, o = this.height * this.originY, s = this.roundPixels ? Math.round(this.scrollX) : this.scrollX, c = this.roundPixels ? Math.round(this.scrollY) : this.scrollY, l = i === 1 ? 0 : a / i - a, u = i === 1 ? 0 : o / i - o, d = (s - l) * e + l, f = (c - u) * t + u;
		return n.a = r, n.b = 0, n.c = 0, n.d = r, n.tx = (-d - a) * r + a + this.x, n.ty = (-f - o) * r + o + this.y, n.scaleX = r, n.scaleY = r, n;
	}
};
function T(e, t, n, r, i, a, o, s, c) {
	let l = Math.min(r, i) * .5, u = Math.max(0, Math.min(a, l)), d = Math.max(0, Math.min(o, l)), f = Math.max(0, Math.min(s, l)), p = Math.max(0, Math.min(c, l));
	e.moveTo(t + u, n), e.lineTo(t + r - d, n), d > 0 && e.quadraticCurveTo(t + r, n, t + r, n + d), e.lineTo(t + r, n + i - f), f > 0 && e.quadraticCurveTo(t + r, n + i, t + r - f, n + i), e.lineTo(t + p, n + i), p > 0 && e.quadraticCurveTo(t, n + i, t, n + i - p), e.lineTo(t, n + u), u > 0 && e.quadraticCurveTo(t, n, t + u, n), e.closePath();
}
function E(e, t, n, r, i, a, o, s, c) {
	e.beginPath(), T(e, t, n, r, i, a, o, s, c);
}
function D(e, t, n, r, i, a) {
	if (a.topGlintHeight <= 0 || a.topGlintAlpha <= 0 || a.fillAlpha <= 0 || r <= 0 || i <= 0) return;
	let o = Math.min(a.topGlintHeight, i);
	e.save(), e.clip(), e.fillStyle = m(a.topGlintColor, a.topGlintAlpha * a.fillAlpha), e.fillRect(t, n, r, o), e.restore();
}
function O(e, t, n, r, i, a) {
	let o = Math.max(0, Math.min(a, r * .5, i * .5));
	e.beginPath(), e.moveTo(t + o, n), e.lineTo(t + r - o, n), e.quadraticCurveTo(t + r, n, t + r, n + o), e.lineTo(t + r, n + i - o), e.quadraticCurveTo(t + r, n + i, t + r - o, n + i), e.lineTo(t + o, n + i), e.quadraticCurveTo(t, n + i, t, n + i - o), e.lineTo(t, n + o), e.quadraticCurveTo(t, n, t + o, n), e.closePath();
}
var k = class e extends g {
	constructor(e, t, n, r) {
		super(), i(this, `type`, 1), i(this, `canvas`, void 0), i(this, `ctx`, void 0), i(this, `gl`, null), i(this, `contextLost`, !1), i(this, `maxTextures`, 0), i(this, `width`, void 0), i(this, `height`, void 0), i(this, `tintCanvas`, null), i(this, `tintCtx`, null), i(this, `tintCache`, new Map()), i(this, `sliceCache`, new Map()), i(this, `sliceBytes`, 0), i(this, `maskWorldMat`, f()), i(this, `rootScrollMat`, f()), i(this, `matPool`, Array.from({ length: 16 }, () => f())), i(this, `pathCache`, new Map()), i(this, `curDrawCalls`, 0), i(this, `curFlushes`, 0), i(this, `curQuads`, 0), i(this, `curTris`, 0), i(this, `curCulled`, 0), i(this, `curSdfPanels`, 0), i(this, `curMsdfIcons`, 0), i(this, `lastStats`, {
			drawCalls: 0,
			flushes: 0,
			quads: 0,
			tris: 0,
			culled: 0,
			texBinds: 0,
			batchMaxUnits: 0,
			sdfPanels: 0,
			sdfDraws: 0,
			msdfIcons: 0,
			msdfDraws: 0,
			pixelAaIcons: 0,
			pixelAaDraws: 0,
			frameSlices: 0
		}), this.canvas = e, this.width = Math.max(1, Math.round(t)), this.height = Math.max(1, Math.round(n));
		let a = r !== null && r !== void 0 ? r : e.getContext(`2d`);
		if (!a) throw Error(`Stage2D: 2D canvas context unavailable`);
		this.ctx = a;
	}
	stats() {
		return this.lastStats;
	}
	resize(e, t) {
		let n = Math.max(1, Math.round(e)), r = Math.max(1, Math.round(t));
		(this.width !== n || this.height !== r || this.canvas.width !== n || this.canvas.height !== r) && (this.width = n, this.height = r, this.canvas.width = n, this.canvas.height = r);
	}
	getFrameSlice(t) {
		var _this$canvas$ownerDoc, _this$canvas;
		let n = t.source;
		if (!n || n.isRenderTarget) return null;
		let r = t.cutWidth, i = t.cutHeight, a = t.cutX, o = t.cutY;
		if (r <= 0 || i <= 0 || r > 1024 || i > 1024 || (a | 0) !== a || (o | 0) !== o || (r | 0) !== r || (i | 0) !== i) return null;
		let s = n.width * n.height, c = r * i;
		if (s <= 262144 || s < c * 4) return null;
		let l = this.sliceCache.get(t);
		if (l && l.ver === n.version && l.cx === a && l.cy === o && l.cw === r && l.ch === i) return this.sliceBytes > e.MAX_SLICE_BYTES * .75 && (this.sliceCache.delete(t), this.sliceCache.set(t, l)), l.canvas;
		let u = n.image;
		if (`complete` in u && !u.complete) return null;
		let d = (_this$canvas$ownerDoc = (_this$canvas = this.canvas) === null || _this$canvas === void 0 ? void 0 : _this$canvas.ownerDocument) !== null && _this$canvas$ownerDoc !== void 0 ? _this$canvas$ownerDoc : typeof document < `u` ? document : null;
		if (!d) return null;
		l && (this.sliceBytes -= l.bytes, this.sliceCache.delete(t));
		let f = c * 4;
		for (; this.sliceBytes + f > e.MAX_SLICE_BYTES && this.sliceCache.size > 0;) {
			let e = this.sliceCache.keys().next().value;
			if (e === void 0) break;
			let t = this.sliceCache.get(e);
			t && (this.sliceBytes -= t.bytes), this.sliceCache.delete(e);
		}
		let p = d.createElement(`canvas`);
		p.width = r, p.height = i;
		let m = p.getContext(`2d`);
		return m ? (m.imageSmoothingEnabled = !1, m.drawImage(u, a, o, r, i, 0, 0, r, i), this.sliceCache.set(t, {
			canvas: p,
			ver: n.version,
			cx: a,
			cy: o,
			cw: r,
			ch: i,
			bytes: f
		}), this.sliceBytes += f, p) : null;
	}
	getTintedSource(e, t, n, r, i, a, o, s, c = t, l = n) {
		var _this$canvas$ownerDoc2;
		let u = Math.max(1, Math.ceil(r)), d = Math.max(1, Math.ceil(i)), f = (_this$canvas$ownerDoc2 = this.canvas.ownerDocument) !== null && _this$canvas$ownerDoc2 !== void 0 ? _this$canvas$ownerDoc2 : typeof document < `u` ? document : null;
		if (!f) return null;
		if (s && !s.isRenderTarget && u <= 512 && d <= 512) {
			let p = `${s.id}:${s.version}:${c},${l},${r},${i}:${a}:${+!!o}`, h = this.tintCache.get(p);
			if (h) return this.tintCache.delete(p), this.tintCache.set(p, h), h;
			let g = f.createElement(`canvas`);
			g.width = u, g.height = d;
			let _ = g.getContext(`2d`);
			if (_) {
				if (_.globalCompositeOperation = `source-over`, _.drawImage(e, t, n, r, i, 0, 0, u, d), _.globalCompositeOperation = o ? `source-in` : `multiply`, _.fillStyle = m(a, 1), _.fillRect(0, 0, u, d), o || (_.globalCompositeOperation = `destination-in`, _.drawImage(e, t, n, r, i, 0, 0, u, d)), this.tintCache.size >= 256) {
					let e = this.tintCache.keys().next().value;
					e !== void 0 && this.tintCache.delete(e);
				}
				return this.tintCache.set(p, g), g;
			}
		}
		this.tintCanvas || (this.tintCanvas = f.createElement(`canvas`), this.tintCtx = this.tintCanvas.getContext(`2d`));
		let p = this.tintCanvas, h = this.tintCtx;
		return !p || !h ? null : ((p.width < u || p.height < d) && (p.width = Math.max(p.width, u), p.height = Math.max(p.height, d)), h.save(), h.globalCompositeOperation = `source-over`, h.clearRect(0, 0, u, d), h.drawImage(e, t, n, r, i, 0, 0, u, d), h.globalCompositeOperation = o ? `source-in` : `multiply`, h.fillStyle = m(a, 1), h.fillRect(0, 0, u, d), o || (h.globalCompositeOperation = `destination-in`, h.drawImage(e, t, n, r, i, 0, 0, u, d)), h.restore(), p);
	}
	isOffscreen(e, t, n, r, i) {
		let a = e.a, o = e.b, s = e.c, c = e.d, l = e.tx, u = e.ty, d = a * t + s * n + l, f = o * t + c * n + u, p = a * r + s * n + l, m = o * r + c * n + u, h = a * r + s * i + l, g = o * r + c * i + u, _ = a * t + s * i + l, v = o * t + c * i + u;
		if (d < 0 && p < 0 && h < 0 && _ < 0 || f < 0 && m < 0 && g < 0 && v < 0) return !0;
		let y = this.width, b = this.height;
		return d > y && p > y && h > y && _ > y || f > b && m > b && g > b && v > b;
	}
	mulMat(e, t, n, r, i, a, o, s = 0, c = 0) {
		let l = e.a, u = e.b, d = e.c, f = e.d;
		if (o.tx = l * t + d * n + e.tx, o.ty = u * t + f * n + e.ty, s === 0 && c === 0) {
			if (a === 0) o.a = l * r, o.b = u * r, o.c = d * i, o.d = f * i;
			else {
				let e = Math.cos(a), t = Math.sin(a), n = e * r, s = t * r, c = -t * i, p = e * i;
				o.a = l * n + d * s, o.b = u * n + f * s, o.c = l * c + d * p, o.d = u * c + f * p;
			}
		} else {
			let e = Math.cos(a + c) * r, t = Math.sin(a + c) * r, n = -Math.sin(a - s) * i, p = Math.cos(a - s) * i;
			o.a = l * e + d * t, o.b = u * e + f * t, o.c = l * n + d * p, o.d = u * n + f * p;
		}
		return o;
	}
	renderImage(e, t, n) {
		let r = e.frame;
		if (!r || r.empty || r.width <= 0 || r.height <= 0) return;
		let i = this.getFrameSlice(r), a = i !== null && i !== void 0 ? i : r.source.image, c = e.displayOriginX, l = e.displayOriginY, u = i ? 0 : r.cutX, d = i ? 0 : r.cutY, f = r.cutX, p = r.cutY, m = r.cutWidth, h = r.cutHeight, g = -c, _ = -l, v = e.width, y = e.height;
		if (e.isCropped) {
			let t = Math.max(0, Math.min(r.width, e.cropX)), n = Math.max(0, Math.min(r.height, e.cropY)), i = Math.max(0, Math.min(r.width - t, e.cropW)), a = Math.max(0, Math.min(r.height - n, e.cropH));
			if (i <= 0 || a <= 0) return;
			u += t, d += n, f += t, p += n, m = i, h = a, g = -c + t, _ = -l + n, v = i, y = a;
		}
		if (e.pixelAA) {
			let e = Math.hypot(n.a * v, n.b * v), r = Math.hypot(n.c * y, n.d * y), i = e / Math.max(1, m), a = r / Math.max(1, h);
			t.imageSmoothingEnabled = !(i >= .98 && a >= .98 && Math.abs(i - Math.round(i)) <= .02 && Math.abs(a - Math.round(a)) <= .02);
		} else t.imageSmoothingEnabled = r.source.filterMode !== s.NEAREST;
		if ((e.flipX || e.flipY) && ((!r.customPivot || e.customOrigin || e.isCropped) && t.translate(e.flipX ? g * 2 + v : 0, e.flipY ? _ * 2 + y : 0), t.scale(e.flipX ? -1 : 1, e.flipY ? -1 : 1)), e.isTinted && (e.tint !== 0xffffff || e.tintMode === o.FILL)) {
			let n = this.getTintedSource(a, u, d, m, h, e.tint, e.tintMode === o.FILL, r.source, f, p);
			if (n) {
				t.drawImage(n, 0, 0, Math.ceil(m), Math.ceil(h), g, _, v, y), this.curDrawCalls++, this.curQuads++, this.curTris += 2;
				return;
			}
		}
		t.drawImage(a, u, d, m, h, g, _, v, y), this.curDrawCalls++, this.curQuads++, this.curTris += 2;
	}
	renderNineSlice(e, t) {
		let n = e.frame;
		if (!n || n.empty || n.width <= 0 || n.height <= 0 || e.width <= 0 || e.height <= 0) return;
		let r = this.getFrameSlice(n), i = r !== null && r !== void 0 ? r : n.source.image, a = r ? 0 : n.cutX, o = r ? 0 : n.cutY;
		t.imageSmoothingEnabled = n.source.filterMode !== s.NEAREST;
		let c = e.width, l = e.height, u = e.displayOriginX, d = e.displayOriginY, f = e.leftWidth, p = e.rightWidth, m = e.topHeight, h = e.bottomHeight;
		if (f + p > c && f + p > 0) {
			let e = c / (f + p);
			f *= e, p *= e;
		}
		if (m + h > l && m + h > 0) {
			let e = l / (m + h);
			m *= e, h *= e;
		}
		let g = [
			a,
			a + e.leftWidth,
			a + n.cutWidth - e.rightWidth,
			a + n.cutWidth
		], _ = [
			o,
			o + e.topHeight,
			o + n.cutHeight - e.bottomHeight,
			o + n.cutHeight
		], v = [
			-u,
			-u + f,
			-u + c - p,
			-u + c
		], y = [
			-d,
			-d + m,
			-d + l - h,
			-d + l
		], b = 0;
		for (let e = 0; e < 3; e++) {
			let n = _[e + 1] - _[e], r = y[e + 1] - y[e];
			if (!(n <= 0 || r <= 0)) for (let a = 0; a < 3; a++) {
				let o = g[a + 1] - g[a], s = v[a + 1] - v[a];
				o <= 0 || s <= 0 || (t.drawImage(i, g[a], _[e], o, n, v[a], y[e], s, r), b++);
			}
		}
		b > 0 && (this.curDrawCalls++, this.curQuads += b, this.curTris += b * 2);
	}
	renderTileSprite(e, t) {
		let n = e.frame;
		if (!n || n.empty || n.width <= 0 || n.height <= 0 || e.width <= 0 || e.height <= 0) return;
		let r = this.getFrameSlice(n), i = r !== null && r !== void 0 ? r : n.source.image;
		t.imageSmoothingEnabled = n.source.filterMode !== s.NEAREST;
		let a = e.displayOriginX, o = e.displayOriginY, c = n.width, l = n.height, u = (e.tilePositionX % c + c) % c, d = (e.tilePositionY % l + l) % l, f = i, p = r ? 0 : n.cutX, m = r ? 0 : n.cutY;
		if (e.isTinted && e.tint !== 0xffffff) {
			let t = this.getTintedSource(i, p, m, n.cutWidth, n.cutHeight, e.tint, !1, n.source, n.cutX, n.cutY);
			t && (f = t, p = 0, m = 0);
		}
		let h = 0;
		for (let n = 0; n < e.height;) {
			let r = (n + d) % l, i = Math.min(l - r, e.height - n);
			for (let s = 0; s < e.width;) {
				let l = (s + u) % c, d = Math.min(c - l, e.width - s);
				t.drawImage(f, p + l, m + r, d, i, -a + s, -o + n, d, i), h++, s += d;
			}
			n += i;
		}
		h > 0 && (this.curDrawCalls++, this.curQuads += h, this.curTris += h * 2);
	}
	renderRectangle(e, t) {
		e.fillAlpha <= 0 || e.width <= 0 || e.height <= 0 || (t.fillStyle = m(e.fillColor, e.fillAlpha), t.fillRect(-e.displayOriginX, -e.displayOriginY, e.width, e.height), this.curDrawCalls++, this.curQuads++, this.curTris += 2);
	}
	renderPanel(e, t) {
		let n = e.width, r = e.height;
		if (n <= 0 || r <= 0) return;
		this.curDrawCalls++, this.curQuads++, this.curTris += 2, this.curSdfPanels++;
		let i = -e.displayOriginX, a = -e.displayOriginY, o = Math.max(0, Math.min(e.borderWidth, Math.min(n, r) * .5));
		if (o > 0 && e.openSide !== 0) {
			if (e.borderAlpha > 0 && (E(t, i, a, n, r, e.radiusTL, e.radiusTR, e.radiusBR, e.radiusBL), t.fillStyle = m(e.borderColor, e.borderAlpha), t.fill()), e.fillAlpha > 0) {
				let s = e.openSide > 0 ? i : i + o, c = Math.max(0, n - o), l = Math.max(0, r - o * 2);
				if (c > 0 && l > 0) {
					let n = e.openSide > 0 ? 0 : Math.max(0, e.radiusTL - o), r = e.openSide < 0 ? 0 : Math.max(0, e.radiusTR - o), i = e.openSide < 0 ? 0 : Math.max(0, e.radiusBR - o), u = e.openSide > 0 ? 0 : Math.max(0, e.radiusBL - o);
					E(t, s, a + o, c, l, n, r, i, u), t.fillStyle = m(e.fillColor, e.fillAlpha), t.fill(), D(t, s, a + o, c, l, e);
				}
			}
		} else {
			if (e.fillAlpha > 0) {
				let s = n - o * 2, c = r - o * 2;
				if (s > 0 && c > 0) {
					let n = Math.max(0, e.radiusTL - o), r = Math.max(0, e.radiusTR - o), l = Math.max(0, e.radiusBR - o), u = Math.max(0, e.radiusBL - o);
					E(t, i + o, a + o, s, c, n, r, l, u), t.fillStyle = m(e.fillColor, e.fillAlpha), t.fill(), D(t, i + o, a + o, s, c, e);
				}
			}
			if (o > 0 && e.borderAlpha > 0) {
				let s = o * .5;
				E(t, i + s, a + s, Math.max(0, n - o), Math.max(0, r - o), Math.max(0, e.radiusTL - s), Math.max(0, e.radiusTR - s), Math.max(0, e.radiusBR - s), Math.max(0, e.radiusBL - s)), t.lineWidth = o, t.strokeStyle = m(e.borderColor, e.borderAlpha), t.stroke();
			}
		}
	}
	renderMsdfIcon(e, t) {
		let n = e.width, r = e.height;
		if (n <= 0 || r <= 0 || !e.svgPath || typeof Path2D != `function`) return;
		let i = this.pathCache.get(e.svgPath);
		i || (i = new Path2D(e.svgPath), this.pathCache.set(e.svgPath, i));
		let a = Math.max(1, e.viewSize);
		t.save(), t.translate(-e.displayOriginX, -e.displayOriginY), t.scale(n / a, r / a), e.outlineWidth > 0 && e.outlineAlpha > 0 && (t.lineJoin = `round`, t.lineCap = `round`, t.lineWidth = e.outlineWidth * (a / Math.max(1, Math.min(n, r))) * 2, t.strokeStyle = m(e.outlineColor, e.outlineAlpha), t.stroke(i)), e.fillAlpha > 0 && (t.fillStyle = m(e.fillColor, e.fillAlpha), t.fill(i)), t.restore(), this.curDrawCalls++, this.curQuads++, this.curTris += 2, this.curMsdfIcons++;
	}
	renderText(e, t) {
		let n = e.ensureCanvas();
		if (!n || e.width <= 0 || e.height <= 0) return;
		t.imageSmoothingEnabled = !0;
		let r = e.displayOriginX, i = e.displayOriginY;
		if (!e.isCropped) {
			t.drawImage(n, 0, 0, n.width, n.height, -r, -i, e.width, e.height), this.curDrawCalls++, this.curQuads++, this.curTris += 2;
			return;
		}
		let a = e.frame.cutWidth || n.width || 1, o = e.frame.cutHeight || n.height || 1, s = Math.max(0, Math.min(a, e.cropX)), c = Math.max(0, Math.min(o, e.cropY)), l = Math.max(0, Math.min(a - s, e.cropW)), u = Math.max(0, Math.min(o - c, e.cropH));
		if (l <= 0 || u <= 0) return;
		let d = a / e.width, f = o / e.height;
		t.drawImage(n, s, c, l, u, -r + s / d, -i + c / f, l / d, u / f), this.curDrawCalls++, this.curQuads++, this.curTris += 2;
	}
	renderGraphics(e, t) {
		if (e.opLen === 0) return;
		this.curDrawCalls++;
		let n = e._c2dCache;
		if (n && n.version === e.version) {
			for (let e = 0; e < n.runs.length; e++) {
				let r = n.runs[e];
				r.kind === `fill` ? (t.fillStyle = r.style, t.fill(r.path)) : (t.lineWidth = r.lw, t.strokeStyle = r.style, t.stroke(r.path));
			}
			return;
		}
		if (e._c2dSeenVer === e.version && typeof Path2D == `function` && !e._hasNonSdfOps) {
			let n = [], r = ``, i = null, a = u, o = 1, s = 1, c = u, l = 1, d = [], f = e.ops, p = e.nums, h = 0, g = (e, t) => {
				if (t && i && r === e) return i;
				let a = new Path2D();
				return n.push({
					kind: `fill`,
					style: e,
					lw: 0,
					path: a
				}), i = t ? a : null, r = t ? e : ``, a;
			}, _ = (e, t) => {
				i = null, r = ``;
				let a = new Path2D();
				return n.push({
					kind: `stroke`,
					style: e,
					lw: t,
					path: a
				}), a;
			}, v = (e, t, n, r, i, a) => {
				let o = Math.max(0, Math.min(a, r * .5, i * .5));
				e.moveTo(t + o, n), e.lineTo(t + r - o, n), o > 0 && e.quadraticCurveTo(t + r, n, t + r, n + o), e.lineTo(t + r, n + i - o), o > 0 && e.quadraticCurveTo(t + r, n + i, t + r - o, n + i), e.lineTo(t + o, n + i), o > 0 && e.quadraticCurveTo(t, n + i, t, n + i - o), e.lineTo(t, n + o), o > 0 && e.quadraticCurveTo(t, n, t + o, n), e.closePath();
			};
			for (let t = 0; t < e.opLen; t++) switch (f[t]) {
				case 22:
					d.push(a, o, s, c, l);
					break;
				case 23:
					d.length >= 5 && (l = d.pop(), c = d.pop(), s = d.pop(), o = d.pop(), a = d.pop());
					break;
				case 1:
					a = p[h++], o = p[h++];
					break;
				case 2:
					s = p[h++], c = p[h++], l = p[h++];
					break;
				case 3: {
					let e = p[h++], t = p[h++], n = p[h++], r = p[h++];
					o > 0 && g(m(a, o), o >= 1).rect(e, t, n, r);
					break;
				}
				case 4: {
					let e = p[h++], t = p[h++], n = p[h++], r = p[h++];
					l > 0 && s > 0 && _(m(c, l), s).rect(e, t, n, r);
					break;
				}
				case 5: {
					let e = p[h++], t = p[h++], n = p[h++], r = p[h++], i = p[h++];
					o > 0 && n > 0 && r > 0 && v(g(m(a, o), o >= 1), e, t, n, r, i);
					break;
				}
				case 6: {
					let e = p[h++], t = p[h++], n = p[h++], r = p[h++], i = p[h++];
					l > 0 && s > 0 && n > 0 && r > 0 && v(_(m(c, l), s), e, t, n, r, i);
					break;
				}
				case 7: {
					let e = p[h++], t = p[h++], n = p[h++];
					if (o > 0 && n > 0) {
						let r = g(m(a, o), o >= 1);
						r.moveTo(e + n, t), r.arc(e, t, n, 0, Math.PI * 2);
					}
					break;
				}
				case 8: {
					let e = p[h++], t = p[h++], n = p[h++];
					if (l > 0 && s > 0 && n > 0) {
						let r = _(m(c, l), s);
						r.moveTo(e + n, t), r.arc(e, t, n, 0, Math.PI * 2);
					}
					break;
				}
				case 9: {
					let e = p[h++], t = p[h++], n = p[h++], r = p[h++];
					if (o > 0 && n > 0 && r > 0) {
						let i = g(m(a, o), o >= 1);
						i.moveTo(e + n * .5, t), i.ellipse(e, t, n * .5, r * .5, 0, 0, Math.PI * 2);
					}
					break;
				}
				case 10: {
					let e = p[h++], t = p[h++], n = p[h++], r = p[h++];
					if (l > 0 && s > 0 && n > 0 && r > 0) {
						let i = _(m(c, l), s);
						i.moveTo(e + n * .5, t), i.ellipse(e, t, n * .5, r * .5, 0, 0, Math.PI * 2);
					}
					break;
				}
			}
			e._c2dCache = {
				version: e.version,
				runs: n
			};
			for (let e = 0; e < n.length; e++) {
				let r = n[e];
				r.kind === `fill` ? (t.fillStyle = r.style, t.fill(r.path)) : (t.lineWidth = r.lw, t.strokeStyle = r.style, t.stroke(r.path));
			}
			return;
		}
		e._c2dSeenVer = e.version;
		let r = u, i = 1, a = 1, o = u, s = 1;
		t.fillStyle = m(r, i), t.lineWidth = a, t.strokeStyle = m(o, s);
		let c = !1, l = () => {
			c && (c = (t.fill(), !1));
		}, d = e.ops, f = e.nums, p = 0;
		for (let n = 0; n < e.opLen; n++) switch (d[n]) {
			case 22:
				l(), t.save();
				break;
			case 23:
				l(), t.restore();
				break;
			case 1: {
				let e = f[p++], n = f[p++];
				(e !== r || n !== i) && (l(), r = e, i = n, t.fillStyle = m(r, i));
				break;
			}
			case 2:
				a = f[p++], o = f[p++], s = f[p++], t.lineWidth = a, t.strokeStyle = m(o, s);
				break;
			case 3: {
				let e = f[p++], n = f[p++], r = f[p++], a = f[p++];
				i >= 1 ? (c || (c = (t.beginPath(), !0)), t.rect(e, n, r, a)) : i > 0 && (l(), t.fillRect(e, n, r, a));
				break;
			}
			case 4: {
				let e = f[p++], n = f[p++], r = f[p++], i = f[p++];
				s > 0 && a > 0 && (l(), t.strokeRect(e, n, r, i));
				break;
			}
			case 5: {
				let e = f[p++], n = f[p++], r = f[p++], a = f[p++], o = f[p++];
				i > 0 && r > 0 && a > 0 && (l(), O(t, e, n, r, a, o), t.fill());
				break;
			}
			case 6: {
				let e = f[p++], n = f[p++], r = f[p++], i = f[p++], o = f[p++];
				s > 0 && a > 0 && r > 0 && i > 0 && (l(), O(t, e, n, r, i, o), t.stroke());
				break;
			}
			case 7: {
				let e = f[p++], n = f[p++], r = f[p++];
				i >= 1 && r > 0 ? (c || (c = (t.beginPath(), !0)), t.moveTo(e + r, n), t.arc(e, n, r, 0, Math.PI * 2)) : i > 0 && r > 0 && (l(), t.beginPath(), t.arc(e, n, r, 0, Math.PI * 2), t.fill());
				break;
			}
			case 8: {
				let e = f[p++], n = f[p++], r = f[p++];
				s > 0 && a > 0 && r > 0 && (l(), t.beginPath(), t.arc(e, n, r, 0, Math.PI * 2), t.stroke());
				break;
			}
			case 9: {
				let e = f[p++], n = f[p++], r = f[p++], a = f[p++];
				i >= 1 && r > 0 && a > 0 ? (c || (c = (t.beginPath(), !0)), t.moveTo(e + r * .5, n), t.ellipse(e, n, r * .5, a * .5, 0, 0, Math.PI * 2)) : i > 0 && r > 0 && a > 0 && (l(), t.beginPath(), t.ellipse(e, n, r * .5, a * .5, 0, 0, Math.PI * 2), t.fill());
				break;
			}
			case 10: {
				let e = f[p++], n = f[p++], r = f[p++], i = f[p++];
				s > 0 && a > 0 && r > 0 && i > 0 && (l(), t.beginPath(), t.ellipse(e, n, r * .5, i * .5, 0, 0, Math.PI * 2), t.stroke());
				break;
			}
			case 11: {
				let e = f[p++], n = f[p++], r = f[p++], a = f[p++], o = f[p++], s = f[p++];
				i > 0 && (l(), t.beginPath(), t.moveTo(e, n), t.lineTo(r, a), t.lineTo(o, s), t.closePath(), t.fill());
				break;
			}
			case 12: {
				let e = f[p++], n = f[p++], r = f[p++], i = f[p++], o = f[p++], c = f[p++];
				s > 0 && a > 0 && (l(), t.beginPath(), t.moveTo(e, n), t.lineTo(r, i), t.lineTo(o, c), t.closePath(), t.stroke());
				break;
			}
			case 13: {
				let e = f[p++], n = f[p++], r = f[p++], i = f[p++];
				s > 0 && a > 0 && (l(), t.beginPath(), t.moveTo(e, n), t.lineTo(r, i), t.stroke());
				break;
			}
			case 14:
				l(), t.beginPath();
				break;
			case 15:
				t.moveTo(f[p++], f[p++]);
				break;
			case 16:
				t.lineTo(f[p++], f[p++]);
				break;
			case 17: {
				let e = f[p++], n = f[p++], r = f[p++], i = f[p++], a = f[p++], o = f[p++] > .5;
				t.arc(e, n, r, i, a, o);
				break;
			}
			case 18: {
				let e = f[p++], n = f[p++], r = f[p++], i = f[p++], a = f[p++], o = f[p++] > .5;
				t.moveTo(e, n), t.arc(e, n, r, i, a, o), t.closePath();
				break;
			}
			case 19:
				t.closePath();
				break;
			case 20:
				i > 0 && t.fill();
				break;
			case 21: s > 0 && a > 0 && t.stroke();
		}
		l();
	}
	renderInstancedBatch(e, t) {
		let n = e.columns;
		if (!n || n.count <= 0) return;
		let r = t.globalAlpha, i = Math.min(n.count, e.maxCount, n.x.length, n.y.length), a = 0, o = -1, c = -1, l = -1, d = -1, f = -1, p = -1, m = null;
		for (let h = 0; h < i; h++) {
			var _n$tint$i;
			let i = n.order ? n.order[h] : h, g = r * (n.alpha ? n.alpha[i] : 1);
			if (g <= 0) continue;
			let _ = n.frameIndex ? e.texture.get(n.frameIndex[i]) : e.defaultFrame;
			if (!_ || _.empty || _.width <= 0 || _.height <= 0) continue;
			let v = n.scaleX ? n.scaleX[i] : 1, y = n.scaleY ? n.scaleY[i] : v, b = n.rotation ? n.rotation[i] : 0, x = n.tint ? (_n$tint$i = n.tint[i]) !== null && _n$tint$i !== void 0 ? _n$tint$i : u : u, S = n.x[i], C = n.y[i], w = -_.width * e.originX, T = -_.height * e.originY, E = this.getFrameSlice(_), D = E !== null && E !== void 0 ? E : _.source.image, O = E ? 0 : _.cutX, k = E ? 0 : _.cutY;
			t.save(), t.globalAlpha = g, t.imageSmoothingEnabled = _.source.filterMode !== s.NEAREST, t.translate(S, C), b !== 0 && t.rotate(b), (v !== 1 || y !== 1) && t.scale(v, y), x !== 0xffffff && _.cutWidth > 0 && _.cutHeight > 0 && ((_.source.id !== o || _.cutX !== c || _.cutY !== l || _.cutWidth !== d || _.cutHeight !== f || x !== p) && (m = this.getTintedSource(D, O, k, _.cutWidth, _.cutHeight, x, !1, _.source, _.cutX, _.cutY), o = _.source.id, c = _.cutX, l = _.cutY, d = _.cutWidth, f = _.cutHeight, p = x), m) ? (t.drawImage(m, 0, 0, Math.ceil(_.cutWidth), Math.ceil(_.cutHeight), w, T, _.width, _.height), t.restore(), a++) : (t.drawImage(D, O, k, _.cutWidth, _.cutHeight, w, T, _.width, _.height), t.restore(), a++);
		}
		t.globalAlpha = r, a > 0 && (this.curDrawCalls++, this.curFlushes++, this.curQuads += a, this.curTris += a * 2);
	}
	renderShapeBatch(e, t) {
		var _n$rotation, _n$order;
		let n = e.columns;
		if (!n || n.count <= 0) return;
		let r = t.globalAlpha, i = Math.min(n.count, e.maxCount, n.x.length, n.y.length), a = e.originX, o = e.originY, s = typeof n.width == `object` && n.width ? n.width : null, c = typeof n.width == `number` ? n.width : e.defaultWidth, l = typeof n.height == `object` && n.height ? n.height : null, u = typeof n.height == `number` ? n.height : typeof n.width == `number` ? n.width : e.defaultHeight, d = typeof n.radius == `object` && n.radius ? n.radius : null, f = typeof n.radius == `number` ? n.radius : e.defaultRadius, p = typeof n.fillColor == `object` && n.fillColor ? n.fillColor : null, h = typeof n.fillColor == `number` ? n.fillColor : e.defaultFillColor, g = typeof n.fillAlpha == `object` && n.fillAlpha ? n.fillAlpha : null, _ = typeof n.fillAlpha == `number` ? n.fillAlpha : e.defaultFillAlpha, v = typeof n.borderColor == `object` && n.borderColor ? n.borderColor : null, y = typeof n.borderColor == `number` ? n.borderColor : e.defaultBorderColor, b = typeof n.borderAlpha == `object` && n.borderAlpha ? n.borderAlpha : null, x = typeof n.borderAlpha == `number` ? n.borderAlpha : e.defaultBorderAlpha, S = typeof n.borderWidth == `object` && n.borderWidth ? n.borderWidth : null, C = typeof n.borderWidth == `number` ? n.borderWidth : e.defaultBorderWidth, w = (_n$rotation = n.rotation) !== null && _n$rotation !== void 0 ? _n$rotation : null, T = (_n$order = n.order) !== null && _n$order !== void 0 ? _n$order : null, E = 0, D = -1, k = -1, A = ``, j = -1, M = -1, N = ``;
		for (let e = 0; e < i; e++) {
			let r = T ? T[e] : e, i = s ? s[r] : c, P = l ? l[r] : s ? i : u;
			if (i <= 0 || P <= 0) continue;
			let F = g ? g[r] : _, I = S ? S[r] : C, L = I > 0 ? b ? b[r] : x : 0;
			if (F <= 0 && L <= 0) continue;
			let R = Math.max(0, Math.min(d ? d[r] : f, Math.min(i, P) * .5)), z = n.x[r], ee = n.y[r], B = w ? w[r] : 0;
			if (F > 0) {
				let e = p ? p[r] : h;
				(e !== D || F !== k) && (D = e, k = F, A = m(e, F));
			}
			if (L > 0) {
				let e = v ? v[r] : y;
				(e !== j || L !== M) && (j = e, M = L, N = m(e, L));
			}
			let V = B === 0 ? z - i * a : -i * a, H = B === 0 ? ee - P * o : -P * o;
			B !== 0 && (t.save(), t.translate(z, ee), t.rotate(B)), R <= 0 && I <= 0 ? (t.fillStyle = A, t.fillRect(V, H, i, P)) : Math.abs(i - P) <= 1e-4 && R >= i * .5 - 1e-4 ? (t.beginPath(), t.arc(V + i * .5, H + P * .5, Math.max(0, i * .5 - I * .5), 0, Math.PI * 2), F > 0 && (t.fillStyle = A, t.fill()), L > 0 && I > 0 && (t.lineWidth = I, t.strokeStyle = N, t.stroke())) : (O(t, V + I * .5, H + I * .5, Math.max(0, i - I), Math.max(0, P - I), Math.max(0, R - I * .5)), F > 0 && (t.fillStyle = A, t.fill()), L > 0 && I > 0 && (t.lineWidth = I, t.strokeStyle = N, t.stroke())), B !== 0 && t.restore(), E++;
		}
		t.globalAlpha = r, E > 0 && (this.curDrawCalls++, this.curFlushes++, this.curQuads += E, this.curTris += E * 2, this.curSdfPanels += E);
	}
	createRenderTarget(t, n, r, i, a = s.LINEAR) {
		var _this$canvas$ownerDoc3, _this$canvas2;
		var o;
		let c = Math.max(1, Math.round(n)), l = Math.max(1, Math.round(r)), u = (_this$canvas$ownerDoc3 = (_this$canvas2 = this.canvas) === null || _this$canvas2 === void 0 ? void 0 : _this$canvas2.ownerDocument) !== null && _this$canvas$ownerDoc3 !== void 0 ? _this$canvas$ownerDoc3 : typeof document < `u` ? document : void 0;
		if (!u) throw Error(`Stage: ownerDocument unavailable for Canvas2D RenderTarget`);
		let d = u.createElement(`canvas`);
		d.width = c, d.height = l;
		let f = i.addCanvas(t, d);
		if (!f) throw Error(`Stage: failed to register Canvas2D RenderTarget texture`);
		(o = f.source[0]) == null || o.setFilter(a);
		let p = new w(c, l, !0), m = new e(d, c, l);
		return {
			key: t,
			width: c,
			height: l,
			texture: f,
			camera: p,
			_rtRenderer: m,
			readPixels: (e) => {
				let t = c * l * 4, n = e && e.length >= t ? e : new Uint8Array(t), r = m.ctx.getImageData(0, 0, c, l);
				return n.set(r.data.subarray(0, t)), n;
			},
			destroy: () => {
				m.destroy(), i.remove(t);
			}
		};
	}
	renderToTarget(e, t, n = e.camera) {
		let r = e._rtRenderer;
		if (!r) return;
		typeof t == `function` ? (n.syncMetrics(), t(r, n)) : r.render(t, n);
		let i = e.texture.source[0];
		i && (i.version++, i.dirty = !0);
	}
	renderBlitter(e, t, n) {
		let r = e.children.list, i = t.globalAlpha, a = 0;
		for (let e = 0; e < r.length; e++) {
			let o = r[e];
			if (!o.visible || o.alpha <= 0) continue;
			let c = o.frame;
			if (!c || c.empty) continue;
			if (this.isOffscreen(n, o.x, o.y, o.x + c.width, o.y + c.height)) {
				this.curCulled++;
				continue;
			}
			let l = this.getFrameSlice(c);
			t.imageSmoothingEnabled = c.source.filterMode !== s.NEAREST, t.globalAlpha = i * o.alpha, t.drawImage(l !== null && l !== void 0 ? l : c.source.image, l ? 0 : c.cutX, l ? 0 : c.cutY, c.cutWidth, c.cutHeight, o.x, o.y, c.width, c.height), a++;
		}
		t.globalAlpha = i, a > 0 && (this.curDrawCalls++, this.curQuads += a, this.curTris += a * 2);
	}
	renderNode(e, t, n, r, i) {
		var _e$frame;
		if (!e.visible || e.alpha <= 0) return;
		let o;
		for (o = r === null ? e.scrollFactorX === 1 && e.scrollFactorY === 1 ? t.matrixCombined : t.matrixForScrollFactor(e.scrollFactorX, e.scrollFactorY, this.rootScrollMat) : r; i >= this.matPool.length;) this.matPool.push(f());
		let s = this.mulMat(o, e.x, e.y, e.scaleX, e.scaleY, e.rotation, this.matPool[i], e.skewX, e.skewY), c = e.type;
		if (c !== `Image` && c !== `Sprite` || !((_e$frame = e.frame) === null || _e$frame === void 0 ? void 0 : _e$frame.empty)) {
			if (c === `Image` || c === `Sprite` || c === `NineSlice` || c === `TileSprite` || c === `Rectangle` || c === `Panel`) {
				let t = e.displayOriginX, n = e.displayOriginY, r = e.width, i = e.height, a = -t, o = -n, l = r - t, u = i - n;
				if (c === `Image` || c === `Sprite`) {
					var _s$frame;
					let s = e;
					((_s$frame = s.frame) === null || _s$frame === void 0 ? void 0 : _s$frame.customPivot) && !s.customOrigin && !s.isCropped && (s.flipX && (a = t - r, l = t), s.flipY && (o = n - i, u = n));
				}
				if (this.isOffscreen(s, a, o, l, u)) {
					this.curCulled++;
					return;
				}
			}
			if (n.save(), c === `Container`) {
				var _r$graphics;
				let r = e.clipMask;
				if (r && r.active && ((_r$graphics = r.graphics) === null || _r$graphics === void 0 ? void 0 : _r$graphics.maskRect)) {
					let e = r.graphics.maskRect, i = r.graphics.getWorldTransformMatrix(this.maskWorldMat), a = t.matrixCombined, o = i.a * e.x + i.c * e.y + i.tx, s = i.b * e.x + i.d * e.y + i.ty, c = i.a * (e.x + e.w) + i.c * (e.y + e.h) + i.tx, l = i.b * (e.x + e.w) + i.d * (e.y + e.h) + i.ty, u = a.a * o + a.c * s + a.tx, d = a.b * o + a.d * s + a.ty, f = a.a * c + a.c * l + a.tx, p = a.b * c + a.d * l + a.ty;
					n.setTransform(1, 0, 0, 1, 0, 0), n.beginPath(), n.rect(Math.min(u, f), Math.min(d, p), Math.abs(f - u), Math.abs(p - d)), n.clip();
				}
			}
			switch (n.globalAlpha *= e.alpha, e.blendMode === a.ADD ? n.globalCompositeOperation = `lighter` : e.blendMode === a.MULTIPLY ? n.globalCompositeOperation = `multiply` : e.blendMode === a.SCREEN && (n.globalCompositeOperation = `screen`), n.setTransform(s.a, s.b, s.c, s.d, s.tx, s.ty), c) {
				case `Image`:
				case `Sprite`:
					this.renderImage(e, n, s);
					break;
				case `NineSlice`:
					this.renderNineSlice(e, n);
					break;
				case `TileSprite`:
					this.renderTileSprite(e, n);
					break;
				case `Rectangle`:
					this.renderRectangle(e, n);
					break;
				case `Panel`:
					this.renderPanel(e, n);
					break;
				case `MsdfIcon`:
					this.renderMsdfIcon(e, n);
					break;
				case `Text`:
					this.renderText(e, n);
					break;
				case `Graphics`:
					this.renderGraphics(e, n);
					break;
				case `Blitter`:
					this.renderBlitter(e, n, s);
					break;
				case `InstancedBatch`:
					this.renderInstancedBatch(e, n);
					break;
				case `ShapeBatch`:
					this.renderShapeBatch(e, n);
					break;
				case `Container`: {
					let r = e.sortedChildren();
					for (let e = 0; e < r.length; e++) this.renderNode(r[e], t, n, s, i + 1);
					break;
				}
			}
			n.restore();
		}
	}
	render(e, t) {
		this.curDrawCalls = 0, this.curFlushes = 0, this.curQuads = 0, this.curTris = 0, this.curCulled = 0, this.curSdfPanels = 0, this.curMsdfIcons = 0, t.syncMetrics();
		let n = this.ctx;
		if (n.setTransform(1, 0, 0, 1, 0, 0), n.globalAlpha = 1, n.globalCompositeOperation = `source-over`, t.transparent) n.clearRect(0, 0, this.width, this.height);
		else {
			let e = t.backgroundColor;
			n.fillStyle = `rgba(${Math.round(e.r * 255)},${Math.round(e.g * 255)},${Math.round(e.b * 255)},${e.a})`, n.fillRect(0, 0, this.width, this.height);
		}
		n.globalAlpha = t.alpha;
		let r = e.sorted();
		for (let e = 0; e < r.length; e++) this.renderNode(r[e], t, n, null, 0);
		this.lastStats.drawCalls = this.curDrawCalls, this.lastStats.flushes = this.curFlushes, this.lastStats.quads = this.curQuads, this.lastStats.tris = this.curTris, this.lastStats.culled = this.curCulled, this.lastStats.sdfPanels = this.curSdfPanels, this.lastStats.sdfDraws = +(this.curSdfPanels > 0), this.lastStats.msdfIcons = this.curMsdfIcons, this.lastStats.msdfDraws = +(this.curMsdfIcons > 0), this.lastStats.frameSlices = this.sliceCache.size;
	}
	destroy() {
		this.removeAllListeners(), this.tintCache.clear(), this.sliceCache.clear(), this.sliceBytes = 0, this.tintCanvas = null, this.tintCtx = null;
	}
};
i(k, `MAX_SLICE_BYTES`, 67108864);
var A = null;
function j(e) {
	A = e;
}
function M() {
	return A;
}
var N = class {
	constructor() {
		i(this, `list`, []), i(this, `depthDirty`, !1);
	}
	add(e) {
		e.parentContainer && e.parentContainer.remove(e), this.list.indexOf(e) < 0 && (this.list.push(e), this.depthDirty = !0);
	}
	remove(e) {
		let t = this.list.indexOf(e);
		t >= 0 && this.list.splice(t, 1);
	}
	markDepthDirty() {
		this.depthDirty = !0;
	}
	sorted() {
		return this.depthDirty && (this.depthDirty = !1, this.list.sort((e, t) => e.depth - t.depth)), this.list;
	}
	clear() {
		this.list.length = 0, this.depthDirty = !1;
	}
}, P = class extends g {
	constructor(e, t) {
		var n;
		super(), i(this, `scene`, void 0), i(this, `type`, void 0), i(this, `active`, !0), i(this, `visible`, !0), i(this, `x`, 0), i(this, `y`, 0), i(this, `scaleX`, 1), i(this, `scaleY`, 1), i(this, `rotation`, 0), i(this, `skewX`, 0), i(this, `skewY`, 0), i(this, `alpha`, 1), i(this, `depth`, 0), i(this, `_zIndex`, 0), i(this, `trackId`, null), i(this, `alt`, null), i(this, `role`, null), i(this, `surface`, null), i(this, `tooltip`, null), i(this, `cursor`, null), i(this, `button`, null), i(this, `interactionState`, null), i(this, `originX`, .5), i(this, `originY`, .5), i(this, `width`, 0), i(this, `height`, 0), i(this, `flipX`, !1), i(this, `flipY`, !1), i(this, `blendMode`, a.NORMAL), i(this, `scrollFactorX`, 1), i(this, `scrollFactorY`, 1), i(this, `parentContainer`, null), i(this, `customOrigin`, !1), i(this, `_displayOriginX`, 0), i(this, `_displayOriginY`, 0), i(this, `disposers`, null), this.scene = e, this.type = t, (n = e._trackNodeCreated) == null || n.call(e);
	}
	get disposerCount() {
		return this.disposers ? this.disposers.length : 0;
	}
	onDispose(e) {
		var _this$disposers;
		if (!this.active) {
			try {
				e();
			} catch (e) {
				var t, n;
				(t = (n = this.scene)._trackDisposerError) == null || t.call(n, e);
			}
			return () => {};
		}
		((_this$disposers = this.disposers) !== null && _this$disposers !== void 0 ? _this$disposers : this.disposers = []).push(e);
		let r = !1;
		return () => {
			if (r || !this.disposers) return;
			r = !0;
			let t = this.disposers.lastIndexOf(e);
			t >= 0 && this.disposers.splice(t, 1);
		};
	}
	get displayOriginX() {
		return this.customOrigin ? this._displayOriginX : this.width * this.originX;
	}
	get displayOriginY() {
		return this.customOrigin ? this._displayOriginY : this.height * this.originY;
	}
	get displayWidth() {
		return Math.abs(this.width * this.scaleX);
	}
	get displayHeight() {
		return Math.abs(this.height * this.scaleY);
	}
	setPosition(e, t = e) {
		return this.x = e, this.y = t, this;
	}
	setScale(e, t = e) {
		return this.scaleX = e, this.scaleY = t, this;
	}
	setRotation(e) {
		return this.rotation = e, this;
	}
	setAngle(e) {
		return this.rotation = e * Math.PI / 180, this;
	}
	setSkew(e, t = 0) {
		return this.skewX = e, this.skewY = t, this;
	}
	setAlpha(e) {
		return this.alpha = e, this;
	}
	setDepth(e) {
		return this.depth !== e && (this.depth = e, this.parentContainer || this.scene._displayList.markDepthDirty()), this;
	}
	get zIndex() {
		return this._zIndex;
	}
	set zIndex(e) {
		this._zIndex !== e && (this._zIndex = e, this.parentContainer && this.parentContainer._markZDirty(e !== 0));
	}
	setZIndex(e) {
		return this._zIndex !== e && (this._zIndex = e, this.parentContainer ? this.parentContainer._markZDirty(e !== 0) : this.setDepth(e)), this;
	}
	setTrackId(e) {
		return this.trackId = e, this;
	}
	setAlt(e) {
		return this.alt = e, this;
	}
	setRole(e) {
		return this.role = e, this;
	}
	setSurface(e) {
		return this.surface = e, this;
	}
	setTooltip(e) {
		var t, n;
		return this.tooltip = e, e != null && ((t = this.scene) == null || (n = t._ensureTooltips) == null || n.call(t)), this;
	}
	setCursor(e) {
		return this.cursor = e, this;
	}
	setButton(e) {
		var _this$scene, _ref4;
		var t, n, r;
		let i = (_this$scene = this.scene) === null || _this$scene === void 0 ? void 0 : _this$scene._interactionLayer;
		if (i && typeof i.resetNodeBaseline == `function` && i.resetNodeBaseline(this), !e) {
			var a;
			return this.button = null, this.interactionState = null, i == null || (a = i.sync) == null || a.call(i), this;
		}
		this.button = e === !0 ? {} : e, this.role || (this.role = `button`);
		let o = (_ref4 = (t = this.scene) == null || (n = t._ensureInteractions) == null ? void 0 : n.call(t)) !== null && _ref4 !== void 0 ? _ref4 : i;
		return o == null || (r = o.sync) == null || r.call(o), this;
	}
	setDisabled(e) {
		var t, n;
		if (!this.button) {
			var r, i, a;
			this.button = { disabled: e }, this.role || (this.role = `button`);
			let t = (r = this.scene) == null || (i = r._ensureInteractions) == null ? void 0 : i.call(r);
			return t == null || (a = t.sync) == null || a.call(t), this;
		}
		return this.button = {
			...this.button,
			disabled: e
		}, (t = this.scene) == null || (t = t._interactionLayer) == null || (n = t.sync) == null || n.call(t), this;
	}
	refreshButtonBase() {
		var _this$scene2;
		let e = (_this$scene2 = this.scene) === null || _this$scene2 === void 0 ? void 0 : _this$scene2._interactionLayer;
		if (e && typeof e.resetNodeBaseline == `function`) {
			var t;
			e.resetNodeBaseline(this), (t = e.sync) == null || t.call(e);
		}
		return this;
	}
	setSemantics(e) {
		if (e.trackId !== void 0 && (this.trackId = e.trackId), e.alt !== void 0 && (this.alt = e.alt), e.role !== void 0 && (this.role = e.role), e.surface !== void 0 && (this.surface = e.surface), e.tooltip !== void 0) {
			var t, n;
			this.tooltip = e.tooltip, e.tooltip != null && ((t = this.scene) == null || (n = t._ensureTooltips) == null || n.call(t));
		}
		return e.cursor !== void 0 && (this.cursor = e.cursor), e.button !== void 0 && this.setButton(e.button), this;
	}
	setVisible(e) {
		return this.visible = !!e, this;
	}
	setOrigin(e = .5, t = e) {
		return this.originX = e, this.originY = t, this.customOrigin = !1, this._displayOriginX = this.width * e, this._displayOriginY = this.height * t, this;
	}
	setDisplayOrigin(e, t = e) {
		return this.customOrigin = !0, this._displayOriginX = e, this._displayOriginY = t, this.originX = this.width ? e / this.width : 0, this.originY = this.height ? t / this.height : 0, this;
	}
	setDisplaySize(e, t) {
		return this.scaleX = this.width ? e / this.width : 1, this.scaleY = this.height ? t / this.height : 1, this;
	}
	setSize(e, t) {
		return this.width = e, this.height = t, this.customOrigin || (this._displayOriginX = e * this.originX, this._displayOriginY = t * this.originY), this;
	}
	setFlipX(e) {
		return this.flipX = !!e, this;
	}
	setFlipY(e) {
		return this.flipY = !!e, this;
	}
	setBlendMode(e) {
		return this.blendMode = e, this;
	}
	setScrollFactor(e, t = e) {
		return this.scrollFactorX = e, this.scrollFactorY = t, this;
	}
	removeFromDisplayList() {
		return this.parentContainer ? this.parentContainer.remove(this) : this.scene._displayList.remove(this), this;
	}
	getWorldTransformMatrix(e = f(), t) {
		let n = [];
		for (let e = this; e; e = e.parentContainer) n.push(e);
		let r = 1, i = 0, a = 0, o = 1, s = 0, c = 0;
		for (let e = n.length - 1; e >= 0; e--) {
			let t = n[e], l = t.scaleX, u = t.scaleY, d = t.rotation, f = t.skewX, p = t.skewY, m, h, g, _;
			if (f === 0 && p === 0) {
				if (d === 0) m = l, h = 0, g = 0, _ = u;
				else {
					let e = Math.cos(d), t = Math.sin(d);
					m = e * l, h = t * l, g = -t * u, _ = e * u;
				}
			} else m = Math.cos(d + p) * l, h = Math.sin(d + p) * l, g = -Math.sin(d - f) * u, _ = Math.cos(d - f) * u;
			let v = r * m + a * h, y = i * m + o * h, b = r * g + a * _, x = i * g + o * _, S = r * t.x + a * t.y + s, C = i * t.x + o * t.y + c;
			r = v, i = y, a = b, o = x, s = S, c = C;
		}
		return e.a = r, e.b = i, e.c = a, e.d = o, e.tx = s, e.ty = c, e.scaleX = Math.hypot(r, i), e.scaleY = Math.hypot(a, o), e;
	}
	getBounds() {
		let e = this.getWorldTransformMatrix(), t = this.displayOriginX, n = this.displayOriginY, r = -t, i = -n, a = this.width - t, o = this.height - n, s = e.a * r + e.c * i + e.tx, c = e.b * r + e.d * i + e.ty, l = e.a * a + e.c * i + e.tx, u = e.b * a + e.d * i + e.ty, d = e.a * a + e.c * o + e.tx, f = e.b * a + e.d * o + e.ty, p = e.a * r + e.c * o + e.tx, m = e.b * r + e.d * o + e.ty, h = Math.min(s, l, d, p), g = Math.max(s, l, d, p), _ = Math.min(c, u, f, m), v = Math.max(c, u, f, m);
		return {
			x: h,
			y: _,
			width: g - h,
			height: v - _,
			left: h,
			right: g,
			top: _,
			bottom: v
		};
	}
	destroy(e) {
		var t, n;
		if (!this.active) return;
		this.active = !1, this.visible = !1;
		let r = this.disposers;
		if (this.disposers = null, r && r.length > 0) {
			for (let e = r.length - 1; e >= 0; e--) try {
				var i, a;
				r[e](), (i = (a = this.scene)._trackDisposerRan) == null || i.call(a);
			} catch (e) {
				var o, s;
				(o = (s = this.scene)._trackDisposerError) == null || o.call(s, e);
			}
			r.length = 0;
		}
		(t = (n = this.scene)._trackNodeDestroyed) == null || t.call(n), this.emit(`destroy`, this), this.removeAllListeners(), this.removeFromDisplayList();
	}
}, F = class extends P {
	constructor(e, t, n, r, a, s = `Image`) {
		super(e, s), i(this, `texture`, void 0), i(this, `frame`, void 0), i(this, `tint`, u), i(this, `isTinted`, !1), i(this, `tintMode`, o.MULTIPLY), i(this, `pixelAA`, !1), i(this, `isCropped`, !1), i(this, `cropX`, 0), i(this, `cropY`, 0), i(this, `cropW`, 0), i(this, `cropH`, 0), i(this, `customRenderNodes`, {}), this.x = t, this.y = n, this.texture = e.textures.get(r), this.frame = this.texture.get(a), this.width = this.frame.width, this.height = this.frame.height, this._syncFrameOrigin();
	}
	get displayOriginX() {
		var _this$frame;
		return !this.customOrigin && ((_this$frame = this.frame) === null || _this$frame === void 0 ? void 0 : _this$frame.customPivot) ? this.frame.pixelPivotX : super.displayOriginX;
	}
	get displayOriginY() {
		var _this$frame2;
		return !this.customOrigin && ((_this$frame2 = this.frame) === null || _this$frame2 === void 0 ? void 0 : _this$frame2.customPivot) ? this.frame.pixelPivotY : super.displayOriginY;
	}
	_syncFrameOrigin() {
		this.customOrigin || (this.frame.customPivot ? (this._displayOriginX = this.frame.pixelPivotX, this._displayOriginY = this.frame.pixelPivotY, this.originX = this.width > 0 ? this._displayOriginX / this.width : .5, this.originY = this.height > 0 ? this._displayOriginY / this.height : .5) : (this._displayOriginX = this.width * this.originX, this._displayOriginY = this.height * this.originY));
	}
	useFramePivot() {
		return this.customOrigin = !1, this._syncFrameOrigin(), this;
	}
	setTexture(e, t) {
		return this.texture = this.scene.textures.get(e), this.setFrame(t !== null && t !== void 0 ? t : `__BASE`);
	}
	setFrame(e) {
		return this.frame = this.texture.get(e), this.width = this.frame.width, this.height = this.frame.height, this._syncFrameOrigin(), this;
	}
	getAnchor(e, t = `parent`, n = {
		x: 0,
		y: 0
	}) {
		var _this$frame3;
		let r = (_this$frame3 = this.frame) === null || _this$frame3 === void 0 ? void 0 : _this$frame3.getAnchor(e);
		if (!r) return null;
		let i = this._displayOriginX, a = this._displayOriginY, o = this.frame.customPivot && !this.customOrigin && !this.isCropped, s = this.flipX ? o ? i - r[0] : this.width - i - r[0] : r[0] - i, c = this.flipY ? o ? a - r[1] : this.height - a - r[1] : r[1] - a;
		if (t === `local`) return n.x = s, n.y = c, n;
		let l, u;
		if (this.rotation === 0 && this.skewX === 0 && this.skewY === 0) l = this.x + s * this.scaleX, u = this.y + c * this.scaleY;
		else if (this.skewX === 0 && this.skewY === 0) {
			let e = s * this.scaleX, t = c * this.scaleY, n = Math.cos(this.rotation), r = Math.sin(this.rotation);
			l = this.x + e * n - t * r, u = this.y + e * r + t * n;
		} else {
			let e = Math.cos(this.rotation + this.skewY) * this.scaleX, t = Math.sin(this.rotation + this.skewY) * this.scaleX, n = -Math.sin(this.rotation - this.skewX) * this.scaleY, r = Math.cos(this.rotation - this.skewX) * this.scaleY;
			l = this.x + e * s + n * c, u = this.y + t * s + r * c;
		}
		if (t === `parent` || !this.parentContainer) return n.x = l, n.y = u, n;
		let d = this.parentContainer;
		for (; d;) {
			if (d.rotation === 0 && d.skewX === 0 && d.skewY === 0) l = d.x + l * d.scaleX, u = d.y + u * d.scaleY;
			else if (d.skewX === 0 && d.skewY === 0) {
				let e = l * d.scaleX, t = u * d.scaleY, n = Math.cos(d.rotation), r = Math.sin(d.rotation);
				l = d.x + e * n - t * r, u = d.y + e * r + t * n;
			} else {
				let e = Math.cos(d.rotation + d.skewY) * d.scaleX, t = Math.sin(d.rotation + d.skewY) * d.scaleX, n = -Math.sin(d.rotation - d.skewX) * d.scaleY, r = Math.cos(d.rotation - d.skewX) * d.scaleY, i = d.x + e * l + n * u;
				u = d.y + t * l + r * u, l = i;
			}
			d = d.parentContainer;
		}
		return n.x = l, n.y = u, n;
	}
	getAnchorPose(e, t = `parent`, n = {
		x: 0,
		y: 0,
		rotation: 0,
		zBias: 1,
		hasAngle: !1
	}) {
		var _this$frame4;
		let r = (_this$frame4 = this.frame) === null || _this$frame4 === void 0 ? void 0 : _this$frame4.getAnchor(e);
		if (!r) return null;
		this.getAnchor(e, t, n);
		let i = r.length >= 3 && typeof r[2] == `number` && Number.isFinite(r[2]), a = i ? r[2] : 0, o = r.length >= 4 && typeof r[3] == `number` ? r[3] >= 0 ? 1 : -1 : 1, s = r.length >= 8 && typeof r[4] == `number` && typeof r[5] == `number` && typeof r[6] == `number` && typeof r[7] == `number`, c = (e, n) => {
			let r = this.flipX ? -e : e, i = this.flipY ? -n : n;
			if (t !== `local`) {
				let e = (e) => {
					if (e.skewX === 0 && e.skewY === 0) {
						if (r *= e.scaleX, i *= e.scaleY, e.rotation !== 0) {
							let t = Math.cos(e.rotation), n = Math.sin(e.rotation), a = r * t - i * n;
							i = r * n + i * t, r = a;
						}
					} else {
						let t = Math.cos(e.rotation + e.skewY) * e.scaleX, n = Math.sin(e.rotation + e.skewY) * e.scaleX, a = -Math.sin(e.rotation - e.skewX) * e.scaleY, o = Math.cos(e.rotation - e.skewX) * e.scaleY, s = t * r + a * i;
						i = n * r + o * i, r = s;
					}
				};
				if (e(this), t === `world`) {
					let t = this.parentContainer;
					for (; t;) e(t), t = t.parentContainer;
				}
			}
			return [r, i];
		};
		if (s) {
			let [e, t] = c(r[4], r[5]), [i, s] = c(r[6], r[7]), l = Math.hypot(e, t), [u, d] = l > 1e-6 ? [e, t] : c(Math.cos(a), Math.sin(a));
			return n.rotation = Math.atan2(d, u), n.zBias = o, n.hasAngle = !0, n.hasBasis = !0, n.ux = e, n.uy = t, n.vx = i, n.vy = s, n.foreshorten = l, n;
		}
		let [l, u] = c(Math.cos(a), Math.sin(a));
		return n.rotation = Math.atan2(u, l), n.zBias = o, n.hasAngle = i, n.hasBasis = !1, n.ux = void 0, n.uy = void 0, n.vx = void 0, n.vy = void 0, n.foreshorten = void 0, n;
	}
	syncAttachment(e, t, n = {}) {
		var _n$space, _ref5, _n$clip, _this$frame5, _n$angleOffset;
		let r = (_n$space = n.space) !== null && _n$space !== void 0 ? _n$space : `parent`, i = this.getAnchorPose(t, r);
		if (!i) return !1;
		e.x = i.x, e.y = i.y;
		let a = (_ref5 = (_n$clip = n.clip) !== null && _n$clip !== void 0 ? _n$clip : (_this$frame5 = this.frame) === null || _this$frame5 === void 0 ? void 0 : _this$frame5.clip) !== null && _ref5 !== void 0 ? _ref5 : null;
		if (!a && `currentAnimKey` in this) {
			let e = this.currentAnimKey;
			if (e) {
				let t = e.replace(/\/d\d+$/i, ``), n = t.lastIndexOf(`/`);
				a = n >= 0 ? t.slice(n + 1) : t;
			}
		}
		let o = a && n.clipAngles && typeof n.clipAngles[a] == `number` ? n.clipAngles[a] : 0, s = ((_n$angleOffset = n.angleOffset) !== null && _n$angleOffset !== void 0 ? _n$angleOffset : 0) + o, c = Array.isArray(n.baseScale) ? n.baseScale[0] : typeof n.baseScale == `number` ? n.baseScale : 1, l = Array.isArray(n.baseScale) ? n.baseScale[1] : typeof n.baseScale == `number` ? n.baseScale : 1;
		if (i.hasBasis && n.affineBasis !== !1 && i.ux !== void 0 && i.uy !== void 0 && i.vx !== void 0 && i.vy !== void 0) {
			var _n$restAngle, _n$minForeshorten;
			let t = (_n$restAngle = n.restAngle) !== null && _n$restAngle !== void 0 ? _n$restAngle : -Math.PI * .5, a = i.ux, o = i.uy, u = i.vx, d = i.vy;
			if (s !== 0) {
				let e = Math.cos(s), t = Math.sin(s), n = e * a + t * u, r = e * o + t * d;
				u = -t * a + e * u, d = -t * o + e * d, a = n, o = r;
			}
			let f = Math.max(.02, (_n$minForeshorten = n.minForeshorten) !== null && _n$minForeshorten !== void 0 ? _n$minForeshorten : .22) * (r === `local` ? 1 : Math.max(1e-4, Math.hypot(this.scaleX, this.scaleY) * Math.SQRT1_2)), p = Math.hypot(a, o);
			if (p < f) {
				if (p > 1e-6) {
					let e = f / p;
					a *= e, o *= e;
				} else a = Math.cos(i.rotation) * f, o = Math.sin(i.rotation) * f;
			}
			let m = Math.hypot(u, d);
			if (m < f) {
				if (m > 1e-6) {
					let e = f / m;
					u *= e, d *= e;
				} else {
					let e = Math.atan2(o, a) + Math.PI * .5;
					u = Math.cos(e) * f, d = Math.sin(e) * f;
				}
			}
			let h = a * l, g = o * l, _ = u * c, v = d * c, y = Math.cos(t), b = Math.sin(t), x = -b, S = y, C = h * y + _ * x, w = g * y + v * x, T = h * b + _ * S, E = g * b + v * S, D = Math.hypot(C, w), O = Math.hypot(T, E), k = C * E - w * T, A = k >= 0 ? O : -O, j = D > 1e-8 ? Math.atan2(w, C) : 0, M = O > 1e-8 ? k >= 0 ? Math.atan2(-T, E) : Math.atan2(T, -E) : j;
			`flipX` in e && (e.flipX = !1), `flipY` in e && (e.flipY = !1), e.scaleX = D, e.scaleY = A, e.rotation = M, e.skewX = 0, e.skewY = Math.atan2(Math.sin(j - M), Math.cos(j - M));
		} else if (i.hasAngle || n.restAngle !== void 0 || n.angleOffset !== void 0 || n.clipAngles !== void 0) {
			var _n$restAngle2;
			let t = (_n$restAngle2 = n.restAngle) !== null && _n$restAngle2 !== void 0 ? _n$restAngle2 : -Math.PI * .5, r = n.mirrorBlade !== !1, a = Math.cos(i.rotation) < -1e-4;
			r && (Math.abs(Math.sin(t)) >= Math.abs(Math.cos(t)) ? e.flipX = a : e.flipY = a), n.baseScale !== void 0 && (e.scaleX = c, e.scaleY = l), e.skewX = 0, e.skewY = 0, e.rotation = i.rotation - t + (r && a ? -s : s);
		}
		if (n.baseZIndex !== !1) {
			var _n$baseZIndex;
			let t = (_n$baseZIndex = n.baseZIndex) !== null && _n$baseZIndex !== void 0 ? _n$baseZIndex : this.zIndex;
			e.setZIndex(t + i.zBias);
		}
		return !0;
	}
	setTint(e) {
		return this.tint = e & d, this.isTinted = !0, this;
	}
	setTintMode(e) {
		return this.tintMode = e, this;
	}
	clearTint() {
		return this.tint = u, this.isTinted = !1, this.tintMode = o.MULTIPLY, this;
	}
	setPixelAA(e = !0) {
		return this.pixelAA = !!e, this;
	}
	setCrop(e, t, n, r) {
		return e === void 0 || t === void 0 || n === void 0 || r === void 0 ? (this.isCropped = !1, this.cropX = this.cropY = this.cropW = this.cropH = 0) : (this.isCropped = !0, this.cropX = e, this.cropY = t, this.cropW = Math.max(0, n), this.cropH = Math.max(0, r)), this;
	}
}, I = class extends F {
	constructor(e, t, n, r, a) {
		super(e, t, n, r, a, `Sprite`), i(this, `_anim`, null), i(this, `_frameIdx`, 0), i(this, `_frameElapsedMs`, 0), i(this, `_forward`, !0), i(this, `_repeatsLeft`, 0), i(this, `_playing`, !1), i(this, `_paused`, !1), i(this, `_timeScale`, 1), i(this, `_activeDirBase`, null), i(this, `_activeDirIndex`, -1), i(this, `_animListeners`, new Set()), i(this, `_equipmentBindings`, new Set());
	}
	get currentAnim() {
		return this._anim;
	}
	get currentAnimKey() {
		var _this$_anim$key, _this$_anim;
		return (_this$_anim$key = (_this$_anim = this._anim) === null || _this$_anim === void 0 ? void 0 : _this$_anim.key) !== null && _this$_anim$key !== void 0 ? _this$_anim$key : null;
	}
	get currentFrameIndex() {
		return this._frameIdx;
	}
	get currentDirection() {
		return this._activeDirIndex;
	}
	get isPlaying() {
		return this._playing && !this._paused;
	}
	get timeScale() {
		return this._timeScale;
	}
	setTimeScale(e) {
		return this._timeScale = Number.isFinite(e) ? Math.max(0, e) : 1, this;
	}
	onAnimEvent(e) {
		return this._animListeners.add(e), () => {
			this._animListeners.delete(e);
		};
	}
	get cycleProgress() {
		let e = this._anim;
		if (!e || e.totalDurationMs <= 0 || e.frames.length === 0) return 0;
		let t = e.frames[this._frameIdx];
		return t ? Math.max(0, Math.min(.999999, (t.offsetMs + this._frameElapsedMs) / e.totalDurationMs)) : 0;
	}
	play(e, t) {
		let n = typeof t == `boolean` ? { ignoreIfPlaying: t } : t !== null && t !== void 0 ? t : {}, r = this.scene.anims.resolveOrThrow(e);
		if (n.timeScale !== void 0 && this.setTimeScale(n.timeScale), n.ignoreIfPlaying && this._playing && this._anim === r) return this;
		let i = n.preservePhase && this._anim ? this.cycleProgress : null;
		if (this._activeDirBase = null, this._anim = r, this._playing = !0, this._paused = !1, this._forward = !0, this._repeatsLeft = n.repeat === void 0 ? r.repeat : n.repeat, i !== null && r.frames.length > 0) {
			let e = i * r.totalDurationMs, t = 0;
			for (; t + 1 < r.frames.length && r.frames[t + 1].offsetMs <= e;) t++;
			this._frameIdx = t, this._frameElapsedMs = Math.max(0, e - r.frames[t].offsetMs), this._applyAnimFrame(t, !1);
		} else {
			var _n$startFrame;
			let e = Math.max(0, Math.min(r.frames.length - 1, Math.floor((_n$startFrame = n.startFrame) !== null && _n$startFrame !== void 0 ? _n$startFrame : 0)));
			this._frameIdx = e, this._frameElapsedMs = 0, this._applyAnimFrame(e, !0);
		}
		return this.scene._registerAnimatedSprite(this), this;
	}
	playDirectional(e, t, n = {}) {
		var _n$cameraYaw, _n$atlasYaw2, _r$dirClips$l;
		let r = this.scene.anims.resolveDirectionalOrThrow(e), i = Math.max(1, r.directions), a = Math.PI * 2 / i, o = (_n$cameraYaw = n.cameraYaw) !== null && _n$cameraYaw !== void 0 ? _n$cameraYaw : 0, s = (_n$atlasYaw2 = n.atlasYaw) !== null && _n$atlasYaw2 !== void 0 ? _n$atlasYaw2 : r.atlasYaw, c = (Number.isFinite(t) ? t : 0) - o + s, l = (Math.round(c / a) % i + i) % i, u = (_r$dirClips$l = r.dirClips[l]) !== null && _r$dirClips$l !== void 0 ? _r$dirClips$l : r.dirClips[0], d = this._playing && this._activeDirBase === r.baseKey;
		return this._activeDirIndex = l, d && this._anim === u && n.startFrame === void 0 ? (n.timeScale !== void 0 && this.setTimeScale(n.timeScale), this._activeDirBase = r.baseKey, this) : (this.play(u, {
			ignoreIfPlaying: !1,
			startFrame: n.startFrame,
			preservePhase: n.startFrame === void 0 && d ? n.preservePhase !== !1 : !!n.preservePhase,
			timeScale: n.timeScale,
			repeat: n.repeat
		}), this._activeDirBase = r.baseKey, this);
	}
	pause() {
		return this._paused = !0, this;
	}
	resume() {
		return this._paused = !1, this;
	}
	stop() {
		return this._playing = !1, this._paused = !1, this._activeDirBase = null, this.scene._unregisterAnimatedSprite(this), this;
	}
	_stepAnim(e) {
		if (!this._playing || this._paused || !this._anim) return;
		let t = e * this._timeScale;
		if (t <= 0) return;
		let n = this._anim, r = n.frames, i = r.length;
		if (i === 0) return;
		this._frameElapsedMs += t;
		let a = 0;
		for (; this._playing && this._anim === n && a++ < 64;) {
			let e = r[this._frameIdx], t = Math.max(.001, e.durationMs);
			if (this._frameElapsedMs < t) break;
			if (this._frameElapsedMs -= t, i === 1) {
				if (this._repeatsLeft === 0) {
					this._finishAnim(n);
					return;
				}
				this._repeatsLeft > 0 && this._repeatsLeft--, this._applyAnimFrame(0, !0), this.emit(`animrepeat`, n.key, this);
			} else if (this._forward) {
				if (this._frameIdx + 1 < i) this._frameIdx++, this._applyAnimFrame(this._frameIdx, !0);
				else if (n.yoyo) this._forward = !1, this._frameIdx = i - 2, this._applyAnimFrame(this._frameIdx, !0);
				else if (this._repeatsLeft === 0) {
					this._finishAnim(n);
					return;
				} else this._repeatsLeft > 0 && this._repeatsLeft--, this._frameIdx = 0, this._applyAnimFrame(0, !0), this.emit(`animrepeat`, n.key, this);
			} else if (this._frameIdx - 1 >= 0) this._frameIdx--, this._applyAnimFrame(this._frameIdx, !0);
			else if (this._repeatsLeft === 0) {
				this._finishAnim(n);
				return;
			} else this._repeatsLeft > 0 && this._repeatsLeft--, this._forward = !0, this._frameIdx = Math.min(1, i - 1), this._applyAnimFrame(this._frameIdx, !0), this.emit(`animrepeat`, n.key, this);
		}
	}
	_applyAnimFrame(e, t) {
		let n = this._anim;
		if (!n) return;
		let r = n.frames[e];
		if (r && (this.texture.key === r.textureKey ? this.setFrame(r.frameName) : this.setTexture(r.textureKey, r.frameName), t && r.events.length > 0)) for (let t = 0; t < r.events.length; t++) {
			let i = r.events[t];
			for (let t of this._animListeners) t(i, n.key, e, r.frameName);
			this.emit(`animevent`, i, n.key, e, r.frameName);
		}
	}
	_finishAnim(e) {
		this._frameElapsedMs = 0, this._playing = !1, this._activeDirBase = null, this.scene._unregisterAnimatedSprite(this), this.emit(`animcomplete`, e.key, this);
	}
	setFrame(e) {
		return super.setFrame(e), this._equipmentBindings && this._equipmentBindings.size > 0 && this._syncEquipment(), this;
	}
	bindEquipment(e, t, n = {}) {
		var _n$offsetX, _n$offsetY, _n$alpha;
		let r = t, i = n.textureKey, a = n.zOffset === void 0 ? 1 : n.zOffset, o = (_n$offsetX = n.offsetX) !== null && _n$offsetX !== void 0 ? _n$offsetX : 0, s = (_n$offsetY = n.offsetY) !== null && _n$offsetY !== void 0 ? _n$offsetY : 0, c = (_n$alpha = n.alpha) !== null && _n$alpha !== void 0 ? _n$alpha : 1, l = (e) => {
			if (!r) return null;
			let t = this.frame;
			if (!t) return null;
			if (t.clip && t.animFrameIndex !== null) {
				if (t.dir !== null && t.dir !== void 0) {
					let n = `${r}/${t.clip}/d${t.dir}/f${t.animFrameIndex}`;
					if (e.has(n)) return n;
					let i = `${r}/${t.clip}/${t.dir}/${t.animFrameIndex}`;
					if (e.has(i)) return i;
				} else {
					let n = `${r}/${t.clip}/f${t.animFrameIndex}`;
					if (e.has(n)) return n;
					let i = `${r}/${t.clip}/${t.animFrameIndex}`;
					if (e.has(i)) return i;
				}
			}
			let n = String(t.name);
			if (t.actor && n.startsWith(`${t.actor}/`)) {
				let i = `${r}${n.slice(t.actor.length)}`;
				if (e.has(i)) return i;
			}
			let i = /(?:^|\/)([^/]+\/(?:d\d+\/)?f?\d+)$/.exec(n);
			if (i) {
				let t = `${r}/${i[1]}`;
				if (e.has(t)) return t;
			}
			return e.has(r) ? r : null;
		}, u = {
			target: e,
			get prefix() {
				return r;
			},
			set prefix(e) {
				r = e, u.sync();
			},
			enabled: !0,
			setPrefix(e, t) {
				return r = e, t !== void 0 && (i = t), u.sync(), u;
			},
			sync: () => {
				var _e$frame2;
				if (!e.active || !this.active) return !1;
				if (e.x = this.x + o, e.y = this.y + s, e.flipX = this.flipX, e.flipY = this.flipY, e.scaleX = this.scaleX, e.scaleY = this.scaleY, e.rotation = this.rotation, e.skewX = this.skewX, e.skewY = this.skewY, e.alpha = this.alpha * c, a !== !1 && e.setZIndex(this.zIndex + a), !u.enabled || !r || !this.visible) return e.visible = !1, !1;
				let t = i ? this.scene.textures.get(i) : e.texture;
				if (!t) return e.visible = !1, !1;
				let n = l(t);
				return !n || (e.texture === t ? ((_e$frame2 = e.frame) === null || _e$frame2 === void 0 ? void 0 : _e$frame2.name) !== n && e.setFrame(n) : e.setTexture(t.key, n), e.useFramePivot(), e.frame.empty || e.frame.cutWidth <= 1 && e.frame.cutHeight <= 1) ? (e.visible = !1, !1) : (e.visible = !0, !0);
			},
			destroy: () => {
				this._equipmentBindings.delete(u), this._equipmentBindings.size === 0 && this.scene._unregisterEquippedSprite(this);
			}
		};
		return this._equipmentBindings.add(u), this.scene._registerEquippedSprite(this), u.sync(), u;
	}
	_syncEquipment() {
		for (let e of this._equipmentBindings) e.target.active ? e.sync() : this._equipmentBindings.delete(e);
		this._equipmentBindings.size === 0 && this.scene._unregisterEquippedSprite(this);
	}
	destroy(e) {
		this.scene._unregisterAnimatedSprite(this), this.scene._unregisterEquippedSprite(this), this._equipmentBindings.clear(), this._animListeners.clear(), this._anim = null, this._playing = !1, super.destroy(e);
	}
}, L = class extends P {
	constructor(e, t, n, r, a, o, s, c, l, u, d) {
		super(e, `NineSlice`), i(this, `texture`, void 0), i(this, `frame`, void 0), i(this, `leftWidth`, void 0), i(this, `rightWidth`, void 0), i(this, `topHeight`, void 0), i(this, `bottomHeight`, void 0), this.x = t, this.y = n, this.texture = e.textures.get(r), this.frame = this.texture.get(a), this.width = o, this.height = s, this.leftWidth = c, this.rightWidth = l, this.topHeight = u, this.bottomHeight = d;
	}
	setTexture(e, t) {
		return this.texture = this.scene.textures.get(e), this.frame = this.texture.get(t), this;
	}
	setFrame(e) {
		return this.frame = this.texture.get(e), this;
	}
	setSlices(e, t, n, r, i, a) {
		return this.width = Math.max(0, e), this.height = Math.max(0, t), this.leftWidth = Math.max(0, n), this.rightWidth = Math.max(0, r), this.topHeight = Math.max(0, i), this.bottomHeight = Math.max(0, a), this;
	}
}, R = class extends P {
	constructor(e, t, n, r, a, o, s) {
		var _this$frame6;
		super(e, `TileSprite`), i(this, `texture`, void 0), i(this, `frame`, void 0), i(this, `tilePositionX`, 0), i(this, `tilePositionY`, 0), i(this, `tint`, u), i(this, `isTinted`, !1), this.x = t, this.y = n, this.width = Math.max(0, r), this.height = Math.max(0, a), this.texture = e.textures.get(o), this.frame = this.texture.get(s), ((_this$frame6 = this.frame) === null || _this$frame6 === void 0 ? void 0 : _this$frame6.source) && (this.frame.source.repeat = !0);
	}
	setTexture(e, t) {
		var _this$frame7;
		return this.texture = this.scene.textures.get(e), this.frame = this.texture.get(t), ((_this$frame7 = this.frame) === null || _this$frame7 === void 0 ? void 0 : _this$frame7.source) && (this.frame.source.repeat = !0), this;
	}
	setFrame(e) {
		var _this$frame8;
		return this.frame = this.texture.get(e), ((_this$frame8 = this.frame) === null || _this$frame8 === void 0 ? void 0 : _this$frame8.source) && (this.frame.source.repeat = !0), this;
	}
	setTint(e) {
		return this.tint = e & d, this.isTinted = !0, this;
	}
	clearTint() {
		return this.tint = u, this.isTinted = !1, this;
	}
}, z = class extends P {
	constructor(e, t, n, r, a, o = 0, s = 1) {
		super(e, `Rectangle`), i(this, `fillColor`, void 0), i(this, `fillAlpha`, void 0), this.x = t, this.y = n, this.width = r, this.height = a, this.fillColor = o & d, this.fillAlpha = s;
	}
	setFillStyle(e, t = 1) {
		return this.fillColor = e & d, this.fillAlpha = t, this;
	}
}, ee = class extends P {
	constructor(e, t, n, r, a, o = {}) {
		var _o$fillColor, _o$fillAlpha, _o$borderColor, _o$borderAlpha, _o$borderWidth, _o$pixelStep, _o$topGlintColor, _o$topGlintAlpha, _o$topGlintHeight;
		super(e, `Panel`), i(this, `fillColor`, void 0), i(this, `fillAlpha`, void 0), i(this, `borderColor`, void 0), i(this, `borderAlpha`, void 0), i(this, `borderWidth`, void 0), i(this, `radiusTL`, void 0), i(this, `radiusTR`, void 0), i(this, `radiusBR`, void 0), i(this, `radiusBL`, void 0), i(this, `pixelStep`, void 0), i(this, `openSide`, 0), i(this, `topGlintColor`, void 0), i(this, `topGlintAlpha`, void 0), i(this, `topGlintHeight`, void 0), this.originX = 0, this.originY = 0, this.x = t, this.y = n, this.width = Math.max(0, r), this.height = Math.max(0, a), this.fillColor = ((_o$fillColor = o.fillColor) !== null && _o$fillColor !== void 0 ? _o$fillColor : u) & d, this.fillAlpha = (_o$fillAlpha = o.fillAlpha) !== null && _o$fillAlpha !== void 0 ? _o$fillAlpha : 1, this.borderColor = ((_o$borderColor = o.borderColor) !== null && _o$borderColor !== void 0 ? _o$borderColor : 0) & d, this.borderAlpha = (_o$borderAlpha = o.borderAlpha) !== null && _o$borderAlpha !== void 0 ? _o$borderAlpha : 1, this.borderWidth = Math.max(0, (_o$borderWidth = o.borderWidth) !== null && _o$borderWidth !== void 0 ? _o$borderWidth : 0), this.pixelStep = Math.max(0, (_o$pixelStep = o.pixelStep) !== null && _o$pixelStep !== void 0 ? _o$pixelStep : 0), this.radiusTL = 0, this.radiusTR = 0, this.radiusBR = 0, this.radiusBL = 0, this.topGlintColor = ((_o$topGlintColor = o.topGlintColor) !== null && _o$topGlintColor !== void 0 ? _o$topGlintColor : u) & d, this.topGlintAlpha = Math.max(0, Math.min(1, (_o$topGlintAlpha = o.topGlintAlpha) !== null && _o$topGlintAlpha !== void 0 ? _o$topGlintAlpha : 0)), this.topGlintHeight = Math.max(0, (_o$topGlintHeight = o.topGlintHeight) !== null && _o$topGlintHeight !== void 0 ? _o$topGlintHeight : 0), o.radius !== void 0 && this.setRadius(o.radius), o.openSide !== void 0 && this.setOpenSide(o.openSide);
	}
	setFillStyle(e, t = 1) {
		return this.fillColor = e & d, this.fillAlpha = t, this;
	}
	setBorderStyle(e, t = this.borderColor, n = 1) {
		return this.borderWidth = Math.max(0, e), this.borderColor = t & d, this.borderAlpha = n, this;
	}
	setRadius(e) {
		var _e$, _e$2, _e$3, _e$4;
		if (typeof e == `number`) {
			let t = Math.max(0, e);
			this.radiusTL = t, this.radiusTR = t, this.radiusBR = t, this.radiusBL = t;
		} else this.radiusTL = Math.max(0, (_e$ = e[0]) !== null && _e$ !== void 0 ? _e$ : 0), this.radiusTR = Math.max(0, (_e$2 = e[1]) !== null && _e$2 !== void 0 ? _e$2 : 0), this.radiusBR = Math.max(0, (_e$3 = e[2]) !== null && _e$3 !== void 0 ? _e$3 : 0), this.radiusBL = Math.max(0, (_e$4 = e[3]) !== null && _e$4 !== void 0 ? _e$4 : 0);
		return this;
	}
	setPixelStep(e) {
		return this.pixelStep = Math.max(0, e), this;
	}
	setOpenSide(e) {
		return this.openSide = e === `left` ? 1 : e === `right` ? -1 : 0, this;
	}
	setTopGlint(e, t = this.topGlintColor, n = 1) {
		return this.topGlintHeight = Math.max(0, e), this.topGlintColor = t & d, this.topGlintAlpha = Math.max(0, Math.min(1, n)), this;
	}
	setPanelStyle(e) {
		return e.fillColor !== void 0 && (this.fillColor = e.fillColor & d), e.fillAlpha !== void 0 && (this.fillAlpha = e.fillAlpha), e.borderColor !== void 0 && (this.borderColor = e.borderColor & d), e.borderAlpha !== void 0 && (this.borderAlpha = e.borderAlpha), e.borderWidth !== void 0 && (this.borderWidth = Math.max(0, e.borderWidth)), e.radius !== void 0 && this.setRadius(e.radius), e.pixelStep !== void 0 && (this.pixelStep = Math.max(0, e.pixelStep)), e.openSide !== void 0 && this.setOpenSide(e.openSide), e.topGlintColor !== void 0 && (this.topGlintColor = e.topGlintColor & d), e.topGlintAlpha !== void 0 && (this.topGlintAlpha = Math.max(0, Math.min(1, e.topGlintAlpha))), e.topGlintHeight !== void 0 && (this.topGlintHeight = Math.max(0, e.topGlintHeight)), this;
	}
}, B = class extends P {
	constructor(e, t, n, r, a = {}) {
		var _a$textureKey, _a$fillColor, _a$fillAlpha, _a$outlineColor, _a$outlineAlpha, _a$outlineWidth, _a$svgPath, _a$cols, _a$rows, _a$cellSize, _a$viewSize, _a$margin, _a$pxRange;
		super(e, `MsdfIcon`), i(this, `texture`, void 0), i(this, `u0`, 0), i(this, `v0`, 0), i(this, `u1`, 1), i(this, `v1`, 1), i(this, `padRatio`, 0), i(this, `rangeUnits`, 3.5), i(this, `viewSize`, 24), i(this, `fillColor`, void 0), i(this, `fillAlpha`, void 0), i(this, `outlineColor`, void 0), i(this, `outlineAlpha`, void 0), i(this, `outlineWidth`, void 0), i(this, `svgPath`, void 0), this.originX = 0, this.originY = 0, this.x = t, this.y = n;
		let o = Math.max(0, r);
		this.width = o, this.height = o, this.texture = e.textures.get((_a$textureKey = a.textureKey) !== null && _a$textureKey !== void 0 ? _a$textureKey : `__DEFAULT`), this.fillColor = ((_a$fillColor = a.fillColor) !== null && _a$fillColor !== void 0 ? _a$fillColor : 0) & d, this.fillAlpha = (_a$fillAlpha = a.fillAlpha) !== null && _a$fillAlpha !== void 0 ? _a$fillAlpha : 1, this.outlineColor = ((_a$outlineColor = a.outlineColor) !== null && _a$outlineColor !== void 0 ? _a$outlineColor : u) & d, this.outlineAlpha = (_a$outlineAlpha = a.outlineAlpha) !== null && _a$outlineAlpha !== void 0 ? _a$outlineAlpha : 1, this.outlineWidth = Math.max(0, (_a$outlineWidth = a.outlineWidth) !== null && _a$outlineWidth !== void 0 ? _a$outlineWidth : 0), this.svgPath = (_a$svgPath = a.svgPath) !== null && _a$svgPath !== void 0 ? _a$svgPath : null, a.col !== void 0 && a.row !== void 0 && this.setCell(a.col, a.row, (_a$cols = a.cols) !== null && _a$cols !== void 0 ? _a$cols : 8, (_a$rows = a.rows) !== null && _a$rows !== void 0 ? _a$rows : 4, (_a$cellSize = a.cellSize) !== null && _a$cellSize !== void 0 ? _a$cellSize : 32, (_a$viewSize = a.viewSize) !== null && _a$viewSize !== void 0 ? _a$viewSize : 24, (_a$margin = a.margin) !== null && _a$margin !== void 0 ? _a$margin : 2, (_a$pxRange = a.pxRange) !== null && _a$pxRange !== void 0 ? _a$pxRange : 4);
	}
	setTexture(e) {
		return this.texture = this.scene.textures.get(e), this;
	}
	setCell(e, t, n = 8, r = 4, i = 32, a = 24, o = 2, s = 4) {
		let c = Math.max(1, n * i), l = Math.max(1, r * i);
		this.u0 = (e * i + .5) / c, this.v0 = (t * i + .5) / l, this.u1 = ((e + 1) * i - .5) / c, this.v1 = ((t + 1) * i - .5) / l;
		let u = (a + o * 2) / Math.max(1, i), d = Math.max(0, o - .5 * u);
		return this.viewSize = Math.max(1, a), this.padRatio = d / this.viewSize, this.rangeUnits = Math.max(.001, s * u), this;
	}
	setColor(e, t = this.fillAlpha) {
		return this.fillColor = e & d, this.fillAlpha = t, this;
	}
	setOutline(e, t = this.outlineColor, n = this.outlineAlpha) {
		return this.outlineWidth = Math.max(0, e), this.outlineColor = t & d, this.outlineAlpha = n, this;
	}
	setSvgPath(e) {
		return this.svgPath = e, this;
	}
}, V = null;
function H(e) {
	return V || (V = e.createElement(`canvas`).getContext(`2d`)), V;
}
var U = class extends P {
	constructor(e, t, n, r, a = {}) {
		var _a$fontFamily, _a$fontSize, _a$fontStyle, _a$color, _a$stroke, _a$strokeThickness, _a$shadow$offsetX, _a$shadow$offsetY, _a$shadow$color, _a$shadow$blur, _a$shadow$stroke, _a$shadow$fill, _a$backgroundColor, _ref6, _o$left, _ref7, _o$right, _ref8, _o$top, _ref9, _o$bottom, _a$align, _a$resolution, _a$metrics, _a$lineSpacing;
		super(e, `Text`), i(this, `text`, ``), i(this, `style`, void 0), i(this, `lineSpacing`, 0), i(this, `isCropped`, !1), i(this, `cropX`, 0), i(this, `cropY`, 0), i(this, `cropW`, 0), i(this, `cropH`, 0), i(this, `frame`, {
			width: 1,
			height: 1,
			cutWidth: 1,
			cutHeight: 1,
			source: { resolution: 1 }
		}), i(this, `canvas`, null), i(this, `ctx`, null), i(this, `glTex`, null), i(this, `glTexAllocW`, 0), i(this, `glTexAllocH`, 0), i(this, `glDirty`, !0), i(this, `dirty`, !0), i(this, `lines`, []), i(this, `ascent`, 12), i(this, `lineH`, 16), this.originX = 0, this.originY = 0, this.x = t, this.y = n;
		let o = a.padding;
		this.style = {
			fontFamily: (_a$fontFamily = a.fontFamily) !== null && _a$fontFamily !== void 0 ? _a$fontFamily : `system-ui, sans-serif`,
			fontSize: typeof a.fontSize == `number` ? `${a.fontSize}px` : (_a$fontSize = a.fontSize) !== null && _a$fontSize !== void 0 ? _a$fontSize : `14px`,
			fontStyle: (_a$fontStyle = a.fontStyle) !== null && _a$fontStyle !== void 0 ? _a$fontStyle : ``,
			color: (_a$color = a.color) !== null && _a$color !== void 0 ? _a$color : m(0, 1),
			stroke: (_a$stroke = a.stroke) !== null && _a$stroke !== void 0 ? _a$stroke : ``,
			strokeThickness: (_a$strokeThickness = a.strokeThickness) !== null && _a$strokeThickness !== void 0 ? _a$strokeThickness : 0,
			shadow: a.shadow ? {
				offsetX: (_a$shadow$offsetX = a.shadow.offsetX) !== null && _a$shadow$offsetX !== void 0 ? _a$shadow$offsetX : 0,
				offsetY: (_a$shadow$offsetY = a.shadow.offsetY) !== null && _a$shadow$offsetY !== void 0 ? _a$shadow$offsetY : 0,
				color: (_a$shadow$color = a.shadow.color) !== null && _a$shadow$color !== void 0 ? _a$shadow$color : `rgba(0, 0, 0, 0.7)`,
				blur: (_a$shadow$blur = a.shadow.blur) !== null && _a$shadow$blur !== void 0 ? _a$shadow$blur : 0,
				stroke: (_a$shadow$stroke = a.shadow.stroke) !== null && _a$shadow$stroke !== void 0 ? _a$shadow$stroke : !0,
				fill: (_a$shadow$fill = a.shadow.fill) !== null && _a$shadow$fill !== void 0 ? _a$shadow$fill : !0
			} : null,
			backgroundColor: (_a$backgroundColor = a.backgroundColor) !== null && _a$backgroundColor !== void 0 ? _a$backgroundColor : null,
			padding: {
				left: (_ref6 = (_o$left = o === null || o === void 0 ? void 0 : o.left) !== null && _o$left !== void 0 ? _o$left : o === null || o === void 0 ? void 0 : o.x) !== null && _ref6 !== void 0 ? _ref6 : 0,
				right: (_ref7 = (_o$right = o === null || o === void 0 ? void 0 : o.right) !== null && _o$right !== void 0 ? _o$right : o === null || o === void 0 ? void 0 : o.x) !== null && _ref7 !== void 0 ? _ref7 : 0,
				top: (_ref8 = (_o$top = o === null || o === void 0 ? void 0 : o.top) !== null && _o$top !== void 0 ? _o$top : o === null || o === void 0 ? void 0 : o.y) !== null && _ref8 !== void 0 ? _ref8 : 0,
				bottom: (_ref9 = (_o$bottom = o === null || o === void 0 ? void 0 : o.bottom) !== null && _o$bottom !== void 0 ? _o$bottom : o === null || o === void 0 ? void 0 : o.y) !== null && _ref9 !== void 0 ? _ref9 : 0
			},
			align: (_a$align = a.align) !== null && _a$align !== void 0 ? _a$align : `left`,
			resolution: (_a$resolution = a.resolution) !== null && _a$resolution !== void 0 ? _a$resolution : 1,
			metrics: (_a$metrics = a.metrics) !== null && _a$metrics !== void 0 ? _a$metrics : null
		}, this.lineSpacing = (_a$lineSpacing = a.lineSpacing) !== null && _a$lineSpacing !== void 0 ? _a$lineSpacing : 0, this.frame.source.resolution = this.style.resolution, this.setText(r);
	}
	cssFont() {
		let e = this.style;
		return `${e.fontStyle ? e.fontStyle + ` ` : ``}${e.fontSize} ${e.fontFamily}`;
	}
	recomputeMetrics() {
		let e = this.style, t = e.resolution || 1;
		if (this.frame.source.resolution = t, !this.text) {
			this.lines = [], this.width = 0, this.height = 0, this.frame.width = this.frame.cutWidth = 1, this.frame.height = this.frame.cutHeight = 1, this.dirty = !0;
			return;
		}
		let n = this.text.split(`
`);
		this.lines = n;
		let r = H(this.scene.doc);
		r.font = this.cssFont();
		let i = 0;
		for (let e = 0; e < n.length; e++) {
			let t = r.measureText(n[e]).width;
			t > i && (i = t);
		}
		if (e.metrics) this.ascent = e.metrics.ascent, this.lineH = e.metrics.fontSize;
		else {
			var _ref10, _n$fontBoundingBoxAsc, _ref11, _n$fontBoundingBoxDes;
			let t = parseFloat(e.fontSize) || 14;
			r.textBaseline = `alphabetic`;
			let n = r.measureText(`Mg中`), i = Math.ceil((_ref10 = (_n$fontBoundingBoxAsc = n.fontBoundingBoxAscent) !== null && _n$fontBoundingBoxAsc !== void 0 ? _n$fontBoundingBoxAsc : n.actualBoundingBoxAscent) !== null && _ref10 !== void 0 ? _ref10 : t * .85), a = Math.ceil((_ref11 = (_n$fontBoundingBoxDes = n.fontBoundingBoxDescent) !== null && _n$fontBoundingBoxDes !== void 0 ? _n$fontBoundingBoxDes : n.actualBoundingBoxDescent) !== null && _ref11 !== void 0 ? _ref11 : t * .25);
			this.ascent = i, this.lineH = i + a;
		}
		let a = e.strokeThickness || 0, o = e.shadow, s = o ? Math.max(0, o.blur) : 0, c = o ? o.offsetX : 0, l = o ? o.offsetY : 0, u = o ? Math.ceil(Math.max(0, s - c)) : 0, d = o ? Math.ceil(Math.max(0, s + c)) : 0, f = o ? Math.ceil(Math.max(0, s - l)) : 0, p = o ? Math.ceil(Math.max(0, s + l)) : 0, m = Math.ceil(i + a + e.padding.left + e.padding.right + u + d), h = Math.ceil(n.length * this.lineH + Math.max(0, n.length - 1) * this.lineSpacing + a + e.padding.top + e.padding.bottom + f + p);
		this.width = m, this.height = h, this.frame.width = this.frame.cutWidth = Math.max(1, Math.ceil(m * t)), this.frame.height = this.frame.cutHeight = Math.max(1, Math.ceil(h * t)), this.customOrigin || (this._displayOriginX = m * this.originX, this._displayOriginY = h * this.originY), this.dirty = !0;
	}
	setText(e) {
		let t = Array.isArray(e) ? e.join(`
`) : String(e !== null && e !== void 0 ? e : ``);
		return t === this.text && !this.dirty || (this.text = t, this.recomputeMetrics()), this;
	}
	setStyle(e) {
		var _e$shadow$offsetX, _e$shadow$offsetY, _e$shadow$color, _e$shadow$blur, _e$shadow$stroke, _e$shadow$fill, _ref12, _e$padding$left, _ref13, _e$padding$right, _ref14, _e$padding$top, _ref15, _e$padding$bottom;
		let t = this.style;
		return e.fontFamily !== void 0 && (t.fontFamily = e.fontFamily), e.fontSize !== void 0 && (t.fontSize = typeof e.fontSize == `number` ? `${e.fontSize}px` : e.fontSize), e.fontStyle !== void 0 && (t.fontStyle = e.fontStyle), e.color !== void 0 && (t.color = e.color), e.stroke !== void 0 && (t.stroke = e.stroke), e.strokeThickness !== void 0 && (t.strokeThickness = e.strokeThickness), e.shadow !== void 0 && (t.shadow = e.shadow ? {
			offsetX: (_e$shadow$offsetX = e.shadow.offsetX) !== null && _e$shadow$offsetX !== void 0 ? _e$shadow$offsetX : 0,
			offsetY: (_e$shadow$offsetY = e.shadow.offsetY) !== null && _e$shadow$offsetY !== void 0 ? _e$shadow$offsetY : 0,
			color: (_e$shadow$color = e.shadow.color) !== null && _e$shadow$color !== void 0 ? _e$shadow$color : `rgba(0, 0, 0, 0.7)`,
			blur: (_e$shadow$blur = e.shadow.blur) !== null && _e$shadow$blur !== void 0 ? _e$shadow$blur : 0,
			stroke: (_e$shadow$stroke = e.shadow.stroke) !== null && _e$shadow$stroke !== void 0 ? _e$shadow$stroke : !0,
			fill: (_e$shadow$fill = e.shadow.fill) !== null && _e$shadow$fill !== void 0 ? _e$shadow$fill : !0
		} : null), e.backgroundColor !== void 0 && (t.backgroundColor = e.backgroundColor), e.padding !== void 0 && (t.padding.left = (_ref12 = (_e$padding$left = e.padding.left) !== null && _e$padding$left !== void 0 ? _e$padding$left : e.padding.x) !== null && _ref12 !== void 0 ? _ref12 : 0, t.padding.right = (_ref13 = (_e$padding$right = e.padding.right) !== null && _e$padding$right !== void 0 ? _e$padding$right : e.padding.x) !== null && _ref13 !== void 0 ? _ref13 : 0, t.padding.top = (_ref14 = (_e$padding$top = e.padding.top) !== null && _e$padding$top !== void 0 ? _e$padding$top : e.padding.y) !== null && _ref14 !== void 0 ? _ref14 : 0, t.padding.bottom = (_ref15 = (_e$padding$bottom = e.padding.bottom) !== null && _e$padding$bottom !== void 0 ? _e$padding$bottom : e.padding.y) !== null && _ref15 !== void 0 ? _ref15 : 0), e.align !== void 0 && (t.align = e.align), e.resolution !== void 0 && (t.resolution = e.resolution), e.lineSpacing !== void 0 && (this.lineSpacing = e.lineSpacing), e.metrics === void 0 ? (e.fontSize !== void 0 || e.fontFamily !== void 0 || e.fontStyle !== void 0) && (t.metrics = null) : t.metrics = e.metrics, this.recomputeMetrics(), this;
	}
	setColor(e) {
		return this.style.color !== e && (this.style.color = e, this.dirty = !0), this;
	}
	setStroke(e, t) {
		return this.style.stroke = e, this.style.strokeThickness = t, this.recomputeMetrics(), this;
	}
	setShadow(e = 0, t = 0, n = `rgba(0, 0, 0, 0.7)`, r = 0, i = !0, a = !0) {
		return !e && !t && !r ? this.style.shadow = null : this.style.shadow = {
			offsetX: e,
			offsetY: t,
			color: n,
			blur: r,
			stroke: i,
			fill: a
		}, this.recomputeMetrics(), this;
	}
	setFontSize(e) {
		let t = typeof e == `number` ? `${e}px` : e;
		return this.style.fontSize !== t && (this.style.fontSize = t, this.style.metrics = null, this.recomputeMetrics()), this;
	}
	setLineSpacing(e) {
		return this.lineSpacing !== e && (this.lineSpacing = e, this.recomputeMetrics()), this;
	}
	setAlign(e) {
		return this.style.align !== e && (this.style.align = e, this.dirty = !0), this;
	}
	setResolution(e) {
		let t = e > 0 ? e : 1;
		return this.style.resolution !== t && (this.style.resolution = t, this.recomputeMetrics()), this;
	}
	setCrop(e, t, n, r) {
		return e === void 0 || t === void 0 || n === void 0 || r === void 0 ? (this.isCropped = !1, this.cropX = this.cropY = this.cropW = this.cropH = 0) : (this.isCropped = !0, this.cropX = e, this.cropY = t, this.cropW = Math.max(0, n), this.cropH = Math.max(0, r)), this;
	}
	ensureCanvas() {
		if (!this.text || this.width <= 0 || this.height <= 0) return null;
		if (!this.dirty && this.canvas) return this.canvas;
		this.dirty = !1;
		let e = this.frame.width, t = this.frame.height;
		if (this.canvas || (this.canvas = this.scene.doc.createElement(`canvas`), this.ctx = this.canvas.getContext(`2d`, { willReadFrequently: !0 })), !this.ctx) return null;
		this.canvas.width !== e || this.canvas.height !== t ? (this.canvas.width = e, this.canvas.height = t) : this.ctx.clearRect(0, 0, e, t);
		let n = this.ctx, r = this.style, i = r.resolution || 1, a = r.strokeThickness || 0;
		n.save(), n.scale(i, i), r.backgroundColor && (n.fillStyle = r.backgroundColor, n.fillRect(0, 0, this.width, this.height)), n.font = this.cssFont(), n.textBaseline = `alphabetic`, n.textAlign = r.align, n.lineJoin = `round`, n.lineCap = `round`, n.miterLimit = 2;
		let o = r.shadow, s = o ? Math.max(0, o.blur) : 0, c = o ? o.offsetX : 0, l = o ? o.offsetY : 0, u = o ? Math.ceil(Math.max(0, s - c)) : 0, d = o ? Math.ceil(Math.max(0, s + c)) : 0, f = o ? Math.ceil(Math.max(0, s - l)) : 0, p = this.width - r.padding.left - r.padding.right - a - u - d, m = r.align === `center` ? u + r.padding.left + a * .5 + p * .5 : r.align === `right` ? this.width - d - r.padding.right - a * .5 : u + r.padding.left + a * .5, h = f + r.padding.top + a * .5 + this.ascent, g = this.lineH + this.lineSpacing;
		for (let e = 0; e < this.lines.length; e++) {
			let t = this.lines[e];
			a > 0 && r.stroke && (o && o.stroke && (n.shadowColor = o.color, n.shadowBlur = s * i, n.shadowOffsetX = c * i, n.shadowOffsetY = l * i), n.strokeStyle = r.stroke, n.lineWidth = a, n.strokeText(t, m, h), o && (n.shadowColor = `rgba(0, 0, 0, 0)`, n.shadowBlur = 0, n.shadowOffsetX = 0, n.shadowOffsetY = 0)), o && o.fill && !(a > 0 && r.stroke && o.stroke) && (n.shadowColor = o.color, n.shadowBlur = s * i, n.shadowOffsetX = c * i, n.shadowOffsetY = l * i), n.fillStyle = r.color, n.fillText(t, m, h), o && (n.shadowColor = `rgba(0, 0, 0, 0)`, n.shadowBlur = 0, n.shadowOffsetX = 0, n.shadowOffsetY = 0), h += g;
		}
		return n.restore(), this.glDirty = !0, this.canvas;
	}
	ensureGlTexture(e, t) {
		let n = this.ensureCanvas();
		return !n || (this.glTex || (this.glTex = e.createTexture(), this.glTexAllocW = 0, this.glTexAllocH = 0, this.glDirty = !0), !this.glTex) ? null : ((this.glDirty || this.glTexAllocW !== n.width || this.glTexAllocH !== n.height) && (t ? t(this.glTex) : (e.activeTexture(e.TEXTURE0), e.bindTexture(e.TEXTURE_2D, this.glTex)), e.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL, !0), e.pixelStorei(e.UNPACK_FLIP_Y_WEBGL, !1), this.glTexAllocW === n.width && this.glTexAllocH === n.height ? e.texSubImage2D(e.TEXTURE_2D, 0, 0, 0, e.RGBA, e.UNSIGNED_BYTE, n) : (e.texParameteri(e.TEXTURE_2D, e.TEXTURE_WRAP_S, e.CLAMP_TO_EDGE), e.texParameteri(e.TEXTURE_2D, e.TEXTURE_WRAP_T, e.CLAMP_TO_EDGE), e.texParameteri(e.TEXTURE_2D, e.TEXTURE_MIN_FILTER, e.LINEAR), e.texParameteri(e.TEXTURE_2D, e.TEXTURE_MAG_FILTER, e.LINEAR), e.texImage2D(e.TEXTURE_2D, 0, e.RGBA, e.RGBA, e.UNSIGNED_BYTE, n), this.glTexAllocW = n.width, this.glTexAllocH = n.height), e.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL, !1), this.glDirty = !1), this.glTex);
	}
	invalidateGl() {
		this.glTex = null, this.glTexAllocW = 0, this.glTexAllocH = 0, this.glDirty = !0;
	}
	destroy(e) {
		if (this.glTex) {
			try {
				var _this$scene$renderer;
				let e = (_this$scene$renderer = this.scene.renderer) === null || _this$scene$renderer === void 0 ? void 0 : _this$scene$renderer.gl;
				e && !this.scene.renderer.contextLost && e.deleteTexture(this.glTex);
			} catch {}
			this.glTex = null;
		}
		this.canvas = null, this.ctx = null, super.destroy(e);
	}
}, W = class extends P {
	constructor(e) {
		super(e, `Graphics`), i(this, `ops`, new Uint8Array(64)), i(this, `nums`, new Float64Array(256)), i(this, `opLen`, 0), i(this, `numLen`, 0), i(this, `version`, 0), i(this, `_hasSdfShapes`, !1), i(this, `_hasNonSdfOps`, !1), i(this, `_glCache`, null), i(this, `_c2dCache`, null), i(this, `maskRect`, null), this.originX = 0, this.originY = 0;
	}
	pushOp(e, t) {
		if (this.opLen >= this.ops.length) {
			let e = new Uint8Array(this.ops.length * 2);
			e.set(this.ops), this.ops = e;
		}
		let n = this.numLen;
		if (n + t > this.nums.length) {
			let e = this.nums.length * 2;
			for (; e < n + t;) e *= 2;
			let r = new Float64Array(e);
			r.set(this.nums), this.nums = r;
		}
		return this.ops[this.opLen++] = e, this.numLen = n + t, this.version++, n;
	}
	clear() {
		return (this.opLen !== 0 || this.numLen !== 0 || this.maskRect !== null) && (this.opLen = 0, this.numLen = 0, this._hasSdfShapes = !1, this._hasNonSdfOps = !1, this.maskRect = null, this.version++), this;
	}
	save() {
		return this.pushOp(22, 0), this;
	}
	restore() {
		return this.pushOp(23, 0), this;
	}
	fillStyle(e, t = 1) {
		let n = this.pushOp(1, 2);
		return this.nums[n] = e & d, this.nums[n + 1] = t, this;
	}
	lineStyle(e, t, n = 1) {
		let r = this.pushOp(2, 3);
		return this.nums[r] = e, this.nums[r + 1] = t & d, this.nums[r + 2] = n, this;
	}
	fillRect(e, t, n, r) {
		let i = this.pushOp(3, 4);
		return this.nums[i] = e, this.nums[i + 1] = t, this.nums[i + 2] = n, this.nums[i + 3] = r, this.maskRect ? (this.maskRect.x = e, this.maskRect.y = t, this.maskRect.w = n, this.maskRect.h = r) : this.maskRect = {
			x: e,
			y: t,
			w: n,
			h: r
		}, this;
	}
	strokeRect(e, t, n, r) {
		let i = this.pushOp(4, 4);
		return this.nums[i] = e, this.nums[i + 1] = t, this.nums[i + 2] = n, this.nums[i + 3] = r, this;
	}
	fillRoundedRect(e, t, n, r, i = 8) {
		var _ref16, _i$tl;
		let a = typeof i == `number` ? i : (_ref16 = (_i$tl = i.tl) !== null && _i$tl !== void 0 ? _i$tl : i.tr) !== null && _ref16 !== void 0 ? _ref16 : 8;
		this._hasSdfShapes = !0;
		let o = this.pushOp(5, 5);
		return this.nums[o] = e, this.nums[o + 1] = t, this.nums[o + 2] = n, this.nums[o + 3] = r, this.nums[o + 4] = a, this;
	}
	strokeRoundedRect(e, t, n, r, i = 8) {
		var _ref17, _i$tl2;
		let a = typeof i == `number` ? i : (_ref17 = (_i$tl2 = i.tl) !== null && _i$tl2 !== void 0 ? _i$tl2 : i.tr) !== null && _ref17 !== void 0 ? _ref17 : 8;
		this._hasSdfShapes = !0;
		let o = this.pushOp(6, 5);
		return this.nums[o] = e, this.nums[o + 1] = t, this.nums[o + 2] = n, this.nums[o + 3] = r, this.nums[o + 4] = a, this;
	}
	fillCircle(e, t, n) {
		this._hasSdfShapes = !0;
		let r = this.pushOp(7, 3);
		return this.nums[r] = e, this.nums[r + 1] = t, this.nums[r + 2] = n, this;
	}
	strokeCircle(e, t, n) {
		this._hasSdfShapes = !0;
		let r = this.pushOp(8, 3);
		return this.nums[r] = e, this.nums[r + 1] = t, this.nums[r + 2] = n, this;
	}
	fillEllipse(e, t, n, r) {
		Math.abs(n - r) <= 1e-4 ? this._hasSdfShapes = !0 : this._hasNonSdfOps = !0;
		let i = this.pushOp(9, 4);
		return this.nums[i] = e, this.nums[i + 1] = t, this.nums[i + 2] = n, this.nums[i + 3] = r, this;
	}
	strokeEllipse(e, t, n, r) {
		Math.abs(n - r) <= 1e-4 ? this._hasSdfShapes = !0 : this._hasNonSdfOps = !0;
		let i = this.pushOp(10, 4);
		return this.nums[i] = e, this.nums[i + 1] = t, this.nums[i + 2] = n, this.nums[i + 3] = r, this;
	}
	fillTriangle(e, t, n, r, i, a) {
		this._hasNonSdfOps = !0;
		let o = this.pushOp(11, 6);
		return this.nums[o] = e, this.nums[o + 1] = t, this.nums[o + 2] = n, this.nums[o + 3] = r, this.nums[o + 4] = i, this.nums[o + 5] = a, this;
	}
	strokeTriangle(e, t, n, r, i, a) {
		this._hasNonSdfOps = !0;
		let o = this.pushOp(12, 6);
		return this.nums[o] = e, this.nums[o + 1] = t, this.nums[o + 2] = n, this.nums[o + 3] = r, this.nums[o + 4] = i, this.nums[o + 5] = a, this;
	}
	lineBetween(e, t, n, r) {
		this._hasNonSdfOps = !0;
		let i = this.pushOp(13, 4);
		return this.nums[i] = e, this.nums[i + 1] = t, this.nums[i + 2] = n, this.nums[i + 3] = r, this;
	}
	beginPath() {
		return this._hasNonSdfOps = !0, this.pushOp(14, 0), this;
	}
	moveTo(e, t) {
		this._hasNonSdfOps = !0;
		let n = this.pushOp(15, 2);
		return this.nums[n] = e, this.nums[n + 1] = t, this;
	}
	lineTo(e, t) {
		this._hasNonSdfOps = !0;
		let n = this.pushOp(16, 2);
		return this.nums[n] = e, this.nums[n + 1] = t, this;
	}
	arc(e, t, n, r, i, a = !1) {
		this._hasNonSdfOps = !0;
		let o = this.pushOp(17, 6);
		return this.nums[o] = e, this.nums[o + 1] = t, this.nums[o + 2] = n, this.nums[o + 3] = r, this.nums[o + 4] = i, this.nums[o + 5] = +!!a, this;
	}
	slice(e, t, n, r, i, a = !1) {
		this._hasNonSdfOps = !0;
		let o = this.pushOp(18, 6);
		return this.nums[o] = e, this.nums[o + 1] = t, this.nums[o + 2] = n, this.nums[o + 3] = r, this.nums[o + 4] = i, this.nums[o + 5] = +!!a, this;
	}
	closePath() {
		return this.pushOp(19, 0), this;
	}
	fillPath() {
		return this.pushOp(20, 0), this;
	}
	strokePath() {
		return this.pushOp(21, 0), this;
	}
	fill() {
		return this.fillPath();
	}
	stroke() {
		return this.strokePath();
	}
	fillPoints(e, t = !1, n = !1) {
		if (e.length < 3) return this;
		this.beginPath(), this.moveTo(e[0].x, e[0].y);
		for (let t = 1; t < e.length; t++) this.lineTo(e[t].x, e[t].y);
		return (t || n) && this.closePath(), this.fillPath();
	}
	strokePoints(e, t = !1, n = !1) {
		if (e.length < 2) return this;
		this.beginPath(), this.moveTo(e[0].x, e[0].y);
		for (let t = 1; t < e.length; t++) this.lineTo(e[t].x, e[t].y);
		return (t || n) && this.closePath(), this.strokePath();
	}
	createGeometryMask() {
		return {
			graphics: this,
			active: !0
		};
	}
	destroy(e) {
		this._glCache = null, this._c2dCache = null, super.destroy(e);
	}
}, te = class extends P {
	constructor(e, t, n, r) {
		super(e, `Blitter`), i(this, `texture`, void 0), i(this, `children`, { list: [] }), this.originX = 0, this.originY = 0, this.x = t, this.y = n, this.texture = e.textures.get(r);
	}
	create(e, t, n) {
		let r = {
			x: e,
			y: t,
			visible: !0,
			alpha: 1,
			frame: this.texture.get(n)
		};
		return this.children.list.push(r), r;
	}
	destroy(e) {
		this.children.list.length = 0, super.destroy(e);
	}
}, ne = class extends P {
	constructor(e, t = 0, n = 0, r) {
		super(e, `Container`), i(this, `list`, []), i(this, `clipMask`, null), i(this, `filters`, null), i(this, `hasZOrder`, !1), i(this, `zDirty`, !1), i(this, `sortedBuf`, null), this.originX = 0, this.originY = 0, this.x = t, this.y = n, (r === null || r === void 0 ? void 0 : r.length) && this.add(r);
	}
	_markZDirty(e) {
		e && (this.hasZOrder = !0), this.zDirty = !0;
	}
	sortedChildren() {
		if (!this.hasZOrder) return this.list;
		if (this.zDirty || !this.sortedBuf) {
			var _this$sortedBuf;
			this.zDirty = !1;
			let e = this.list, t = !1;
			for (let n = 0; n < e.length; n++) if (e[n].zIndex !== 0) {
				t = !0;
				break;
			}
			if (!t) return this.hasZOrder = !1, this.sortedBuf = null, e;
			let n = (_this$sortedBuf = this.sortedBuf) !== null && _this$sortedBuf !== void 0 ? _this$sortedBuf : this.sortedBuf = [];
			n.length = e.length;
			for (let t = 0; t < e.length; t++) n[t] = e[t];
			n.sort((e, t) => e.zIndex - t.zIndex);
		}
		return this.sortedBuf;
	}
	add(e) {
		if (Array.isArray(e)) for (let t = 0; t < e.length; t++) this.addOne(e[t]);
		else e && this.addOne(e);
		return this;
	}
	addOne(e) {
		e !== this && e.parentContainer !== this && (e.parentContainer ? e.parentContainer.remove(e) : this.scene._displayList.remove(e), e.parentContainer = this, this.list.push(e), e.zIndex !== 0 && (this.hasZOrder = !0), this.hasZOrder && (this.zDirty = !0));
	}
	addAt(e, t) {
		if (!e || e === this) return this;
		let n = Math.max(0, Math.min(Math.round(t), this.list.length));
		return e.parentContainer === this ? this.moveTo(e, Math.min(n, Math.max(0, this.list.length - 1))) : (e.parentContainer ? e.parentContainer.remove(e) : this.scene._displayList.remove(e), e.parentContainer = this, this.list.splice(Math.min(n, this.list.length), 0, e), e.zIndex !== 0 && (this.hasZOrder = !0), this.hasZOrder && (this.zDirty = !0), this);
	}
	moveTo(e, t) {
		let n = this.list.indexOf(e);
		if (n < 0) return this;
		let r = Math.max(0, Math.min(Math.round(t), this.list.length - 1));
		return n === r || (this.list.splice(n, 1), this.list.splice(r, 0, e), this.hasZOrder && (this.zDirty = !0)), this;
	}
	remove(e) {
		let t = this.list.indexOf(e);
		return t >= 0 && (this.list.splice(t, 1), e.parentContainer = null, this.hasZOrder && (this.zDirty = !0)), this;
	}
	getIndex(e) {
		return this.list.indexOf(e);
	}
	sendToBack(e) {
		let t = this.list.indexOf(e);
		return t > 0 && (this.list.splice(t, 1), this.list.unshift(e), this.hasZOrder && (this.zDirty = !0)), this;
	}
	bringToTop(e) {
		let t = this.list.indexOf(e);
		return t >= 0 && t < this.list.length - 1 && (this.list.splice(t, 1), this.list.push(e), this.hasZOrder && (this.zDirty = !0)), this;
	}
	setMask(e) {
		return this.clipMask = e, this;
	}
	clearMask() {
		return this.clipMask = null, this;
	}
	enableFilters() {
		return this.filters || (this.filters = { external: { addMask: (e) => {
			let t = {
				graphics: e,
				active: !0
			};
			return this.clipMask = t, t;
		} } }), this;
	}
	destroy(e = !0) {
		if (this.active) {
			if (e) {
				let e = this.list.slice();
				this.list.length = 0;
				for (let t = e.length - 1; t >= 0; t--) e[t].parentContainer = null, e[t].destroy(!0);
			} else {
				for (let e = 0; e < this.list.length; e++) this.list[e].parentContainer = null;
				this.list.length = 0;
			}
			this.clipMask = null, this.filters = null, this.sortedBuf = null, this.hasZOrder = !1, this.zDirty = !1, super.destroy(e);
		}
	}
}, re = class extends P {
	constructor(e, t, n) {
		super(e, `CustomPass`), i(this, `onRender`, void 0), i(this, `restoreState`, void 0), this.onRender = t, this.restoreState = (n === null || n === void 0 ? void 0 : n.restoreState) !== !1, this._isCrowdInstanced = !0;
	}
}, ie = class extends P {
	constructor(e, t, n = 1024, r) {
		super(e, `InstancedBatch`), i(this, `texture`, void 0), i(this, `defaultFrame`, void 0), i(this, `maxCount`, void 0), i(this, `columns`, null), i(this, `_gpuCache`, null), this.maxCount = Math.max(1, Math.floor(n)), this.originX = .5, this.originY = .5, this.setTexture(t, r);
	}
	setTexture(e, t) {
		return this.texture = this.scene.textures.get(e), this.defaultFrame = this.texture.get(t), this.width = this.defaultFrame.width, this.height = this.defaultFrame.height, this;
	}
	setColumns(e) {
		return this.columns = e, this;
	}
	destroy(e) {
		if (this._gpuCache && typeof this._gpuCache.destroy == `function`) try {
			this._gpuCache.destroy();
		} catch {}
		this._gpuCache = null, this.columns = null, super.destroy(e);
	}
}, ae = class extends P {
	constructor(e, t = 1024, n = {}) {
		var _n$width, _n$height, _n$radius, _n$fillColor, _n$fillAlpha, _n$borderColor, _n$borderAlpha, _n$borderWidth, _n$pixelStep;
		super(e, `ShapeBatch`), i(this, `maxCount`, void 0), i(this, `defaultWidth`, void 0), i(this, `defaultHeight`, void 0), i(this, `defaultRadius`, void 0), i(this, `defaultFillColor`, void 0), i(this, `defaultFillAlpha`, void 0), i(this, `defaultBorderColor`, void 0), i(this, `defaultBorderAlpha`, void 0), i(this, `defaultBorderWidth`, void 0), i(this, `pixelStep`, void 0), i(this, `columns`, null), this.maxCount = Math.max(1, Math.floor(t)), this.originX = .5, this.originY = .5;
		let r = (_n$width = n.width) !== null && _n$width !== void 0 ? _n$width : 12, a = (_n$height = n.height) !== null && _n$height !== void 0 ? _n$height : r;
		this.defaultWidth = r, this.defaultHeight = a, this.defaultRadius = (_n$radius = n.radius) !== null && _n$radius !== void 0 ? _n$radius : Math.min(r, a) * .5, this.defaultFillColor = ((_n$fillColor = n.fillColor) !== null && _n$fillColor !== void 0 ? _n$fillColor : u) & d, this.defaultFillAlpha = (_n$fillAlpha = n.fillAlpha) !== null && _n$fillAlpha !== void 0 ? _n$fillAlpha : 1, this.defaultBorderColor = ((_n$borderColor = n.borderColor) !== null && _n$borderColor !== void 0 ? _n$borderColor : 0) & d, this.defaultBorderAlpha = (_n$borderAlpha = n.borderAlpha) !== null && _n$borderAlpha !== void 0 ? _n$borderAlpha : 1, this.defaultBorderWidth = (_n$borderWidth = n.borderWidth) !== null && _n$borderWidth !== void 0 ? _n$borderWidth : 0, this.pixelStep = (_n$pixelStep = n.pixelStep) !== null && _n$pixelStep !== void 0 ? _n$pixelStep : 0;
	}
	setColumns(e) {
		return this.columns = e, this;
	}
	destroy(e) {
		this.columns = null, super.destroy(e);
	}
}, oe = [
	701,
	301,
	132,
	57,
	23,
	10,
	4,
	1
], se = class extends ie {
	constructor(e, t, n = {}) {
		var _n$initialCapacity;
		let r = Math.max(16, Math.floor((_n$initialCapacity = n.initialCapacity) !== null && _n$initialCapacity !== void 0 ? _n$initialCapacity : 256));
		super(e, t, r, n.defaultFrame), i(this, `autoReset`, void 0), i(this, `depthSort`, void 0), i(this, `cap`, void 0), i(this, `curCount`, 0), i(this, `depthDirty`, !1), i(this, `colX`, void 0), i(this, `colY`, void 0), i(this, `colSx`, void 0), i(this, `colSy`, void 0), i(this, `colRot`, void 0), i(this, `colAlpha`, void 0), i(this, `colTint`, void 0), i(this, `colFrame`, void 0), i(this, `colDepth`, void 0), i(this, `colOrder`, void 0), i(this, `liveColumns`, void 0), i(this, `detachEvents`, void 0), this.cap = r, this.autoReset = n.autoReset !== !1, this.depthSort = !!n.depthSort, n.depth !== void 0 && this.setDepth(n.depth), n.blendMode !== void 0 && this.setBlendMode(n.blendMode), n.scrollFactor !== void 0 && this.setScrollFactor(n.scrollFactor, n.scrollFactor), this.colX = new Float32Array(r), this.colY = new Float32Array(r), this.colSx = new Float32Array(r), this.colSy = new Float32Array(r), this.colRot = new Float32Array(r), this.colAlpha = new Float32Array(r), this.colTint = new Uint32Array(r), this.colFrame = new Int32Array(r), this.colDepth = new Float32Array(r), this.colOrder = new Int32Array(r), this.liveColumns = {
			count: 0,
			x: this.colX,
			y: this.colY,
			scaleX: this.colSx,
			scaleY: this.colSy,
			rotation: this.colRot,
			alpha: this.colAlpha,
			tint: this.colTint,
			frameIndex: this.colFrame,
			order: null
		}, this.setColumns(this.liveColumns);
		let a = e.events;
		if (a) {
			let e = () => {
				this.autoReset && this.begin();
			}, t = () => {
				this.flushOrder();
			};
			a.on(`preupdate`, e), a.on(`prerender`, t), this.detachEvents = () => {
				a.off(`preupdate`, e), a.off(`prerender`, t);
			};
		} else this.detachEvents = null;
	}
	get count() {
		return this.curCount;
	}
	begin() {
		return this.curCount = 0, this.depthDirty = !1, this.liveColumns.count = 0, this.liveColumns.order = null, this;
	}
	ensureStreamCapacity(e) {
		if (e <= this.cap) return;
		let t = this.cap;
		for (; t < e;) t *= 2;
		let n = (e) => {
			let n = new Float32Array(t);
			return n.set(e), n;
		}, r = (e) => {
			let n = new Uint32Array(t);
			return n.set(e), n;
		}, i = (e) => {
			let n = new Int32Array(t);
			return n.set(e), n;
		};
		this.colX = n(this.colX), this.colY = n(this.colY), this.colSx = n(this.colSx), this.colSy = n(this.colSy), this.colRot = n(this.colRot), this.colAlpha = n(this.colAlpha), this.colTint = r(this.colTint), this.colFrame = i(this.colFrame), this.colDepth = n(this.colDepth), this.colOrder = i(this.colOrder), this.cap = t, this.maxCount = t, this.liveColumns.x = this.colX, this.liveColumns.y = this.colY, this.liveColumns.scaleX = this.colSx, this.liveColumns.scaleY = this.colSy, this.liveColumns.rotation = this.colRot, this.liveColumns.alpha = this.colAlpha, this.liveColumns.tint = this.colTint, this.liveColumns.frameIndex = this.colFrame, this.liveColumns.order && (this.liveColumns.order = this.colOrder);
	}
	sprite(e, t, n, r) {
		var _r$scale, _r$scaleX, _r$scaleY, _r$rotation, _r$alpha, _r$tint, _r$depth;
		let i = this.curCount;
		this.ensureStreamCapacity(i + 1);
		let a = (_r$scale = r === null || r === void 0 ? void 0 : r.scale) !== null && _r$scale !== void 0 ? _r$scale : 1;
		return this.colX[i] = t, this.colY[i] = n, this.colSx[i] = (_r$scaleX = r === null || r === void 0 ? void 0 : r.scaleX) !== null && _r$scaleX !== void 0 ? _r$scaleX : a, this.colSy[i] = (_r$scaleY = r === null || r === void 0 ? void 0 : r.scaleY) !== null && _r$scaleY !== void 0 ? _r$scaleY : a, this.colRot[i] = (_r$rotation = r === null || r === void 0 ? void 0 : r.rotation) !== null && _r$rotation !== void 0 ? _r$rotation : 0, this.colAlpha[i] = (_r$alpha = r === null || r === void 0 ? void 0 : r.alpha) !== null && _r$alpha !== void 0 ? _r$alpha : 1, this.colTint[i] = (_r$tint = r === null || r === void 0 ? void 0 : r.tint) !== null && _r$tint !== void 0 ? _r$tint : u, this.colFrame[i] = this.texture.frameIdOf(e), this.colDepth[i] = (_r$depth = r === null || r === void 0 ? void 0 : r.depth) !== null && _r$depth !== void 0 ? _r$depth : n, this.curCount = i + 1, this.liveColumns.count = this.curCount, this.depthSort && (this.depthDirty = !0), i;
	}
	writeBulk(e, t) {
		let n = Math.max(0, Math.floor(e));
		if (n <= 0) return this.curCount;
		let r = this.curCount;
		this.ensureStreamCapacity(r + n);
		let i = this.texture.frameIdOf(this.defaultFrame.name);
		return this.colSx.fill(1, r, r + n), this.colSy.fill(1, r, r + n), this.colRot.fill(0, r, r + n), this.colAlpha.fill(1, r, r + n), this.colTint.fill(u, r, r + n), this.colFrame.fill(i, r, r + n), t({
			x: this.colX,
			y: this.colY,
			scaleX: this.colSx,
			scaleY: this.colSy,
			rotation: this.colRot,
			alpha: this.colAlpha,
			tint: this.colTint,
			frameIndex: this.colFrame,
			depth: this.colDepth
		}, r), this.curCount = r + n, this.liveColumns.count = this.curCount, this.depthSort && (this.depthDirty = !0), r;
	}
	flushOrder() {
		if (!this.depthSort) {
			this.liveColumns.order = null;
			return;
		}
		let e = this.curCount;
		if (e <= 1) {
			this.liveColumns.order = null, this.depthDirty = !1;
			return;
		}
		if (!this.depthDirty && this.liveColumns.order === this.colOrder) return;
		let t = this.colOrder, n = this.colDepth;
		for (let n = 0; n < e; n++) t[n] = n;
		for (let r = 0; r < oe.length; r++) {
			let i = oe[r];
			if (!(i >= e)) for (let r = i; r < e; r++) {
				let e = t[r], a = n[e], o = r;
				for (; o >= i;) {
					let r = t[o - i], s = n[r];
					if (s < a || s === a && r < e) break;
					t[o] = r, o -= i;
				}
				t[o] = e;
			}
		}
		this.liveColumns.order = t, this.depthDirty = !1;
	}
	destroy(e) {
		var t;
		(t = this.detachEvents) == null || t.call(this), super.destroy(e);
	}
}, G = {
	linear: (e) => e,
	inQuad: (e) => e * e,
	outQuad: (e) => 1 - (1 - e) * (1 - e),
	inOutQuad: (e) => e < .5 ? 2 * e * e : 1 - (-2 * e + 2) ** 2 / 2,
	inCubic: (e) => e * e * e,
	outCubic: (e) => 1 - (1 - e) ** 3,
	inOutCubic: (e) => e < .5 ? 4 * e * e * e : 1 - (-2 * e + 2) ** 3 / 2,
	outQuart: (e) => 1 - (1 - e) ** 4,
	inOutSine: (e) => -(Math.cos(Math.PI * e) - 1) / 2,
	outBack: (e) => 1 + 2.70158 * (e - 1) ** 3 + 1.70158 * (e - 1) ** 2
}, ce = 100, K = 8;
function le(e) {
	return e ? e.destroyed === !0 || e.active === !1 : !1;
}
function ue(e) {
	return typeof e == `function` ? e : e && e in G ? G[e] : G.outCubic;
}
var de = class {
	constructor() {
		i(this, `entries`, new Set()), i(this, `_started`, 0), i(this, `_completed`, 0), i(this, `_cancelled`, 0), i(this, `_errors`, 0);
	}
	get hasActive() {
		return this.entries.size > 0;
	}
	get activeCount() {
		return this.entries.size;
	}
	stats() {
		return {
			active: this.entries.size,
			started: this._started,
			completed: this._completed,
			cancelled: this._cancelled,
			errors: this._errors
		};
	}
	safeCall(e) {
		try {
			return e(), !0;
		} catch (e) {
			return this._errors++, console.error(`Stage2D tween callback error`, e), !1;
		}
	}
	to(e) {
		var _e$delayMs, _e$owner;
		let t = Number.isFinite(e.from) ? e.from : 0, n = Number.isFinite(e.to) ? e.to : t, r = Math.max(0, Number.isFinite(e.durationMs) ? e.durationMs : 0), i = Math.max(0, Number.isFinite(e.delayMs) ? (_e$delayMs = e.delayMs) !== null && _e$delayMs !== void 0 ? _e$delayMs : 0 : 0), a = ue(e.ease), o = (_e$owner = e.owner) !== null && _e$owner !== void 0 ? _e$owner : null;
		if (le(o)) return {
			get active() {
				return !1;
			},
			get value() {
				return t;
			},
			cancel() {},
			finish() {}
		};
		let s = t, c = 0, l = null, u = () => {
			if (l) {
				let e = l;
				l = null, e();
			}
		}, d = (t) => {
			t.active && (t.active = !1, this.entries.delete(t), u(), this._completed++, s = n, this.safeCall(() => e.onUpdate(n, 1)) && e.onComplete && this.safeCall(() => {
				var _e$onComplete;
				return (_e$onComplete = e.onComplete) === null || _e$onComplete === void 0 ? void 0 : _e$onComplete.call(e);
			}));
		}, f = {
			kind: `tween`,
			active: !0,
			step: (l) => {
				if (!f.active) return !1;
				if (le(o)) return f.cancel(), !1;
				let u = l;
				if (i > 0) {
					if (u < i) return i -= u, !0;
					if (u -= i, i = 0, u === 0 && r > 0) return !0;
				}
				if (r <= 0) return d(f), !1;
				c += u;
				let p = Math.min(1, c / r);
				if (p >= 1) return d(f), !1;
				let m = a(p);
				return s = t + (n - t) * m, this.safeCall(() => e.onUpdate(s, p)) ? f.active : (f.cancel(), !1);
			},
			cancel: () => {
				f.active && (f.active = !1, this.entries.delete(f), u(), this._cancelled++);
			}
		};
		return this._started++, r <= 0 && i <= 0 ? d(f) : (this.entries.add(f), (o === null || o === void 0 ? void 0 : o.onDispose) && (l = o.onDispose(() => f.cancel()))), {
			get active() {
				return f.active;
			},
			get value() {
				return s;
			},
			cancel() {
				f.cancel();
			},
			finish() {
				d(f);
			}
		};
	}
	add(e) {
		return this.to(e);
	}
	spring(e) {
		var _e$stiffness, _e$damping, _e$mass, _e$precision, _e$velocityPrecision, _e$owner2, _e$velocity;
		let t = Math.max(.001, Number.isFinite(e.stiffness) ? (_e$stiffness = e.stiffness) !== null && _e$stiffness !== void 0 ? _e$stiffness : 280 : 280), n = Math.max(0, Number.isFinite(e.damping) ? (_e$damping = e.damping) !== null && _e$damping !== void 0 ? _e$damping : 26 : 26), r = Math.max(.001, Number.isFinite(e.mass) ? (_e$mass = e.mass) !== null && _e$mass !== void 0 ? _e$mass : 1 : 1), i = Math.max(1e-6, Number.isFinite(e.precision) ? (_e$precision = e.precision) !== null && _e$precision !== void 0 ? _e$precision : .01 : .01), a = Math.max(1e-6, Number.isFinite(e.velocityPrecision) ? (_e$velocityPrecision = e.velocityPrecision) !== null && _e$velocityPrecision !== void 0 ? _e$velocityPrecision : .05 : .05), o = (_e$owner2 = e.owner) !== null && _e$owner2 !== void 0 ? _e$owner2 : null, s = Number.isFinite(e.from) ? e.from : 0, c = Number.isFinite(e.to) ? e.to : s, l = Number.isFinite(e.velocity) ? (_e$velocity = e.velocity) !== null && _e$velocity !== void 0 ? _e$velocity : 0 : 0;
		if (le(o)) return {
			get active() {
				return !1;
			},
			get value() {
				return s;
			},
			get velocity() {
				return 0;
			},
			get target() {
				return c;
			},
			setTarget() {},
			cancel() {},
			finish() {}
		};
		let u = !1, d = null, f = () => {
			if (d) {
				let e = d;
				d = null, e();
			}
		}, p = (t) => {
			t.active && (t.active = !1, this.entries.delete(t), f(), this._completed++, s = c, l = 0, this.safeCall(() => e.onUpdate(s, 0)) && e.onComplete && this.safeCall(() => {
				var _e$onComplete2;
				return (_e$onComplete2 = e.onComplete) === null || _e$onComplete2 === void 0 ? void 0 : _e$onComplete2.call(e);
			}));
		}, m = {
			kind: `spring`,
			active: !1,
			step: (u) => {
				if (!m.active) return !1;
				if (le(o)) return m.cancel(), !1;
				let d = u;
				for (; d > 0;) {
					let e = d > K ? K : d, i = e * .001, a = (-t * (s - c) - n * l) / r;
					l += a * i, s += l * i, d -= e;
				}
				return Math.abs(s - c) <= i && Math.abs(l) <= a ? (p(m), !1) : this.safeCall(() => e.onUpdate(s, l)) ? m.active : (m.cancel(), !1);
			},
			cancel: () => {
				u = !0, m.active && (m.active = !1, this.entries.delete(m), f(), this._cancelled++);
			}
		}, h = () => {
			u || le(o) || (Math.abs(s - c) <= i && Math.abs(l) <= a ? (this._started++, m.active = !0, p(m)) : m.active || (m.active = !0, this._started++, this.entries.add(m), (o === null || o === void 0 ? void 0 : o.onDispose) && !d && (d = o.onDispose(() => m.cancel()))));
		};
		return h(), {
			get active() {
				return m.active;
			},
			get value() {
				return s;
			},
			get velocity() {
				return l;
			},
			get target() {
				return c;
			},
			setTarget(e) {
				u || le(o) || !Number.isFinite(e) || (c = e, m.active || (Math.abs(s - c) > i || Math.abs(l) > a) && h());
			},
			cancel() {
				m.cancel();
			},
			finish() {
				p(m);
			}
		};
	}
	step(e) {
		if (this.entries.size === 0) return;
		let t = Number.isFinite(e) && e > 0 ? Math.min(ce, e) : 0;
		if (t <= 0) return;
		let n = Array.from(this.entries);
		for (let e = 0; e < n.length; e++) {
			let r = n[e];
			r.active && r.step(t);
		}
	}
	clear() {
		if (this.entries.size === 0) return;
		let e = Array.from(this.entries);
		for (let t = 0; t < e.length; t++) e[t].cancel();
		this.entries.clear();
	}
};
function fe(e) {
	try {
		e.return(void 0);
	} catch {}
}
var pe = class {
	constructor(e = null) {
		i(this, `timeScale`, 1), i(this, `tweens`, void 0), i(this, `tasks`, []), i(this, `nextId`, 1), i(this, `completedTotal`, 0), i(this, `cancelledTotal`, 0), this.tweens = e;
	}
	get hasActive() {
		return this.tasks.length > 0;
	}
	get activeCount() {
		return this.tasks.length;
	}
	stats() {
		return {
			active: this.tasks.length,
			completed: this.completedTotal,
			cancelled: this.cancelledTotal
		};
	}
	run(e, t = {}) {
		var _t$tag;
		let n = this.nextId++;
		this.tweens;
		let r = {
			id: n,
			gen: null,
			tag: (_t$tag = t.tag) !== null && _t$tag !== void 0 ? _t$tag : null,
			onComplete: t.onComplete,
			detachDispose: null,
			active: !0,
			completed: !1,
			cancelled: !1,
			timeScale: t.timeScale === void 0 ? 1 : Math.max(0, t.timeScale),
			elapsedMs: 0,
			currentDt: 0,
			carryMs: 0
		}, i = {
			get elapsedMs() {
				return r.elapsedMs;
			},
			get deltaMs() {
				return r.currentDt;
			},
			*waitMs(e) {
				let t = Math.max(0, e);
				if (t <= 0) return;
				let n = r.carryMs;
				for (r.carryMs = 0; n + 1e-6 < t;) {
					let e = yield;
					n += e;
				}
				r.carryMs = Math.max(0, n - t);
			},
			*wait(e) {
				yield* i.waitMs(Math.max(0, e) * 1e3);
			},
			*frames(e = 1) {
				r.carryMs = 0;
				let t = Math.max(0, Math.floor(e));
				for (let e = 0; e < t; e++) yield;
			},
			*until(e, t) {
				if (r.carryMs = 0, e()) return !0;
				let n = t !== void 0 && t >= 0 ? t : 1 / 0, i = 0;
				for (; !e();) {
					if (i >= n) return !1;
					let e = yield;
					i += e;
				}
				return !0;
			},
			*tween(e, t, n, i = G.outQuad) {
				var _G$i;
				let a = Math.max(0, n * 1e3), o = typeof i == `function` ? i : (_G$i = G[i]) !== null && _G$i !== void 0 ? _G$i : G.outQuad, s = Object.keys(t), c = e, l = new Float64Array(s.length), u = new Float64Array(s.length);
				for (let e = 0; e < s.length; e++) {
					let n = s[e];
					l[e] = Number(c[n]) || 0, u[e] = Number(t[n]) || 0;
				}
				if (a <= 0) {
					for (let e = 0; e < s.length; e++) c[s[e]] = u[e];
					return;
				}
				let d = r.carryMs;
				for (r.carryMs = 0; d + 1e-6 < a;) {
					if (d > 0) {
						let e = o(Math.min(1, d / a));
						for (let t = 0; t < s.length; t++) c[s[t]] = l[t] + (u[t] - l[t]) * e;
					}
					let e = yield;
					d += e;
				}
				for (let e = 0; e < s.length; e++) c[s[e]] = u[e];
				r.carryMs = Math.max(0, d - a);
			},
			*all(...e) {
				r.carryMs = 0;
				let t = e.length, n = Array(t), i = new Uint8Array(t), a = t;
				for (let r = 0; r < t; r++) {
					let t = e[r].next(0);
					t.done && (i[r] = 1, n[r] = t.value, a--);
				}
				try {
					for (; a > 0;) {
						let r = yield;
						for (let o = 0; o < t; o++) {
							if (i[o]) continue;
							let t = e[o].next(r);
							t.done && (i[o] = 1, n[o] = t.value, a--);
						}
					}
					return n;
				} finally {
					for (let n = 0; n < t; n++) i[n] || fe(e[n]);
				}
			},
			*race(...e) {
				r.carryMs = 0;
				let t = e.length;
				if (t === 0) return -1;
				let n = new Uint8Array(t), i = -1;
				for (let r = 0; r < t; r++) e[r].next(0).done && (n[r] = 1, i < 0 && (i = r));
				try {
					for (; i < 0;) {
						let r = yield;
						for (let a = 0; a < t; a++) n[a] || e[a].next(r).done && (n[a] = 1, i < 0 && (i = a));
					}
					return i;
				} finally {
					for (let r = 0; r < t; r++) n[r] || fe(e[r]);
				}
			}
		}, a = () => {
			if (r.active) {
				if (r.active = !1, r.cancelled = !0, this.cancelledTotal++, r.detachDispose) {
					let e = r.detachDispose;
					r.detachDispose = null;
					try {
						e();
					} catch {}
				}
				fe(r.gen);
			}
		};
		if (t.owner && typeof t.owner.onDispose == `function`) {
			let e = t.owner.onDispose(a);
			typeof e == `function` && (r.detachDispose = e);
		}
		let o = e(i);
		r.gen = o;
		let s = o.next(0);
		if (s.done) {
			if (r.active) {
				var c;
				if (r.active = !1, r.completed = !0, this.completedTotal++, r.detachDispose) {
					let e = r.detachDispose;
					r.detachDispose = null;
					try {
						e();
					} catch {}
				}
				(c = r.onComplete) == null || c.call(r, s.value);
			}
		} else r.active && this.tasks.push(r);
		return {
			id: n,
			tag: r.tag,
			get active() {
				return r.active;
			},
			get completed() {
				return r.completed;
			},
			get cancelled() {
				return r.cancelled;
			},
			get timeScale() {
				return r.timeScale;
			},
			set timeScale(e) {
				r.timeScale = Math.max(0, e);
			},
			cancel: a
		};
	}
	step(e) {
		if (this.tasks.length === 0 || e <= 0 || this.timeScale <= 0) return;
		let t = this.timeScale, n = 0, r = this.tasks.length;
		for (let a = 0; a < r; a++) {
			let r = this.tasks[a];
			if (!r.active) continue;
			if (r.timeScale <= 0) {
				this.tasks[n++] = r;
				continue;
			}
			let o = e * t * r.timeScale;
			r.currentDt = o, r.elapsedMs += o;
			let s = r.gen.next(o);
			if (r.active) {
				if (s.done) {
					var i;
					if (r.active = !1, r.completed = !0, this.completedTotal++, r.detachDispose) {
						let e = r.detachDispose;
						r.detachDispose = null;
						try {
							e();
						} catch {}
					}
					(i = r.onComplete) == null || i.call(r, s.value);
				} else this.tasks[n++] = r;
			}
		}
		for (let e = r; e < this.tasks.length; e++) {
			let t = this.tasks[e];
			t.active && (this.tasks[n++] = t);
		}
		this.tasks.length = n;
	}
	cancelByTag(e) {
		let t = 0;
		for (let n = 0; n < this.tasks.length; n++) {
			let r = this.tasks[n];
			if (r.active && r.tag === e) {
				if (r.active = !1, r.cancelled = !0, this.cancelledTotal++, r.detachDispose) {
					let e = r.detachDispose;
					r.detachDispose = null;
					try {
						e();
					} catch {}
				}
				fe(r.gen), t++;
			}
		}
		return this.compactInactive(), t;
	}
	clear() {
		for (let e = 0; e < this.tasks.length; e++) {
			let t = this.tasks[e];
			if (t.active) {
				if (t.active = !1, t.cancelled = !0, this.cancelledTotal++, t.detachDispose) {
					let e = t.detachDispose;
					t.detachDispose = null;
					try {
						e();
					} catch {}
				}
				fe(t.gen);
			}
		}
		this.tasks.length = 0;
	}
	compactInactive() {
		let e = 0;
		for (let t = 0; t < this.tasks.length; t++) this.tasks[t].active && (this.tasks[e++] = this.tasks[t]);
		this.tasks.length = e;
	}
};
function me(e, t, n) {
	let r = n <= 0 ? 0 : n >= 1 ? 1 : n, i = 1 - r, a = e >>> 16 & 255, o = e >>> 8 & 255, s = e & 255, c = t >>> 16 & 255, l = t >>> 8 & 255, u = t & 255, d = Math.round(a * i + c * r) & 255, f = Math.round(o * i + l * r) & 255, p = Math.round(s * i + u * r) & 255;
	return d << 16 | f << 8 | p;
}
function he(e) {
	if (!e || !e.visible) return !1;
	let t = e.type;
	return t === `Panel` || t === `Rectangle` || t === `NineSlice` || t === `Image` || t === `Sprite`;
}
function ge(e, t) {
	if (t) return t;
	let n = e;
	if (he(n)) return n;
	if (n.type === `Container` && Array.isArray(n.list)) for (let e = 0; e < n.list.length; e++) {
		var _t$width, _t$height;
		let t = n.list[e];
		if (he(t) && ((_t$width = t.width) !== null && _t$width !== void 0 ? _t$width : 0) > 0 && ((_t$height = t.height) !== null && _t$height !== void 0 ? _t$height : 0) > 0) return t;
	}
	return n;
}
function _e(e, t) {
	var _e$width, _e$height, _i$width, _i$height;
	if (!e) return null;
	let n = (_e$width = e.width) !== null && _e$width !== void 0 ? _e$width : 0, r = (_e$height = e.height) !== null && _e$height !== void 0 ? _e$height : 0;
	if (n > 0 && r > 0) {
		var _e$displayOriginX, _e$originX, _e$originX2, _e$displayOriginY, _e$originY, _e$originY2;
		let t = e.customOrigin ? (_e$displayOriginX = e.displayOriginX) !== null && _e$displayOriginX !== void 0 ? _e$displayOriginX : n * ((_e$originX = e.originX) !== null && _e$originX !== void 0 ? _e$originX : .5) : n * ((_e$originX2 = e.originX) !== null && _e$originX2 !== void 0 ? _e$originX2 : .5), i = e.customOrigin ? (_e$displayOriginY = e.displayOriginY) !== null && _e$displayOriginY !== void 0 ? _e$displayOriginY : r * ((_e$originY = e.originY) !== null && _e$originY !== void 0 ? _e$originY : .5) : r * ((_e$originY2 = e.originY) !== null && _e$originY2 !== void 0 ? _e$originY2 : .5);
		return {
			x: -t,
			y: -i,
			width: n,
			height: r
		};
	}
	let i = ge(e, t);
	if (i && i !== e && ((_i$width = i.width) !== null && _i$width !== void 0 ? _i$width : 0) > 0 && ((_i$height = i.height) !== null && _i$height !== void 0 ? _i$height : 0) > 0) {
		var _i$width2, _i$scaleX, _i$height2, _i$scaleY, _i$originX, _i$originY, _i$x, _i$y;
		let e = Math.abs(((_i$width2 = i.width) !== null && _i$width2 !== void 0 ? _i$width2 : 0) * ((_i$scaleX = i.scaleX) !== null && _i$scaleX !== void 0 ? _i$scaleX : 1)), t = Math.abs(((_i$height2 = i.height) !== null && _i$height2 !== void 0 ? _i$height2 : 0) * ((_i$scaleY = i.scaleY) !== null && _i$scaleY !== void 0 ? _i$scaleY : 1)), n = (_i$originX = i.originX) !== null && _i$originX !== void 0 ? _i$originX : .5, r = (_i$originY = i.originY) !== null && _i$originY !== void 0 ? _i$originY : .5;
		return {
			x: ((_i$x = i.x) !== null && _i$x !== void 0 ? _i$x : 0) - e * n,
			y: ((_i$y = i.y) !== null && _i$y !== void 0 ? _i$y : 0) - t * r,
			width: e,
			height: t
		};
	}
	if (e.type === `Container` && Array.isArray(e.list) && e.list.length > 0) {
		let t = 1 / 0, n = 1 / 0, r = -1 / 0, i = -1 / 0;
		for (let a = 0; a < e.list.length; a++) {
			var _o$width, _o$scaleX, _o$height, _o$scaleY, _o$x, _o$originX, _o$y, _o$originY;
			let o = e.list[a];
			if (!o || !o.visible) continue;
			let s = Math.abs(((_o$width = o.width) !== null && _o$width !== void 0 ? _o$width : 0) * ((_o$scaleX = o.scaleX) !== null && _o$scaleX !== void 0 ? _o$scaleX : 1)), c = Math.abs(((_o$height = o.height) !== null && _o$height !== void 0 ? _o$height : 0) * ((_o$scaleY = o.scaleY) !== null && _o$scaleY !== void 0 ? _o$scaleY : 1));
			if (s <= 0 || c <= 0) continue;
			let l = ((_o$x = o.x) !== null && _o$x !== void 0 ? _o$x : 0) - s * ((_o$originX = o.originX) !== null && _o$originX !== void 0 ? _o$originX : .5), u = ((_o$y = o.y) !== null && _o$y !== void 0 ? _o$y : 0) - c * ((_o$originY = o.originY) !== null && _o$originY !== void 0 ? _o$originY : .5);
			l < t && (t = l), u < n && (n = u), l + s > r && (r = l + s), u + c > i && (i = u + c);
		}
		if (t < r && n < i) return {
			x: t,
			y: n,
			width: r - t,
			height: i - n
		};
	}
	return null;
}
function ve(e) {
	let t = typeof (e === null || e === void 0 ? void 0 : e.fillColor) == `number`, n = typeof (e === null || e === void 0 ? void 0 : e.borderColor) == `number` && typeof (e === null || e === void 0 ? void 0 : e.borderWidth) == `number`, r = typeof (e === null || e === void 0 ? void 0 : e.topGlintAlpha) == `number` && typeof (e === null || e === void 0 ? void 0 : e.topGlintHeight) == `number`, i = typeof (e === null || e === void 0 ? void 0 : e.tintTopLeft) == `number` || typeof (e === null || e === void 0 ? void 0 : e.setTint) == `function`;
	return {
		target: e,
		hasFill: t,
		fillColor: t ? e.fillColor : 0xffffff,
		fillAlpha: typeof (e === null || e === void 0 ? void 0 : e.fillAlpha) == `number` ? e.fillAlpha : 1,
		hasBorder: n,
		borderColor: n ? e.borderColor : 0,
		borderAlpha: typeof (e === null || e === void 0 ? void 0 : e.borderAlpha) == `number` ? e.borderAlpha : 1,
		borderWidth: n ? e.borderWidth : 0,
		hasTopGlint: r,
		topGlintColor: typeof (e === null || e === void 0 ? void 0 : e.topGlintColor) == `number` ? e.topGlintColor : 0xffffff,
		topGlintAlpha: r ? e.topGlintAlpha : 0,
		topGlintHeight: r ? e.topGlintHeight : 0,
		hasTint: i,
		tint: typeof (e === null || e === void 0 ? void 0 : e.tintTopLeft) == `number` ? e.tintTopLeft : 0xffffff
	};
}
function ye(e, t) {
	var _e$list$t;
	let n = [];
	if ((e === null || e === void 0 ? void 0 : e.type) === `Text` && n.push(e), (e === null || e === void 0 ? void 0 : e.type) === `Container` && Array.isArray(e.list)) for (let t = 0; t < e.list.length; t++) ((_e$list$t = e.list[t]) === null || _e$list$t === void 0 ? void 0 : _e$list$t.type) === `Text` && n.push(e.list[t]);
	if (t) for (let e = 0; e < t.length; e++) {
		let r = t[e];
		(r === null || r === void 0 ? void 0 : r.type) === `Text` && n.indexOf(r) < 0 && n.push(r);
	}
	return n;
}
var be = class {
	constructor(e, t = {}) {
		var _t$enabled, _t$triggerOn, _t$gamepadSouthVisual;
		var n;
		i(this, `scene`, void 0), i(this, `enabled`, void 0), i(this, `triggerOn`, void 0), i(this, `gamepadSouthVisualPress`, void 0), i(this, `explicitSurfaces`, void 0), i(this, `records`, new WeakMap()), i(this, `activeNodes`, new Set()), i(this, `virtualTargets`, new Map()), i(this, `virtualStates`, new Map()), i(this, `pointerX`, 0), i(this, `pointerY`, 0), i(this, `pointerInside`, !1), i(this, `pointerDown`, !1), i(this, `pointerButton`, 0), i(this, `pointerShift`, !1), i(this, `pointerSource`, `mouse`), i(this, `pressCandidateId`, null), i(this, `rightPressCandidateId`, null), i(this, `_hoveredTrackId`, null), i(this, `_pressedTrackId`, null), i(this, `_hoveredBounds`, null), i(this, `_hoveredFocusRing`, !1), i(this, `_hoveredCursor`, null), i(this, `_disposed`, !1), i(this, `_tmpCamMat`, {
			a: 1,
			b: 0,
			c: 0,
			d: 1,
			tx: 0,
			ty: 0,
			scaleX: 1,
			scaleY: 1
		}), i(this, `teardowns`, []), this.scene = e, this.enabled = (_t$enabled = t.enabled) !== null && _t$enabled !== void 0 ? _t$enabled : !0, this.explicitSurfaces = t.surfaces, this.triggerOn = (_t$triggerOn = t.triggerOn) !== null && _t$triggerOn !== void 0 ? _t$triggerOn : `up`, this.gamepadSouthVisualPress = (_t$gamepadSouthVisual = t.gamepadSouthVisualPress) !== null && _t$gamepadSouthVisual !== void 0 ? _t$gamepadSouthVisual : !0;
		let r = e;
		r._interactionLayer = this;
		let a = r == null || (n = r.game) == null ? void 0 : n.kernel;
		a && typeof a.onInputDeviceChange == `function` && this.teardowns.push(a.onInputDeviceChange(() => this.sync()));
		let o = r === null || r === void 0 ? void 0 : r.input;
		if (o && typeof o.on == `function`) {
			let e = (e) => {
				var t, n, r, i;
				return (e === null || e === void 0 ? void 0 : e.wasTouch) || (e == null || (t = e.event) == null ? void 0 : t.pointerType) === `touch` || (e == null || (n = e.event) == null ? void 0 : n.source) === `touch` ? `touch` : (e == null || (r = e.event) == null ? void 0 : r.pointerType) === `gamepad` || (e == null || (i = e.event) == null ? void 0 : i.source) === `gamepad` ? `gamepad` : `mouse`;
			}, t = (e) => {
				var _e$x, _e$y;
				let { dpr: t } = this.resolveViewportMetrics();
				return {
					x: ((_e$x = e === null || e === void 0 ? void 0 : e.x) !== null && _e$x !== void 0 ? _e$x : 0) / t,
					y: ((_e$y = e === null || e === void 0 ? void 0 : e.y) !== null && _e$y !== void 0 ? _e$y : 0) / t
				};
			}, n = (n) => {
				var r;
				if (this._disposed || !this.enabled) return;
				let i = e(n), a = t(n);
				this.pointerX = a.x, this.pointerY = a.y, this.pointerSource = i, this.pointerShift = !!(n != null && (r = n.event) != null && r.shiftKey), i === `touch` ? this.pointerDown || (this.pointerInside = !1) : this.pointerInside = !0, this.sync();
			}, r = (n) => {
				var r, i;
				if (this._disposed || !this.enabled) return;
				let a = e(n), o = t(n), s = typeof (n === null || n === void 0 ? void 0 : n.button) == `number` ? n.button : typeof (n == null || (r = n.event) == null ? void 0 : r.button) == `number` ? n.event.button : 0, c = !!(n != null && (i = n.event) != null && i.shiftKey);
				this.handlePointerDown(o.x, o.y, s, a, c);
			}, i = (n) => {
				var r, i;
				if (this._disposed) return;
				let a = e(n), o = t(n), s = typeof (n === null || n === void 0 ? void 0 : n.button) == `number` ? n.button : typeof (n == null || (r = n.event) == null ? void 0 : r.button) == `number` ? n.event.button : this.pointerButton, c = !!(n != null && (i = n.event) != null && i.shiftKey);
				this.handlePointerUp(o.x, o.y, s, a, c, !1);
			}, a = (n) => {
				var r, i;
				if (this._disposed) return;
				let a = e(n), o = t(n), s = typeof (n === null || n === void 0 ? void 0 : n.button) == `number` ? n.button : typeof (n == null || (r = n.event) == null ? void 0 : r.button) == `number` ? n.event.button : this.pointerButton, c = !!(n != null && (i = n.event) != null && i.shiftKey);
				this.handlePointerUp(o.x, o.y, s, a, c, !0);
			}, s = () => {
				this._disposed || (this.pointerInside = !1, this.pointerDown = !1, this.pressCandidateId = null, this.rightPressCandidateId = null, this.sync());
			};
			o.on(`pointermove`, n), o.on(`pointerdown`, r), o.on(`pointerup`, i), o.on(`pointerupoutside`, a), o.on(`gameout`, s), this.teardowns.push(() => {
				var e, t, c, l, u;
				(e = o.off) == null || e.call(o, `pointermove`, n), (t = o.off) == null || t.call(o, `pointerdown`, r), (c = o.off) == null || c.call(o, `pointerup`, i), (l = o.off) == null || l.call(o, `pointerupoutside`, a), (u = o.off) == null || u.call(o, `gameout`, s);
			});
		}
		this.sync();
	}
	get hoveredTrackId() {
		return this._hoveredTrackId;
	}
	get pressedTrackId() {
		return this._pressedTrackId;
	}
	get hoveredBounds() {
		return this._hoveredBounds;
	}
	get hoveredWantsFocusRing() {
		return this._hoveredFocusRing;
	}
	get hoveredCursor() {
		return this._hoveredCursor;
	}
	configure(e) {
		return e.enabled !== void 0 && (this.enabled = e.enabled), e.surfaces !== void 0 && (this.explicitSurfaces = e.surfaces), e.triggerOn !== void 0 && (this.triggerOn = e.triggerOn), e.gamepadSouthVisualPress !== void 0 && (this.gamepadSouthVisualPress = e.gamepadSouthVisualPress), this.sync(), this;
	}
	registerTarget(e) {
		var _e$disabled;
		this.virtualTargets.set(e.id, e), this.virtualStates.set(e.id, ((_e$disabled = e.disabled) === null || _e$disabled === void 0 ? void 0 : _e$disabled.call(e)) ? `disabled` : `normal`), this.sync();
		let t = !1;
		return () => {
			t || (t = !0, this.virtualTargets.get(e.id) === e && (this.virtualTargets.delete(e.id), this.virtualStates.delete(e.id), this.pressCandidateId === e.id && (this.pressCandidateId = null), this.rightPressCandidateId === e.id && (this.rightPressCandidateId = null), this.sync()));
		};
	}
	getVirtualState(e) {
		var _this$virtualStates$g;
		return (_this$virtualStates$g = this.virtualStates.get(e)) !== null && _this$virtualStates$g !== void 0 ? _this$virtualStates$g : null;
	}
	setPointer(e, t, n = `mouse`) {
		return this.pointerX = e, this.pointerY = t, this.pointerSource = n, this.pointerInside = n !== `touch` || this.pointerDown, this.sync(), this;
	}
	clearPointer() {
		return this.pointerInside = !1, this.pointerDown = !1, this.pressCandidateId = null, this.rightPressCandidateId = null, this.sync(), this;
	}
	pressAt(e, t, n = {}) {
		var _n$button, _n$source;
		return this.handlePointerDown(e, t, (_n$button = n.button) !== null && _n$button !== void 0 ? _n$button : 0, (_n$source = n.source) !== null && _n$source !== void 0 ? _n$source : `mouse`, !!n.shiftKey);
	}
	releaseAt(e, t, n = {}) {
		var _n$button2, _n$source2;
		return this.handlePointerUp(e, t, (_n$button2 = n.button) !== null && _n$button2 !== void 0 ? _n$button2 : this.pointerButton, (_n$source2 = n.source) !== null && _n$source2 !== void 0 ? _n$source2 : this.pointerSource, !!n.shiftKey, !1);
	}
	clickAt(e, t, n = {}) {
		let r = this.pressAt(e, t, n), i = this.releaseAt(e, t, n);
		return r || i;
	}
	resetNodeBaseline(e) {
		let t = this.records.get(e);
		t && (this.applyVisualState(e, e.button, t, `normal`, !0), t.baseBg = null, t.baseTextColors.clear());
	}
	resolveViewportMetrics() {
		var e;
		let t = this.scene, n = t == null || (e = t.cameras) == null ? void 0 : e.main, r = t === null || t === void 0 ? void 0 : t.scale, i = 1;
		typeof (n === null || n === void 0 ? void 0 : n.dpr) == `number` && Number.isFinite(n.dpr) && n.dpr > 0 ? i = n.dpr : typeof (r === null || r === void 0 ? void 0 : r.logicalWidth) == `number` && r.logicalWidth > 0 && typeof (r === null || r === void 0 ? void 0 : r.width) == `number` && r.width > 0 ? i = r.width / r.logicalWidth : typeof (t === null || t === void 0 ? void 0 : t.dpr) == `number` && Number.isFinite(t.dpr) && t.dpr > 0 && (i = t.dpr);
		let a = typeof (r === null || r === void 0 ? void 0 : r.logicalWidth) == `number` && r.logicalWidth > 0 ? r.logicalWidth : typeof (r === null || r === void 0 ? void 0 : r.width) == `number` && r.width > 0 ? Math.round(r.width / i) : 1280, o = typeof (r === null || r === void 0 ? void 0 : r.logicalHeight) == `number` && r.logicalHeight > 0 ? r.logicalHeight : typeof (r === null || r === void 0 ? void 0 : r.height) == `number` && r.height > 0 ? Math.round(r.height / i) : 720;
		return {
			dpr: i,
			width: Math.max(1, a),
			height: Math.max(1, o)
		};
	}
	resolveSurfaces() {
		var _this$scene3;
		if (this.explicitSurfaces !== void 0) return this.explicitSurfaces;
		let e = (_this$scene3 = this.scene) === null || _this$scene3 === void 0 ? void 0 : _this$scene3.surfaces;
		return e && typeof e.isBlocked == `function` ? e : null;
	}
	isSurfaceAllowed(e, t) {
		let n = this.resolveSurfaces();
		return n ? e ? !n.isBlocked(e) : t && typeof n.isWorldBlocked == `function` ? !n.isWorldBlocked() : !0 : !0;
	}
	resolveGamepadPlugin() {
		var _ref18;
		var e, t;
		let n = this.scene;
		return (_ref18 = n == null || (e = n.game) == null || (e = e.kernel) == null || (t = e.getPlugin) == null ? void 0 : t.call(e, `stage.gamepad`)) !== null && _ref18 !== void 0 ? _ref18 : null;
	}
	resolveActiveDevice() {
		var _ref19;
		var e;
		let t = this.scene;
		return (_ref19 = t == null || (e = t.game) == null || (e = e.kernel) == null ? void 0 : e.activeInputDevice) !== null && _ref19 !== void 0 ? _ref19 : `keyboard-mouse`;
	}
	collectCandidates() {
		var e, t;
		let n = this.scene, r = n == null || (e = n.children) == null ? void 0 : e.list, i = n == null || (t = n.cameras) == null ? void 0 : t.main, { dpr: a } = this.resolveViewportMetrics(), o = a > 0 ? 1 / a : 1, s = [], c = 0;
		if (r && r.length > 0) {
			let e = (t, r, a, l, u, d, f) => {
				var _n$_cursorLayer, _n$_tooltipLayer, _t$scaleX, _t$scaleY, _t$x, _t$y, _t$surface, _t$button;
				if (!t || !t.active || !t.visible || t === ((_n$_cursorLayer = n._cursorLayer) === null || _n$_cursorLayer === void 0 ? void 0 : _n$_cursorLayer.container) || t === ((_n$_tooltipLayer = n._tooltipLayer) === null || _n$_tooltipLayer === void 0 ? void 0 : _n$_tooltipLayer.container)) return;
				let p = this.records.get(t), m = p ? p.appliedScaleMul : 1, h = ((_t$scaleX = t.scaleX) !== null && _t$scaleX !== void 0 ? _t$scaleX : 1) / (m || 1), g = ((_t$scaleY = t.scaleY) !== null && _t$scaleY !== void 0 ? _t$scaleY : 1) / (m || 1), _ = ((_t$x = t.x) !== null && _t$x !== void 0 ? _t$x : 0) - (p ? p.appliedDx : 0), v = ((_t$y = t.y) !== null && _t$y !== void 0 ? _t$y : 0) - (p ? p.appliedDy : 0), y = l * h, b = u * g, x = r + _ * l, S = a + v * u, C = (_t$surface = t.surface) !== null && _t$surface !== void 0 ? _t$surface : f, w = (_t$button = t.button) !== null && _t$button !== void 0 ? _t$button : null;
				if (w) {
					let e = _e(t, w.target);
					if (e && e.width > 0 && e.height > 0) {
						var _t$scrollFactorX, _t$scrollFactorY, _t$trackId, _t$trackId2, _t$cursor;
						let n = (_t$scrollFactorX = t.scrollFactorX) !== null && _t$scrollFactorX !== void 0 ? _t$scrollFactorX : 1, r = (_t$scrollFactorY = t.scrollFactorY) !== null && _t$scrollFactorY !== void 0 ? _t$scrollFactorY : 1, a = n !== 0 || r !== 0, l = x + e.x * y, u = S + e.y * b, f = e.width * Math.abs(y), p = e.height * Math.abs(b), m = l, h = u, g = f, _ = p;
						if (i && typeof i.matrixForScrollFactor == `function`) {
							let e = i.matrixForScrollFactor(n, r, this._tmpCamMat);
							m = (l * e.a + e.tx) * o, h = (u * e.d + e.ty) * o, g = f * Math.abs(e.a) * o, _ = p * Math.abs(e.d) * o;
						}
						let v = typeof w.disabled == `function` ? !!w.disabled() : !!w.disabled;
						this.isSurfaceAllowed(C, a) ? s.push({
							kind: `node`,
							node: t,
							virtual: null,
							spec: w,
							id: (_t$trackId = t.trackId) !== null && _t$trackId !== void 0 ? _t$trackId : null,
							trackId: (_t$trackId2 = t.trackId) !== null && _t$trackId2 !== void 0 ? _t$trackId2 : null,
							disabled: v,
							focusRing: w.focusRing !== !1,
							cursor: v ? w.disabledCursor === void 0 ? `not-allowed` : w.disabledCursor : w.cursor === void 0 ? (_t$cursor = t.cursor) !== null && _t$cursor !== void 0 ? _t$cursor : `pointer` : w.cursor,
							bounds: {
								x: m,
								y: h,
								width: g,
								height: _
							},
							depth: d,
							order: ++c
						}) : this.syncSingleNodeState(t, w, v ? `disabled` : `normal`);
					}
				}
				if (t.type === `Container` && Array.isArray(t.list)) {
					let n = t.list;
					for (let t = 0; t < n.length; t++) e(n[t], x, S, y, b, d, C);
				}
			};
			for (let t = 0; t < r.length; t++) {
				var _n$depth, _n$surface;
				let n = r[t];
				e(n, 0, 0, 1, 1, (_n$depth = n === null || n === void 0 ? void 0 : n.depth) !== null && _n$depth !== void 0 ? _n$depth : 0, (_n$surface = n === null || n === void 0 ? void 0 : n.surface) !== null && _n$surface !== void 0 ? _n$surface : null);
			}
		}
		for (let e of this.virtualTargets.values()) {
			var _e$surface, _e$trackId, _e$depth;
			if (e.enabled && !e.enabled()) continue;
			let t = e.bounds();
			if (!t || t.width <= 0 || t.height <= 0) continue;
			let n = e.disabled ? !!e.disabled() : !1;
			this.isSurfaceAllowed((_e$surface = e.surface) !== null && _e$surface !== void 0 ? _e$surface : null, !1) ? s.push({
				kind: `virtual`,
				node: null,
				virtual: e,
				spec: null,
				id: e.id,
				trackId: (_e$trackId = e.trackId) !== null && _e$trackId !== void 0 ? _e$trackId : e.id,
				disabled: n,
				focusRing: e.focusRing !== !1,
				cursor: n ? e.disabledCursor === void 0 ? `not-allowed` : e.disabledCursor : e.cursor === void 0 ? `pointer` : e.cursor,
				bounds: t,
				depth: (_e$depth = e.depth) !== null && _e$depth !== void 0 ? _e$depth : 1e6,
				order: ++c
			}) : this.syncVirtualTargetState(e, n ? `disabled` : `normal`);
		}
		return s;
	}
	hitTestTopCandidate(e, t, n) {
		let r = null;
		for (let i = 0; i < e.length; i++) {
			let a = e[i], o = a.bounds;
			t >= o.x && t <= o.x + o.width && n >= o.y && n <= o.y + o.height && (!r || a.depth > r.depth || a.depth === r.depth && a.order >= r.order) && (r = a);
		}
		return r;
	}
	candidateKey(e) {
		return e.kind === `node` ? e.node : e.virtual.id;
	}
	resolveTriggerMode(e) {
		var _e$spec$triggerOn, _e$spec, _e$virtual$triggerOn, _e$virtual;
		return e.kind === `node` ? (_e$spec$triggerOn = (_e$spec = e.spec) === null || _e$spec === void 0 ? void 0 : _e$spec.triggerOn) !== null && _e$spec$triggerOn !== void 0 ? _e$spec$triggerOn : this.triggerOn : (_e$virtual$triggerOn = (_e$virtual = e.virtual) === null || _e$virtual === void 0 ? void 0 : _e$virtual.triggerOn) !== null && _e$virtual$triggerOn !== void 0 ? _e$virtual$triggerOn : this.triggerOn;
	}
	invokePrimaryClick(e, t, n, r, i, a) {
		var _e$spec2, _e$virtual2;
		let o = e.kind === `node` ? (_e$spec2 = e.spec) === null || _e$spec2 === void 0 ? void 0 : _e$spec2.onClick : (_e$virtual2 = e.virtual) === null || _e$virtual2 === void 0 ? void 0 : _e$virtual2.onClick;
		return typeof o == `function` && (o({
			x: t,
			y: n,
			button: r,
			shiftKey: a,
			source: i,
			bounds: e.bounds,
			target: e.node,
			id: e.trackId
		}), !0);
	}
	invokeRightClick(e, t, n, r, i, a) {
		var _e$spec3, _e$virtual3;
		let o = e.kind === `node` ? (_e$spec3 = e.spec) === null || _e$spec3 === void 0 ? void 0 : _e$spec3.onRightClick : (_e$virtual3 = e.virtual) === null || _e$virtual3 === void 0 ? void 0 : _e$virtual3.onRightClick;
		return typeof o == `function` && (o({
			x: t,
			y: n,
			button: r,
			shiftKey: a,
			source: i,
			bounds: e.bounds,
			target: e.node,
			id: e.trackId
		}), !0);
	}
	handlePointerDown(e, t, n, r, i) {
		var a;
		this.pointerX = e, this.pointerY = t, this.pointerSource = r, this.pointerButton = n, this.pointerShift = i, this.pointerInside = !0, n === 0 && (this.pointerDown = !0);
		let o = (a = this.scene) == null || (a = a.game) == null ? void 0 : a.kernel;
		r === `touch` && typeof (o === null || o === void 0 ? void 0 : o.notifyInputDevice) == `function` ? o.notifyInputDevice(`touch`) : r === `mouse` && typeof (o === null || o === void 0 ? void 0 : o.notifyInputDevice) == `function` && o.activeInputDevice === `touch` && o.notifyInputDevice(`keyboard-mouse`), this.pointerInside = !0;
		let s = this.collectCandidates(), c = this.hitTestTopCandidate(s, e, t);
		if (n === 2) {
			if (c && !c.disabled) {
				let a = this.candidateKey(c);
				if (this.resolveTriggerMode(c) === `down`) {
					this.syncWithCandidates(s);
					let a = this.invokeRightClick(c, e, t, n, r, i);
					return this._disposed || this.sync(), a;
				}
				return this.rightPressCandidateId = a, this.syncWithCandidates(s), !0;
			}
			return this.syncWithCandidates(s), !1;
		}
		return n === 0 ? (this.pointerDown = !0, c && !c.disabled ? (this.pressCandidateId = this.candidateKey(c), this.syncWithCandidates(s), this.resolveTriggerMode(c) === `down` && (this.invokePrimaryClick(c, e, t, n, r, i), this._disposed || this.sync()), !0) : (this.pressCandidateId = null, this.syncWithCandidates(s), !1)) : (this.syncWithCandidates(s), !1);
	}
	handlePointerUp(e, t, n, r, i, a) {
		this.pointerX = e, this.pointerY = t, this.pointerSource = r, this.pointerShift = i;
		let o = this.pressCandidateId, s = this.rightPressCandidateId;
		n === 2 ? this.rightPressCandidateId = null : (this.pointerDown = !1, this.pressCandidateId = null), (r === `touch` || a) && (this.pointerInside = !1);
		let c = this.collectCandidates(), l = a ? null : this.hitTestTopCandidate(c, e, t);
		this.syncWithCandidates(c);
		let u = !1;
		return n === 2 && s !== null && l && !l.disabled && this.candidateKey(l) === s ? this.resolveTriggerMode(l) !== `down` && (u = this.invokeRightClick(l, e, t, n, r, i)) : n === 0 && o !== null && l && !l.disabled && this.candidateKey(l) === o && this.resolveTriggerMode(l) !== `down` && (u = this.invokePrimaryClick(l, e, t, n, r, i)), u && !this._disposed && this.sync(), u;
	}
	step(e) {
		this._disposed || this.sync();
	}
	sync() {
		if (this._disposed) return;
		if (!this.enabled) {
			for (let e of Array.from(this.activeNodes)) e.active && e.button && this.syncSingleNodeState(e, e.button, `normal`);
			this._hoveredTrackId = null, this._pressedTrackId = null, this._hoveredBounds = null, this._hoveredFocusRing = !1, this._hoveredCursor = null;
			return;
		}
		let e = this.resolveActiveDevice(), t = this.resolveGamepadPlugin();
		e === `gamepad` && t && t.cursor.visible ? (this.pointerX = t.cursor.x, this.pointerY = t.cursor.y, this.pointerInside = !0, this.pointerSource = `gamepad`) : e === `touch` && !this.pointerDown && (this.pointerInside = !1);
		let n = this.collectCandidates();
		this.syncWithCandidates(n);
	}
	syncWithCandidates(e) {
		var _this$scene4;
		let t = this.resolveActiveDevice(), n = this.resolveGamepadPlugin(), r = this.gamepadSouthVisualPress && t === `gamepad` && !!((n === null || n === void 0 ? void 0 : n.cursor.visible) && n.isDown(`PAD_A`)), i = t === `gamepad` && !!((n === null || n === void 0 ? void 0 : n.cursor.visible) && n.cursor.isDown), a = this.pointerInside ? this.hitTestTopCandidate(e, this.pointerX, this.pointerY) : null, o = null, s = null, c = null, l = !1, u = null, d = new Set();
		for (let n = 0; n < e.length; n++) {
			let f = e[n], p = this.candidateKey(f), m = a === f, h = `normal`;
			f.disabled ? (h = `disabled`, m && t !== `touch` && (u = f.cursor)) : this.pointerDown && this.pressCandidateId !== null ? this.pressCandidateId === p && m && (h = `pressed`, s = f.trackId, t !== `touch` && (o = f.trackId, c = f.bounds, l = f.focusRing, u = f.cursor)) : m && (r || i ? (h = `pressed`, s = f.trackId) : t !== `touch` && this.pointerSource !== `touch` && (h = `hover`), t !== `touch` && this.pointerSource !== `touch` && (o = f.trackId, c = f.bounds, l = f.focusRing, u = f.cursor)), f.kind === `node` && f.node ? (d.add(f.node), this.activeNodes.add(f.node), this.syncSingleNodeState(f.node, f.spec, h)) : f.kind === `virtual` && f.virtual && this.syncVirtualTargetState(f.virtual, h);
		}
		for (let e of Array.from(this.activeNodes)) if (!e.active || !e.button) {
			let t = this.records.get(e);
			t && e.active && this.applyVisualState(e, null, t, `normal`, !0), e.interactionState = null, this.activeNodes.delete(e);
		} else if (!d.has(e)) {
			let t = e.button, n = typeof t.disabled == `function` ? !!t.disabled() : !!t.disabled;
			this.syncSingleNodeState(e, t, n ? `disabled` : `normal`);
		}
		this._hoveredTrackId = o, this._pressedTrackId = s, this._hoveredBounds = c, this._hoveredFocusRing = l, this._hoveredCursor = u;
		let f = (_this$scene4 = this.scene) === null || _this$scene4 === void 0 ? void 0 : _this$scene4._cursorLayer;
		if (f && typeof f.sync == `function` && !f._inInteractionSync) {
			f._inInteractionSync = !0;
			try {
				f.sync();
			} finally {
				f._inInteractionSync = !1;
			}
		}
	}
	syncVirtualTargetState(e, t) {
		var _this$virtualStates$g2;
		let n = (_this$virtualStates$g2 = this.virtualStates.get(e.id)) !== null && _this$virtualStates$g2 !== void 0 ? _this$virtualStates$g2 : `normal`;
		if (n !== t) {
			var r;
			this.virtualStates.set(e.id, t), (r = e.onStateChange) == null || r.call(e, t, n);
		}
	}
	syncSingleNodeState(e, t, n) {
		let r = this.records.get(e);
		r || (r = {
			state: `normal`,
			appliedDx: 0,
			appliedDy: 0,
			appliedScaleMul: 1,
			appliedAlphaMul: 1,
			baseBg: null,
			baseTextColors: new Map(),
			companionDeltas: new Map()
		}, this.records.set(e, r));
		let i = r.state, a = e.interactionState === null;
		if (i === n && !a) return;
		let o = ge(e, t.target);
		if (!r.baseBg || r.baseBg.target !== o || i === `normal`) {
			r.baseBg = ve(o), r.baseTextColors.clear();
			let n = ye(e, t.companions);
			for (let e = 0; e < n.length; e++) {
				var s;
				let t = n[e];
				typeof (t == null || (s = t.style) == null ? void 0 : s.color) == `string` && r.baseTextColors.set(t, t.style.color);
			}
		}
		if (this.applyVisualState(e, t, r, n, !1), r.state = n, e.interactionState = n, i !== n) {
			var c;
			(c = t.onStateChange) == null || c.call(t, n, i, e);
		}
	}
	resolveEffectiveStyle(e, t, n) {
		var _t$fillColor, _t$fillAlpha, _t$borderColor, _t$borderAlpha, _t$borderWidth, _t$topGlintColor, _t$topGlintAlpha, _t$topGlintHeight, _t$tint, _p$fillColor, _p$fillAlpha, _p$borderColor, _p$borderAlpha, _p$borderWidth, _p$topGlintColor, _p$topGlintAlpha, _p$topGlintHeight, _p$tint, _p$alpha, _p$scale, _p$offsetX, _p$offsetY, _p$textColor, _p$fillColor2, _p$fillAlpha2, _p$borderColor2, _p$borderAlpha2, _p$borderWidth2, _p$topGlintColor2, _p$topGlintAlpha2, _p$topGlintHeight2, _p$tint2, _p$alpha2, _p$scale2, _p$offsetX2, _p$offsetY2, _p$textColor2, _p$fillColor3, _p$fillAlpha3, _p$borderColor3, _p$borderAlpha3, _p$borderWidth3, _p$topGlintColor3, _p$topGlintAlpha3, _p$topGlintHeight3, _p$tint3, _p$alpha3, _p$scale3, _p$offsetX3, _p$offsetY3, _p$textColor3;
		let r = (_t$fillColor = t === null || t === void 0 ? void 0 : t.fillColor) !== null && _t$fillColor !== void 0 ? _t$fillColor : 0xffffff, i = (_t$fillAlpha = t === null || t === void 0 ? void 0 : t.fillAlpha) !== null && _t$fillAlpha !== void 0 ? _t$fillAlpha : 1, a = (_t$borderColor = t === null || t === void 0 ? void 0 : t.borderColor) !== null && _t$borderColor !== void 0 ? _t$borderColor : 0, o = (_t$borderAlpha = t === null || t === void 0 ? void 0 : t.borderAlpha) !== null && _t$borderAlpha !== void 0 ? _t$borderAlpha : 1, s = (_t$borderWidth = t === null || t === void 0 ? void 0 : t.borderWidth) !== null && _t$borderWidth !== void 0 ? _t$borderWidth : 0, c = (_t$topGlintColor = t === null || t === void 0 ? void 0 : t.topGlintColor) !== null && _t$topGlintColor !== void 0 ? _t$topGlintColor : 0xffffff, l = (_t$topGlintAlpha = t === null || t === void 0 ? void 0 : t.topGlintAlpha) !== null && _t$topGlintAlpha !== void 0 ? _t$topGlintAlpha : 0, u = (_t$topGlintHeight = t === null || t === void 0 ? void 0 : t.topGlintHeight) !== null && _t$topGlintHeight !== void 0 ? _t$topGlintHeight : 0, d = (_t$tint = t === null || t === void 0 ? void 0 : t.tint) !== null && _t$tint !== void 0 ? _t$tint : 0xffffff;
		if (!e || n === `normal`) return {
			fillColor: r,
			fillAlpha: i,
			borderColor: a,
			borderAlpha: o,
			borderWidth: s,
			topGlintColor: c,
			topGlintAlpha: l,
			topGlintHeight: u,
			tint: d,
			alpha: 1,
			scale: 1,
			offsetX: 0,
			offsetY: 0,
			textColor: null
		};
		let f = e.autoStyle !== !1, p = n === `hover` ? e.hover : n === `pressed` ? e.pressed : e.disabledStyle;
		return n === `hover` ? {
			fillColor: (_p$fillColor = p === null || p === void 0 ? void 0 : p.fillColor) !== null && _p$fillColor !== void 0 ? _p$fillColor : f ? me(r, 0xffffff, .16) : r,
			fillAlpha: (_p$fillAlpha = p === null || p === void 0 ? void 0 : p.fillAlpha) !== null && _p$fillAlpha !== void 0 ? _p$fillAlpha : i,
			borderColor: (_p$borderColor = p === null || p === void 0 ? void 0 : p.borderColor) !== null && _p$borderColor !== void 0 ? _p$borderColor : a,
			borderAlpha: (_p$borderAlpha = p === null || p === void 0 ? void 0 : p.borderAlpha) !== null && _p$borderAlpha !== void 0 ? _p$borderAlpha : o,
			borderWidth: (_p$borderWidth = p === null || p === void 0 ? void 0 : p.borderWidth) !== null && _p$borderWidth !== void 0 ? _p$borderWidth : s,
			topGlintColor: (_p$topGlintColor = p === null || p === void 0 ? void 0 : p.topGlintColor) !== null && _p$topGlintColor !== void 0 ? _p$topGlintColor : c,
			topGlintAlpha: (_p$topGlintAlpha = p === null || p === void 0 ? void 0 : p.topGlintAlpha) !== null && _p$topGlintAlpha !== void 0 ? _p$topGlintAlpha : f && u > 0 ? Math.min(1, l + .18) : l,
			topGlintHeight: (_p$topGlintHeight = p === null || p === void 0 ? void 0 : p.topGlintHeight) !== null && _p$topGlintHeight !== void 0 ? _p$topGlintHeight : u,
			tint: (_p$tint = p === null || p === void 0 ? void 0 : p.tint) !== null && _p$tint !== void 0 ? _p$tint : f && !(t === null || t === void 0 ? void 0 : t.hasFill) ? me(d, 0xffffff, .14) : d,
			alpha: (_p$alpha = p === null || p === void 0 ? void 0 : p.alpha) !== null && _p$alpha !== void 0 ? _p$alpha : 1,
			scale: (_p$scale = p === null || p === void 0 ? void 0 : p.scale) !== null && _p$scale !== void 0 ? _p$scale : 1,
			offsetX: (_p$offsetX = p === null || p === void 0 ? void 0 : p.offsetX) !== null && _p$offsetX !== void 0 ? _p$offsetX : 0,
			offsetY: (_p$offsetY = p === null || p === void 0 ? void 0 : p.offsetY) !== null && _p$offsetY !== void 0 ? _p$offsetY : 0,
			textColor: (_p$textColor = p === null || p === void 0 ? void 0 : p.textColor) !== null && _p$textColor !== void 0 ? _p$textColor : null
		} : n === `pressed` ? {
			fillColor: (_p$fillColor2 = p === null || p === void 0 ? void 0 : p.fillColor) !== null && _p$fillColor2 !== void 0 ? _p$fillColor2 : f ? me(r, 0, .14) : r,
			fillAlpha: (_p$fillAlpha2 = p === null || p === void 0 ? void 0 : p.fillAlpha) !== null && _p$fillAlpha2 !== void 0 ? _p$fillAlpha2 : i,
			borderColor: (_p$borderColor2 = p === null || p === void 0 ? void 0 : p.borderColor) !== null && _p$borderColor2 !== void 0 ? _p$borderColor2 : a,
			borderAlpha: (_p$borderAlpha2 = p === null || p === void 0 ? void 0 : p.borderAlpha) !== null && _p$borderAlpha2 !== void 0 ? _p$borderAlpha2 : o,
			borderWidth: (_p$borderWidth2 = p === null || p === void 0 ? void 0 : p.borderWidth) !== null && _p$borderWidth2 !== void 0 ? _p$borderWidth2 : s,
			topGlintColor: (_p$topGlintColor2 = p === null || p === void 0 ? void 0 : p.topGlintColor) !== null && _p$topGlintColor2 !== void 0 ? _p$topGlintColor2 : c,
			topGlintAlpha: (_p$topGlintAlpha2 = p === null || p === void 0 ? void 0 : p.topGlintAlpha) !== null && _p$topGlintAlpha2 !== void 0 ? _p$topGlintAlpha2 : f ? l * .4 : l,
			topGlintHeight: (_p$topGlintHeight2 = p === null || p === void 0 ? void 0 : p.topGlintHeight) !== null && _p$topGlintHeight2 !== void 0 ? _p$topGlintHeight2 : u,
			tint: (_p$tint2 = p === null || p === void 0 ? void 0 : p.tint) !== null && _p$tint2 !== void 0 ? _p$tint2 : f && !(t === null || t === void 0 ? void 0 : t.hasFill) ? me(d, 0, .15) : d,
			alpha: (_p$alpha2 = p === null || p === void 0 ? void 0 : p.alpha) !== null && _p$alpha2 !== void 0 ? _p$alpha2 : 1,
			scale: (_p$scale2 = p === null || p === void 0 ? void 0 : p.scale) !== null && _p$scale2 !== void 0 ? _p$scale2 : 1,
			offsetX: (_p$offsetX2 = p === null || p === void 0 ? void 0 : p.offsetX) !== null && _p$offsetX2 !== void 0 ? _p$offsetX2 : 0,
			offsetY: (_p$offsetY2 = p === null || p === void 0 ? void 0 : p.offsetY) !== null && _p$offsetY2 !== void 0 ? _p$offsetY2 : f ? 1.5 : 0,
			textColor: (_p$textColor2 = p === null || p === void 0 ? void 0 : p.textColor) !== null && _p$textColor2 !== void 0 ? _p$textColor2 : null
		} : {
			fillColor: (_p$fillColor3 = p === null || p === void 0 ? void 0 : p.fillColor) !== null && _p$fillColor3 !== void 0 ? _p$fillColor3 : r,
			fillAlpha: (_p$fillAlpha3 = p === null || p === void 0 ? void 0 : p.fillAlpha) !== null && _p$fillAlpha3 !== void 0 ? _p$fillAlpha3 : i,
			borderColor: (_p$borderColor3 = p === null || p === void 0 ? void 0 : p.borderColor) !== null && _p$borderColor3 !== void 0 ? _p$borderColor3 : a,
			borderAlpha: (_p$borderAlpha3 = p === null || p === void 0 ? void 0 : p.borderAlpha) !== null && _p$borderAlpha3 !== void 0 ? _p$borderAlpha3 : o,
			borderWidth: (_p$borderWidth3 = p === null || p === void 0 ? void 0 : p.borderWidth) !== null && _p$borderWidth3 !== void 0 ? _p$borderWidth3 : s,
			topGlintColor: (_p$topGlintColor3 = p === null || p === void 0 ? void 0 : p.topGlintColor) !== null && _p$topGlintColor3 !== void 0 ? _p$topGlintColor3 : c,
			topGlintAlpha: (_p$topGlintAlpha3 = p === null || p === void 0 ? void 0 : p.topGlintAlpha) !== null && _p$topGlintAlpha3 !== void 0 ? _p$topGlintAlpha3 : f ? l * .35 : l,
			topGlintHeight: (_p$topGlintHeight3 = p === null || p === void 0 ? void 0 : p.topGlintHeight) !== null && _p$topGlintHeight3 !== void 0 ? _p$topGlintHeight3 : u,
			tint: (_p$tint3 = p === null || p === void 0 ? void 0 : p.tint) !== null && _p$tint3 !== void 0 ? _p$tint3 : d,
			alpha: (_p$alpha3 = p === null || p === void 0 ? void 0 : p.alpha) !== null && _p$alpha3 !== void 0 ? _p$alpha3 : f ? .58 : 1,
			scale: (_p$scale3 = p === null || p === void 0 ? void 0 : p.scale) !== null && _p$scale3 !== void 0 ? _p$scale3 : 1,
			offsetX: (_p$offsetX3 = p === null || p === void 0 ? void 0 : p.offsetX) !== null && _p$offsetX3 !== void 0 ? _p$offsetX3 : 0,
			offsetY: (_p$offsetY3 = p === null || p === void 0 ? void 0 : p.offsetY) !== null && _p$offsetY3 !== void 0 ? _p$offsetY3 : 0,
			textColor: (_p$textColor3 = p === null || p === void 0 ? void 0 : p.textColor) !== null && _p$textColor3 !== void 0 ? _p$textColor3 : null
		};
	}
	applyVisualState(e, t, n, r, i) {
		var _e$x2, _e$y2, _o$textColor;
		let a = n.baseBg, o = this.resolveEffectiveStyle(i ? null : t, a, r);
		if (a && a.target && a.target.active !== !1) {
			let e = a.target;
			a.hasFill && (e.fillColor = o.fillColor, e.fillAlpha = o.fillAlpha), a.hasBorder && (e.borderColor = o.borderColor, e.borderAlpha = o.borderAlpha, e.borderWidth = o.borderWidth), a.hasTopGlint && (e.topGlintColor = o.topGlintColor, e.topGlintAlpha = o.topGlintAlpha, e.topGlintHeight = o.topGlintHeight), a.hasTint && typeof e.setTint == `function` && !a.hasFill && e.setTint(o.tint);
		}
		let s = o.offsetX, c = o.offsetY;
		s !== n.appliedDx && (e.x = ((_e$x2 = e.x) !== null && _e$x2 !== void 0 ? _e$x2 : 0) + (s - n.appliedDx), n.appliedDx = s), c !== n.appliedDy && (e.y = ((_e$y2 = e.y) !== null && _e$y2 !== void 0 ? _e$y2 : 0) + (c - n.appliedDy), n.appliedDy = c);
		let l = o.scale > 0 ? o.scale : 1;
		if (l !== n.appliedScaleMul) {
			var _e$scaleX, _e$scaleY;
			let t = l / (n.appliedScaleMul || 1);
			e.scaleX = ((_e$scaleX = e.scaleX) !== null && _e$scaleX !== void 0 ? _e$scaleX : 1) * t, e.scaleY = ((_e$scaleY = e.scaleY) !== null && _e$scaleY !== void 0 ? _e$scaleY : 1) * t, n.appliedScaleMul = l;
		}
		let u = o.alpha >= 0 ? o.alpha : 1;
		if (u !== n.appliedAlphaMul) {
			var _e$alpha;
			let t = n.appliedAlphaMul > 0 ? u / n.appliedAlphaMul : u;
			e.alpha = ((_e$alpha = e.alpha) !== null && _e$alpha !== void 0 ? _e$alpha : 1) * t, n.appliedAlphaMul = u;
		}
		let d = t === null || t === void 0 ? void 0 : t.companions;
		if (d && d.length > 0) for (let e = 0; e < d.length; e++) {
			var _t$x2, _t$y2;
			let t = d[e];
			if (!t || t.active === !1) continue;
			let r = n.companionDeltas.get(t);
			if (r || (r = {
				dx: 0,
				dy: 0,
				alphaMul: 1
			}, n.companionDeltas.set(t, r)), s !== r.dx && (t.x = ((_t$x2 = t.x) !== null && _t$x2 !== void 0 ? _t$x2 : 0) + (s - r.dx), r.dx = s), c !== r.dy && (t.y = ((_t$y2 = t.y) !== null && _t$y2 !== void 0 ? _t$y2 : 0) + (c - r.dy), r.dy = c), u !== r.alphaMul) {
				var _t$alpha;
				let e = r.alphaMul > 0 ? u / r.alphaMul : u;
				t.alpha = ((_t$alpha = t.alpha) !== null && _t$alpha !== void 0 ? _t$alpha : 1) * e, r.alphaMul = u;
			}
		}
		else if (n.companionDeltas.size > 0) {
			var _e$x3, _e$y3, _e$alpha2;
			for (let [e, t] of n.companionDeltas) e && e.active !== !1 && (e.x = ((_e$x3 = e.x) !== null && _e$x3 !== void 0 ? _e$x3 : 0) - t.dx, e.y = ((_e$y3 = e.y) !== null && _e$y3 !== void 0 ? _e$y3 : 0) - t.dy, t.alphaMul > 0 && (e.alpha = ((_e$alpha2 = e.alpha) !== null && _e$alpha2 !== void 0 ? _e$alpha2 : 1) / t.alphaMul));
			n.companionDeltas.clear();
		}
		if (n.baseTextColors.size > 0) for (let [e, t] of n.baseTextColors) e && e.active !== !1 && typeof e.setColor == `function` && e.setColor((_o$textColor = o.textColor) !== null && _o$textColor !== void 0 ? _o$textColor : t);
	}
	destroy() {
		if (!this._disposed) {
			this._disposed = !0;
			for (let e = 0; e < this.teardowns.length; e++) try {
				this.teardowns[e]();
			} catch {}
			this.teardowns.length = 0, this.virtualTargets.clear(), this.virtualStates.clear(), this.activeNodes.clear(), this.scene._interactionLayer === this && (this.scene._interactionLayer = null);
		}
	}
};
function xe(e, t) {
	let n = e._interactionLayer;
	return n ? (t && n.configure(t), n) : new be(e, t);
}
var Se = /^[\w:.\-/>]+$/, Ce = 64;
function we(e, t = Ce) {
	if (typeof e != `string`) return null;
	let n = e.trim();
	if (!n) return null;
	let r = n.replace(/[^\w:.\-/>]/g, ``).slice(0, t);
	return r && Se.test(r) ? r : null;
}
var Te = {
	PADA: `PAD_A`,
	GAMEPADA: `PAD_A`,
	PADSOUTH: `PAD_A`,
	GAMEPADSOUTH: `PAD_A`,
	PADB: `PAD_B`,
	GAMEPADB: `PAD_B`,
	PADEAST: `PAD_B`,
	GAMEPADEAST: `PAD_B`,
	PADX: `PAD_X`,
	GAMEPADX: `PAD_X`,
	PADWEST: `PAD_X`,
	GAMEPADWEST: `PAD_X`,
	PADY: `PAD_Y`,
	GAMEPADY: `PAD_Y`,
	PADNORTH: `PAD_Y`,
	GAMEPADNORTH: `PAD_Y`,
	PADLB: `PAD_LB`,
	PADL1: `PAD_LB`,
	GAMEPADLB: `PAD_LB`,
	GAMEPADL1: `PAD_LB`,
	PADLEFTSHOULDER: `PAD_LB`,
	PADRB: `PAD_RB`,
	PADR1: `PAD_RB`,
	GAMEPADRB: `PAD_RB`,
	GAMEPADR1: `PAD_RB`,
	PADRIGHTSHOULDER: `PAD_RB`,
	PADLT: `PAD_LT`,
	PADL2: `PAD_LT`,
	GAMEPADLT: `PAD_LT`,
	GAMEPADL2: `PAD_LT`,
	PADLEFTTRIGGER: `PAD_LT`,
	PADRT: `PAD_RT`,
	PADR2: `PAD_RT`,
	GAMEPADRT: `PAD_RT`,
	GAMEPADR2: `PAD_RT`,
	PADRIGHTTRIGGER: `PAD_RT`,
	PADBACK: `PAD_BACK`,
	PADSELECT: `PAD_BACK`,
	GAMEPADBACK: `PAD_BACK`,
	GAMEPADSELECT: `PAD_BACK`,
	PADSTART: `PAD_START`,
	PADMENU: `PAD_START`,
	GAMEPADSTART: `PAD_START`,
	GAMEPADMENU: `PAD_START`,
	PADLS: `PAD_LS`,
	PADL3: `PAD_LS`,
	GAMEPADLS: `PAD_LS`,
	GAMEPADL3: `PAD_LS`,
	PADR3: `PAD_RS`,
	PADRS: `PAD_RS`,
	GAMEPADRS: `PAD_RS`,
	GAMEPADR3: `PAD_RS`,
	PADUP: `PAD_UP`,
	PADDPADUP: `PAD_UP`,
	GAMEPADUP: `PAD_UP`,
	GAMEPADDPADUP: `PAD_UP`,
	PADDOWN: `PAD_DOWN`,
	PADDPADDOWN: `PAD_DOWN`,
	GAMEPADDOWN: `PAD_DOWN`,
	GAMEPADDPADDOWN: `PAD_DOWN`,
	PADLEFT: `PAD_LEFT`,
	PADDPADLEFT: `PAD_LEFT`,
	GAMEPADLEFT: `PAD_LEFT`,
	GAMEPADDPADLEFT: `PAD_LEFT`,
	PADRIGHT: `PAD_RIGHT`,
	PADDPADRIGHT: `PAD_RIGHT`,
	GAMEPADRIGHT: `PAD_RIGHT`,
	GAMEPADDPADRIGHT: `PAD_RIGHT`,
	PADGUIDE: `PAD_GUIDE`,
	PADHOME: `PAD_GUIDE`,
	GAMEPADGUIDE: `PAD_GUIDE`,
	GAMEPADHOME: `PAD_GUIDE`,
	PADLEFTSTICKUP: `PAD_LS_UP`,
	PADLSUP: `PAD_LS_UP`,
	GAMEPADLEFTSTICKUP: `PAD_LS_UP`,
	PADLEFTSTICKDOWN: `PAD_LS_DOWN`,
	PADLSDOWN: `PAD_LS_DOWN`,
	GAMEPADLEFTSTICKDOWN: `PAD_LS_DOWN`,
	PADLEFTSTICKLEFT: `PAD_LS_LEFT`,
	PADLSLEFT: `PAD_LS_LEFT`,
	GAMEPADLEFTSTICKLEFT: `PAD_LS_LEFT`,
	PADLEFTSTICKRIGHT: `PAD_LS_RIGHT`,
	PADLSRIGHT: `PAD_LS_RIGHT`,
	GAMEPADLEFTSTICKRIGHT: `PAD_LS_RIGHT`,
	PADRIGHTSTICKUP: `PAD_RS_UP`,
	PADRSUP: `PAD_RS_UP`,
	GAMEPADRIGHTSTICKUP: `PAD_RS_UP`,
	PADRIGHTSTICKDOWN: `PAD_RS_DOWN`,
	PADRSDOWN: `PAD_RS_DOWN`,
	GAMEPADRIGHTSTICKDOWN: `PAD_RS_DOWN`,
	PADRIGHTSTICKLEFT: `PAD_RS_LEFT`,
	PADRSLEFT: `PAD_RS_LEFT`,
	GAMEPADRIGHTSTICKLEFT: `PAD_RS_LEFT`,
	PADRIGHTSTICKRIGHT: `PAD_RS_RIGHT`,
	PADRSRIGHT: `PAD_RS_RIGHT`,
	GAMEPADRIGHTSTICKRIGHT: `PAD_RS_RIGHT`
};
function Ee(e) {
	var _Te$e$trim$toUpperCas;
	return e ? (_Te$e$trim$toUpperCas = Te[e.trim().toUpperCase().replace(/[\s:_-]+/g, ``)]) !== null && _Te$e$trim$toUpperCas !== void 0 ? _Te$e$trim$toUpperCas : null : null;
}
function De(e) {
	if (!e) return `xbox`;
	let t = e.toLowerCase();
	return t.includes(`28de`) || t.includes(`steam deck`) || t.includes(`steam controller`) || t.includes(`neptune`) ? `steam-deck` : t.includes(`054c`) || t.includes(`dualsense`) || t.includes(`dualshock`) || t.includes(`playstation`) || t.includes(`ps5`) || t.includes(`ps4`) ? `playstation` : t.includes(`057e`) || t.includes(`nintendo`) || t.includes(`joy-con`) || t.includes(`pro controller`) || t.includes(`switch`) ? `nintendo` : t.includes(`045e`) || t.includes(`xbox`) || t.includes(`xinput`) ? `xbox` : `generic`;
}
function Oe(e, t = `xbox`, n = `label`) {
	if (t === `playstation`) switch (e) {
		case `PAD_A`: return n === `symbol` ? `✕` : `Cross`;
		case `PAD_B`: return n === `symbol` ? `○` : `Circle`;
		case `PAD_X`: return n === `symbol` ? `□` : `Square`;
		case `PAD_Y`: return n === `symbol` ? `△` : `Triangle`;
		case `PAD_LB`: return `L1`;
		case `PAD_RB`: return `R1`;
		case `PAD_LT`: return `L2`;
		case `PAD_RT`: return `R2`;
		case `PAD_BACK`: return `Create`;
		case `PAD_START`: return `Options`;
		case `PAD_LS`: return `L3`;
		case `PAD_RS`: return `R3`;
		case `PAD_GUIDE`: return `PS`;
	}
	else if (t === `nintendo`) switch (e) {
		case `PAD_A`: return `B`;
		case `PAD_B`: return `A`;
		case `PAD_X`: return `Y`;
		case `PAD_Y`: return `X`;
		case `PAD_LB`: return `L`;
		case `PAD_RB`: return `R`;
		case `PAD_LT`: return `ZL`;
		case `PAD_RT`: return `ZR`;
		case `PAD_BACK`: return `-`;
		case `PAD_START`: return `+`;
		case `PAD_LS`: return `LS`;
		case `PAD_RS`: return `RS`;
		case `PAD_GUIDE`: return `Home`;
	}
	switch (e) {
		case `PAD_A`: return `A`;
		case `PAD_B`: return `B`;
		case `PAD_X`: return `X`;
		case `PAD_Y`: return `Y`;
		case `PAD_LB`: return `LB`;
		case `PAD_RB`: return `RB`;
		case `PAD_LT`: return `LT`;
		case `PAD_RT`: return `RT`;
		case `PAD_BACK`: return t === `steam-deck` ? `View` : `Back`;
		case `PAD_START`: return t === `steam-deck` ? `Menu` : `Start`;
		case `PAD_LS`: return `LS`;
		case `PAD_RS`: return `RS`;
		case `PAD_UP`: return n === `symbol` ? `↑` : `D-Up`;
		case `PAD_DOWN`: return n === `symbol` ? `↓` : `D-Down`;
		case `PAD_LEFT`: return n === `symbol` ? `←` : `D-Left`;
		case `PAD_RIGHT`: return n === `symbol` ? `→` : `D-Right`;
		case `PAD_GUIDE`: return t === `steam-deck` ? `STEAM` : `Guide`;
		case `PAD_LS_UP`:
		case `PAD_LS_DOWN`:
		case `PAD_LS_LEFT`:
		case `PAD_LS_RIGHT`: return `L-Stick`;
		case `PAD_RS_UP`:
		case `PAD_RS_DOWN`:
		case `PAD_RS_LEFT`:
		case `PAD_RS_RIGHT`: return `R-Stick`;
	}
}
function ke(e) {
	let t = e.trim();
	if (!t) return ``;
	let n = t.toUpperCase();
	return n === ` ` || n === `SPACE` ? `Space` : n === `ESCAPE` || n === `ESC` ? `Esc` : n === `ENTER` || n === `RETURN` ? `Enter` : n === `TAB` ? `Tab` : n === `SHIFTLEFT` || n === `SHIFTRIGHT` || n === `SHIFT` ? `Shift` : n === `CONTROLLEFT` || n === `CONTROLRIGHT` || n === `CTRL` ? `Ctrl` : n === `ALTLEFT` || n === `ALTRIGHT` || n === `ALT` ? `Alt` : n === `ARROWUP` ? `↑` : n === `ARROWDOWN` ? `↓` : n === `ARROWLEFT` ? `←` : n === `ARROWRIGHT` ? `→` : n.startsWith(`KEY`) && n.length === 4 ? n.slice(3) : n.startsWith(`DIGIT`) && n.length === 6 ? n.slice(5) : t;
}
var Ae = class {
	constructor(e) {
		i(this, `bindings`, new Map()), i(this, `game`, void 0), i(this, `gamepadSource`, null), this.game = e;
	}
	_setGamepadSource(e) {
		this.gamepadSource = e;
	}
	bind(e, t) {
		return this.bindings.set(e, [...t]), this;
	}
	unbind(e) {
		return this.bindings.delete(e), this;
	}
	codesFor(e) {
		var _this$bindings$get;
		return (_this$bindings$get = this.bindings.get(e)) !== null && _this$bindings$get !== void 0 ? _this$bindings$get : [];
	}
	tokenDown(e) {
		var t;
		let n = Ee(e);
		return n ? this.gamepadSource ? this.gamepadSource.isDown(n) : !1 : !!((t = this.game.input) != null && (t = t.keyboard) != null && t.isDown(e));
	}
	tokenValue(e) {
		var t;
		let n = Ee(e);
		return n ? this.gamepadSource ? Math.max(0, Math.min(1, this.gamepadSource.value(n))) : 0 : (t = this.game.input) != null && (t = t.keyboard) != null && t.isDown(e) ? 1 : 0;
	}
	isDown(e) {
		let t = this.bindings.get(e);
		if (!t) return !1;
		for (let e = 0; e < t.length; e++) if (this.tokenDown(t[e])) return !0;
		return !1;
	}
	justPressed(e) {
		var _this$game$input;
		let t = this.bindings.get(e);
		if (!t) return !1;
		let n = (_this$game$input = this.game.input) === null || _this$game$input === void 0 ? void 0 : _this$game$input.keyboard, r = this.gamepadSource;
		for (let e = 0; e < t.length; e++) {
			let i = t[e], a = Ee(i);
			if (a) {
				if (r === null || r === void 0 ? void 0 : r.justPressed(a)) return !0;
			} else if (n === null || n === void 0 ? void 0 : n.justPressed(i)) return !0;
		}
		return !1;
	}
	justReleased(e) {
		var _this$game$input2;
		let t = this.bindings.get(e);
		if (!t) return !1;
		let n = (_this$game$input2 = this.game.input) === null || _this$game$input2 === void 0 ? void 0 : _this$game$input2.keyboard, r = this.gamepadSource;
		for (let e = 0; e < t.length; e++) {
			let i = t[e], a = Ee(i);
			if (a) {
				if (r === null || r === void 0 ? void 0 : r.justReleased(a)) return !0;
			} else if (n === null || n === void 0 ? void 0 : n.justReleased(i)) return !0;
		}
		return !1;
	}
	value(e) {
		let t = this.bindings.get(e);
		if (!t) return this.tokenValue(e);
		let n = 0;
		for (let e = 0; e < t.length; e++) {
			let r = this.tokenValue(t[e]);
			if (r > n && (n = r), n >= 1) return 1;
		}
		return n;
	}
	axis(e, t) {
		let n = this.value(e), r = this.value(t);
		return Math.max(-1, Math.min(1, r - n));
	}
	vector(e, t, n, r) {
		let i = this.axis(e, t), a = this.axis(n, r), o = Math.hypot(i, a);
		return o > 1 ? {
			x: i / o,
			y: a / o
		} : {
			x: i,
			y: a
		};
	}
	promptFor(e, t = {}) {
		var _ref20, _t$device, _ref21, _t$profile, _t$style;
		let n = this.bindings.get(e);
		if (!n || n.length === 0) return ``;
		let r = this.game.kernel, i = (_ref20 = (_t$device = t.device) !== null && _t$device !== void 0 ? _t$device : r === null || r === void 0 ? void 0 : r.activeInputDevice) !== null && _ref20 !== void 0 ? _ref20 : `keyboard-mouse`, a = (_ref21 = (_t$profile = t.profile) !== null && _t$profile !== void 0 ? _t$profile : r === null || r === void 0 ? void 0 : r.gamepadProfile) !== null && _ref21 !== void 0 ? _ref21 : `xbox`, o = (_t$style = t.style) !== null && _t$style !== void 0 ? _t$style : `label`;
		if (i === `gamepad`) for (let e = 0; e < n.length; e++) {
			let t = Ee(n[e]);
			if (t) return Oe(t, a, o);
		}
		for (let e = 0; e < n.length; e++) if (!Ee(n[e])) return ke(n[e]);
		let s = Ee(n[0]);
		return s ? Oe(s, a, o) : ke(n[0]);
	}
}, je = class {
	constructor(e) {
		i(this, `game`, void 0), i(this, `actions`, void 0), i(this, `plugins`, new Map()), i(this, `pluginOrder`, []), i(this, `providers`, new Map()), i(this, `providerOrder`, []), i(this, `inputListeners`, []), i(this, `deviceListeners`, []), i(this, `domTeardowns`, []), i(this, `inputGuard`, null), i(this, `boundCatalog`, null), i(this, `_gamepadSource`, null), i(this, `_deviceState`, {
			device: `keyboard-mouse`,
			gamepadProfile: `xbox`,
			gamepadId: null,
			changedAtMs: 0
		}), i(this, `_mouseSwitchThresholdPx`, 6), i(this, `_mouseAnchorX`, null), i(this, `_mouseAnchorY`, null), i(this, `disposed`, !1), this.game = e, this.actions = new Ae(e), this._attachDomDeviceTracker();
	}
	get activeInputDevice() {
		return this._deviceState.device;
	}
	get gamepadProfile() {
		return this._deviceState.gamepadProfile;
	}
	get inputDeviceState() {
		return this._deviceState;
	}
	get mouseSwitchThresholdPx() {
		return this._mouseSwitchThresholdPx;
	}
	setMouseSwitchThreshold(e) {
		return this._mouseSwitchThresholdPx = Math.max(0, Number.isFinite(e) ? e : 6), this;
	}
	setGamepadSource(e) {
		return this._gamepadSource = e, this.actions._setGamepadSource(e), this;
	}
	get gamepadSource() {
		return this._gamepadSource;
	}
	onInputDeviceChange(e) {
		return this.deviceListeners.push(e), () => {
			let t = this.deviceListeners.indexOf(e);
			t >= 0 && this.deviceListeners.splice(t, 1);
		};
	}
	notifyInputDevice(e, t) {
		var _t$gamepadProfile, _ref22;
		var n;
		if (this.disposed) return !1;
		let r = this._deviceState, i = (t === null || t === void 0 ? void 0 : t.gamepadId) === void 0 ? r.gamepadId : t.gamepadId, a = (_t$gamepadProfile = t === null || t === void 0 ? void 0 : t.gamepadProfile) !== null && _t$gamepadProfile !== void 0 ? _t$gamepadProfile : (t === null || t === void 0 ? void 0 : t.gamepadId) ? De(t.gamepadId) : r.gamepadProfile;
		if (e !== `keyboard-mouse` && (this._mouseAnchorX = null, this._mouseAnchorY = null), r.device === e && r.gamepadProfile === a && r.gamepadId === i) return !1;
		let o = r.device !== e || r.gamepadProfile !== a, s = {
			device: e,
			gamepadProfile: a,
			gamepadId: i,
			changedAtMs: (_ref22 = (n = this.game) == null || (n = n.clock) == null ? void 0 : n.simTimeMs) !== null && _ref22 !== void 0 ? _ref22 : 0
		};
		if (this._deviceState = s, o) {
			var c;
			for (let e = 0; e < this.deviceListeners.length; e++) this.deviceListeners[e](s, r);
			(c = this.game) == null || (c = c.events) == null || c.emit(`inputdevicechanged`, s, r);
		}
		return o;
	}
	_handleMouseMoveHysteresis(e, t) {
		this._deviceState.device !== `keyboard-mouse` && (this._mouseAnchorX === null || this._mouseAnchorY === null ? (this._mouseAnchorX = e, this._mouseAnchorY = t, this._mouseSwitchThresholdPx <= 0 && this.notifyInputDevice(`keyboard-mouse`)) : Math.hypot(e - this._mouseAnchorX, t - this._mouseAnchorY) >= this._mouseSwitchThresholdPx && (this._mouseAnchorX = e, this._mouseAnchorY = t, this.notifyInputDevice(`keyboard-mouse`)));
	}
	_attachDomDeviceTracker() {
		var _this$game;
		let e = (_this$game = this.game) === null || _this$game === void 0 ? void 0 : _this$game.input;
		if (!e || typeof e.on != `function`) return;
		let t = (e) => {
			var t, n;
			return (e == null || (t = e.event) == null ? void 0 : t.pointerType) === `gamepad` || (e == null || (n = e.event) == null ? void 0 : n.source) === `gamepad`;
		}, n = (e) => {
			var t, n;
			return !!((e === null || e === void 0 ? void 0 : e.wasTouch) || (e == null || (t = e.event) == null ? void 0 : t.pointerType) === `touch` || (e == null || (n = e.event) == null ? void 0 : n.source) === `touch`);
		}, r = (e) => {
			var _e$x4, _e$y4;
			t(e) ? this.notifyInputDevice(`gamepad`) : n(e) ? this.notifyInputDevice(`touch`) : (this._mouseAnchorX = (_e$x4 = e === null || e === void 0 ? void 0 : e.x) !== null && _e$x4 !== void 0 ? _e$x4 : 0, this._mouseAnchorY = (_e$y4 = e === null || e === void 0 ? void 0 : e.y) !== null && _e$y4 !== void 0 ? _e$y4 : 0, this.notifyInputDevice(`keyboard-mouse`));
		}, i = (e) => {
			var _e$x5, _e$y5;
			var r, i;
			if (t(e)) return;
			if (n(e)) {
				(e === null || e === void 0 ? void 0 : e.isDown) && this.notifyInputDevice(`touch`);
				return;
			}
			let a = (r = this.game) == null || (r = r.scene) == null || (i = r.getPrimaryCamera) == null ? void 0 : i.call(r), o = typeof (a === null || a === void 0 ? void 0 : a.dpr) == `number` && a.dpr > 0 ? a.dpr : 1;
			this._handleMouseMoveHysteresis(((_e$x5 = e === null || e === void 0 ? void 0 : e.x) !== null && _e$x5 !== void 0 ? _e$x5 : 0) / o, ((_e$y5 = e === null || e === void 0 ? void 0 : e.y) !== null && _e$y5 !== void 0 ? _e$y5 : 0) / o);
		}, a = () => {
			this.notifyInputDevice(`keyboard-mouse`);
		};
		e.on(`pointerdown`, r), e.on(`pointermove`, i), e.on(`wheel`, a), this.domTeardowns.push(() => {
			var t, n, o;
			(t = e.off) == null || t.call(e, `pointerdown`, r), (n = e.off) == null || n.call(e, `pointermove`, i), (o = e.off) == null || o.call(e, `wheel`, a);
		});
		let o = e.keyboard;
		if (o && typeof o.on == `function`) {
			let e = (e) => {
				(e === null || e === void 0 ? void 0 : e.source) !== `gamepad` && this.notifyInputDevice(`keyboard-mouse`);
			};
			o.on(`keydown`, e), this.domTeardowns.push(() => {
				var t;
				(t = o.off) == null || t.call(o, `keydown`, e);
			});
		}
	}
	setInputGuard(e) {
		return this.inputGuard = e, this;
	}
	bindCatalog(e) {
		return this.boundCatalog = e, this;
	}
	reloadCatalog(e) {
		if (!this.boundCatalog) throw Error(`StageKernel.reloadCatalog: no WorldCatalogRuntime bound (call kernel.bindCatalog(runtime) first)`);
		let t = this.boundCatalog.reload(e);
		return this.game.events.emit(`catalogreloaded`, t, this.boundCatalog.catalog), t;
	}
	onInput(e) {
		return this.inputListeners.push(e), () => {
			let t = this.inputListeners.indexOf(e);
			t >= 0 && this.inputListeners.splice(t, 1);
		};
	}
	use(e) {
		if (this.disposed) return e;
		this.plugins.has(e.id) && this.removePlugin(e.id);
		let t = null;
		if (typeof e.setup == `function`) {
			let n = e.setup(this);
			typeof n == `function` && (t = n);
		}
		let n = {
			plugin: e,
			teardown: t
		};
		return this.plugins.set(e.id, n), this.pluginOrder.push(n), e;
	}
	getPlugin(e) {
		var _this$plugins$get$plu, _this$plugins$get;
		return (_this$plugins$get$plu = (_this$plugins$get = this.plugins.get(e)) === null || _this$plugins$get === void 0 ? void 0 : _this$plugins$get.plugin) !== null && _this$plugins$get$plu !== void 0 ? _this$plugins$get$plu : null;
	}
	removePlugin(e) {
		let t = this.plugins.get(e);
		if (!t) return !1;
		this.plugins.delete(e);
		let n = this.pluginOrder.indexOf(t);
		n >= 0 && this.pluginOrder.splice(n, 1);
		try {
			var r;
			(r = t.teardown) == null || r.call(t);
		} catch {}
		try {
			var i, a;
			(i = (a = t.plugin).dispose) == null || i.call(a);
		} catch {}
		return !0;
	}
	addInputProvider(e) {
		if (this.disposed) return e;
		this.providers.has(e.id) && this.removeInputProvider(e.id);
		let t = null;
		if (typeof e.attach == `function`) {
			let n = e.attach(this);
			typeof n == `function` && (t = n);
		}
		let n = {
			provider: e,
			teardown: t
		};
		return this.providers.set(e.id, n), this.providerOrder.push(n), e;
	}
	removeInputProvider(e) {
		let t = this.providers.get(e);
		if (!t) return !1;
		this.providers.delete(e);
		let n = this.providerOrder.indexOf(t);
		n >= 0 && this.providerOrder.splice(n, 1);
		try {
			var r;
			(r = t.teardown) == null || r.call(t);
		} catch {}
		try {
			var i, a;
			(i = (a = t.provider).dispose) == null || i.call(a);
		} catch {}
		return !0;
	}
	dispatchInput(e) {
		var _this$game$input3;
		if (this.disposed || !((_this$game$input3 = this.game.input) === null || _this$game$input3 === void 0 ? void 0 : _this$game$input3.enabled) || this.inputGuard && !this.inputGuard(e)) return !1;
		let t = this.game.clock.frameSeq, n = this.game.clock.simTimeMs;
		for (let r = 0; r < this.inputListeners.length; r++) this.inputListeners[r](e, t, n);
		let r = this.game.input, i = this.game.scene.getPrimaryCamera();
		switch (e.kind) {
			case `pointerdown`:
			case `pointermove`:
			case `pointerup`: {
				var _e$pointerType, _e$button, _e$source;
				let t = (_e$pointerType = e.pointerType) !== null && _e$pointerType !== void 0 ? _e$pointerType : e.source === `gamepad` ? `gamepad` : e.source === `touch` ? `touch` : `mouse`, n = r.activePointer;
				n.x = e.x, n.y = e.y, n.wasTouch = t === `touch`;
				let a = (_e$button = e.button) !== null && _e$button !== void 0 ? _e$button : 0;
				return e.kind === `pointerdown` ? (n.isDown = !0, n.button = a, n.buttons = a === 2 ? 2 : 1) : e.kind === `pointerup` && (n.isDown = !1, n.button = a, n.buttons = 0), n.event = {
					type: e.kind,
					pointerType: t,
					source: (_e$source = e.source) !== null && _e$source !== void 0 ? _e$source : t,
					button: a,
					buttons: n.buttons,
					shiftKey: !!e.shiftKey,
					ctrlKey: !!e.ctrlKey,
					altKey: !!e.altKey,
					metaKey: !!e.metaKey
				}, n.updateWorldPoint(i), r.emit(e.kind, n), !0;
			}
			case `wheel`: {
				var _e$deltaZ;
				this.notifyInputDevice(`keyboard-mouse`);
				let t = r.activePointer;
				return t.x = e.x, t.y = e.y, t.deltaX = e.deltaX, t.deltaY = e.deltaY, t.deltaZ = (_e$deltaZ = e.deltaZ) !== null && _e$deltaZ !== void 0 ? _e$deltaZ : 0, t.updateWorldPoint(i), r.emit(`wheel`, t, [], t.deltaX, t.deltaY, t.deltaZ), !0;
			}
			case `keydown`:
			case `keyup`:
				var a;
				return e.kind === `keydown` && e.source !== `gamepad` && this.notifyInputDevice(`keyboard-mouse`), (a = r.keyboard) == null || a.injectKey(e.kind, e.code, e.key), !0;
		}
	}
	_prestep(e, t) {
		let n = this.game.clock.simTimeMs;
		for (let e = 0; e < this.providerOrder.length; e++) {
			var r, i;
			(r = (i = this.providerOrder[e].provider).poll) == null || r.call(i, this, n, t);
		}
		for (let n = 0; n < this.pluginOrder.length; n++) {
			var a, o;
			(a = (o = this.pluginOrder[n].plugin).prestep) == null || a.call(o, e, t);
		}
	}
	_updateScene(e, t, n) {
		for (let a = 0; a < this.pluginOrder.length; a++) {
			var r, i;
			(r = (i = this.pluginOrder[a].plugin).update) == null || r.call(i, e, t, n);
		}
	}
	_prerenderScene(e, t, n, r) {
		for (let o = 0; o < this.pluginOrder.length; o++) {
			var i, a;
			(i = (a = this.pluginOrder[o].plugin).prerender) == null || i.call(a, e, t, n, r);
		}
	}
	_postrender(e) {
		for (let r = 0; r < this.pluginOrder.length; r++) {
			var t, n;
			(t = (n = this.pluginOrder[r].plugin).postrender) == null || t.call(n, e);
		}
	}
	collectPluginDigests() {
		if (this.pluginOrder.length === 0) return null;
		let e = null;
		for (let t = 0; t < this.pluginOrder.length; t++) {
			let n = this.pluginOrder[t].plugin;
			if (typeof n.digest != `function`) continue;
			let r = we(n.id);
			if (!r) continue;
			let i = n.digest();
			if (!i || typeof i != `object`) continue;
			let a = {};
			for (let [e, t] of Object.entries(i)) {
				let n = we(e, 32);
				n && (t === null || typeof t == `boolean` ? a[n] = t : typeof t == `number` && Number.isFinite(t) ? a[n] = +t.toFixed(3) : typeof t == `string` && (a[n] = we(t, 48)));
			}
			e || (e = {}), e[r] = a;
		}
		return e;
	}
	dispose() {
		if (!this.disposed) {
			this.disposed = !0;
			for (let e = this.domTeardowns.length - 1; e >= 0; e--) try {
				this.domTeardowns[e]();
			} catch {}
			this.domTeardowns.length = 0, this.setGamepadSource(null);
			for (let r = this.providerOrder.length - 1; r >= 0; r--) {
				let i = this.providerOrder[r];
				try {
					var e;
					(e = i.teardown) == null || e.call(i);
				} catch {}
				try {
					var t, n;
					(t = (n = i.provider).dispose) == null || t.call(n);
				} catch {}
			}
			this.providerOrder.length = 0, this.providers.clear();
			for (let e = this.pluginOrder.length - 1; e >= 0; e--) {
				let t = this.pluginOrder[e];
				try {
					var r;
					(r = t.teardown) == null || r.call(t);
				} catch {}
				try {
					var i, a;
					(i = (a = t.plugin).dispose) == null || i.call(a);
				} catch {}
			}
			this.pluginOrder.length = 0, this.plugins.clear(), this.inputListeners.length = 0, this.deviceListeners.length = 0;
		}
	}
};
function Me(e) {
	var _e$margin, _e$offsetX, _e$offsetY, _e$rectGap, _e$anchor, _e$targetBounds;
	let t = Math.max(0, e.tooltipWidth), n = Math.max(0, e.tooltipHeight), r = Math.max(1, e.viewportWidth), i = Math.max(1, e.viewportHeight), a = Math.max(0, (_e$margin = e.margin) !== null && _e$margin !== void 0 ? _e$margin : 8), o = (_e$offsetX = e.offsetX) !== null && _e$offsetX !== void 0 ? _e$offsetX : 14, s = (_e$offsetY = e.offsetY) !== null && _e$offsetY !== void 0 ? _e$offsetY : 16, c = (_e$rectGap = e.rectGap) !== null && _e$rectGap !== void 0 ? _e$rectGap : 8, l = (_e$anchor = e.anchor) !== null && _e$anchor !== void 0 ? _e$anchor : `pointer`, u = typeof l == `object` && l ? l : l === `target` ? (_e$targetBounds = e.targetBounds) !== null && _e$targetBounds !== void 0 ? _e$targetBounds : null : null, d = 0, f = 0, p = !1, m = !1;
	if (u) {
		if (d = u.x, f = u.y + u.height + c, f + n > i - a) {
			let e = u.y - c - n;
			(e >= a || e > i - a - (f + n)) && (f = e, m = !0);
		}
		d + t > r - a && (d = u.x + u.width - t, p = !0);
	} else {
		let c = e.pointerX, l = e.pointerY;
		if (d = c + o, f = l + s, d + t > r - a) {
			let e = c - o - t;
			(e >= a || c > r * .5) && (d = e, p = !0);
		}
		if (f + n > i - a) {
			let e = l - s - n;
			(e >= a || l > i * .5) && (f = e, m = !0);
		}
	}
	let h = Math.max(a, r - a - t), g = Math.max(a, i - a - n);
	return {
		x: Math.round(Math.max(a, Math.min(h, d))),
		y: Math.round(Math.max(a, Math.min(g, f))),
		flippedX: p,
		flippedY: m
	};
}
function Ne(e) {
	return e >= 11904 && e <= 40959 || e >= 44032 && e <= 55215 || e >= 63744 && e <= 64255 || e >= 65072 && e <= 65103 || e >= 65280 && e <= 65376 || e >= 131072 && e <= 195103;
}
function Pe(e = 13) {
	return (t) => {
		let n = 0;
		for (let r of t) {
			var _r$codePointAt;
			let t = (_r$codePointAt = r.codePointAt(0)) !== null && _r$codePointAt !== void 0 ? _r$codePointAt : 0;
			t === 32 ? n += e * .32 : Ne(t) || t > 126976 ? n += +e : n += t >= 65 && t <= 90 || r === `m` || r === `w` ? e * .66 : e * .55;
		}
		return n;
	};
}
function Fe(e, t, n) {
	let r = String(e !== null && e !== void 0 ? e : ``).replace(/\r\n?/g, `
`);
	if (!r) return {
		lines: [],
		maxLineWidth: 0
	};
	let i = Math.max(16, t), a = r.split(`
`), o = [], s = 0, c = (e) => {
		let t = e.replace(/[ \t]+$/g, ``);
		o.push(t);
		let r = n(t);
		r > s && (s = r);
	}, l = (e) => {
		let t = [], n = ``, r = ``, i = () => {
			n && (n = (t.push(n), ``));
		}, a = () => {
			r && (r = (t.push(r), ``));
		};
		for (let o of e) {
			var _o$codePointAt;
			let e = (_o$codePointAt = o.codePointAt(0)) !== null && _o$codePointAt !== void 0 ? _o$codePointAt : 0;
			o === ` ` || o === `	` ? (i(), r += ` `) : Ne(e) || e > 126976 ? (a(), i(), t.push(o)) : (a(), n += o);
		}
		return a(), i(), t;
	};
	for (let e = 0; e < a.length; e++) {
		let t = a[e];
		if (t.length === 0) {
			o.push(``);
			continue;
		}
		let r = l(t), s = ``;
		for (let e = 0; e < r.length; e++) {
			let t = r[e];
			if (!s && t.trim().length === 0) continue;
			let a = s + t;
			if (n(a) <= i) s = a;
			else if (!(s.length > 0 && (c(s), s = ``, t.trim().length === 0))) {
				if (n(t) > i) {
					let e = ``;
					for (let r of t) {
						let t = e + r;
						e.length > 0 && n(t) > i ? (c(e), e = r) : e = t;
					}
					s = e;
				} else s = t;
			}
		}
		s.length > 0 && c(s);
	}
	return {
		lines: o,
		maxLineWidth: Math.ceil(s)
	};
}
function Ie(e, t, n) {
	if (e && typeof e.createElement == `function`) try {
		var r;
		let n = e.createElement(`canvas`), i = n == null || (r = n.getContext) == null ? void 0 : r.call(n, `2d`);
		if (i && typeof i.measureText == `function`) {
			i.font = t;
			let e = i.measureText(`M`);
			if (e && e.width > 0) return (e) => (i.font = t, i.measureText(e).width);
		}
	} catch {}
	return Pe(n);
}
var Le = class {
	constructor(e, t = {}) {
		var _t$delayMs, _t$focusDelayMs, _t$maxStepDeltaMs, _t$maxWidth, _t$margin, _t$offsetX2, _t$offsetY2, _t$padding$x, _t$padding, _t$padding$y, _t$padding2, _t$surfaces, _t$depth, _t$trackId3;
		i(this, `scene`, void 0), i(this, `container`, void 0), i(this, `panel`, void 0), i(this, `titleText`, void 0), i(this, `bodyText`, void 0), i(this, `delayMs`, void 0), i(this, `focusDelayMs`, void 0), i(this, `maxStepDeltaMs`, void 0), i(this, `maxWidth`, void 0), i(this, `margin`, void 0), i(this, `offsetX`, void 0), i(this, `offsetY`, void 0), i(this, `padX`, void 0), i(this, `padY`, void 0), i(this, `surfaces`, void 0), i(this, `virtualTargets`, new Map()), i(this, `customChild`, null), i(this, `activeTarget`, null), i(this, `focusTarget`, null), i(this, `pointerX`, -1e6), i(this, `pointerY`, -1e6), i(this, `pointerInside`, !1), i(this, `pointerSource`, `mouse`), i(this, `dwellMs`, 0), i(this, `_visible`, !1), i(this, `_disposed`, !1), i(this, `_tmpCamMat`, {
			a: 1,
			b: 0,
			c: 0,
			d: 1,
			tx: 0,
			ty: 0,
			scaleX: 1,
			scaleY: 1
		}), i(this, `unbindListeners`, []), this.scene = e, this.delayMs = Math.max(0, (_t$delayMs = t.delayMs) !== null && _t$delayMs !== void 0 ? _t$delayMs : 200), this.focusDelayMs = Math.max(0, (_t$focusDelayMs = t.focusDelayMs) !== null && _t$focusDelayMs !== void 0 ? _t$focusDelayMs : this.delayMs), this.maxStepDeltaMs = Math.max(1, (_t$maxStepDeltaMs = t.maxStepDeltaMs) !== null && _t$maxStepDeltaMs !== void 0 ? _t$maxStepDeltaMs : 50), this.maxWidth = Math.max(64, (_t$maxWidth = t.maxWidth) !== null && _t$maxWidth !== void 0 ? _t$maxWidth : 260), this.margin = Math.max(0, (_t$margin = t.margin) !== null && _t$margin !== void 0 ? _t$margin : 8), this.offsetX = (_t$offsetX2 = t.offsetX) !== null && _t$offsetX2 !== void 0 ? _t$offsetX2 : 14, this.offsetY = (_t$offsetY2 = t.offsetY) !== null && _t$offsetY2 !== void 0 ? _t$offsetY2 : 16, this.padX = Math.max(2, (_t$padding$x = (_t$padding = t.padding) === null || _t$padding === void 0 ? void 0 : _t$padding.x) !== null && _t$padding$x !== void 0 ? _t$padding$x : 10), this.padY = Math.max(2, (_t$padding$y = (_t$padding2 = t.padding) === null || _t$padding2 === void 0 ? void 0 : _t$padding2.y) !== null && _t$padding$y !== void 0 ? _t$padding$y : 7), this.surfaces = (_t$surfaces = t.surfaces) !== null && _t$surfaces !== void 0 ? _t$surfaces : null;
		let n = (_t$depth = t.depth) !== null && _t$depth !== void 0 ? _t$depth : 95e4;
		this.container = e.add.container(0, 0), this.container.setScrollFactor(0, 0), this.container.setDepth(n), this.container.role = `tooltip`, this.container.trackId = (_t$trackId3 = t.trackId) !== null && _t$trackId3 !== void 0 ? _t$trackId3 : `ui:tooltip`, this.container.alt = null, this.container.visible = !1, this.container.active = !1, this.panel = e.make.panel(0, 0, 10, 10, {
			fillColor: 725536,
			fillAlpha: .95,
			borderColor: 4674921,
			borderAlpha: .85,
			borderWidth: 1,
			radius: 7,
			...t.panelStyle
		}), this.panel.setOrigin(0, 0), this.titleText = e.make.text(this.padX, this.padY, ``, {
			fontFamily: `system-ui, -apple-system, "PingFang SC", sans-serif`,
			fontSize: 13,
			fontStyle: `bold`,
			color: `#f8fafc`,
			lineSpacing: 3,
			...t.titleStyle
		}), this.titleText.setOrigin(0, 0), this.titleText.visible = !1, this.bodyText = e.make.text(this.padX, this.padY, ``, {
			fontFamily: `system-ui, -apple-system, "PingFang SC", sans-serif`,
			fontSize: 13,
			color: `#e2e8f0`,
			lineSpacing: 3,
			...t.textStyle
		}), this.bodyText.setOrigin(0, 0), this.container.add([
			this.panel,
			this.titleText,
			this.bodyText
		]), e._tooltipLayer = this;
		let r = e.input;
		if (r && typeof r.on == `function`) {
			let e = (e) => {
				var _e$event, _e$event2, _e$event3;
				if (e.wasTouch || ((_e$event = e.event) === null || _e$event === void 0 ? void 0 : _e$event.pointerType) === `touch`) return;
				if (e.isDown) {
					this.hide();
					return;
				}
				let { dpr: t } = this.resolveViewportMetrics(), n = ((_e$event2 = e.event) === null || _e$event2 === void 0 ? void 0 : _e$event2.pointerType) === `gamepad` || ((_e$event3 = e.event) === null || _e$event3 === void 0 ? void 0 : _e$event3.source) === `gamepad` ? `gamepad` : `mouse`;
				this.setPointer(e.x / t, e.y / t, n);
			}, t = () => {
				this.hide();
			}, n = () => {
				this.clearPointer();
			};
			r.on(`pointermove`, e), r.on(`pointerdown`, t), r.on(`gameout`, n), this.unbindListeners.push(() => {
				var i, a, o;
				(i = r.off) == null || i.call(r, `pointermove`, e), (a = r.off) == null || a.call(r, `pointerdown`, t), (o = r.off) == null || o.call(r, `gameout`, n);
			});
		}
	}
	get isVisible() {
		return this._visible;
	}
	get currentAlt() {
		return this._visible ? this.container.alt : null;
	}
	get bounds() {
		return {
			x: this.container.x,
			y: this.container.y,
			width: this.container.width,
			height: this.container.height
		};
	}
	configure(e) {
		var _e$padding, _e$padding2;
		return e.delayMs !== void 0 && (this.delayMs = Math.max(0, e.delayMs)), e.focusDelayMs !== void 0 && (this.focusDelayMs = Math.max(0, e.focusDelayMs)), e.maxStepDeltaMs !== void 0 && (this.maxStepDeltaMs = Math.max(1, e.maxStepDeltaMs)), e.maxWidth !== void 0 && (this.maxWidth = Math.max(64, e.maxWidth)), e.margin !== void 0 && (this.margin = Math.max(0, e.margin)), e.offsetX !== void 0 && (this.offsetX = e.offsetX), e.offsetY !== void 0 && (this.offsetY = e.offsetY), ((_e$padding = e.padding) === null || _e$padding === void 0 ? void 0 : _e$padding.x) !== void 0 && (this.padX = Math.max(2, e.padding.x)), ((_e$padding2 = e.padding) === null || _e$padding2 === void 0 ? void 0 : _e$padding2.y) !== void 0 && (this.padY = Math.max(2, e.padding.y)), e.surfaces !== void 0 && (this.surfaces = e.surfaces), e.depth !== void 0 && this.container.setDepth(e.depth), e.trackId !== void 0 && (this.container.trackId = e.trackId), e.panelStyle && this.panel.setPanelStyle(e.panelStyle), e.textStyle && this.bodyText.setStyle(e.textStyle), e.titleStyle && this.titleText.setStyle(e.titleStyle), this;
	}
	registerTarget(e) {
		this.virtualTargets.set(e.id, e);
		let t = !1;
		return () => {
			var _this$activeTarget;
			!t && (t = !0, this.virtualTargets.get(e.id) === e) && (this.virtualTargets.delete(e.id), (((_this$activeTarget = this.activeTarget) === null || _this$activeTarget === void 0 ? void 0 : _this$activeTarget.key) === e || this.focusTarget === e) && (this.focusTarget === e && (this.focusTarget = null), this.hide()));
		};
	}
	resolveViewportMetrics() {
		var e;
		let t = this.scene, n = t == null || (e = t.cameras) == null ? void 0 : e.main, r = t === null || t === void 0 ? void 0 : t.scale, i = 1;
		typeof (n === null || n === void 0 ? void 0 : n.dpr) == `number` && Number.isFinite(n.dpr) && n.dpr > 0 ? i = n.dpr : typeof (r === null || r === void 0 ? void 0 : r.logicalWidth) == `number` && r.logicalWidth > 0 && typeof (r === null || r === void 0 ? void 0 : r.width) == `number` && r.width > 0 ? i = r.width / r.logicalWidth : typeof (t === null || t === void 0 ? void 0 : t.dpr) == `number` && Number.isFinite(t.dpr) && t.dpr > 0 && (i = t.dpr);
		let a = typeof (r === null || r === void 0 ? void 0 : r.logicalWidth) == `number` && r.logicalWidth > 0 ? r.logicalWidth : typeof (r === null || r === void 0 ? void 0 : r.width) == `number` && r.width > 0 ? Math.round(r.width / i) : typeof (n === null || n === void 0 ? void 0 : n.width) == `number` && n.width > 0 ? Math.round(n.width / i) : 1280, o = typeof (r === null || r === void 0 ? void 0 : r.logicalHeight) == `number` && r.logicalHeight > 0 ? r.logicalHeight : typeof (r === null || r === void 0 ? void 0 : r.height) == `number` && r.height > 0 ? Math.round(r.height / i) : typeof (n === null || n === void 0 ? void 0 : n.height) == `number` && n.height > 0 ? Math.round(n.height / i) : 720;
		return {
			dpr: i,
			width: Math.max(1, a),
			height: Math.max(1, o)
		};
	}
	setPointer(e, t, n = `mouse`) {
		if (this._disposed) return;
		let r = Math.abs(e - this.pointerX) + Math.abs(t - this.pointerY) > 2;
		this.pointerX = e, this.pointerY = t, this.pointerInside = !0, this.pointerSource = n, r && this.focusTarget !== null && (this.focusTarget = null);
		let i = this.resolveCurrentCandidate();
		this.applyCandidateTransition(i), this._visible && i && this.renderAndPosition(i);
	}
	clearPointer() {
		this.pointerInside = !1, this.focusTarget || (this.activeTarget = null, this.dwellMs = 0, this.setVisibleInternal(!1));
	}
	setFocusTarget(e) {
		if (this._disposed) return;
		if (this.focusTarget = e, !e) {
			this.activeTarget = null, this.dwellMs = 0, this.setVisibleInternal(!1);
			return;
		}
		this.pointerSource = `focus`;
		let t = this.resolveCurrentCandidate();
		this.applyCandidateTransition(t), t && this.focusDelayMs === 0 && this.openForCandidate(t);
	}
	hide() {
		this.activeTarget = null, this.dwellMs = 0, this.setVisibleInternal(!1);
	}
	step(e) {
		if (this._disposed) return;
		let t = e > 0 ? Math.min(e, this.maxStepDeltaMs) : 0, n = this.resolveCurrentCandidate();
		if (!n) (this._visible || this.activeTarget) && this.hide();
		else {
			if (!this.activeTarget || this.activeTarget.key !== n.key) {
				if (this.applyCandidateTransition(n), !this.activeTarget) return;
			} else this.activeTarget.bounds = n.bounds, this.activeTarget.tooltip = n.tooltip;
			if (this._visible) this.renderAndPosition(this.activeTarget);
			else {
				this.dwellMs += t;
				let e = this.evaluateSpec(this.activeTarget);
				if (!e) {
					this.setVisibleInternal(!1);
					return;
				}
				let n = e.delayMs === void 0 ? this.pointerSource === `focus` ? this.focusDelayMs : this.delayMs : Math.max(0, e.delayMs);
				this.dwellMs >= n && this.openForCandidate(this.activeTarget, e);
			}
		}
	}
	isSurfaceAllowed(e, t) {
		return this.surfaces ? e ? !this.surfaces.isBlocked(e) : t && typeof this.surfaces.isWorldBlocked == `function` ? !this.surfaces.isWorldBlocked() : !0 : !0;
	}
	computeDisplayObjectScreenBounds(e, t, n, r, i) {
		var _this$scene$cameras;
		let a = (_this$scene$cameras = this.scene.cameras) === null || _this$scene$cameras === void 0 ? void 0 : _this$scene$cameras.main, { dpr: o } = this.resolveViewportMetrics(), s = 1 / (o || 1);
		if (a && typeof a.matrixForScrollFactor == `function`) {
			let o = a.matrixForScrollFactor(e.scrollFactorX, e.scrollFactorY, this._tmpCamMat), c = t + e.x, l = n + e.y, u = (c * o.a + o.tx) * s, d = (l * o.d + o.ty) * s, f = r * e.scaleX * o.a * s, p = i * e.scaleY * o.d * s, m = Math.abs(e.width * f), h = Math.abs(e.height * p);
			return {
				x: u - e.displayOriginX * Math.abs(f),
				y: d - e.displayOriginY * Math.abs(p),
				width: m,
				height: h
			};
		}
		let c = a ? (a.scrollX || 0) * e.scrollFactorX : 0, l = a ? (a.scrollY || 0) * e.scrollFactorY : 0, u = a && e.scrollFactorX !== 0 ? (a.zoom || 1) * s : 1, d = (t + e.x - c) * u, f = (n + e.y - l) * u, p = r * e.scaleX * u, m = i * e.scaleY * u, h = Math.abs(e.width * p), g = Math.abs(e.height * m);
		return {
			x: d - e.displayOriginX * Math.abs(p),
			y: f - e.displayOriginY * Math.abs(m),
			width: h,
			height: g
		};
	}
	resolveFocusCandidate(e) {
		var _t$surface2, _t$surface3;
		if (`type` in e) {
			let t = e;
			if (!t.active || !t.visible || t.alpha <= 0 || !t.tooltip || t.uiEl && t.uiEl.enabled === !1 || !this.isSurfaceAllowed(t.surface, t.scrollFactorX !== 0 || t.scrollFactorY !== 0)) return null;
			let n = 0, r = 0, i = 1, a = 1, o = t.parentContainer, s = [];
			for (; o;) {
				if (!o.active || !o.visible || o.alpha <= 0) return null;
				s.push(o), o = o.parentContainer;
			}
			for (let e = s.length - 1; e >= 0; e--) n += s[e].x * i, r += s[e].y * a, i *= s[e].scaleX, a *= s[e].scaleY;
			return {
				key: t,
				bounds: this.computeDisplayObjectScreenBounds(t, n, r, i, a),
				tooltip: t.tooltip,
				surface: t.surface,
				targetRef: t
			};
		}
		let t = e;
		if (t.enabled && !t.enabled() || !this.isSurfaceAllowed((_t$surface2 = t.surface) !== null && _t$surface2 !== void 0 ? _t$surface2 : null, !1)) return null;
		let n = typeof t.bounds == `function` ? t.bounds() : t.bounds;
		return !n || n.width <= 0 || n.height <= 0 ? null : {
			key: t,
			bounds: n,
			tooltip: t.tooltip,
			surface: (_t$surface3 = t.surface) !== null && _t$surface3 !== void 0 ? _t$surface3 : null,
			targetRef: t
		};
	}
	resolveCurrentCandidate() {
		var _ref23, _ref24, _this$scene$_displayL, _this$scene$_displayL2, _this$scene$children;
		var e;
		if (this.focusTarget) return this.resolveFocusCandidate(this.focusTarget);
		if (!this.pointerInside) return null;
		let t = this.pointerX, n = this.pointerY, r = null, i = -1 / 0, a = -1, o = 0;
		for (let e of this.virtualTargets.values()) {
			var _e$surface2;
			let s = ++o;
			if (e.enabled && !e.enabled() || !this.isSurfaceAllowed((_e$surface2 = e.surface) !== null && _e$surface2 !== void 0 ? _e$surface2 : null, !1)) continue;
			let c = typeof e.bounds == `function` ? e.bounds() : e.bounds;
			if (!(!c || c.width <= 0 || c.height <= 0) && t >= c.x && t <= c.x + c.width && n >= c.y && n <= c.y + c.height) {
				var _e$depth2, _e$surface3;
				let t = (_e$depth2 = e.depth) !== null && _e$depth2 !== void 0 ? _e$depth2 : 6e5;
				(t > i || t === i && s >= a) && (i = t, a = s, r = {
					key: e,
					bounds: c,
					tooltip: e.tooltip,
					surface: (_e$surface3 = e.surface) !== null && _e$surface3 !== void 0 ? _e$surface3 : null,
					targetRef: e
				});
			}
		}
		let s = (e, c, l, u, d, f) => {
			for (let p = 0; p < e.length; p++) {
				let m = e[p];
				if (!m || m === this.container || !m.active || !m.visible || m.alpha <= 0 || m.uiEl && m.uiEl.enabled === !1) continue;
				let h = m.parentContainer ? f + (m.zIndex || 0) * .001 : m.depth || 0;
				if (m.type === `Container`) {
					let e = m, t = c + e.x * u, n = l + e.y * d, r = u * e.scaleX, i = d * e.scaleY;
					s(e.list, t, n, r, i, h);
				}
				if (m.tooltip) {
					let e = ++o, s = m.scrollFactorX !== 0 || m.scrollFactorY !== 0;
					if (!this.isSurfaceAllowed(m.surface, s)) continue;
					let f = this.computeDisplayObjectScreenBounds(m, c, l, u, d);
					f.width > 0 && f.height > 0 && t >= f.x && t <= f.x + f.width && n >= f.y && n <= f.y + f.height && (h > i || h === i && e >= a) && (i = h, a = e, r = {
						key: m,
						bounds: f,
						tooltip: m.tooltip,
						surface: m.surface,
						targetRef: m
					});
				}
			}
		};
		return s((_ref23 = (_ref24 = (_this$scene$_displayL = (_this$scene$_displayL2 = this.scene._displayList) === null || _this$scene$_displayL2 === void 0 ? void 0 : _this$scene$_displayL2.list) !== null && _this$scene$_displayL !== void 0 ? _this$scene$_displayL : (e = this.scene.sys) == null || (e = e.displayList) == null ? void 0 : e.list) !== null && _ref24 !== void 0 ? _ref24 : (_this$scene$children = this.scene.children) === null || _this$scene$children === void 0 ? void 0 : _this$scene$children.list) !== null && _ref23 !== void 0 ? _ref23 : [], 0, 0, 1, 1, 0), r;
	}
	applyCandidateTransition(e) {
		e ? !this.activeTarget || this.activeTarget.key !== e.key ? (this.activeTarget = e, this.dwellMs = 0, this.setVisibleInternal(!1)) : (this.activeTarget.bounds = e.bounds, this.activeTarget.tooltip = e.tooltip) : (this.activeTarget || this._visible) && (this.activeTarget = null, this.dwellMs = 0, this.setVisibleInternal(!1));
	}
	evaluateSpec(e) {
		let t = e.bounds, n = this.pointerSource === `focus` ? t.x + t.width * .5 : this.pointerX, r = this.pointerSource === `focus` ? t.y + t.height * .5 : this.pointerY, i = {
			x: n,
			y: r,
			localX: n - t.x,
			localY: r - t.y,
			targetBounds: t,
			source: this.pointerSource,
			target: e.targetRef
		}, a = typeof e.tooltip == `function` ? e.tooltip(i) : e.tooltip;
		if (!a) return null;
		if (typeof a == `string`) {
			let e = a.trim();
			return e ? { text: e } : null;
		}
		return !a.text && !a.title && !a.makeCustom ? null : a;
	}
	destroyCustomChild() {
		this.customChild && (this.customChild = (this.container.remove(this.customChild), this.customChild.destroy(), null));
	}
	setVisibleInternal(e) {
		(this._visible !== e || this.container.visible !== e) && (this._visible = e, this.container.visible = e, this.container.active = e, e || (this.container.alt = null, this.destroyCustomChild()));
	}
	openForCandidate(e, t) {
		let n = this.renderAndPosition(e, t, !0);
		this.setVisibleInternal(n);
	}
	renderAndPosition(e, t, n = !1) {
		var _r$alt, _r$anchor, _r$offsetX, _r$offsetY;
		let r = t === void 0 ? this.evaluateSpec(e) : t;
		if (!r) return this.setVisibleInternal(!1), !1;
		let i = e.bounds, a = this.pointerSource === `focus` ? i.x + i.width * .5 : this.pointerX, o = this.pointerSource === `focus` ? i.y + i.height * .5 : this.pointerY, s = 0, c = 0;
		if (r.makeCustom) {
			if (n || !this.customChild) {
				this.destroyCustomChild();
				let t = {
					x: a,
					y: o,
					localX: a - i.x,
					localY: o - i.y,
					targetBounds: i,
					source: this.pointerSource,
					target: e.targetRef
				}, n = r.makeCustom(t, this.scene);
				this.customChild = n, this.container.add(n);
			}
			this.panel.visible = !1, this.titleText.visible = !1, this.bodyText.visible = !1, s = Math.max(16, this.customChild.displayWidth || this.customChild.width || 120), c = Math.max(16, this.customChild.displayHeight || this.customChild.height || 32);
		} else {
			var _r$maxWidth;
			this.destroyCustomChild(), this.panel.visible = !0;
			let e = Math.max(64, (_r$maxWidth = r.maxWidth) !== null && _r$maxWidth !== void 0 ? _r$maxWidth : this.maxWidth), t = Math.max(32, e - this.padX * 2), n = parseFloat(this.bodyText.style.fontSize) || 13, i = `${this.bodyText.style.fontStyle ? this.bodyText.style.fontStyle + ` ` : ``}${this.bodyText.style.fontSize} ${this.bodyText.style.fontFamily}`, a = Ie(this.scene.doc, i, n), o = 0, l = this.padY;
			if (r.title && r.title.trim().length > 0) {
				let e = parseFloat(this.titleText.style.fontSize) || 13, n = `${this.titleText.style.fontStyle ? this.titleText.style.fontStyle + ` ` : ``}${this.titleText.style.fontSize} ${this.titleText.style.fontFamily}`, i = Ie(this.scene.doc, n, e), a = Fe(r.title.trim(), t, i);
				this.titleText.visible = !0, this.titleText.setPosition(this.padX, l), this.titleText.setText(a.lines.join(`
`)), o = Math.max(o, Math.min(t, Math.max(a.maxLineWidth, this.titleText.width))), l += this.titleText.height + 4;
			} else this.titleText.visible = !1;
			if (r.text && r.text.trim().length > 0) {
				let e = Fe(r.text, t, a);
				this.bodyText.visible = !0, this.bodyText.setPosition(this.padX, l), this.bodyText.setText(e.lines.join(`
`)), o = Math.max(o, Math.min(t, Math.max(e.maxLineWidth, this.bodyText.width))), l += this.bodyText.height;
			} else this.bodyText.visible = !1;
			s = Math.min(e, Math.ceil(o + this.padX * 2)), c = Math.ceil(l + this.padY), this.panel.width = s, this.panel.height = c;
		}
		this.container.width = s, this.container.height = c, this.container.originX = 0, this.container.originY = 0;
		let l = (_r$alt = r.alt) !== null && _r$alt !== void 0 ? _r$alt : r.title && r.text ? `${r.title}: ${r.text}` : r.title || r.text || `tooltip`;
		this.container.alt = l.replace(/\s+/g, ` `).trim(), this.container.role = `tooltip`;
		let { width: u, height: d } = this.resolveViewportMetrics(), f = (_r$anchor = r.anchor) !== null && _r$anchor !== void 0 ? _r$anchor : this.pointerSource === `focus` ? `target` : `pointer`, p = Me({
			tooltipWidth: s,
			tooltipHeight: c,
			viewportWidth: u,
			viewportHeight: d,
			pointerX: a,
			pointerY: o,
			anchor: f,
			targetBounds: i,
			offsetX: (_r$offsetX = r.offsetX) !== null && _r$offsetX !== void 0 ? _r$offsetX : this.offsetX,
			offsetY: (_r$offsetY = r.offsetY) !== null && _r$offsetY !== void 0 ? _r$offsetY : this.offsetY,
			margin: this.margin
		});
		return this.container.setPosition(p.x, p.y), !0;
	}
	destroy() {
		if (!this._disposed) {
			this._disposed = !0;
			for (let e = 0; e < this.unbindListeners.length; e++) this.unbindListeners[e]();
			this.unbindListeners.length = 0, this.virtualTargets.clear(), this.destroyCustomChild(), this.scene._tooltipLayer === this && (this.scene._tooltipLayer = null), this.container.destroy();
		}
	}
};
function Re(e, t = {}) {
	let n = e._tooltipLayer;
	return n ? n.configure(t) : new Le(e, t);
}
function ze() {
	let e = !0, t = !1, n = [];
	return {
		id: `headless-cursor-host`,
		get systemCursorVisible() {
			return e;
		},
		get editableFocused() {
			return t;
		},
		setSystemCursorVisible(t) {
			e = !!t;
		},
		isEditableFocused() {
			return t;
		},
		setEditableFocused(e) {
			if (t !== e) {
				t = e;
				for (let e = 0; e < n.length; e++) n[e]();
			}
		},
		onStateChange(e) {
			return n.push(e), () => {
				let t = n.indexOf(e);
				t >= 0 && n.splice(t, 1);
			};
		},
		dispose() {
			e = !0, n.length = 0;
		}
	};
}
function Be(e) {
	if (!e || typeof e != `object` || typeof e.hasAttribute == `function` && e.hasAttribute(`data-stage-custom-cursor`)) return !1;
	let t = typeof e.tagName == `string` ? e.tagName.toUpperCase() : ``;
	return t === `INPUT` || t === `TEXTAREA` || t === `SELECT` || !!e.isContentEditable;
}
function Ve(e, t) {
	var _e$ownerDocument, _ref25, _e$style$cursor;
	if (!e || !e.style) return ze();
	let n = (_e$ownerDocument = e.ownerDocument) !== null && _e$ownerDocument !== void 0 ? _e$ownerDocument : typeof document < `u` ? document : null, r = (_ref25 = t !== null && t !== void 0 ? t : n === null || n === void 0 ? void 0 : n.defaultView) !== null && _ref25 !== void 0 ? _ref25 : typeof window < `u` ? window : null, i = (_e$style$cursor = e.style.cursor) !== null && _e$style$cursor !== void 0 ? _e$style$cursor : ``, a = !0, o = [], s = [], c = () => {
		for (let e = 0; e < o.length; e++) o[e]();
	};
	return n && typeof n.addEventListener == `function` && (n.addEventListener(`focusin`, c, !0), n.addEventListener(`focusout`, c, !0), s.push(() => {
		n.removeEventListener(`focusin`, c, !0), n.removeEventListener(`focusout`, c, !0);
	})), r && typeof r.addEventListener == `function` && (r.addEventListener(`blur`, c), s.push(() => {
		r.removeEventListener(`blur`, c);
	})), {
		id: `browser-canvas-cursor-host`,
		setSystemCursorVisible(t) {
			e.style && (t ? a || (a = !0, e.style.cursor = i) : a && (a = !1, e.style.cursor = `none`));
		},
		isEditableFocused() {
			return Be(n === null || n === void 0 ? void 0 : n.activeElement);
		},
		onStateChange(e) {
			return o.push(e), () => {
				let t = o.indexOf(e);
				t >= 0 && o.splice(t, 1);
			};
		},
		dispose() {
			for (let e = 0; e < s.length; e++) try {
				s[e]();
			} catch {}
			s.length = 0, o.length = 0, e.style && (e.style.cursor = i), a = !0;
		}
	};
}
var He = [
	[0, 0],
	[0, 17],
	[4.2, 13.2],
	[7.4, 20],
	[10.4, 18.6],
	[7.4, 12],
	[13, 12]
], Ue = [
	[0, 0],
	[0, 14.5],
	[4.4, 11.4],
	[8.6, 17.5],
	[11.6, 15.6],
	[7.6, 9.6],
	[13.4, 9.2]
], We = class {
	constructor(e, t = {}) {
		var _t$enabled2, _t$shape, _t$scale, _t$fillColor2, _t$outlineColor, _t$accentColor, _t$focusRingColor, _t$focusRingRadius, _t$showHoverRing, _t$autoHoverScene, _t$clickRipples, _t$gamepad, _t$host, _ref26, _t$depth2, _t$trackId4;
		var n, r, a, o;
		if (i(this, `scene`, void 0), i(this, `container`, void 0), i(this, `gfx`, void 0), i(this, `host`, void 0), i(this, `enabled`, void 0), i(this, `scale`, void 0), i(this, `fillColor`, void 0), i(this, `outlineColor`, void 0), i(this, `accentColor`, void 0), i(this, `focusRingColor`, void 0), i(this, `focusRingRadius`, void 0), i(this, `showHoverRing`, void 0), i(this, `autoHoverScene`, void 0), i(this, `clickRipples`, void 0), i(this, `surfaces`, void 0), i(this, `baseShape`, void 0), i(this, `overrideShape`, null), i(this, `hoveredShape`, null), i(this, `hoveredButtonRect`, null), i(this, `explicitGamepad`, void 0), i(this, `explicitFocusBounds`, null), i(this, `skins`, new Map()), i(this, `skinSprite`, null), i(this, `mouseX`, 0), i(this, `mouseY`, 0), i(this, `mouseInside`, !1), i(this, `mouseDown`, !1), i(this, `renderX`, 0), i(this, `renderY`, 0), i(this, `renderDown`, !1), i(this, `resolvedShape`, `default`), i(this, `_isVisible`, !1), i(this, `_disposed`, !1), i(this, `ripples`, []), i(this, `_tmpCamMat`, {
			a: 1,
			b: 0,
			c: 0,
			d: 1,
			tx: 0,
			ty: 0,
			scaleX: 1,
			scaleY: 1
		}), i(this, `teardowns`, []), this.scene = e, this.enabled = (_t$enabled2 = t.enabled) !== null && _t$enabled2 !== void 0 ? _t$enabled2 : !0, this.baseShape = (_t$shape = t.shape) !== null && _t$shape !== void 0 ? _t$shape : `default`, this.scale = Math.max(.25, (_t$scale = t.scale) !== null && _t$scale !== void 0 ? _t$scale : 1.45), this.fillColor = (_t$fillColor2 = t.fillColor) !== null && _t$fillColor2 !== void 0 ? _t$fillColor2 : 0xffffff, this.outlineColor = (_t$outlineColor = t.outlineColor) !== null && _t$outlineColor !== void 0 ? _t$outlineColor : 1976635, this.accentColor = (_t$accentColor = t.accentColor) !== null && _t$accentColor !== void 0 ? _t$accentColor : 3718648, this.focusRingColor = (_t$focusRingColor = t.focusRingColor) !== null && _t$focusRingColor !== void 0 ? _t$focusRingColor : 0xffe066, this.focusRingRadius = (_t$focusRingRadius = t.focusRingRadius) !== null && _t$focusRingRadius !== void 0 ? _t$focusRingRadius : 12, this.showHoverRing = (_t$showHoverRing = t.showHoverRing) !== null && _t$showHoverRing !== void 0 ? _t$showHoverRing : !0, this.autoHoverScene = (_t$autoHoverScene = t.autoHoverScene) !== null && _t$autoHoverScene !== void 0 ? _t$autoHoverScene : !0, this.clickRipples = (_t$clickRipples = t.clickRipples) !== null && _t$clickRipples !== void 0 ? _t$clickRipples : !1, this.surfaces = t.surfaces, this.explicitGamepad = (_t$gamepad = t.gamepad) !== null && _t$gamepad !== void 0 ? _t$gamepad : null, t.skins) for (let [e, n] of Object.entries(t.skins)) this.skins.set(e, n);
		let s = e;
		this.host = (_t$host = t.host) !== null && _t$host !== void 0 ? _t$host : Ve((_ref26 = s == null || (n = s.game) == null ? void 0 : n.canvas) !== null && _ref26 !== void 0 ? _ref26 : s == null || (r = s.input) == null || (r = r.manager) == null ? void 0 : r.canvas, s == null || (a = s.game) == null ? void 0 : a.win), this.container = e.add.container(0, 0), this.container.setScrollFactor(0, 0), this.container.setDepth((_t$depth2 = t.depth) !== null && _t$depth2 !== void 0 ? _t$depth2 : 18e5), this.container.role = `presentation`, this.container.trackId = (_t$trackId4 = t.trackId) !== null && _t$trackId4 !== void 0 ? _t$trackId4 : `ui:cursor`, this.container.visible = !1, this.gfx = e.make.graphics({
			x: 0,
			y: 0
		}), this.container.add(this.gfx), s._cursorLayer = this, typeof this.host.onStateChange == `function` && this.teardowns.push(this.host.onStateChange(() => this.sync()));
		let c = s == null || (o = s.game) == null ? void 0 : o.kernel;
		c && typeof c.onInputDeviceChange == `function` && this.teardowns.push(c.onInputDeviceChange(() => this.sync()));
		let l = s === null || s === void 0 ? void 0 : s.input;
		if (l && typeof l.on == `function`) {
			let e = (e) => {
				var t, n;
				return (e == null || (t = e.event) == null ? void 0 : t.pointerType) === `gamepad` || (e == null || (n = e.event) == null ? void 0 : n.source) === `gamepad`;
			}, t = (e) => {
				var t, n;
				return !!((e === null || e === void 0 ? void 0 : e.wasTouch) || (e == null || (t = e.event) == null ? void 0 : t.pointerType) === `touch` || (e == null || (n = e.event) == null ? void 0 : n.source) === `touch`);
			}, n = (n) => {
				var _n$x, _n$y;
				if (t(n)) return;
				if (e(n)) {
					this.sync();
					return;
				}
				let { dpr: r } = this.resolveViewportMetrics();
				this.mouseX = ((_n$x = n === null || n === void 0 ? void 0 : n.x) !== null && _n$x !== void 0 ? _n$x : 0) / r, this.mouseY = ((_n$y = n === null || n === void 0 ? void 0 : n.y) !== null && _n$y !== void 0 ? _n$y : 0) / r, this.mouseInside = !0, this.mouseDown = !!(n === null || n === void 0 ? void 0 : n.isDown), this.sync();
			}, r = (n) => {
				var _n$x2, _n$y2;
				if (t(n)) {
					this.sync();
					return;
				}
				let { dpr: r } = this.resolveViewportMetrics(), i = ((_n$x2 = n === null || n === void 0 ? void 0 : n.x) !== null && _n$x2 !== void 0 ? _n$x2 : 0) / r, a = ((_n$y2 = n === null || n === void 0 ? void 0 : n.y) !== null && _n$y2 !== void 0 ? _n$y2 : 0) / r;
				e(n) || (this.mouseX = i, this.mouseY = a, this.mouseInside = !0, this.mouseDown = !0), this.clickRipples && this.enabled && this.ripples.push({
					x: i,
					y: a,
					ageMs: 0
				}), this.sync();
			}, i = (n) => {
				!e(n) && !t(n) && (this.mouseDown = !1), this.sync();
			}, a = () => {
				this.mouseInside = !1, this.mouseDown = !1, this.sync();
			};
			l.on(`pointermove`, n), l.on(`pointerdown`, r), l.on(`pointerup`, i), l.on(`pointerupoutside`, i), l.on(`gameout`, a), this.teardowns.push(() => {
				var e, t, o, s, c;
				(e = l.off) == null || e.call(l, `pointermove`, n), (t = l.off) == null || t.call(l, `pointerdown`, r), (o = l.off) == null || o.call(l, `pointerup`, i), (s = l.off) == null || s.call(l, `pointerupoutside`, i), (c = l.off) == null || c.call(l, `gameout`, a);
			});
		}
		this.sync();
	}
	get isVisible() {
		return this._isVisible;
	}
	get currentShape() {
		return this.resolvedShape;
	}
	get hoveredBounds() {
		return this.hoveredButtonRect;
	}
	get position() {
		return {
			x: this.renderX,
			y: this.renderY,
			isDown: this.renderDown
		};
	}
	configure(e) {
		if (e.enabled !== void 0 && (this.enabled = e.enabled), e.shape !== void 0 && (this.baseShape = e.shape), e.scale !== void 0 && (this.scale = Math.max(.25, e.scale)), e.fillColor !== void 0 && (this.fillColor = e.fillColor), e.outlineColor !== void 0 && (this.outlineColor = e.outlineColor), e.accentColor !== void 0 && (this.accentColor = e.accentColor), e.focusRingColor !== void 0 && (this.focusRingColor = e.focusRingColor), e.focusRingRadius !== void 0 && (this.focusRingRadius = e.focusRingRadius), e.showHoverRing !== void 0 && (this.showHoverRing = e.showHoverRing), e.autoHoverScene !== void 0 && (this.autoHoverScene = e.autoHoverScene), e.clickRipples !== void 0 && (this.clickRipples = e.clickRipples), e.surfaces !== void 0 && (this.surfaces = e.surfaces), e.gamepad !== void 0 && (this.explicitGamepad = e.gamepad), e.depth !== void 0 && this.container.setDepth(e.depth), e.trackId !== void 0 && (this.container.trackId = e.trackId), e.skins) for (let [t, n] of Object.entries(e.skins)) this.skins.set(t, n);
		return this.sync(), this;
	}
	setShape(e) {
		return this.baseShape = e, this.sync(), this;
	}
	setOverride(e) {
		return this.overrideShape = e, this.sync(), this;
	}
	defineSkin(e, t) {
		return this.skins.set(e, t), this.sync(), this;
	}
	removeSkin(e) {
		let t = this.skins.delete(e);
		return t && this.sync(), t;
	}
	setMousePosition(e, t, n = this.mouseDown) {
		return this.mouseX = e, this.mouseY = t, this.mouseInside = !0, this.mouseDown = n, this.sync(), this;
	}
	setFocusBounds(e) {
		return this.explicitFocusBounds = e, this.sync(), this;
	}
	resolveViewportMetrics() {
		var e;
		let t = this.scene, n = t == null || (e = t.cameras) == null ? void 0 : e.main, r = t === null || t === void 0 ? void 0 : t.scale, i = 1;
		typeof (n === null || n === void 0 ? void 0 : n.dpr) == `number` && Number.isFinite(n.dpr) && n.dpr > 0 ? i = n.dpr : typeof (r === null || r === void 0 ? void 0 : r.logicalWidth) == `number` && r.logicalWidth > 0 && typeof (r === null || r === void 0 ? void 0 : r.width) == `number` && r.width > 0 ? i = r.width / r.logicalWidth : typeof (t === null || t === void 0 ? void 0 : t.dpr) == `number` && Number.isFinite(t.dpr) && t.dpr > 0 && (i = t.dpr);
		let a = typeof (r === null || r === void 0 ? void 0 : r.logicalWidth) == `number` && r.logicalWidth > 0 ? r.logicalWidth : typeof (r === null || r === void 0 ? void 0 : r.width) == `number` && r.width > 0 ? Math.round(r.width / i) : typeof (n === null || n === void 0 ? void 0 : n.width) == `number` && n.width > 0 ? Math.round(n.width / i) : 1280, o = typeof (r === null || r === void 0 ? void 0 : r.logicalHeight) == `number` && r.logicalHeight > 0 ? r.logicalHeight : typeof (r === null || r === void 0 ? void 0 : r.height) == `number` && r.height > 0 ? Math.round(r.height / i) : typeof (n === null || n === void 0 ? void 0 : n.height) == `number` && n.height > 0 ? Math.round(n.height / i) : 720;
		return {
			dpr: i,
			width: Math.max(1, a),
			height: Math.max(1, o)
		};
	}
	resolveGamepadPlugin() {
		var _ref27;
		var e, t;
		if (this.explicitGamepad) return this.explicitGamepad;
		let n = this.scene;
		return (_ref27 = n == null || (e = n.game) == null || (e = e.kernel) == null || (t = e.getPlugin) == null ? void 0 : t.call(e, `stage.gamepad`)) !== null && _ref27 !== void 0 ? _ref27 : null;
	}
	resolveActiveDevice() {
		var _ref28;
		var e;
		let t = this.scene;
		return (_ref28 = t == null || (e = t.game) == null || (e = e.kernel) == null ? void 0 : e.activeInputDevice) !== null && _ref28 !== void 0 ? _ref28 : `keyboard-mouse`;
	}
	resolveSurfaces() {
		var _this$scene5;
		if (this.surfaces !== void 0) return this.surfaces;
		let e = (_this$scene5 = this.scene) === null || _this$scene5 === void 0 ? void 0 : _this$scene5.surfaces;
		return e && typeof e.isBlocked == `function` ? e : null;
	}
	isSurfaceAllowed(e, t) {
		let n = this.resolveSurfaces();
		return n ? e ? !n.isBlocked(e) : t && typeof n.isWorldBlocked == `function` ? !n.isWorldBlocked() : !0 : !0;
	}
	resolveLocalHitBox(e) {
		var _e$width2, _e$height2;
		let t = (_e$width2 = e.width) !== null && _e$width2 !== void 0 ? _e$width2 : 0, n = (_e$height2 = e.height) !== null && _e$height2 !== void 0 ? _e$height2 : 0;
		if (t > 0 && n > 0) {
			var _e$originX3, _e$originY3;
			let r = (_e$originX3 = e.originX) !== null && _e$originX3 !== void 0 ? _e$originX3 : .5, i = (_e$originY3 = e.originY) !== null && _e$originY3 !== void 0 ? _e$originY3 : .5;
			return {
				x: -t * r,
				y: -n * i,
				width: t,
				height: n
			};
		}
		if (e.type === `Container` && Array.isArray(e.list)) for (let t = 0; t < e.list.length; t++) {
			var _n$width2, _n$scaleX, _n$height2, _n$scaleY, _n$x3, _n$originX, _n$y3, _n$originY;
			let n = e.list[t];
			if (!n || !n.visible) continue;
			let r = Math.abs(((_n$width2 = n.width) !== null && _n$width2 !== void 0 ? _n$width2 : 0) * ((_n$scaleX = n.scaleX) !== null && _n$scaleX !== void 0 ? _n$scaleX : 1)), i = Math.abs(((_n$height2 = n.height) !== null && _n$height2 !== void 0 ? _n$height2 : 0) * ((_n$scaleY = n.scaleY) !== null && _n$scaleY !== void 0 ? _n$scaleY : 1));
			if (r > 0 && i > 0 && (n.type === `Panel` || n.type === `Rectangle` || n.type === `NineSlice` || n.type === `Image` || n.type === `Sprite`)) return {
				x: ((_n$x3 = n.x) !== null && _n$x3 !== void 0 ? _n$x3 : 0) - r * ((_n$originX = n.originX) !== null && _n$originX !== void 0 ? _n$originX : .5),
				y: ((_n$y3 = n.y) !== null && _n$y3 !== void 0 ? _n$y3 : 0) - i * ((_n$originY = n.originY) !== null && _n$originY !== void 0 ? _n$originY : .5),
				width: r,
				height: i
			};
		}
		return null;
	}
	resolveHoveredSceneHit(e, t) {
		var n, r;
		if (!this.autoHoverScene) return {
			shape: null,
			buttonRect: null
		};
		let i = this.scene, a = i === null || i === void 0 ? void 0 : i._interactionLayer;
		if (a && a.enabled) {
			var _a$hoveredCursor;
			let n = a.hoveredBounds;
			if (n && e >= n.x && e <= n.x + n.width && t >= n.y && t <= n.y + n.height) return {
				shape: (_a$hoveredCursor = a.hoveredCursor) !== null && _a$hoveredCursor !== void 0 ? _a$hoveredCursor : `pointer`,
				buttonRect: this.showHoverRing && a.hoveredWantsFocusRing ? n : null
			};
			if (a.hoveredCursor) return {
				shape: a.hoveredCursor,
				buttonRect: null
			};
		}
		let o = i == null || (n = i.children) == null ? void 0 : n.list;
		if (!o || o.length === 0) return {
			shape: null,
			buttonRect: null
		};
		let s = i == null || (r = i.cameras) == null ? void 0 : r.main, { dpr: c } = this.resolveViewportMetrics(), l = c > 0 ? 1 / c : 1, u = null, d = null, f = -1 / 0, p = -1, m = 0, h = (n, r, a, o, c, g, _) => {
			var _i$_tooltipLayer, _n$scaleX2, _n$scaleY2, _n$x4, _n$y4, _n$surface2, _n$button3, _n$button4, _n$button5, _n$cursor, _n$scrollFactorX, _n$scrollFactorY, _n$button6;
			if (!n || !n.visible || n === this.container || n === ((_i$_tooltipLayer = i._tooltipLayer) === null || _i$_tooltipLayer === void 0 ? void 0 : _i$_tooltipLayer.container)) return;
			let v = n.role === `button` || !!n.button;
			if (n.alpha !== void 0 && n.alpha <= 0 && !n.cursor && !v && n.type !== `Container`) return;
			let y = o * ((_n$scaleX2 = n.scaleX) !== null && _n$scaleX2 !== void 0 ? _n$scaleX2 : 1), b = c * ((_n$scaleY2 = n.scaleY) !== null && _n$scaleY2 !== void 0 ? _n$scaleY2 : 1), x = r + ((_n$x4 = n.x) !== null && _n$x4 !== void 0 ? _n$x4 : 0) * o, S = a + ((_n$y4 = n.y) !== null && _n$y4 !== void 0 ? _n$y4 : 0) * c, C = (_n$surface2 = n.surface) !== null && _n$surface2 !== void 0 ? _n$surface2 : _;
			if (n.type === `Container` && Array.isArray(n.list)) {
				let e = n.list;
				for (let t = 0; t < e.length; t++) h(e[t], x, S, y, b, g, C);
			}
			let w = n.interactionState === `disabled` || (typeof ((_n$button3 = n.button) === null || _n$button3 === void 0 ? void 0 : _n$button3.disabled) == `function` ? !!n.button.disabled() : !!((_n$button4 = n.button) === null || _n$button4 === void 0 ? void 0 : _n$button4.disabled)), T = w ? ((_n$button5 = n.button) === null || _n$button5 === void 0 ? void 0 : _n$button5.disabledCursor) === void 0 ? `not-allowed` : n.button.disabledCursor : (_n$cursor = n.cursor) !== null && _n$cursor !== void 0 ? _n$cursor : v ? `pointer` : null;
			if (!T && !v) return;
			let E = this.resolveLocalHitBox(n);
			if (!E || E.width <= 0 || E.height <= 0) return;
			let D = (_n$scrollFactorX = n.scrollFactorX) !== null && _n$scrollFactorX !== void 0 ? _n$scrollFactorX : 1, O = (_n$scrollFactorY = n.scrollFactorY) !== null && _n$scrollFactorY !== void 0 ? _n$scrollFactorY : 1, k = D !== 0 || O !== 0;
			if (!this.isSurfaceAllowed(C, k)) return;
			let A = x + E.x * y, j = S + E.y * b, M = E.width * Math.abs(y), N = E.height * Math.abs(b), P = A, F = j, I = M, L = N;
			if (s && typeof s.matrixForScrollFactor == `function`) {
				let e = s.matrixForScrollFactor(D, O, this._tmpCamMat);
				P = (A * e.a + e.tx) * l, F = (j * e.d + e.ty) * l, I = M * Math.abs(e.a) * l, L = N * Math.abs(e.d) * l;
			}
			let R = ++m;
			e >= P && e <= P + I && t >= F && t <= F + L && (g > f || g === f && R >= p) && (f = g, p = R, u = T, d = this.showHoverRing && v && !w && ((_n$button6 = n.button) === null || _n$button6 === void 0 ? void 0 : _n$button6.focusRing) !== !1 ? {
				x: P,
				y: F,
				width: I,
				height: L
			} : null);
		};
		for (let e = 0; e < o.length; e++) {
			var _t$depth3, _t$surface4;
			let t = o[e];
			h(t, 0, 0, 1, 1, (_t$depth3 = t === null || t === void 0 ? void 0 : t.depth) !== null && _t$depth3 !== void 0 ? _t$depth3 : 0, (_t$surface4 = t === null || t === void 0 ? void 0 : t.surface) !== null && _t$surface4 !== void 0 ? _t$surface4 : null);
		}
		return {
			shape: u,
			buttonRect: d
		};
	}
	step(e) {
		if (!this._disposed) {
			if (this.ripples.length > 0 && e > 0) for (let t = this.ripples.length - 1; t >= 0; t--) this.ripples[t].ageMs += e, this.ripples[t].ageMs >= 320 && this.ripples.splice(t, 1);
			this.sync();
		}
	}
	sync() {
		var _e$isEditableFocused$, _e$isEditableFocused, _ref29, _this$overrideShape;
		var e;
		if (this._disposed) return;
		if (!this.enabled) {
			this._isVisible = !1, this.hoveredButtonRect = null, this.container.visible = !1, this.gfx.clear(), this.skinSprite && (this.skinSprite.visible = !1), this.host.setSystemCursorVisible(!0);
			return;
		}
		let t = this.resolveActiveDevice(), n = (_e$isEditableFocused$ = (_e$isEditableFocused = (e = this.host).isEditableFocused) === null || _e$isEditableFocused === void 0 ? void 0 : _e$isEditableFocused.call(e)) !== null && _e$isEditableFocused$ !== void 0 ? _e$isEditableFocused$ : !1, r = this.resolveGamepadPlugin();
		if (t === `touch` || n) {
			this._isVisible = !1, this.hoveredButtonRect = null, this.container.visible = !1, this.gfx.clear(), this.skinSprite && (this.skinSprite.visible = !1), this.host.setSystemCursorVisible(!0);
			return;
		}
		let i = !1, a = this.explicitFocusBounds;
		if (t === `gamepad` ? (r && r.cursor.visible && (this.renderX = r.cursor.x, this.renderY = r.cursor.y, this.renderDown = r.cursor.isDown, !a && r.cursor.focusedBounds && (a = r.cursor.focusedBounds), i = !0), this.host.setSystemCursorVisible(!this.mouseInside)) : this.mouseInside ? (this.renderX = this.mouseX, this.renderY = this.mouseY, this.renderDown = this.mouseDown, i = !0, this.host.setSystemCursorVisible(!1)) : this.host.setSystemCursorVisible(!0), !i && this.ripples.length === 0 && !a) {
			this._isVisible = !1, this.hoveredButtonRect = null, this.container.visible = !1, this.gfx.clear(), this.skinSprite && (this.skinSprite.visible = !1);
			return;
		}
		if (i) {
			let e = this.resolveHoveredSceneHit(this.renderX, this.renderY);
			this.hoveredShape = e.shape, !a && e.buttonRect && (a = e.buttonRect);
		} else this.hoveredShape = null;
		this.hoveredButtonRect = a;
		let o = (_ref29 = (_this$overrideShape = this.overrideShape) !== null && _this$overrideShape !== void 0 ? _this$overrideShape : this.hoveredShape) !== null && _ref29 !== void 0 ? _ref29 : this.baseShape;
		this.resolvedShape = o, o === `hidden` && (i = !1), this._isVisible = i, this.container.visible = i || this.ripples.length > 0 || a !== null, this.drawLayer(i, o, a);
	}
	drawLayer(e, t, n) {
		let r = this.gfx;
		r.clear(), n && n.width > 0 && n.height > 0 && (r.lineStyle(3.5, this.focusRingColor, 1), r.strokeRoundedRect(n.x - 4, n.y - 4, n.width + 8, n.height + 8, this.focusRingRadius));
		for (let e = 0; e < this.ripples.length; e++) {
			let t = this.ripples[e], n = Math.min(1, t.ageMs / 320);
			r.lineStyle(2, this.accentColor, (1 - n) * .85), r.strokeCircle(t.x, t.y, 5 + n * 20);
		}
		if (!e) {
			this.skinSprite && (this.skinSprite.visible = !1);
			return;
		}
		let i = this.renderDown ? .88 : 1, a = this.skins.get(t);
		if (a) {
			var _a$scale, _a$hotspotX, _a$hotspotY;
			this.skinSprite ? this.skinSprite.setTexture(a.texture, a.frame) : (this.skinSprite = this.scene.make.image(0, 0, a.texture, a.frame), this.skinSprite.setOrigin(0, 0), this.container.add(this.skinSprite));
			let e = this.skinSprite, t = ((_a$scale = a.scale) !== null && _a$scale !== void 0 ? _a$scale : 1) * i;
			e.visible = !0, a.width !== void 0 && a.height !== void 0 ? e.setDisplaySize(a.width * i, a.height * i) : e.setScale(t, t), a.tint !== void 0 && e.setTint(a.tint), e.x = this.renderX - ((_a$hotspotX = a.hotspotX) !== null && _a$hotspotX !== void 0 ? _a$hotspotX : 0) * t, e.y = this.renderY - ((_a$hotspotY = a.hotspotY) !== null && _a$hotspotY !== void 0 ? _a$hotspotY : 0) * t;
			return;
		}
		this.skinSprite && (this.skinSprite.visible = !1);
		let o = this.scale * i, s = this.renderX, c = this.renderY;
		switch (t) {
			case `crosshair`: {
				let e = 4 * o, t = 10 * o;
				r.lineStyle(4, this.outlineColor, .85), r.lineBetween(s - e - t, c, s - e, c), r.lineBetween(s + e, c, s + e + t, c), r.lineBetween(s, c - e - t, s, c - e), r.lineBetween(s, c + e, s, c + e + t), r.lineStyle(2, this.fillColor, 1), r.lineBetween(s - e - t, c, s - e, c), r.lineBetween(s + e, c, s + e + t, c), r.lineBetween(s, c - e - t, s, c - e), r.lineBetween(s, c + e, s, c + e + t), r.fillStyle(this.accentColor, 1), r.fillCircle(s, c, 2 * o);
				break;
			}
			case `grab`:
			case `grabbing`: {
				let e = (t === `grabbing` ? 6.5 : 8) * o;
				r.fillStyle(0, .3), r.fillCircle(s + 1.5, c + 2.5, e), r.fillStyle(this.fillColor, 1), r.fillCircle(s, c, e), r.lineStyle(2.2, this.outlineColor, 1), r.strokeCircle(s, c, e), r.fillStyle(this.accentColor, 1), r.fillCircle(s, c, 2.4 * o);
				break;
			}
			case `not-allowed`: {
				let e = 8.5 * o;
				r.fillStyle(988970, .65), r.fillCircle(s, c, e), r.lineStyle(2.6, 0xef4444, 1), r.strokeCircle(s, c, e);
				let t = e * .68;
				r.lineBetween(s - t, c - t, s + t, c + t);
				break;
			}
			case `pointer`: {
				let e = Ue.map(([e, t]) => ({
					x: s + e * o,
					y: c + t * o
				}));
				r.fillStyle(0, .35), r.fillPoints(e.map((e) => ({
					x: e.x + 2,
					y: e.y + 3
				})), !0), r.fillStyle(this.fillColor, 1), r.fillPoints(e, !0), r.lineStyle(2.4, this.outlineColor, 1), r.strokePoints(e, !0), r.fillStyle(this.accentColor, 1), r.fillCircle(s + 10.5 * o, c + 4.2 * o, 2.4 * o);
				break;
			}
			default: {
				let e = He.map(([e, t]) => ({
					x: s + e * o,
					y: c + t * o
				}));
				r.fillStyle(0, .35), r.fillPoints(e.map((e) => ({
					x: e.x + 2,
					y: e.y + 3
				})), !0), r.fillStyle(this.fillColor, 1), r.fillPoints(e, !0), r.lineStyle(2.5, this.outlineColor, 1), r.strokePoints(e, !0);
				break;
			}
		}
	}
	destroy() {
		var e, t;
		if (!this._disposed) {
			this._disposed = !0;
			for (let e = 0; e < this.teardowns.length; e++) try {
				this.teardowns[e]();
			} catch {}
			this.teardowns.length = 0, this.host.setSystemCursorVisible(!0), (e = (t = this.host).dispose) == null || e.call(t), this.scene._cursorLayer === this && (this.scene._cursorLayer = null), this.container.destroy(!0), this.skinSprite = null;
		}
	}
};
function Ge(e, t) {
	let n = e._cursorLayer;
	return n ? (t && n.configure(t), n) : new We(e, t);
}
var Ke = class e {
	constructor(t, n, r, a, o = !0, s = !1) {
		i(this, `id`, e.nextId++), i(this, `version`, 0), i(this, `texture`, void 0), i(this, `image`, void 0), i(this, `width`, void 0), i(this, `height`, void 0), i(this, `resolution`, 1), i(this, `filterMode`, void 0), i(this, `premultiplyAlpha`, !0), i(this, `glPremultiplyAlpha`, !0), i(this, `repeat`, !1), i(this, `glRepeat`, !1), i(this, `glTexture`, null), i(this, `glWidth`, 0), i(this, `glHeight`, 0), i(this, `dirty`, !0), i(this, `isRenderTarget`, void 0), i(this, `host`, void 0), this.texture = t, this.image = n, this.width = qe(n), this.height = Je(n), this.filterMode = r, this.premultiplyAlpha = o, this.glPremultiplyAlpha = o, this.isRenderTarget = s, this.host = a, !this.isRenderTarget && (a === null || a === void 0 ? void 0 : a.gl) && !a.contextLost && this.width > 0 && this.height > 0 && a.uploadTextureSource(this);
	}
	setFilter(e) {
		var _this$host;
		this.filterMode !== e && (this.filterMode = e, this.glTexture && ((_this$host = this.host) === null || _this$host === void 0 ? void 0 : _this$host.gl) && !this.host.contextLost && this.host.setTextureFilter(this));
	}
	setPremultiplyAlpha(e) {
		var _this$host2;
		let t = !!e;
		this.premultiplyAlpha !== t && (this.premultiplyAlpha = t, this.dirty = !0, this.glTexture && ((_this$host2 = this.host) === null || _this$host2 === void 0 ? void 0 : _this$host2.gl) && !this.host.contextLost && this.width > 0 && this.height > 0 && this.host.uploadTextureSource(this));
	}
	update() {
		var _this$host3;
		this.width = qe(this.image), this.height = Je(this.image), this.version++, this.dirty = !0, ((_this$host3 = this.host) === null || _this$host3 === void 0 ? void 0 : _this$host3.gl) && !this.host.contextLost && this.width > 0 && this.height > 0 && this.host.uploadTextureSource(this);
	}
	destroy() {
		this.glTexture && this.host && this.host.deleteTextureSource(this), this.glTexture = null, this.glWidth = 0, this.glHeight = 0, this.host = null;
	}
};
i(Ke, `nextId`, 1);
function qe(e) {
	return `naturalWidth` in e && e.naturalWidth ? e.naturalWidth : e.width || 0;
}
function Je(e) {
	return `naturalHeight` in e && e.naturalHeight ? e.naturalHeight : e.height || 0;
}
var Ye = class {
	constructor(e, t, n, r, a, o, s, c) {
		i(this, `texture`, void 0), i(this, `name`, void 0), i(this, `sourceIndex`, void 0), i(this, `source`, void 0), i(this, `index`, 0), i(this, `cutX`, 0), i(this, `cutY`, 0), i(this, `cutWidth`, 0), i(this, `cutHeight`, 0), i(this, `width`, 0), i(this, `height`, 0), i(this, `u0`, 0), i(this, `v0`, 0), i(this, `u1`, 1), i(this, `v1`, 1), i(this, `customPivot`, !1), i(this, `pivotX`, .5), i(this, `pivotY`, .5), i(this, `pixelPivotX`, 0), i(this, `pixelPivotY`, 0), i(this, `anchors`, null), i(this, `emissiveCenter`, null), i(this, `emissivePower`, 0), i(this, `actor`, null), i(this, `baseActor`, null), i(this, `clip`, null), i(this, `dir`, null), i(this, `animFrameIndex`, null), i(this, `animLoop`, void 0), i(this, `empty`, !1), this.texture = e, this.name = t, this.sourceIndex = n, this.source = e.source[n], this.setSize(o, s, r, a), c && this.applyMeta(c);
	}
	setSize(e, t, n = this.cutX, r = this.cutY) {
		return this.cutX = n, this.cutY = r, this.cutWidth = e, this.cutHeight = t, this.width = e, this.height = t, (e <= 0 || t <= 0) && (this.empty = !0), this.customPivot || (this.pixelPivotX = e * this.pivotX, this.pixelPivotY = t * this.pivotY), this.updateUVs(), this;
	}
	setPivot(e, t) {
		return this.customPivot = !0, this.pivotX = e, this.pivotY = t, this.pixelPivotX = this.width * e, this.pixelPivotY = this.height * t, this;
	}
	setPixelPivot(e, t) {
		return this.customPivot = !0, this.pixelPivotX = e, this.pixelPivotY = t, this.pivotX = this.width > 0 ? e / this.width : .5, this.pivotY = this.height > 0 ? t / this.height : .5, this;
	}
	setAnchor(e, t, n, r, i, a, o, s, c) {
		if (this.anchors || (this.anchors = Object.create(null)), typeof r == `number` && Number.isFinite(r)) {
			let l = typeof i == `number` && Number.isFinite(i) ? i >= 0 ? 1 : -1 : 1;
			typeof a == `number` && Number.isFinite(a) && typeof o == `number` && Number.isFinite(o) && typeof s == `number` && Number.isFinite(s) && typeof c == `number` && Number.isFinite(c) ? this.anchors[e] = [
				t,
				n,
				r,
				l,
				a,
				o,
				s,
				c
			] : this.anchors[e] = [
				t,
				n,
				r,
				l
			];
		} else this.anchors[e] = [t, n];
		return this;
	}
	getAnchor(e) {
		return this.anchors && Object.prototype.hasOwnProperty.call(this.anchors, e) ? this.anchors[e] : e === `emissive` && this.emissiveCenter ? this.emissiveCenter : null;
	}
	applyMeta(e) {
		var _e$pivotX, _e$pivotY, _e$actor2, _e$baseActor;
		if (typeof e.ax == `number` && typeof e.ay == `number` ? this.setPixelPivot(e.ax, e.ay) : (typeof e.pivotX == `number` || typeof e.pivotY == `number`) && this.setPivot((_e$pivotX = e.pivotX) !== null && _e$pivotX !== void 0 ? _e$pivotX : .5, (_e$pivotY = e.pivotY) !== null && _e$pivotY !== void 0 ? _e$pivotY : .5), e.anchors) for (let [t, n] of Object.entries(e.anchors)) Array.isArray(n) && n.length >= 2 && this.setAnchor(t, Number(n[0]) || 0, Number(n[1]) || 0, n.length >= 3 && typeof n[2] == `number` ? Number(n[2]) : void 0, n.length >= 4 && typeof n[3] == `number` ? Number(n[3]) : void 0, n.length >= 8 && typeof n[4] == `number` ? Number(n[4]) : void 0, n.length >= 8 && typeof n[5] == `number` ? Number(n[5]) : void 0, n.length >= 8 && typeof n[6] == `number` ? Number(n[6]) : void 0, n.length >= 8 && typeof n[7] == `number` ? Number(n[7]) : void 0);
		Array.isArray(e.emissiveCenter) && e.emissiveCenter.length >= 2 && (this.emissiveCenter = [Number(e.emissiveCenter[0]) || 0, Number(e.emissiveCenter[1]) || 0]), typeof e.emissivePower == `number` && (this.emissivePower = e.emissivePower);
		let t = (_e$actor2 = e.actor) !== null && _e$actor2 !== void 0 ? _e$actor2 : e.char;
		typeof t == `string` && t.length > 0 && (this.actor = t);
		let n = (_e$baseActor = e.baseActor) !== null && _e$baseActor !== void 0 ? _e$baseActor : e.baseChar;
		return typeof n == `string` && n.length > 0 && (this.baseActor = n), typeof e.clip == `string` && e.clip.length > 0 && (this.clip = e.clip), (typeof e.dir == `number` || typeof e.dir == `string`) && (this.dir = e.dir), typeof e.frame == `number` && Number.isFinite(e.frame) && (this.animFrameIndex = e.frame), typeof e.loop == `boolean` && (this.animLoop = e.loop), typeof e.empty == `boolean` ? this.empty = e.empty : this.cutWidth <= 1 && this.cutHeight <= 1 && (this.empty = !0), this;
	}
	updateUVs() {
		let e = this.source.width || 1, t = this.source.height || 1;
		this.u0 = this.cutX / e, this.v0 = this.cutY / t, this.u1 = (this.cutX + this.cutWidth) / e, this.v1 = (this.cutY + this.cutHeight) / t;
	}
}, Xe = class {
	constructor(e, t, n, r, a, o = !0, s = !1) {
		i(this, `manager`, void 0), i(this, `key`, void 0), i(this, `source`, void 0), i(this, `frames`, Object.create(null)), i(this, `frameList`, []), i(this, `atlasYaw`, null), i(this, `atlasPitch`, null), i(this, `atlasScale`, null), i(this, `hostRef`, void 0), i(this, `defaultPremultiply`, void 0), this.manager = e, this.key = t, this.hostRef = a, this.defaultPremultiply = o;
		let c = Array.isArray(n) ? n : [n];
		this.source = c.map((e, t) => new Ke(this, e, r, a, o, t === 0 && s));
		let l = this.source[0];
		if (l && this.add(`__BASE`, 0, 0, 0, l.width, l.height), this.source.length > 1) for (let e = 0; e < this.source.length; e++) {
			let t = this.source[e];
			this.add(`__PAGE_${e}`, e, 0, 0, t.width, t.height);
		}
	}
	get pageCount() {
		return this.source.length;
	}
	addSource(e, t, n) {
		var _ref30, _this$source$;
		let r = this.source.length, i = (_ref30 = t !== null && t !== void 0 ? t : (_this$source$ = this.source[0]) === null || _this$source$ === void 0 ? void 0 : _this$source$.filterMode) !== null && _ref30 !== void 0 ? _ref30 : s.LINEAR, a = n !== null && n !== void 0 ? n : this.defaultPremultiply, o = new Ke(this, e, i, this.hostRef, a, !1);
		return this.source.push(o), r === 1 && this.source[0] && !this.has(`__PAGE_0`) && this.add(`__PAGE_0`, 0, 0, 0, this.source[0].width, this.source[0].height), this.add(`__PAGE_${r}`, r, 0, 0, o.width, o.height), o;
	}
	add(e, t, n, r, i, a, o) {
		let s = new Ye(this, e, t, n, r, i, a, o), c = String(e), l = this.frames[c];
		return l ? (s.index = l.index, this.frameList[l.index] = s) : (s.index = this.frameList.length, this.frameList.push(s)), this.frames[c] = s, s;
	}
	frameIdOf(e = `__BASE`) {
		return typeof e == `number` && e < 0 ? e : -1 - this.get(e).index;
	}
	has(e) {
		if (typeof e == `number` && e < 0) {
			let t = -1 - e;
			return t >= 0 && t < this.frameList.length;
		}
		return Object.prototype.hasOwnProperty.call(this.frames, String(e));
	}
	get(e = `__BASE`) {
		var _this$frameList, _this$frames$t;
		if (typeof e == `number` && e < 0) return (_this$frameList = this.frameList[-1 - e]) !== null && _this$frameList !== void 0 ? _this$frameList : this.frames.__BASE;
		let t = String(e);
		return (_this$frames$t = this.frames[t]) !== null && _this$frames$t !== void 0 ? _this$frames$t : this.frames.__BASE;
	}
	remove(e) {
		let t = String(e);
		return t === `__BASE` || !Object.prototype.hasOwnProperty.call(this.frames, t) ? !1 : (delete this.frames[t], !0);
	}
	setFilter(e) {
		for (let t = 0; t < this.source.length; t++) this.source[t].setFilter(e);
		return this;
	}
	setPremultiplyAlpha(e) {
		for (let t = 0; t < this.source.length; t++) this.source[t].setPremultiplyAlpha(e);
		return this;
	}
	getSourceImage(e = 0) {
		return this.source[e].image;
	}
	destroy() {
		for (let e = 0; e < this.source.length; e++) this.source[e].destroy();
		for (let e of Object.keys(this.frames)) delete this.frames[e];
	}
}, Ze = class extends Xe {
	constructor(e, t, n, r, a) {
		super(e, t, n, r, a), i(this, `canvas`, void 0), i(this, `context`, void 0), this.canvas = n;
		let o = n.getContext(`2d`, { willReadFrequently: !0 });
		if (!o) throw Error(`Stage2D: failed to acquire 2d context for CanvasTexture "${t}"`);
		this.context = o;
	}
	getContext() {
		return this.context;
	}
	refresh() {
		let e = this.source[0], t = e.width !== this.canvas.width || e.height !== this.canvas.height;
		if (e.update(), t) {
			let e = this.frames.__BASE;
			e && e.setSize(this.canvas.width, this.canvas.height, 0, 0);
			for (let e of Object.keys(this.frames)) e !== `__BASE` && this.frames[e].updateUVs();
		}
		return this;
	}
}, Qe = class {
	constructor(e, t, n) {
		i(this, `list`, Object.create(null)), i(this, `defaultFilter`, void 0), i(this, `host`, void 0), i(this, `doc`, void 0), this.defaultFilter = e ? s.NEAREST : s.LINEAR, this.host = t, this.doc = n !== null && n !== void 0 ? n : typeof document < `u` ? document : null, this.initBuiltins();
	}
	initBuiltins() {
		var _e$getContext$call, _e$getContext, _t$getContext$call, _t$getContext;
		let e = this.doc.createElement(`canvas`);
		e.width = 1, e.height = 1, ((_e$getContext$call = (_e$getContext = e.getContext) === null || _e$getContext === void 0 ? void 0 : _e$getContext.call(e, `2d`, { willReadFrequently: !0 })) !== null && _e$getContext$call !== void 0 ? _e$getContext$call : null) ? this.addCanvas(`__DEFAULT`, e) : this.addImage(`__DEFAULT`, {
			width: 1,
			height: 1,
			data: new Uint8Array(4)
		});
		let t = this.doc.createElement(`canvas`);
		t.width = 2, t.height = 2;
		let n = (_t$getContext$call = (_t$getContext = t.getContext) === null || _t$getContext === void 0 ? void 0 : _t$getContext.call(t, `2d`, { willReadFrequently: !0 })) !== null && _t$getContext$call !== void 0 ? _t$getContext$call : null;
		n ? (n.fillStyle = m(u, 1), n.fillRect(0, 0, 2, 2), this.addCanvas(`__WHITE`, t)) : this.addImage(`__WHITE`, {
			width: 2,
			height: 2,
			data: new Uint8Array(16).fill(255)
		});
	}
	exists(e) {
		return Object.prototype.hasOwnProperty.call(this.list, e);
	}
	get(e) {
		var _this$list$e;
		return (_this$list$e = this.list[e]) !== null && _this$list$e !== void 0 ? _this$list$e : this.list.__DEFAULT;
	}
	addImage(e, t, n) {
		var _n$filterMode, _n$premultiplyAlpha, _n$isRenderTarget;
		if (!t || Array.isArray(t) && t.length === 0) return null;
		this.exists(e) && this.remove(e);
		let r = (_n$filterMode = n === null || n === void 0 ? void 0 : n.filterMode) !== null && _n$filterMode !== void 0 ? _n$filterMode : this.defaultFilter, i = (_n$premultiplyAlpha = n === null || n === void 0 ? void 0 : n.premultiplyAlpha) !== null && _n$premultiplyAlpha !== void 0 ? _n$premultiplyAlpha : !0, a = (_n$isRenderTarget = n === null || n === void 0 ? void 0 : n.isRenderTarget) !== null && _n$isRenderTarget !== void 0 ? _n$isRenderTarget : !1, o = new Xe(this, e, t, r, this.host, i, a);
		return this.list[e] = o, o;
	}
	addCanvas(e, t) {
		if (!t) return null;
		this.exists(e) && this.remove(e);
		let n = new Ze(this, e, t, this.defaultFilter, this.host);
		return this.list[e] = n, n;
	}
	createCanvas(e, t, n) {
		let r = this.doc.createElement(`canvas`);
		return r.width = Math.max(1, Math.round(t)), r.height = Math.max(1, Math.round(n)), this.addCanvas(e, r);
	}
	addSpriteSheet(e, t, n) {
		var _n$margin, _n$spacing;
		let r = this.addImage(e, t);
		if (!r) return null;
		let i = Math.max(1, Math.floor(n.frameWidth)), a = Math.max(1, Math.floor(n.frameHeight)), o = (_n$margin = n.margin) !== null && _n$margin !== void 0 ? _n$margin : 0, s = (_n$spacing = n.spacing) !== null && _n$spacing !== void 0 ? _n$spacing : 0, c = r.source[0].width, l = r.source[0].height, u = i + s, d = a + s, f = Math.floor((c - o * 2 + s) / u), p = Math.floor((l - o * 2 + s) / d), m = 0;
		for (let e = 0; e < p; e++) for (let t = 0; t < f; t++) r.add(m++, 0, o + t * u, o + e * d, i, a);
		return r;
	}
	addAtlas(e, t, n, r) {
		var _a$frames;
		let i = this.addImage(e, t, r);
		if (!i || !n) return i;
		let a = n.json && typeof n.json == `object` ? n.json : n;
		typeof a.yaw == `number` && Number.isFinite(a.yaw) && (i.atlasYaw = a.yaw), typeof a.pitch == `number` && Number.isFinite(a.pitch) && (i.atlasPitch = a.pitch), typeof a.scale == `number` && Number.isFinite(a.scale) && (i.atlasScale = a.scale);
		let o = Math.max(0, i.source.length - 1), s = (e, t) => {
			let n = typeof e == `number` && Number.isFinite(e) ? Math.floor(e) : t;
			return n < 0 ? 0 : n > o ? o : n;
		}, c = null, l = null, u = new Map(), d = (e, t, n, r, a, o) => {
			if (typeof o == `boolean`) return o;
			if (r <= 1 && a <= 1) return !0;
			if (r > 64 || a > 64) return !1;
			let s = `${e}:${t},${n},${r},${a}`, d = u.get(s);
			if (d !== void 0) return d;
			let f = !1;
			try {
				var _c$getContext, _i$source$e;
				l === null && (this.doc && typeof this.doc.createElement == `function` ? (c = this.doc.createElement(`canvas`), c.width = 64, c.height = 64, l = (_c$getContext = c.getContext(`2d`, { willReadFrequently: !0 })) !== null && _c$getContext !== void 0 ? _c$getContext : !1) : l = !1);
				let o = (_i$source$e = i.source[e]) === null || _i$source$e === void 0 ? void 0 : _i$source$e.image;
				if (l && o) {
					l.clearRect(0, 0, r, a), l.drawImage(o, t, n, r, a, 0, 0, r, a);
					let e = l.getImageData(0, 0, r, a).data, i = !0;
					for (let t = 3; t < e.length; t += 4) if (e[t] !== 0) {
						i = !1;
						break;
					}
					f = i;
				}
			} catch {
				f = !1;
			}
			return u.set(s, f), f;
		}, f = (e, t, n) => {
			var _t$page, _t$w, _t$h;
			if (!t || typeof t != `object`) return;
			let r = s((_t$page = t.page) !== null && _t$page !== void 0 ? _t$page : t.sourceIndex, n);
			if (t.frame && typeof t.frame == `object` && typeof t.frame.w == `number`) {
				let n = t.frame, a = Number(n.x) || 0, o = Number(n.y) || 0, s = Number(n.w) || 0, c = Number(n.h) || 0, l = {
					baseChar: t.baseChar,
					baseActor: t.baseActor,
					empty: d(r, a, o, s, c, t.empty)
				};
				if (t.pivot && typeof t.pivot.x == `number` && typeof t.pivot.y == `number`) {
					let e = Number(t.pivot.x), n = Number(t.pivot.y);
					t.trimmed && t.sourceSize && t.spriteSourceSize && typeof t.sourceSize.w == `number` && typeof t.spriteSourceSize.x == `number` ? (l.ax = t.sourceSize.w * e - t.spriteSourceSize.x, l.ay = t.sourceSize.h * n - t.spriteSourceSize.y) : (l.pivotX = e, l.pivotY = n);
				}
				t.anchors && (l.anchors = t.anchors), i.add(e, r, a, o, s, c, l);
				return;
			}
			let a = Number(t.x) || 0, o = Number(t.y) || 0, c = Number((_t$w = t.w) !== null && _t$w !== void 0 ? _t$w : t.width) || 0, l = Number((_t$h = t.h) !== null && _t$h !== void 0 ? _t$h : t.height) || 0;
			i.add(e, r, a, o, c, l, {
				ax: typeof t.ax == `number` ? t.ax : void 0,
				ay: typeof t.ay == `number` ? t.ay : void 0,
				pivotX: typeof t.pivotX == `number` ? t.pivotX : void 0,
				pivotY: typeof t.pivotY == `number` ? t.pivotY : void 0,
				anchors: t.anchors,
				emissiveCenter: t.emissiveCenter,
				emissivePower: t.emissivePower,
				char: t.char,
				actor: t.actor,
				baseChar: t.baseChar,
				baseActor: t.baseActor,
				clip: t.clip,
				dir: t.dir,
				frame: typeof t.frame == `number` ? t.frame : void 0,
				frames: t.frames,
				loop: t.loop,
				empty: d(r, a, o, c, l, t.empty)
			});
		}, p = (e, t) => {
			if (e) {
				if (Array.isArray(e)) for (let n = 0; n < e.length; n++) {
					var _ref31, _ref32, _r$filename;
					let r = e[n], i = String((_ref31 = (_ref32 = (_r$filename = r === null || r === void 0 ? void 0 : r.filename) !== null && _r$filename !== void 0 ? _r$filename : r === null || r === void 0 ? void 0 : r.name) !== null && _ref32 !== void 0 ? _ref32 : r === null || r === void 0 ? void 0 : r.key) !== null && _ref31 !== void 0 ? _ref31 : n);
					f(i, r, t);
				}
				else if (typeof e == `object`) for (let [n, r] of Object.entries(e)) f(n, r, t);
			}
		}, m = Array.isArray(a.textures) ? a.textures : Array.isArray(n.textures) ? n.textures : Array.isArray(a.pages) ? a.pages : Array.isArray(n.pages) ? n.pages : null;
		if (m) for (let e = 0; e < m.length; e++) {
			let t = m[e];
			t && typeof t == `object` && t.frames && p(t.frames, e);
		}
		let h = (_a$frames = a.frames) !== null && _a$frames !== void 0 ? _a$frames : n.frames;
		return h && p(h, 0), i;
	}
	remove(e) {
		if (!this.exists(e)) return !1;
		let t = this.list[e];
		delete this.list[e];
		try {
			t.destroy();
		} catch {}
		return !0;
	}
	invalidateAllGl() {
		for (let e of Object.keys(this.list)) {
			let t = this.list[e];
			for (let e = 0; e < t.source.length; e++) t.source[e].glTexture = null, t.source[e].glWidth = 0, t.source[e].glHeight = 0, t.source[e].dirty = !0;
		}
	}
	destroy() {
		for (let e of Object.keys(this.list)) {
			try {
				this.list[e].destroy();
			} catch {}
			delete this.list[e];
		}
		this.host = null;
	}
}, $e = 4096, et = $e * 4, tt = 18, nt = 72, rt = `precision highp float;
uniform vec2 uResolution;
attribute vec2 aPos;
attribute vec2 aLocal;
attribute vec3 aSizeGlint;
attribute vec4 aRadii;
attribute vec4 aParams;
attribute vec4 aFill;
attribute vec4 aBorder;
attribute vec4 aGlint;
varying vec2 vLocal;
varying vec3 vSizeGlint;
varying vec4 vRadii;
varying vec4 vParams;
varying vec4 vFill;
varying vec4 vBorder;
varying vec4 vGlint;
void main() {
  vec2 clip = (aPos / uResolution) * 2.0 - 1.0;
  gl_Position = vec4(clip.x, -clip.y, 0.0, 1.0);
  vLocal = aLocal;
  vSizeGlint = aSizeGlint;
  vRadii = aRadii;
  vParams = aParams;
  vFill = aFill;
  vBorder = aBorder;
  vGlint = aGlint;
}`, it = `precision highp float;
varying vec2 vLocal;
varying vec3 vSizeGlint;
varying vec4 vRadii;
varying vec4 vParams;
varying vec4 vFill;
varying vec4 vBorder;
varying vec4 vGlint;
float sdRoundedBox(vec2 p, vec2 b, vec4 r) {
  vec2 rr = (p.x > 0.0) ? r.xy : r.zw;
  float rad = (p.y > 0.0) ? rr.y : rr.x;
  vec2 q = abs(p) - b + rad;
  return min(max(q.x, q.y), 0.0) + length(max(q, 0.0)) - rad;
}
void main() {
  vec2 halfSize = vSizeGlint.xy * 0.5;
  float glintH = vSizeGlint.z;
  float borderW = vParams.x;
  float pixelStep = vParams.y;
  float pxScale = max(vParams.z, 0.001);
  float openSide = vParams.w;
  vec2 samplePos = vLocal;
  if (pixelStep > 0.0) {
    samplePos = (floor(samplePos / pixelStep) + 0.5) * pixelStep;
  }
  vec2 p = samplePos - halfSize;
  vec2 effHalf = halfSize;
  if (openSide != 0.0) {
    float ext = borderW + 2.0;
    effHalf.x += ext * 0.5;
    p.x += openSide * ext * 0.5;
  }
  float d = sdRoundedBox(p, effHalf, vRadii);
  float aa = 0.5 / pxScale;
  float outerCov;
  float innerCov;
  if (pixelStep > 0.0) {
    outerCov = (d <= 0.0) ? 1.0 : 0.0;
    innerCov = (borderW > 0.0) ? ((d <= -borderW) ? 1.0 : 0.0) : outerCov;
  } else {
    outerCov = 1.0 - smoothstep(-aa, aa, d);
    innerCov = (borderW > 0.0) ? (1.0 - smoothstep(-aa, aa, d + borderW)) : outerCov;
  }
  if (outerCov <= 0.0) discard;
  float fillCov = innerCov;
  float borderCov = (borderW > 0.0) ? max(0.0, outerCov - innerCov) : 0.0;
  vec4 fillColor = vFill;
  if (glintH > 0.0 && vGlint.a > 0.0 && fillCov > 0.0) {
    float glintBottom = -halfSize.y + borderW + glintH;
    float glintCov = (pixelStep > 0.0) ? ((p.y <= glintBottom) ? 1.0 : 0.0) : (1.0 - smoothstep(-aa, aa, p.y - glintBottom));
    fillColor.rgb = mix(fillColor.rgb, vGlint.rgb, vGlint.a * glintCov);
  }
  vec4 cFill = vec4(fillColor.rgb * fillColor.a, fillColor.a);
  vec4 cBorder = vec4(vBorder.rgb * vBorder.a, vBorder.a);
  vec4 outColor = cFill * fillCov + cBorder * borderCov;
  if (outColor.a <= 0.0) discard;
  gl_FragColor = outColor;
}`;
function at(e, t, n) {
	let r = e.createShader(t);
	if (!r) throw Error(`Stage2D SDF: createShader failed`);
	if (e.shaderSource(r, n), e.compileShader(r), !e.getShaderParameter(r, e.COMPILE_STATUS)) {
		let t = e.getShaderInfoLog(r) || `unknown`;
		throw e.deleteShader(r), Error(`Stage2D SDF shader compile error: ${t}`);
	}
	return r;
}
var ot = class {
	constructor(e, t, n) {
		i(this, `gl`, void 0), i(this, `isWebGL2`, void 0), i(this, `program`, null), i(this, `uResolution`, null), i(this, `vbo`, null), i(this, `vao`, null), i(this, `quadIbo`, null), i(this, `vertBuf`, new ArrayBuffer(et * nt)), i(this, `vertF32`, new Float32Array(this.vertBuf)), i(this, `vertU32`, new Uint32Array(this.vertBuf)), i(this, `panelCount`, 0), i(this, `lastResW`, -1), i(this, `lastResH`, -1), i(this, `framePanels`, 0), i(this, `frameDraws`, 0), this.gl = e, this.isWebGL2 = t, this.initGl(n);
	}
	get pending() {
		return this.panelCount;
	}
	resetFrameStats() {
		this.framePanels = 0, this.frameDraws = 0;
	}
	initGl(e) {
		let t = this.gl;
		this.quadIbo = e;
		let n = at(t, t.VERTEX_SHADER, rt), r = at(t, t.FRAGMENT_SHADER, it), i = t.createProgram();
		if (!i) throw Error(`Stage2D SDF: createProgram failed`);
		if (t.attachShader(i, n), t.attachShader(i, r), t.bindAttribLocation(i, 0, `aPos`), t.bindAttribLocation(i, 1, `aLocal`), t.bindAttribLocation(i, 2, `aSizeGlint`), t.bindAttribLocation(i, 3, `aRadii`), t.bindAttribLocation(i, 4, `aParams`), t.bindAttribLocation(i, 5, `aFill`), t.bindAttribLocation(i, 6, `aBorder`), t.bindAttribLocation(i, 7, `aGlint`), t.linkProgram(i), t.deleteShader(n), t.deleteShader(r), !t.getProgramParameter(i, t.LINK_STATUS)) {
			let e = t.getProgramInfoLog(i) || `unknown`;
			throw t.deleteProgram(i), Error(`Stage2D SDF program link error: ${e}`);
		}
		this.program = i, this.uResolution = t.getUniformLocation(i, `uResolution`), this.lastResW = -1, this.lastResH = -1;
		let a = t.createBuffer();
		if (!a) throw Error(`Stage2D SDF: createBuffer failed`);
		if (this.vbo = a, t.bindBuffer(t.ARRAY_BUFFER, a), t.bufferData(t.ARRAY_BUFFER, this.vertBuf.byteLength, t.STREAM_DRAW), this.isWebGL2) {
			let n = t, r = n.createVertexArray();
			this.vao = r, n.bindVertexArray(r), n.bindBuffer(t.ARRAY_BUFFER, a), n.bindBuffer(t.ELEMENT_ARRAY_BUFFER, e), this.setupAttribs(), n.bindVertexArray(null);
		}
	}
	setupAttribs() {
		let e = this.gl;
		e.enableVertexAttribArray(0), e.vertexAttribPointer(0, 2, e.FLOAT, !1, nt, 0), e.enableVertexAttribArray(1), e.vertexAttribPointer(1, 2, e.FLOAT, !1, nt, 8), e.enableVertexAttribArray(2), e.vertexAttribPointer(2, 3, e.FLOAT, !1, nt, 16), e.enableVertexAttribArray(3), e.vertexAttribPointer(3, 4, e.FLOAT, !1, nt, 28), e.enableVertexAttribArray(4), e.vertexAttribPointer(4, 4, e.FLOAT, !1, nt, 44), e.enableVertexAttribArray(5), e.vertexAttribPointer(5, 4, e.UNSIGNED_BYTE, !0, nt, 60), e.enableVertexAttribArray(6), e.vertexAttribPointer(6, 4, e.UNSIGNED_BYTE, !0, nt, 64), e.enableVertexAttribArray(7), e.vertexAttribPointer(7, 4, e.UNSIGNED_BYTE, !0, nt, 68);
	}
	push(e, t, n, r, i, a, o, s, c, l, u, d, f, p, m, g, _, v, y, b, x) {
		this.panelCount >= $e && this.flush(b, x);
		let S = Math.min(r, i) * .5, C = Math.max(0, Math.min(o, S)), w = Math.max(0, Math.min(s, S)), T = Math.max(0, Math.min(a, S)), E = Math.max(0, Math.min(c, S)), D = Math.max(0, Math.min(p, S)), O = m > 0 ? m : 0, k = v > 0 && y > 0 ? Math.max(0, Math.min(y, Math.max(0, i - D * 2))) : 0, A = Math.hypot(e.a, e.b), j = Math.hypot(e.c, e.d), M = Math.max(.001, Math.min(A, j)), N = O > 0 ? 0 : 1 / M, P = g > 0 ? 0 : N, F = g < 0 ? 0 : N, I = -t - P, L = -n - N, R = r - t + F, z = i - n + N, ee = -P, B = -N, V = r + F, H = i + N, U = e.a, W = e.b, te = e.c, ne = e.d, re = e.tx, ie = e.ty, ae = h(l, u), oe = h(d, f), se = k > 0 ? h(_, v) : 0, G = this.vertF32, ce = this.vertU32, K = this.panelCount * 4 * tt;
		G[K] = U * I + te * L + re, G[K + 1] = W * I + ne * L + ie, G[K + 2] = ee, G[K + 3] = B, G[K + 4] = r, G[K + 5] = i, G[K + 6] = k, G[K + 7] = C, G[K + 8] = w, G[K + 9] = T, G[K + 10] = E, G[K + 11] = D, G[K + 12] = O, G[K + 13] = M, G[K + 14] = g, ce[K + 15] = ae, ce[K + 16] = oe, ce[K + 17] = se, K += tt, G[K] = U * R + te * L + re, G[K + 1] = W * R + ne * L + ie, G[K + 2] = V, G[K + 3] = B, G[K + 4] = r, G[K + 5] = i, G[K + 6] = k, G[K + 7] = C, G[K + 8] = w, G[K + 9] = T, G[K + 10] = E, G[K + 11] = D, G[K + 12] = O, G[K + 13] = M, G[K + 14] = g, ce[K + 15] = ae, ce[K + 16] = oe, ce[K + 17] = se, K += tt, G[K] = U * R + te * z + re, G[K + 1] = W * R + ne * z + ie, G[K + 2] = V, G[K + 3] = H, G[K + 4] = r, G[K + 5] = i, G[K + 6] = k, G[K + 7] = C, G[K + 8] = w, G[K + 9] = T, G[K + 10] = E, G[K + 11] = D, G[K + 12] = O, G[K + 13] = M, G[K + 14] = g, ce[K + 15] = ae, ce[K + 16] = oe, ce[K + 17] = se, K += tt, G[K] = U * I + te * z + re, G[K + 1] = W * I + ne * z + ie, G[K + 2] = ee, G[K + 3] = H, G[K + 4] = r, G[K + 5] = i, G[K + 6] = k, G[K + 7] = C, G[K + 8] = w, G[K + 9] = T, G[K + 10] = E, G[K + 11] = D, G[K + 12] = O, G[K + 13] = M, G[K + 14] = g, ce[K + 15] = ae, ce[K + 16] = oe, ce[K + 17] = se, this.panelCount++;
	}
	pushSimple(e, t, n, r, i, a, o, s, c, l, u = 0) {
		let d = Math.min(i, a) * .5, f = o <= 0 ? 0 : o >= d ? d : o, p = l <= 0 ? 0 : l >= d ? d : l, m = u > 0 ? u : 0, h = m > 0 ? 0 : 1 / t, g = n - h, _ = r - h, v = n + i + h, y = r + a + h, b = -h, x = -h, S = i + h, C = a + h, w = e.a, T = e.b, E = e.c, D = e.d, O = e.tx, k = e.ty, A = this.vertF32, j = this.vertU32, M = this.panelCount * 4 * tt;
		A[M] = w * g + E * _ + O, A[M + 1] = T * g + D * _ + k, A[M + 2] = b, A[M + 3] = x, A[M + 4] = i, A[M + 5] = a, A[M + 6] = 0, A[M + 7] = f, A[M + 8] = f, A[M + 9] = f, A[M + 10] = f, A[M + 11] = p, A[M + 12] = m, A[M + 13] = t, A[M + 14] = 0, j[M + 15] = s, j[M + 16] = c, j[M + 17] = 0, M += tt, A[M] = w * v + E * _ + O, A[M + 1] = T * v + D * _ + k, A[M + 2] = S, A[M + 3] = x, A[M + 4] = i, A[M + 5] = a, A[M + 6] = 0, A[M + 7] = f, A[M + 8] = f, A[M + 9] = f, A[M + 10] = f, A[M + 11] = p, A[M + 12] = m, A[M + 13] = t, A[M + 14] = 0, j[M + 15] = s, j[M + 16] = c, j[M + 17] = 0, M += tt, A[M] = w * v + E * y + O, A[M + 1] = T * v + D * y + k, A[M + 2] = S, A[M + 3] = C, A[M + 4] = i, A[M + 5] = a, A[M + 6] = 0, A[M + 7] = f, A[M + 8] = f, A[M + 9] = f, A[M + 10] = f, A[M + 11] = p, A[M + 12] = m, A[M + 13] = t, A[M + 14] = 0, j[M + 15] = s, j[M + 16] = c, j[M + 17] = 0, M += tt, A[M] = w * g + E * y + O, A[M + 1] = T * g + D * y + k, A[M + 2] = b, A[M + 3] = C, A[M + 4] = i, A[M + 5] = a, A[M + 6] = 0, A[M + 7] = f, A[M + 8] = f, A[M + 9] = f, A[M + 10] = f, A[M + 11] = p, A[M + 12] = m, A[M + 13] = t, A[M + 14] = 0, j[M + 15] = s, j[M + 16] = c, j[M + 17] = 0, this.panelCount++;
	}
	flush(e, t) {
		let n = this.panelCount;
		if (n === 0 || !this.program || !this.vbo || !this.quadIbo) return !1;
		let r = this.gl;
		return r.useProgram(this.program), this.uResolution && (this.lastResW !== e || this.lastResH !== t) && (r.uniform2f(this.uResolution, e, t), this.lastResW = e, this.lastResH = t), this.isWebGL2 && this.vao ? (r.bindVertexArray(this.vao), r.bindBuffer(r.ARRAY_BUFFER, this.vbo)) : (r.bindBuffer(r.ARRAY_BUFFER, this.vbo), r.bindBuffer(r.ELEMENT_ARRAY_BUFFER, this.quadIbo), this.setupAttribs()), r.bufferData(r.ARRAY_BUFFER, this.vertF32.subarray(0, n * 4 * tt), r.STREAM_DRAW), r.drawElements(r.TRIANGLES, n * 6, r.UNSIGNED_SHORT, 0), this.framePanels += n, this.frameDraws++, this.panelCount = 0, !0;
	}
	onContextLost() {
		this.panelCount = 0, this.lastResW = -1, this.lastResH = -1, this.program = null, this.uResolution = null, this.vbo = null, this.vao = null, this.quadIbo = null;
	}
	destroy(e) {
		if (this.panelCount = 0, !e) try {
			let e = this.gl;
			this.isWebGL2 && this.vao && e.deleteVertexArray(this.vao), this.vbo && e.deleteBuffer(this.vbo), this.program && e.deleteProgram(this.program);
		} catch {}
		this.vao = null, this.vbo = null, this.program = null, this.uResolution = null, this.quadIbo = null;
	}
}, st = 2048, ct = st * 4, lt = 9, ut = 36, dt = `precision highp float;
uniform vec2 uResolution;
attribute vec2 aPos;
attribute vec2 aUv;
attribute vec3 aParams;
attribute vec4 aFill;
attribute vec4 aOutline;
varying vec2 vUv;
varying vec3 vParams;
varying vec4 vFill;
varying vec4 vOutline;
void main() {
  vec2 clip = (aPos / uResolution) * 2.0 - 1.0;
  gl_Position = vec4(clip.x, -clip.y, 0.0, 1.0);
  vUv = aUv;
  vParams = aParams;
  vFill = aFill;
  vOutline = aOutline;
}`, ft = `precision highp float;
uniform sampler2D uAtlas;
varying vec2 vUv;
varying vec3 vParams;
varying vec4 vFill;
varying vec4 vOutline;
float median3(float r, float g, float b) {
  return max(min(r, g), min(max(r, g), b));
}
void main() {
  vec4 mtsdf = texture2D(uAtlas, vUv);
  float screenPxRange = max(vParams.x, 1.0);
  float outlinePx = vParams.y;
  float edgeBias = vParams.z;
  float msdfSd = (median3(mtsdf.r, mtsdf.g, mtsdf.b) - 0.5 + edgeBias) * screenPxRange;
  float fillCov = clamp(msdfSd + 0.5, 0.0, 1.0);
  vec4 cFill = vec4(vFill.rgb * vFill.a, vFill.a);
  vec4 outColor;
  if (outlinePx > 0.0 && vOutline.a > 0.0) {
    float trueSd = (mtsdf.a - 0.5 + edgeBias) * screenPxRange;
    float outerCov = clamp(trueSd + outlinePx + 0.5, 0.0, 1.0);
    if (outerCov <= 0.0 && fillCov <= 0.0) discard;
    float borderCov = max(0.0, outerCov - fillCov);
    vec4 cOutline = vec4(vOutline.rgb * vOutline.a, vOutline.a);
    outColor = cFill * fillCov + cOutline * borderCov;
  } else {
    if (fillCov <= 0.0) discard;
    outColor = cFill * fillCov;
  }
  if (outColor.a <= 0.0) discard;
  gl_FragColor = outColor;
}`;
function pt(e, t, n) {
	let r = e.createShader(t);
	if (!r) throw Error(`Stage2D MSDF: createShader failed`);
	if (e.shaderSource(r, n), e.compileShader(r), !e.getShaderParameter(r, e.COMPILE_STATUS)) {
		let t = e.getShaderInfoLog(r) || `unknown`;
		throw e.deleteShader(r), Error(`Stage2D MSDF shader compile error: ${t}`);
	}
	return r;
}
var mt = class {
	constructor(e, t, n, r) {
		i(this, `gl`, void 0), i(this, `isWebGL2`, void 0), i(this, `bindSlot0`, void 0), i(this, `program`, null), i(this, `uResolution`, null), i(this, `vbo`, null), i(this, `vao`, null), i(this, `quadIbo`, null), i(this, `vertBuf`, new ArrayBuffer(ct * ut)), i(this, `vertF32`, new Float32Array(this.vertBuf)), i(this, `vertU32`, new Uint32Array(this.vertBuf)), i(this, `iconCount`, 0), i(this, `curTex`, null), i(this, `lastResW`, -1), i(this, `lastResH`, -1), i(this, `frameIcons`, 0), i(this, `frameDraws`, 0), this.gl = e, this.isWebGL2 = t, this.bindSlot0 = r, this.initGl(n);
	}
	get pending() {
		return this.iconCount;
	}
	resetFrameStats() {
		this.frameIcons = 0, this.frameDraws = 0;
	}
	initGl(e) {
		let t = this.gl;
		this.quadIbo = e;
		let n = pt(t, t.VERTEX_SHADER, dt), r = pt(t, t.FRAGMENT_SHADER, ft), i = t.createProgram();
		if (!i) throw Error(`Stage2D MSDF: createProgram failed`);
		if (t.attachShader(i, n), t.attachShader(i, r), t.bindAttribLocation(i, 0, `aPos`), t.bindAttribLocation(i, 1, `aUv`), t.bindAttribLocation(i, 2, `aParams`), t.bindAttribLocation(i, 3, `aFill`), t.bindAttribLocation(i, 4, `aOutline`), t.linkProgram(i), t.deleteShader(n), t.deleteShader(r), !t.getProgramParameter(i, t.LINK_STATUS)) {
			let e = t.getProgramInfoLog(i) || `unknown`;
			throw t.deleteProgram(i), Error(`Stage2D MSDF program link error: ${e}`);
		}
		this.program = i, this.uResolution = t.getUniformLocation(i, `uResolution`), t.useProgram(i);
		let a = t.getUniformLocation(i, `uAtlas`);
		a && t.uniform1i(a, 0), this.lastResW = -1, this.lastResH = -1;
		let o = t.createBuffer();
		if (!o) throw Error(`Stage2D MSDF: createBuffer failed`);
		if (this.vbo = o, t.bindBuffer(t.ARRAY_BUFFER, o), t.bufferData(t.ARRAY_BUFFER, this.vertBuf.byteLength, t.STREAM_DRAW), this.isWebGL2) {
			let n = t, r = n.createVertexArray();
			this.vao = r, n.bindVertexArray(r), n.bindBuffer(t.ARRAY_BUFFER, o), n.bindBuffer(t.ELEMENT_ARRAY_BUFFER, e), this.setupAttribs(), n.bindVertexArray(null);
		}
	}
	setupAttribs() {
		let e = this.gl;
		e.enableVertexAttribArray(0), e.vertexAttribPointer(0, 2, e.FLOAT, !1, ut, 0), e.enableVertexAttribArray(1), e.vertexAttribPointer(1, 2, e.FLOAT, !1, ut, 8), e.enableVertexAttribArray(2), e.vertexAttribPointer(2, 3, e.FLOAT, !1, ut, 16), e.enableVertexAttribArray(3), e.vertexAttribPointer(3, 4, e.UNSIGNED_BYTE, !0, ut, 28), e.enableVertexAttribArray(4), e.vertexAttribPointer(4, 4, e.UNSIGNED_BYTE, !0, ut, 32);
	}
	push(e, t, n, r, i, a, o, s, c, l, u, d, f, p, m, g, _, v, y, b) {
		let x = !1;
		(this.iconCount >= st || this.curTex !== null && this.curTex !== e) && (x = this.flush(y, b)), this.curTex = e;
		let S = Math.hypot(t.a, t.b), C = Math.hypot(t.c, t.d), w = Math.max(.001, Math.min(S, C)), T = Math.max(1, Math.min(i * S, a * C)), E = Math.max(1, T / Math.max(1, f) * d), D = v > 0 && _ > 0 ? Math.min(v * w, E * .45) : 0, O = i * u, k = a * u, A = -n - O, j = -r - k, M = i - n + O, N = a - r + k, P = t.a, F = t.b, I = t.c, L = t.d, R = t.tx, z = t.ty, ee = h(p, m), B = h(g, _), V = this.vertF32, H = this.vertU32, U = this.iconCount * 4 * lt;
		return V[U] = P * A + I * j + R, V[U + 1] = F * A + L * j + z, V[U + 2] = o, V[U + 3] = s, V[U + 4] = E, V[U + 5] = D, V[U + 6] = 0, H[U + 7] = ee, H[U + 8] = B, U += lt, V[U] = P * M + I * j + R, V[U + 1] = F * M + L * j + z, V[U + 2] = c, V[U + 3] = s, V[U + 4] = E, V[U + 5] = D, V[U + 6] = 0, H[U + 7] = ee, H[U + 8] = B, U += lt, V[U] = P * M + I * N + R, V[U + 1] = F * M + L * N + z, V[U + 2] = c, V[U + 3] = l, V[U + 4] = E, V[U + 5] = D, V[U + 6] = 0, H[U + 7] = ee, H[U + 8] = B, U += lt, V[U] = P * A + I * N + R, V[U + 1] = F * A + L * N + z, V[U + 2] = o, V[U + 3] = l, V[U + 4] = E, V[U + 5] = D, V[U + 6] = 0, H[U + 7] = ee, H[U + 8] = B, this.iconCount++, x;
	}
	flush(e, t) {
		let n = this.iconCount, r = this.curTex;
		if (n === 0 || !r || !this.program || !this.vbo || !this.quadIbo) return this.iconCount = 0, this.curTex = null, !1;
		let i = this.gl;
		return i.useProgram(this.program), this.uResolution && (this.lastResW !== e || this.lastResH !== t) && (i.uniform2f(this.uResolution, e, t), this.lastResW = e, this.lastResH = t), this.bindSlot0(r), this.isWebGL2 && this.vao ? (i.bindVertexArray(this.vao), i.bindBuffer(i.ARRAY_BUFFER, this.vbo)) : (i.bindBuffer(i.ARRAY_BUFFER, this.vbo), i.bindBuffer(i.ELEMENT_ARRAY_BUFFER, this.quadIbo), this.setupAttribs()), i.bufferData(i.ARRAY_BUFFER, this.vertF32.subarray(0, n * 4 * lt), i.STREAM_DRAW), i.drawElements(i.TRIANGLES, n * 6, i.UNSIGNED_SHORT, 0), this.frameIcons += n, this.frameDraws++, this.iconCount = 0, this.curTex = null, !0;
	}
	onContextLost() {
		this.iconCount = 0, this.curTex = null, this.lastResW = -1, this.lastResH = -1, this.program = null, this.uResolution = null, this.vbo = null, this.vao = null, this.quadIbo = null;
	}
	destroy(e) {
		if (this.iconCount = 0, this.curTex = null, !e) try {
			let e = this.gl;
			this.isWebGL2 && this.vao && e.deleteVertexArray(this.vao), this.vbo && e.deleteBuffer(this.vbo), this.program && e.deleteProgram(this.program);
		} catch {}
		this.vao = null, this.vbo = null, this.program = null, this.uResolution = null, this.quadIbo = null;
	}
}, ht = 2048, gt = ht * 4, _t = 13, vt = 52, yt = `precision highp float;
uniform vec2 uResolution;
attribute vec2 aPos;
attribute vec2 aTexel;
attribute vec4 aFrameBounds;
attribute vec4 aScaleAndInv;
attribute vec4 aColor;
varying vec2 vTexel;
varying vec4 vFrameBounds;
varying vec4 vScaleAndInv;
varying vec4 vColor;
void main() {
  vec2 clip = (aPos / uResolution) * 2.0 - 1.0;
  gl_Position = vec4(clip.x, -clip.y, 0.0, 1.0);
  vTexel = aTexel;
  vFrameBounds = aFrameBounds;
  vScaleAndInv = aScaleAndInv;
  vColor = aColor;
}`, bt = `precision highp float;
uniform sampler2D uSampler;
varying vec2 vTexel;
varying vec4 vFrameBounds;
varying vec4 vScaleAndInv;
varying vec4 vColor;
void main() {
  vec2 seam = floor(vTexel + 0.5);
  vec2 delta = (vTexel - seam) * vScaleAndInv.xy;
  vec2 clamped = clamp(seam + clamp(delta, -0.5, 0.5), vFrameBounds.xy, vFrameBounds.zw);
  vec4 tex = texture2D(uSampler, clamped * vScaleAndInv.zw);
  vec4 outColor = vec4(tex.rgb * vColor.rgb * vColor.a, tex.a * vColor.a);
  if (outColor.a <= 0.0) discard;
  gl_FragColor = outColor;
}`, xt = `precision highp float;
uniform sampler2D uSampler;
varying vec2 vTexel;
varying vec4 vFrameBounds;
varying vec4 vScaleAndInv;
varying vec4 vColor;
void main() {
  vec2 seam = floor(vTexel + 0.5);
  vec2 delta = (vTexel - seam) * vScaleAndInv.xy;
  vec2 p = clamp(seam + clamp(delta, -0.5, 0.5), vFrameBounds.xy, vFrameBounds.zw) - 0.5;
  vec2 p0 = floor(p);
  vec2 f = p - p0;
  vec2 inv = vScaleAndInv.zw;
  vec2 c0 = clamp(p0 + 0.5, vFrameBounds.xy, vFrameBounds.zw) * inv;
  vec2 c1 = clamp(p0 + 1.5, vFrameBounds.xy, vFrameBounds.zw) * inv;
  vec4 t00 = texture2D(uSampler, vec2(c0.x, c0.y));
  vec4 t10 = texture2D(uSampler, vec2(c1.x, c0.y));
  vec4 t01 = texture2D(uSampler, vec2(c0.x, c1.y));
  vec4 t11 = texture2D(uSampler, vec2(c1.x, c1.y));
  vec4 tex = mix(mix(t00, t10, f.x), mix(t01, t11, f.x), f.y);
  vec4 outColor = vec4(tex.rgb * vColor.rgb * vColor.a, tex.a * vColor.a);
  if (outColor.a <= 0.0) discard;
  gl_FragColor = outColor;
}`;
function St(e, t, n) {
	let r = e.createShader(t);
	if (!r) throw Error(`Stage2D PixelAA: createShader failed`);
	if (e.shaderSource(r, n), e.compileShader(r), !e.getShaderParameter(r, e.COMPILE_STATUS)) {
		let t = e.getShaderInfoLog(r) || `unknown`;
		throw e.deleteShader(r), Error(`Stage2D PixelAA shader compile error: ${t}`);
	}
	return r;
}
var Ct = class {
	constructor(e, t, n, r) {
		i(this, `gl`, void 0), i(this, `isWebGL2`, void 0), i(this, `bindSlot0`, void 0), i(this, `program`, null), i(this, `uResolution`, null), i(this, `vbo`, null), i(this, `vao`, null), i(this, `linearSampler`, null), i(this, `quadIbo`, null), i(this, `vertBuf`, new ArrayBuffer(gt * vt)), i(this, `vertF32`, new Float32Array(this.vertBuf)), i(this, `vertU32`, new Uint32Array(this.vertBuf)), i(this, `iconCount`, 0), i(this, `curTex`, null), i(this, `lastResW`, -1), i(this, `lastResH`, -1), i(this, `frameIcons`, 0), i(this, `frameDraws`, 0), this.gl = e, this.isWebGL2 = t, this.bindSlot0 = r, this.initGl(n);
	}
	get pending() {
		return this.iconCount;
	}
	resetFrameStats() {
		this.frameIcons = 0, this.frameDraws = 0;
	}
	initGl(e) {
		let t = this.gl;
		this.quadIbo = e;
		let n = St(t, t.VERTEX_SHADER, yt), r = St(t, t.FRAGMENT_SHADER, this.isWebGL2 ? bt : xt), i = t.createProgram();
		if (!i) throw Error(`Stage2D PixelAA: createProgram failed`);
		if (t.attachShader(i, n), t.attachShader(i, r), t.bindAttribLocation(i, 0, `aPos`), t.bindAttribLocation(i, 1, `aTexel`), t.bindAttribLocation(i, 2, `aFrameBounds`), t.bindAttribLocation(i, 3, `aScaleAndInv`), t.bindAttribLocation(i, 4, `aColor`), t.linkProgram(i), t.deleteShader(n), t.deleteShader(r), !t.getProgramParameter(i, t.LINK_STATUS)) {
			let e = t.getProgramInfoLog(i) || `unknown`;
			throw t.deleteProgram(i), Error(`Stage2D PixelAA program link error: ${e}`);
		}
		this.program = i, this.uResolution = t.getUniformLocation(i, `uResolution`), t.useProgram(i);
		let a = t.getUniformLocation(i, `uSampler`);
		a && t.uniform1i(a, 0), this.lastResW = -1, this.lastResH = -1;
		let o = t.createBuffer();
		if (!o) throw Error(`Stage2D PixelAA: createBuffer failed`);
		if (this.vbo = o, t.bindBuffer(t.ARRAY_BUFFER, o), t.bufferData(t.ARRAY_BUFFER, this.vertBuf.byteLength, t.STREAM_DRAW), this.isWebGL2) {
			let n = t, r = n.createVertexArray();
			this.vao = r, n.bindVertexArray(r), n.bindBuffer(t.ARRAY_BUFFER, o), n.bindBuffer(t.ELEMENT_ARRAY_BUFFER, e), this.setupAttribs(), n.bindVertexArray(null);
			let i = n.createSampler();
			this.linearSampler = i, i && (n.samplerParameteri(i, t.TEXTURE_MIN_FILTER, t.LINEAR), n.samplerParameteri(i, t.TEXTURE_MAG_FILTER, t.LINEAR), n.samplerParameteri(i, t.TEXTURE_WRAP_S, t.CLAMP_TO_EDGE), n.samplerParameteri(i, t.TEXTURE_WRAP_T, t.CLAMP_TO_EDGE));
		}
	}
	setupAttribs() {
		let e = this.gl;
		e.enableVertexAttribArray(0), e.vertexAttribPointer(0, 2, e.FLOAT, !1, vt, 0), e.enableVertexAttribArray(1), e.vertexAttribPointer(1, 2, e.FLOAT, !1, vt, 8), e.enableVertexAttribArray(2), e.vertexAttribPointer(2, 4, e.FLOAT, !1, vt, 16), e.enableVertexAttribArray(3), e.vertexAttribPointer(3, 4, e.FLOAT, !1, vt, 32), e.enableVertexAttribArray(4), e.vertexAttribPointer(4, 4, e.UNSIGNED_BYTE, !0, vt, 48);
	}
	push(e, t, n, r, i, a, o, s, c, l, u, d, f, p, m, g, _, v) {
		let y = !1;
		(this.iconCount >= ht || this.curTex !== null && this.curTex !== e) && (y = this.flush(_, v)), this.curTex = e;
		let b = t.a, x = t.b, S = t.c, C = t.d, w = t.tx, T = t.ty, E = Math.abs(i - n), D = Math.abs(a - r), O = Math.hypot(b * E, x * E), k = Math.hypot(S * D, C * D), A = Math.max(1, O / Math.max(1, c)), j = Math.max(1, k / Math.max(1, l)), M = 1 / Math.max(1, u), N = 1 / Math.max(1, d), P = o + .5, F = s + .5, I = Math.max(P, o + c - .5), L = Math.max(F, s + l - .5), R = f ? o + c : o, z = f ? o : o + c, ee = p ? s + l : s, B = p ? s : s + l, V = h(m, g), H = this.vertF32, U = this.vertU32, W = this.iconCount * 4 * _t;
		return H[W] = b * n + S * r + w, H[W + 1] = x * n + C * r + T, H[W + 2] = R, H[W + 3] = ee, H[W + 4] = P, H[W + 5] = F, H[W + 6] = I, H[W + 7] = L, H[W + 8] = A, H[W + 9] = j, H[W + 10] = M, H[W + 11] = N, U[W + 12] = V, W += _t, H[W] = b * i + S * r + w, H[W + 1] = x * i + C * r + T, H[W + 2] = z, H[W + 3] = ee, H[W + 4] = P, H[W + 5] = F, H[W + 6] = I, H[W + 7] = L, H[W + 8] = A, H[W + 9] = j, H[W + 10] = M, H[W + 11] = N, U[W + 12] = V, W += _t, H[W] = b * i + S * a + w, H[W + 1] = x * i + C * a + T, H[W + 2] = z, H[W + 3] = B, H[W + 4] = P, H[W + 5] = F, H[W + 6] = I, H[W + 7] = L, H[W + 8] = A, H[W + 9] = j, H[W + 10] = M, H[W + 11] = N, U[W + 12] = V, W += _t, H[W] = b * n + S * a + w, H[W + 1] = x * n + C * a + T, H[W + 2] = R, H[W + 3] = B, H[W + 4] = P, H[W + 5] = F, H[W + 6] = I, H[W + 7] = L, H[W + 8] = A, H[W + 9] = j, H[W + 10] = M, H[W + 11] = N, U[W + 12] = V, this.iconCount++, y;
	}
	flush(e, t) {
		let n = this.iconCount, r = this.curTex;
		if (n === 0 || !r || !this.program || !this.vbo || !this.quadIbo) return this.iconCount = 0, this.curTex = null, !1;
		let i = this.gl;
		return i.useProgram(this.program), this.uResolution && (this.lastResW !== e || this.lastResH !== t) && (i.uniform2f(this.uResolution, e, t), this.lastResW = e, this.lastResH = t), this.bindSlot0(r), this.isWebGL2 && this.linearSampler && i.bindSampler(0, this.linearSampler), this.isWebGL2 && this.vao ? (i.bindVertexArray(this.vao), i.bindBuffer(i.ARRAY_BUFFER, this.vbo)) : (i.bindBuffer(i.ARRAY_BUFFER, this.vbo), i.bindBuffer(i.ELEMENT_ARRAY_BUFFER, this.quadIbo), this.setupAttribs()), i.bufferData(i.ARRAY_BUFFER, this.vertF32.subarray(0, n * 4 * _t), i.STREAM_DRAW), i.drawElements(i.TRIANGLES, n * 6, i.UNSIGNED_SHORT, 0), this.isWebGL2 && this.linearSampler && i.bindSampler(0, null), this.frameIcons += n, this.frameDraws++, this.iconCount = 0, this.curTex = null, !0;
	}
	onContextLost() {
		this.iconCount = 0, this.curTex = null, this.lastResW = -1, this.lastResH = -1, this.program = null, this.uResolution = null, this.vbo = null, this.vao = null, this.linearSampler = null, this.quadIbo = null;
	}
	destroy(e) {
		if (this.iconCount = 0, this.curTex = null, !e) try {
			let e = this.gl;
			if (this.isWebGL2) {
				let t = e;
				this.vao && t.deleteVertexArray(this.vao), this.linearSampler && t.deleteSampler(this.linearSampler);
			}
			this.vbo && e.deleteBuffer(this.vbo), this.program && e.deleteProgram(this.program);
		} catch {}
		this.vao = null, this.linearSampler = null, this.vbo = null, this.program = null, this.uResolution = null, this.quadIbo = null;
	}
}, wt = 16384, Tt = 4096, Et = 32768, Dt = 7, Ot = 28, kt = 0, At = 1, jt = 2, Mt = 8, Nt = 11, Pt = 44, Ft = `#version 300 es
precision highp float;
uniform vec2 uResolution;
layout(location = 0) in vec2 aCorner;
layout(location = 1) in vec4 aInstMat;
layout(location = 2) in vec2 aInstTrans;
layout(location = 3) in vec4 aInstUv;
layout(location = 4) in vec4 aInstColor;
out vec2 vUv;
out vec4 vColor;
void main() {
  vec2 p = vec2(
    aInstMat.x * aCorner.x + aInstMat.z * aCorner.y + aInstTrans.x,
    aInstMat.y * aCorner.x + aInstMat.w * aCorner.y + aInstTrans.y
  );
  vec2 clip = (p / uResolution) * 2.0 - 1.0;
  gl_Position = vec4(clip.x, -clip.y, 0.0, 1.0);
  vUv = mix(aInstUv.xy, aInstUv.zw, aCorner);
  vColor = aInstColor;
}`, It = `#version 300 es
precision mediump float;
uniform sampler2D uSampler;
in highp vec2 vUv;
in vec4 vColor;
out vec4 outColor;
void main() {
  vec4 tex = texture(uSampler, vUv);
  outColor = vec4(tex.rgb * vColor.rgb * vColor.a, tex.a * vColor.a);
}`;
function Lt(e, t) {
	t === a.ADD ? e.blendFunc(e.ONE, e.ONE) : t === a.MULTIPLY ? e.blendFunc(e.DST_COLOR, e.ONE_MINUS_SRC_ALPHA) : t === a.SCREEN ? e.blendFunc(e.ONE, e.ONE_MINUS_SRC_COLOR) : e.blendFunc(e.ONE, e.ONE_MINUS_SRC_ALPHA);
}
var Rt = `precision highp float;
uniform vec2 uResolution;
attribute vec2 aPos;
attribute vec2 aUv;
attribute vec4 aColor;
attribute float aUnit;
attribute float aMode;
varying vec2 vUv;
varying vec4 vColor;
varying float vUnit;
varying float vMode;
void main() {
  vec2 clip = (aPos / uResolution) * 2.0 - 1.0;
  gl_Position = vec4(clip.x, -clip.y, 0.0, 1.0);
  vUv = aUv;
  vColor = aColor;
  vUnit = aUnit;
  vMode = aMode;
}`;
function zt(e, t, n) {
	if (e === t) return [`${n}return texture2D(uSamplers[${e}], uv);`];
	let r = e + t >> 1;
	return [
		`${n}if (u < ${r}.5) {`,
		...zt(e, r, n + `  `),
		`${n}} else {`,
		...zt(r + 1, t, n + `  `),
		`${n}}`
	];
}
var Bt = `precision mediump float;
uniform sampler2D uSampler;
varying highp vec2 vUv;
varying vec4 vColor;
varying float vMode;
void main() {
  if (vMode > 1.5) {
    gl_FragColor = vec4(vColor.rgb * vColor.a, vColor.a);
    return;
  }
  vec4 tex = texture2D(uSampler, vUv);
  if (vMode > 0.5) {
    float a = tex.a * vColor.a;
    gl_FragColor = vec4(vColor.rgb * a, a);
  } else {
    gl_FragColor = vec4(tex.rgb * vColor.rgb * vColor.a, tex.a * vColor.a);
  }
}`;
function Vt(e) {
	return [
		`precision mediump float;`,
		`uniform sampler2D uSamplers[${e}];`,
		`varying highp vec2 vUv;`,
		`varying vec4 vColor;`,
		`varying float vUnit;`,
		`varying float vMode;`,
		`vec4 sampleUnit(float u, highp vec2 uv) {`,
		...zt(0, e - 1, `  `),
		`}`,
		`void main() {`,
		`  if (vMode > 1.5) {`,
		`    gl_FragColor = vec4(vColor.rgb * vColor.a, vColor.a);`,
		`    return;`,
		`  }`,
		`  vec4 tex = sampleUnit(vUnit, vUv);`,
		`  if (vMode > 0.5) {`,
		`    float a = tex.a * vColor.a;`,
		`    gl_FragColor = vec4(vColor.rgb * a, a);`,
		`  } else {`,
		`    gl_FragColor = vec4(tex.rgb * vColor.rgb * vColor.a, tex.a * vColor.a);`,
		`  }`,
		`}`
	].join(`
`);
}
function Ht(e, t, n) {
	let r = e.createShader(t);
	if (!r) throw Error(`Stage2D: createShader failed`);
	if (e.shaderSource(r, n), e.compileShader(r), !e.getShaderParameter(r, e.COMPILE_STATUS)) {
		let t = e.getShaderInfoLog(r) || `unknown`;
		throw e.deleteShader(r), Error(`Stage2D shader compile error: ${t}`);
	}
	return r;
}
function Ut(e) {
	return e > 0 && !(e & e - 1);
}
function Wt(e, t, n, r, i, a, o, s = 0, c = 0) {
	let l, u, d, f;
	if (s === 0 && c === 0) {
		if (a === 0) l = r, u = 0, d = 0, f = i;
		else {
			let e = Math.cos(a), t = Math.sin(a);
			l = e * r, u = t * r, d = -t * i, f = e * i;
		}
	} else l = Math.cos(a + c) * r, u = Math.sin(a + c) * r, d = -Math.sin(a - s) * i, f = Math.cos(a - s) * i;
	return o.a = e.a * l + e.c * u, o.b = e.b * l + e.d * u, o.c = e.a * d + e.c * f, o.d = e.b * d + e.d * f, o.tx = e.a * t + e.c * n + e.tx, o.ty = e.b * t + e.d * n + e.ty, o;
}
var q = new Float64Array(2048), J = new Float64Array(2048), Gt = new Int32Array(256), Kt = new Int32Array(256), qt = new Uint8Array(256), Y = new Int32Array(2048), Jt = [], X = new Float32Array(2048), Yt = new Uint32Array(1024), Xt = new Float32Array(1024), Zt = new Uint32Array(1024), Z = new Uint16Array(3072), Q = 0, $ = 0, Qt = !0, $t = !1, en = 1 / 0, tn = 1 / 0, nn = -1 / 0, rn = -1 / 0;
function an(e) {
	if (e <= Yt.length) return;
	let t = Yt.length;
	for (; t < e;) t <<= 1;
	let n = new Float32Array(t * 2);
	n.set(X), X = n;
	let r = new Uint32Array(t);
	r.set(Yt), Yt = r;
	let i = new Float32Array(t);
	i.set(Xt), Xt = i;
	let a = new Uint32Array(t);
	a.set(Zt), Zt = a;
}
function on(e) {
	if (e <= Z.length) return;
	let t = Z.length;
	for (; t < e;) t <<= 1;
	let n = new Uint16Array(t);
	n.set(Z), Z = n;
}
function sn(e, t) {
	e < en && (en = e), e > nn && (nn = e), t < tn && (tn = t), t > rn && (rn = t);
}
function cn(e, t, n, r, i, a, o, s, c, l) {
	if (Q + 4 > 65535) return;
	an(Q + 4), on($ + 6);
	let u = Q, d = h(c, l), f = u * 2;
	X[f++] = e, X[f++] = t, sn(e, t), X[f++] = n, X[f++] = r, sn(n, r), X[f++] = i, X[f++] = a, sn(i, a), X[f++] = o, X[f++] = s, sn(o, s);
	for (let e = 0; e < 4; e++) Yt[u + e] = c, Xt[u + e] = l, Zt[u + e] = d;
	Z[$++] = u, Z[$++] = u + 1, Z[$++] = u + 2, Z[$++] = u, Z[$++] = u + 2, Z[$++] = u + 3, Q = u + 4;
}
function ln(e, t, n, r, i, a) {
	cn(e, t, e + n, t, e + n, t + r, e, t + r, i, a);
}
function un(e, t, n, r, i, a, o, s) {
	if (Q + 3 > 65535) return;
	Qt = !1, an(Q + 3), on($ + 3);
	let c = Q, l = h(o, s), u = c * 2;
	X[u++] = e, X[u++] = t, sn(e, t), X[u++] = n, X[u++] = r, sn(n, r), X[u++] = i, X[u++] = a, sn(i, a);
	for (let e = 0; e < 3; e++) Yt[c + e] = o, Xt[c + e] = s, Zt[c + e] = l;
	Z[$++] = c, Z[$++] = c + 1, Z[$++] = c + 2, Q = c + 3;
}
function dn(e, t, n, r, i, a, o) {
	let s = n - e, c = r - t, l = Math.hypot(s, c);
	if (l < 1e-6) return;
	let u = -c / l * i, d = s / l * i;
	cn(e + u, t + d, n + u, r + d, n - u, r - d, e - u, t - d, a, o);
}
var fn = [], pn = [];
for (let e = 6; e <= 64; e++) {
	let t = new Float32Array(e), n = new Float32Array(e), r = Math.PI * 2 / e;
	for (let i = 0; i < e; i++) t[i] = Math.cos(i * r), n[i] = Math.sin(i * r);
	fn[e] = t, pn[e] = n;
}
function mn(e, t, n, r, i, a, o) {
	if (n <= 0 || r <= 0) return;
	$t = !0, Qt = !1;
	let s = Math.max(12, Math.min(64, Math.ceil(Math.PI * 2 * Math.max(n, r) * i / 3)));
	if (Q + s + 1 > 65535) return;
	an(Q + s + 1), on($ + s * 3);
	let c = Q, l = h(a, o), u = c * 2;
	X[u++] = e, X[u++] = t, Yt[c] = a, Xt[c] = o, Zt[c] = l;
	let d = fn[s], f = pn[s];
	for (let i = 0; i < s; i++) X[u++] = e + d[i] * n, X[u++] = t + f[i] * r, Yt[c + 1 + i] = a, Xt[c + 1 + i] = o, Zt[c + 1 + i] = l;
	sn(e - n, t - r), sn(e + n, t + r);
	for (let e = 0; e < s; e++) Z[$++] = c, Z[$++] = c + 1 + e, Z[$++] = c + 1 + (e + 1) % s;
	Q = c + s + 1;
}
function hn(e, t, n, r, i, a, o, s) {
	if (n <= 0 || r <= 0 || i <= 0) return;
	$t = !0, Qt = !1;
	let c = i * .5, l = Math.max(12, Math.min(64, Math.ceil(Math.PI * 2 * Math.max(n, r) * a / 3)));
	if (Q + l * 2 > 65535) return;
	let u = n + c, d = r + c, f = Math.max(0, n - c), p = Math.max(0, r - c);
	an(Q + l * 2), on($ + l * 6);
	let m = Q, g = h(o, s), _ = m * 2, v = fn[l], y = pn[l];
	for (let n = 0; n < l; n++) {
		let r = v[n], i = y[n], a = m + n * 2;
		X[_++] = e + r * u, X[_++] = t + i * d, X[_++] = e + r * f, X[_++] = t + i * p, Yt[a] = o, Xt[a] = s, Zt[a] = g, Yt[a + 1] = o, Xt[a + 1] = s, Zt[a + 1] = g;
	}
	sn(e - u, t - d), sn(e + u, t + d);
	for (let e = 0; e < l; e++) {
		let t = (e + 1) % l, n = m + e * 2, r = n + 1, i = m + t * 2, a = i + 1;
		Z[$++] = n, Z[$++] = i, Z[$++] = a, Z[$++] = n, Z[$++] = a, Z[$++] = r;
	}
	Q = m + l * 2;
}
function gn(e, t, n, r, i) {
	let a = Math.max(0, Math.min(i, n * .5, r * .5));
	if (a < .5) return q[0] = e, J[0] = t, q[1] = e + n, J[1] = t, q[2] = e + n, J[2] = t + r, q[3] = e, J[3] = t + r, 4;
	let o = a <= 4 ? 3 : a <= 12 ? 5 : 8, s = 0, c = e + n - a, l = t + a, u = e + n - a, d = t + r - a, f = e + a, p = t + r - a, m = e + a, h = t + a, g = [
		c,
		u,
		f,
		m
	], _ = [
		l,
		d,
		p,
		h
	], v = [
		-Math.PI * .5,
		0,
		Math.PI * .5,
		Math.PI
	];
	for (let e = 0; e < 4; e++) {
		let t = g[e], n = _[e], r = v[e];
		for (let e = 0; e <= o; e++) {
			let i = r + Math.PI * .5 * e / o;
			q[s] = t + Math.cos(i) * a, J[s] = n + Math.sin(i) * a, s++;
		}
	}
	return s;
}
function _n(e, t, n, r) {
	if (t < 3 || Q + t + 1 > 65535) return;
	Qt = !1;
	let i = 0, a = 0;
	for (let n = 0; n < t; n++) i += q[e + n], a += J[e + n];
	i /= t, a /= t, an(Q + t + 1), on($ + t * 3);
	let o = Q, s = h(n, r), c = o * 2;
	X[c++] = i, X[c++] = a, Yt[o] = n, Xt[o] = r, Zt[o] = s;
	for (let i = 0; i < t; i++) {
		let t = q[e + i], a = J[e + i];
		X[c++] = t, X[c++] = a, sn(t, a), Yt[o + 1 + i] = n, Xt[o + 1 + i] = r, Zt[o + 1 + i] = s;
	}
	for (let e = 0; e < t; e++) Z[$++] = o, Z[$++] = o + 1 + e, Z[$++] = o + 1 + (e + 1) % t;
	Q = o + t + 1;
}
function vn(e, t, n, r, i, a, o, s) {
	let c = o - n, l = s - r, u = i - n, d = a - r, f = e - n, p = t - r, m = c * c + l * l, h = c * u + l * d, g = c * f + l * p, _ = u * u + d * d, v = u * f + d * p, y = m * _ - h * h;
	if (Math.abs(y) < 1e-12) return !1;
	let b = 1 / y, x = (_ * g - h * v) * b, S = (m * v - h * g) * b;
	return x >= 0 && S >= 0 && x + S <= 1;
}
function yn(e, t, n, r) {
	let i = t;
	if (i > 2) {
		let t = q[e + i - 1] - q[e], n = J[e + i - 1] - J[e];
		t * t + n * n < 1e-8 && i--;
	}
	if (i < 3) return;
	if (i === 3) {
		un(q[e], J[e], q[e + 1], J[e + 1], q[e + 2], J[e + 2], n, r);
		return;
	}
	let a = 0;
	for (let t = 0; t < i; t++) {
		let n = (t + 1) % i;
		a += q[e + t] * J[e + n] - q[e + n] * J[e + t];
	}
	if (Math.abs(a) < 1e-8) return;
	let o = a > 0 ? 1 : -1, s = Math.min(i, Y.length);
	for (let t = 0; t < s; t++) Y[t] = e + t;
	let c = s * 4, l = 0;
	for (; s > 3 && c-- > 0;) {
		let e = Y[(l + s - 1) % s], t = Y[l % s], i = Y[(l + 1) % s], a = q[e], c = J[e], u = q[t], d = J[t], f = q[i], p = J[i];
		if (((u - a) * (p - c) - (d - c) * (f - a)) * o > 1e-9) {
			let o = !1;
			for (let n = 0; n < s; n++) {
				let r = Y[n];
				if (r !== e && r !== t && r !== i && vn(q[r], J[r], a, c, u, d, f, p)) {
					o = !0;
					break;
				}
			}
			if (!o) {
				un(a, c, u, d, f, p, n, r);
				let e = l % s;
				for (let t = e; t < s - 1; t++) Y[t] = Y[t + 1];
				s--;
				continue;
			}
		}
		l++;
	}
	if (s === 3) un(q[Y[0]], J[Y[0]], q[Y[1]], J[Y[1]], q[Y[2]], J[Y[2]], n, r);
	else if (s > 3) {
		let e = Y[0];
		for (let t = 1; t < s - 1; t++) un(q[e], J[e], q[Y[t]], J[Y[t]], q[Y[t + 1]], J[Y[t + 1]], n, r);
	}
}
function bn(e, t, n, r, i, a) {
	if (t < 2 || r <= 0) return;
	let o = r * .5, s = n ? t : t - 1;
	for (let n = 0; n < s; n++) {
		let r = e + n, s = e + (n + 1) % t;
		dn(q[r], J[r], q[s], J[s], o, i, a);
	}
}
function xn(e, t) {
	Q = 0, $ = 0, Qt = !0, $t = !1, en = 1 / 0, tn = 1 / 0, nn = -1 / 0, rn = -1 / 0, Jt.length = 0;
	let n = u, r = 1, i = 1, a = u, o = 1, s = 0, c = 0, l = t * .5, d = (e, t) => {
		c >= Gt.length || s >= q.length || (Gt[c] = s, Kt[c] = 1, qt[c] = 0, q[s] = e, J[s] = t, s++, c++);
	}, f = (e, t) => {
		s >= q.length || (c === 0 ? d(e, t) : (q[s] = e, J[s] = t, s++, Kt[c - 1]++));
	}, p = e.ops, m = e.nums, h = 0;
	for (let t = 0; t < e.opLen; t++) {
		let e = p[t];
		switch (e) {
			case 22:
				Jt.push(n, r, i, a, o);
				break;
			case 23:
				Jt.length >= 5 && (o = Jt.pop(), a = Jt.pop(), i = Jt.pop(), r = Jt.pop(), n = Jt.pop());
				break;
			case 1:
				n = m[h++], r = m[h++];
				break;
			case 2:
				i = m[h++], a = m[h++], o = m[h++];
				break;
			case 3: {
				let e = m[h++], t = m[h++], i = m[h++], a = m[h++];
				r > 0 && i !== 0 && a !== 0 && ln(e, t, i, a, n, r);
				break;
			}
			case 4: {
				let e = m[h++], t = m[h++], n = m[h++], r = m[h++];
				if (o > 0 && i > 0) {
					let s = i * .5;
					ln(e - s, t - s, n + i, i, a, o), ln(e - s, t + r - s, n + i, i, a, o), ln(e - s, t + s, i, r - i, a, o), ln(e + n - s, t + s, i, r - i, a, o);
				}
				break;
			}
			case 5: {
				let e = m[h++], t = m[h++], i = m[h++], a = m[h++], o = m[h++];
				r > 0 && i > 0 && a > 0 && _n(0, gn(e, t, i, a, o), n, r);
				break;
			}
			case 6: {
				let e = m[h++], t = m[h++], n = m[h++], r = m[h++], s = m[h++];
				o > 0 && i > 0 && n > 0 && r > 0 && bn(0, gn(e, t, n, r, s), !0, i, a, o);
				break;
			}
			case 7: {
				let e = m[h++], t = m[h++], i = m[h++];
				r > 0 && i > 0 && mn(e, t, i, i, l, n, r);
				break;
			}
			case 8: {
				let e = m[h++], t = m[h++], n = m[h++];
				o > 0 && i > 0 && n > 0 && hn(e, t, n, n, i, l, a, o);
				break;
			}
			case 9: {
				let e = m[h++], t = m[h++], i = m[h++], a = m[h++];
				r > 0 && i > 0 && a > 0 && mn(e, t, i * .5, a * .5, l, n, r);
				break;
			}
			case 10: {
				let e = m[h++], t = m[h++], n = m[h++], r = m[h++];
				o > 0 && i > 0 && n > 0 && r > 0 && hn(e, t, n * .5, r * .5, i, l, a, o);
				break;
			}
			case 11: {
				let e = m[h++], t = m[h++], i = m[h++], a = m[h++], o = m[h++], s = m[h++];
				r > 0 && un(e, t, i, a, o, s, n, r);
				break;
			}
			case 12: {
				let e = m[h++], t = m[h++], n = m[h++], r = m[h++], s = m[h++], c = m[h++];
				if (o > 0 && i > 0) {
					let l = i * .5;
					dn(e, t, n, r, l, a, o), dn(n, r, s, c, l, a, o), dn(s, c, e, t, l, a, o);
				}
				break;
			}
			case 13: {
				let e = m[h++], t = m[h++], n = m[h++], r = m[h++];
				o > 0 && i > 0 && dn(e, t, n, r, i * .5, a, o);
				break;
			}
			case 14:
				s = 0, c = 0;
				break;
			case 15:
				d(m[h++], m[h++]);
				break;
			case 16:
				f(m[h++], m[h++]);
				break;
			case 17:
			case 18: {
				let t = m[h++], n = m[h++], r = m[h++], i = m[h++], a = m[h++], o = m[h++] > .5, s = a - i;
				if (o) {
					for (; s > 0;) s -= Math.PI * 2;
					s === 0 && (s = -Math.PI * 2);
				} else {
					for (; s < 0;) s += Math.PI * 2;
					s === 0 && (s = Math.PI * 2);
				}
				let l = Math.max(6, Math.min(64, Math.ceil(Math.abs(s) * r / 3)));
				e === 18 && d(t, n);
				for (let e = 0; e <= l; e++) {
					let a = i + s * e / l;
					f(t + Math.cos(a) * r, n + Math.sin(a) * r);
				}
				e === 18 && c > 0 && (qt[c - 1] = 1);
				break;
			}
			case 19:
				c > 0 && (qt[c - 1] = 1);
				break;
			case 20:
				if (r > 0) for (let e = 0; e < c; e++) yn(Gt[e], Kt[e], n, r);
				break;
			case 21: if (o > 0 && i > 0) for (let e = 0; e < c; e++) bn(Gt[e], Kt[e], qt[e] === 1, i, a, o);
		}
	}
	let g = e._glCache;
	if (g && g.rgb.length >= Q && g.indices.length >= $) return g.version = e.version, g.scaleBucket = t, g.hasScaleCurves = $t, g.isPureQuads = Qt, g.vertCount = Q, g.indexCount = $, g.xy.set(X.subarray(0, Q * 2)), g.rgb.set(Yt.subarray(0, Q)), g.alphas.set(Xt.subarray(0, Q)), g.abgr1.set(Zt.subarray(0, Q)), g.indices.set(Z.subarray(0, $)), g.minX = en, g.minY = tn, g.maxX = nn, g.maxY = rn, g;
	let _ = {
		version: e.version,
		scaleBucket: t,
		hasScaleCurves: $t,
		isPureQuads: Qt,
		vertCount: Q,
		indexCount: $,
		xy: X.slice(0, Q * 2),
		rgb: Yt.slice(0, Q),
		alphas: Xt.slice(0, Q),
		abgr1: Zt.slice(0, Q),
		indices: Z.slice(0, $),
		minX: en,
		minY: tn,
		maxX: nn,
		maxY: rn
	};
	return e._glCache = _, _;
}
var Sn = class extends g {
	constructor(e, t, n, r = {}) {
		var _r$transparent, _r$antialias, _r$preserveDrawingBuf, _r$powerPreference, _ref33, _r$context;
		super(), i(this, `type`, 2), i(this, `canvas`, void 0), i(this, `gl`, void 0), i(this, `isWebGL2`, void 0), i(this, `maxTextures`, void 0), i(this, `batchMaxUnits`, void 0), i(this, `projectionMatrix`, { val: new Float32Array(16) }), i(this, `glTextureUnits`, void 0), i(this, `width`, void 0), i(this, `height`, void 0), i(this, `contextLost`, !1), i(this, `frameId`, 0), i(this, `onContextLost`, null), i(this, `program`, null), i(this, `singleProgram`, null), i(this, `activeProgram`, null), i(this, `sdfBatcher`, null), i(this, `msdfBatcher`, null), i(this, `pixelAaBatcher`, null), i(this, `vbo`, null), i(this, `quadIbo`, null), i(this, `polyIbo`, null), i(this, `quadVao`, null), i(this, `polyVao`, null), i(this, `dummyTex`, null), i(this, `uResolution`, null), i(this, `uSingleResolution`, null), i(this, `locPos`, -1), i(this, `locUv`, -1), i(this, `locColor`, -1), i(this, `locUnit`, -1), i(this, `locMode`, -1), i(this, `vertBuf`, new ArrayBuffer(wt * Ot)), i(this, `f32`, new Float32Array(this.vertBuf)), i(this, `u32`, new Uint32Array(this.vertBuf)), i(this, `indices`, new Uint16Array(Et)), i(this, `vertCount`, 0), i(this, `indexCount`, 0), i(this, `batchIsPureQuads`, !0), i(this, `batchTexs`, void 0), i(this, `batchTexCount`, 0), i(this, `curBlend`, a.NORMAL), i(this, `activeCustomHandler`, null), i(this, `boundTexCache`, void 0), i(this, `activeTexUnit`, -1), i(this, `batchStateBound`, !1), i(this, `boundVao`, null), i(this, `boundArrayBuf`, null), i(this, `lastResW`, -1), i(this, `lastResH`, -1), i(this, `lastSingleResW`, -1), i(this, `lastSingleResH`, -1), i(this, `clipMinX`, 0), i(this, `clipMinY`, 0), i(this, `clipMaxX`, 0), i(this, `clipMaxY`, 0), i(this, `curDrawCalls`, 0), i(this, `curFlushes`, 0), i(this, `curQuads`, 0), i(this, `curTris`, 0), i(this, `curCulled`, 0), i(this, `curTexBinds`, 0), i(this, `lastStats`, {
			drawCalls: 0,
			flushes: 0,
			quads: 0,
			tris: 0,
			culled: 0,
			texBinds: 0,
			batchMaxUnits: 8,
			sdfPanels: 0,
			sdfDraws: 0,
			msdfIcons: 0,
			msdfDraws: 0,
			pixelAaIcons: 0,
			pixelAaDraws: 0
		}), i(this, `scissorStack`, []), i(this, `matPool`, []), i(this, `sfMat`, f()), i(this, `maskWorldMat`, f()), i(this, `bindTextSlot0`, void 0), i(this, `activeFbo`, null), i(this, `activeFboTex`, null), i(this, `instProgram`, null), i(this, `instUres`, null), i(this, `instVao`, null), i(this, `instCornerVbo`, null), i(this, `instDataVbo`, null), i(this, `instStagingBuf`, new ArrayBuffer(1024 * Pt)), i(this, `instF32`, new Float32Array(this.instStagingBuf)), i(this, `instU32`, new Uint32Array(this.instStagingBuf)), i(this, `onLostDom`, void 0), i(this, `onRestoredDom`, void 0), this.canvas = e, this.width = Math.max(1, Math.round(t)), this.height = Math.max(1, Math.round(n));
		let o = {
			alpha: (_r$transparent = r.transparent) !== null && _r$transparent !== void 0 ? _r$transparent : !1,
			antialias: (_r$antialias = r.antialias) !== null && _r$antialias !== void 0 ? _r$antialias : !1,
			depth: !1,
			stencil: !1,
			premultipliedAlpha: !0,
			preserveDrawingBuffer: (_r$preserveDrawingBuf = r.preserveDrawingBuffer) !== null && _r$preserveDrawingBuf !== void 0 ? _r$preserveDrawingBuf : !1,
			powerPreference: (_r$powerPreference = r.powerPreference) !== null && _r$powerPreference !== void 0 ? _r$powerPreference : `high-performance`
		}, s = (_ref33 = (_r$context = r.context) !== null && _r$context !== void 0 ? _r$context : e.getContext(`webgl2`, o)) !== null && _ref33 !== void 0 ? _ref33 : e.getContext(`webgl`, o);
		if (!s) throw Error(`Stage2D: WebGL context unavailable`);
		this.gl = s, this.isWebGL2 = typeof s.createVertexArray == `function` && typeof s.bindVertexArray == `function` && typeof s.createSampler == `function`;
		let c = Number(s.getParameter(s.MAX_TEXTURE_IMAGE_UNITS)) || 8;
		this.maxTextures = Math.max(1, Math.min(16, c)), this.batchMaxUnits = Math.max(1, Math.min(Mt, this.maxTextures)), this.lastStats.batchMaxUnits = this.batchMaxUnits, this.batchTexs = Array(this.batchMaxUnits).fill(null), this.boundTexCache = Array(this.maxTextures).fill(null), this.bindTextSlot0 = (e) => this.bindTextureAt(0, e);
		for (let e = 0; e < 32; e++) this.matPool.push(f());
		this.glTextureUnits = { bindUnits: (e) => {
			for (let t = 0; t < e.length; t++) {
				let n = e[t];
				n !== void 0 && this.bindTextureAt(t, n);
			}
		} }, this.initGlResources(), this.updateProjection(), this.onLostDom = (e) => {
			var t, n, r, i;
			e.preventDefault(), this.contextLost = !0, this.activeFbo = null, this.activeFboTex = null, this.boundTexCache.fill(null), this.activeTexUnit = -1, this.batchStateBound = !1, this.activeProgram = null, this.boundVao = null, this.boundArrayBuf = null, this.lastResW = -1, this.lastResH = -1, this.lastSingleResW = -1, this.lastSingleResH = -1, (t = this.sdfBatcher) == null || t.onContextLost(), (n = this.msdfBatcher) == null || n.onContextLost(), (r = this.pixelAaBatcher) == null || r.onContextLost(), (i = this.onContextLost) == null || i.call(this), this.emit(`contextlost`);
		}, this.onRestoredDom = () => {
			this.contextLost = !1, this.initGlResources(), this.updateProjection(), this.emit(`restored`), this.emit(`contextrestored`);
		}, e.addEventListener(`webglcontextlost`, this.onLostDom), e.addEventListener(`webglcontextrestored`, this.onRestoredDom);
	}
	stats() {
		return { ...this.lastStats };
	}
	recordCustomDraw(e = 1) {
		this.curDrawCalls += e;
	}
	bindTextureAt(e, t) {
		let n = t !== null && t !== void 0 ? t : this.dummyTex, r = this.gl;
		this.activeTexUnit !== e && (r.activeTexture(r.TEXTURE0 + e), this.activeTexUnit = e), this.boundTexCache[e] !== n && (r.bindTexture(r.TEXTURE_2D, n), this.boundTexCache[e] = n, this.curTexBinds++);
	}
	ensureTexUnitsValid(e) {
		let t = Math.min(e, this.boundTexCache.length);
		for (let e = 0; e < t; e++) this.boundTexCache[e] === null && this.bindTextureAt(e, this.dummyTex);
	}
	invalidateProgramState() {
		this.isWebGL2 && typeof this.gl.bindVertexArray == `function` && this.gl.bindVertexArray(null), this.batchStateBound = !1, this.activeProgram = null, this.boundVao = null, this.boundArrayBuf = null;
	}
	ensureNormalBlend() {
		this.curBlend !== a.NORMAL && (this.curBlend = a.NORMAL, this.gl.blendFunc(this.gl.ONE, this.gl.ONE_MINUS_SRC_ALPHA));
	}
	initGlResources() {
		let e = this.gl, t = (t) => {
			let n = Ht(e, e.VERTEX_SHADER, Rt), r = Ht(e, e.FRAGMENT_SHADER, t), i = e.createProgram();
			if (!i) throw Error(`Stage2D: createProgram failed`);
			if (e.attachShader(i, n), e.attachShader(i, r), e.bindAttribLocation(i, 0, `aPos`), e.bindAttribLocation(i, 1, `aUv`), e.bindAttribLocation(i, 2, `aColor`), e.bindAttribLocation(i, 3, `aUnit`), e.bindAttribLocation(i, 4, `aMode`), e.linkProgram(i), e.deleteShader(n), e.deleteShader(r), !e.getProgramParameter(i, e.LINK_STATUS)) {
				let t = e.getProgramInfoLog(i) || `unknown`;
				throw e.deleteProgram(i), Error(`Stage2D program link error: ${t}`);
			}
			return i;
		}, n = t(Vt(this.batchMaxUnits)), r = t(Bt);
		this.program = n, this.singleProgram = r, this.uResolution = e.getUniformLocation(n, `uResolution`), this.uSingleResolution = e.getUniformLocation(r, `uResolution`), this.locPos = 0, this.locUv = 1, this.locColor = 2, this.locUnit = 3, this.locMode = 4;
		let i = e.createBuffer(), o = e.createBuffer(), s = e.createBuffer();
		if (!i || !o || !s) throw Error(`Stage2D: createBuffer failed`);
		this.vbo = i, this.quadIbo = o, this.polyIbo = s;
		let c = new Uint16Array(Tt * 6);
		for (let e = 0, t = 0, n = 0; e < Tt; e++, t += 4) c[n++] = t, c[n++] = t + 1, c[n++] = t + 2, c[n++] = t, c[n++] = t + 2, c[n++] = t + 3;
		if (e.bindBuffer(e.ARRAY_BUFFER, i), e.bufferData(e.ARRAY_BUFFER, this.vertBuf.byteLength, e.STREAM_DRAW), e.bindBuffer(e.ELEMENT_ARRAY_BUFFER, o), e.bufferData(e.ELEMENT_ARRAY_BUFFER, c, e.STATIC_DRAW), e.bindBuffer(e.ELEMENT_ARRAY_BUFFER, s), e.bufferData(e.ELEMENT_ARRAY_BUFFER, this.indices.byteLength, e.STREAM_DRAW), this.isWebGL2) {
			let t = e, n = t.createVertexArray();
			this.quadVao = n, t.bindVertexArray(n), t.bindBuffer(e.ARRAY_BUFFER, i), t.bindBuffer(e.ELEMENT_ARRAY_BUFFER, o), this.setupAttribs();
			let r = t.createVertexArray();
			this.polyVao = r, t.bindVertexArray(r), t.bindBuffer(e.ARRAY_BUFFER, i), t.bindBuffer(e.ELEMENT_ARRAY_BUFFER, s), this.setupAttribs(), t.bindVertexArray(null);
		}
		let l = e.createTexture();
		this.dummyTex = l, e.activeTexture(e.TEXTURE0), e.bindTexture(e.TEXTURE_2D, l), e.texParameteri(e.TEXTURE_2D, e.TEXTURE_WRAP_S, e.CLAMP_TO_EDGE), e.texParameteri(e.TEXTURE_2D, e.TEXTURE_WRAP_T, e.CLAMP_TO_EDGE), e.texParameteri(e.TEXTURE_2D, e.TEXTURE_MIN_FILTER, e.NEAREST), e.texParameteri(e.TEXTURE_2D, e.TEXTURE_MAG_FILTER, e.NEAREST), e.texImage2D(e.TEXTURE_2D, 0, e.RGBA, 1, 1, 0, e.RGBA, e.UNSIGNED_BYTE, new Uint8Array(4)), e.useProgram(r), this.uSingleResolution ? (e.uniform2f(this.uSingleResolution, this.width, this.height), this.lastSingleResW = this.width, this.lastSingleResH = this.height) : (this.lastSingleResW = -1, this.lastSingleResH = -1);
		let u = e.getUniformLocation(r, `uSampler`);
		u && e.uniform1i(u, 0), e.useProgram(n), this.uResolution ? (e.uniform2f(this.uResolution, this.width, this.height), this.lastResW = this.width, this.lastResH = this.height) : (this.lastResW = -1, this.lastResH = -1);
		let d = new Int32Array(this.batchMaxUnits);
		for (let e = 0; e < this.batchMaxUnits; e++) d[e] = e;
		for (let t = 0; t < this.maxTextures; t++) e.activeTexture(e.TEXTURE0 + t), e.bindTexture(e.TEXTURE_2D, l), this.boundTexCache[t] = l;
		this.activeTexUnit = this.maxTextures - 1;
		let f = e.getUniformLocation(n, `uSamplers[0]`);
		f && e.uniform1iv(f, d), e.disable(e.DEPTH_TEST), e.disable(e.CULL_FACE), e.enable(e.BLEND), e.blendFunc(e.ONE, e.ONE_MINUS_SRC_ALPHA), this.sdfBatcher ? this.sdfBatcher.initGl(o) : this.sdfBatcher = new ot(e, this.isWebGL2, o), this.msdfBatcher ? this.msdfBatcher.initGl(o) : this.msdfBatcher = new mt(e, this.isWebGL2, o, this.bindTextSlot0), this.pixelAaBatcher ? this.pixelAaBatcher.initGl(o) : this.pixelAaBatcher = new Ct(e, this.isWebGL2, o, this.bindTextSlot0), this.curBlend = a.NORMAL, this.batchStateBound = !1, this.activeProgram = null, this.boundVao = null, this.boundArrayBuf = null;
	}
	setupAttribs() {
		let e = this.gl;
		this.locPos >= 0 && (e.enableVertexAttribArray(this.locPos), e.vertexAttribPointer(this.locPos, 2, e.FLOAT, !1, Ot, 0)), this.locUv >= 0 && (e.enableVertexAttribArray(this.locUv), e.vertexAttribPointer(this.locUv, 2, e.FLOAT, !1, Ot, 8)), this.locColor >= 0 && (e.enableVertexAttribArray(this.locColor), e.vertexAttribPointer(this.locColor, 4, e.UNSIGNED_BYTE, !0, Ot, 16)), this.locUnit >= 0 && (e.enableVertexAttribArray(this.locUnit), e.vertexAttribPointer(this.locUnit, 1, e.FLOAT, !1, Ot, 20)), this.locMode >= 0 && (e.enableVertexAttribArray(this.locMode), e.vertexAttribPointer(this.locMode, 1, e.FLOAT, !1, Ot, 24));
	}
	updateProjection() {
		let e = this.projectionMatrix.val;
		e.fill(0), e[0] = 2 / this.width, e[5] = -2 / this.height, e[10] = -1, e[12] = -1, e[13] = 1, e[15] = 1;
	}
	resize(e, t) {
		let n = Math.max(1, Math.round(e)), r = Math.max(1, Math.round(t));
		(this.width !== n || this.height !== r || this.canvas.width !== n || this.canvas.height !== r) && (this.width = n, this.height = r, this.canvas.width = n, this.canvas.height = r, this.updateProjection());
	}
	uploadTextureSource(e) {
		if (this.contextLost) return;
		let t = this.gl, n = !e.glTexture;
		if (e.glTexture || (e.glTexture = t.createTexture(), e.glWidth = 0, e.glHeight = 0), !e.glTexture) return;
		this.bindTextureAt(0, e.glTexture), t.pixelStorei(t.UNPACK_PREMULTIPLY_ALPHA_WEBGL, e.premultiplyAlpha), t.pixelStorei(t.UNPACK_FLIP_Y_WEBGL, !1);
		let r = e.repeat && (this.isWebGL2 || Ut(e.width) && Ut(e.height));
		if (e.isRenderTarget) {
			let n = r ? t.REPEAT : t.CLAMP_TO_EDGE, i = e.filterMode === s.NEAREST ? t.NEAREST : t.LINEAR;
			t.texParameteri(t.TEXTURE_2D, t.TEXTURE_WRAP_S, n), t.texParameteri(t.TEXTURE_2D, t.TEXTURE_WRAP_T, n), t.texParameteri(t.TEXTURE_2D, t.TEXTURE_MIN_FILTER, i), t.texParameteri(t.TEXTURE_2D, t.TEXTURE_MAG_FILTER, i), t.texImage2D(t.TEXTURE_2D, 0, t.RGBA, e.width, e.height, 0, t.RGBA, t.UNSIGNED_BYTE, null), e.glWidth = e.width, e.glHeight = e.height, e.glRepeat = r, e.glPremultiplyAlpha = e.premultiplyAlpha, this.bindTextureAt(0, this.dummyTex);
		} else if (!n && e.glWidth === e.width && e.glHeight === e.height && e.glRepeat === r && e.glPremultiplyAlpha === e.premultiplyAlpha) {
			var _e$image;
			let n = (_e$image = e.image) === null || _e$image === void 0 ? void 0 : _e$image.data;
			n instanceof Uint8Array || n instanceof Uint8ClampedArray ? t.texSubImage2D(t.TEXTURE_2D, 0, 0, 0, e.width, e.height, t.RGBA, t.UNSIGNED_BYTE, n) : t.texSubImage2D(t.TEXTURE_2D, 0, 0, 0, t.RGBA, t.UNSIGNED_BYTE, e.image);
		} else {
			var _e$image2;
			let n = r ? t.REPEAT : t.CLAMP_TO_EDGE, i = e.filterMode === s.NEAREST ? t.NEAREST : t.LINEAR;
			t.texParameteri(t.TEXTURE_2D, t.TEXTURE_WRAP_S, n), t.texParameteri(t.TEXTURE_2D, t.TEXTURE_WRAP_T, n), t.texParameteri(t.TEXTURE_2D, t.TEXTURE_MIN_FILTER, i), t.texParameteri(t.TEXTURE_2D, t.TEXTURE_MAG_FILTER, i);
			let a = (_e$image2 = e.image) === null || _e$image2 === void 0 ? void 0 : _e$image2.data;
			a instanceof Uint8Array || a instanceof Uint8ClampedArray ? t.texImage2D(t.TEXTURE_2D, 0, t.RGBA, e.width, e.height, 0, t.RGBA, t.UNSIGNED_BYTE, a) : t.texImage2D(t.TEXTURE_2D, 0, t.RGBA, t.RGBA, t.UNSIGNED_BYTE, e.image), e.glWidth = e.width, e.glHeight = e.height, e.glRepeat = r, e.glPremultiplyAlpha = e.premultiplyAlpha;
		}
		e.premultiplyAlpha && t.pixelStorei(t.UNPACK_PREMULTIPLY_ALPHA_WEBGL, !1), e.dirty = !1;
	}
	setTextureFilter(e) {
		if (this.contextLost || !e.glTexture) return;
		let t = this.gl;
		this.bindTextureAt(0, e.glTexture);
		let n = e.filterMode === s.NEAREST ? t.NEAREST : t.LINEAR;
		t.texParameteri(t.TEXTURE_2D, t.TEXTURE_MIN_FILTER, n), t.texParameteri(t.TEXTURE_2D, t.TEXTURE_MAG_FILTER, n);
	}
	deleteTextureSource(e) {
		if (e.glTexture) {
			for (let t = 0; t < this.boundTexCache.length; t++) this.boundTexCache[t] === e.glTexture && (this.boundTexCache[t] = null);
			if (!this.contextLost) try {
				this.gl.deleteTexture(e.glTexture);
			} catch {}
			e.glTexture = null, e.glWidth = 0, e.glHeight = 0;
		}
	}
	ensureGlTexture(e) {
		return e.width <= 0 || e.height <= 0 ? null : ((!e.glTexture || e.dirty) && this.uploadTextureSource(e), e.glTexture);
	}
	getDummyGlTexture() {
		return this.dummyTex;
	}
	ensureBatchState(e = !1) {
		let t = this.gl, n = e ? this.singleProgram : this.program;
		this.activeProgram !== n && (t.useProgram(n), this.activeProgram = n), e ? this.uSingleResolution && (this.lastSingleResW !== this.width || this.lastSingleResH !== this.height) && (t.uniform2f(this.uSingleResolution, this.width, this.height), this.lastSingleResW = this.width, this.lastSingleResH = this.height) : this.uResolution && (this.lastResW !== this.width || this.lastResH !== this.height) && (t.uniform2f(this.uResolution, this.width, this.height), this.lastResW = this.width, this.lastResH = this.height), this.batchStateBound || (this.batchStateBound = (Lt(t, this.curBlend), !0));
	}
	restoreState() {
		let e = this.gl;
		if (this.invalidateProgramState(), this.boundTexCache.fill(null), this.activeTexUnit = -1, this.activeFboTex && this.evictTextureFromUnits(this.activeFboTex), typeof e.bindFramebuffer == `function` && e.bindFramebuffer(e.FRAMEBUFFER, this.activeFbo), typeof e.pixelStorei == `function`) {
			e.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL, !1), e.pixelStorei(e.UNPACK_FLIP_Y_WEBGL, !1), e.pixelStorei(e.UNPACK_ALIGNMENT, 4);
			let t = e;
			t.UNPACK_ROW_LENGTH !== void 0 && e.pixelStorei(t.UNPACK_ROW_LENGTH, 0);
		}
		e.viewport(0, 0, this.width, this.height), e.disable(e.DEPTH_TEST), e.STENCIL_TEST !== void 0 && e.disable(e.STENCIL_TEST), e.disable(e.CULL_FACE), typeof e.depthMask == `function` && e.depthMask(!0), typeof e.frontFace == `function` && e.CCW !== void 0 && e.frontFace(e.CCW), typeof e.colorMask == `function` && e.colorMask(!0, !0, !0, !0), e.enable(e.BLEND), typeof e.blendEquation == `function` && e.FUNC_ADD !== void 0 && e.blendEquation(e.FUNC_ADD), this.ensureBatchState(), this.applyCurrentScissor();
	}
	evictTextureFromUnits(e) {
		for (let t = 0; t < this.boundTexCache.length; t++) (this.boundTexCache[t] === e || this.boundTexCache[t] === null) && this.bindTextureAt(t, this.dummyTex);
	}
	setBlend(e) {
		this.curBlend !== e && (this.flushAll(), this.curBlend = e, this.batchStateBound && Lt(this.gl, e));
	}
	assignTextureUnit(e) {
		for (let t = 0; t < this.batchTexCount; t++) if (this.batchTexs[t] === e) return t;
		this.batchTexCount >= this.batchMaxUnits && this.flush();
		let t = this.batchTexCount++;
		return this.batchTexs[t] = e, t;
	}
	reserve(e, t) {
		var _this$sdfBatcher, _this$msdfBatcher, _this$pixelAaBatcher;
		((_this$sdfBatcher = this.sdfBatcher) === null || _this$sdfBatcher === void 0 ? void 0 : _this$sdfBatcher.pending) && this.flushSdf(), ((_this$msdfBatcher = this.msdfBatcher) === null || _this$msdfBatcher === void 0 ? void 0 : _this$msdfBatcher.pending) && this.flushMsdf(), ((_this$pixelAaBatcher = this.pixelAaBatcher) === null || _this$pixelAaBatcher === void 0 ? void 0 : _this$pixelAaBatcher.pending) && this.flushPixelAa(), (this.vertCount + e > wt || this.indexCount + t > Et) && this.flush();
	}
	ensureDynamicIndices() {
		if (!this.batchIsPureQuads) return;
		this.batchIsPureQuads = !1;
		let e = this.indices;
		for (let t = 0, n = 0; t < this.vertCount; t += 4) e[n++] = t, e[n++] = t + 1, e[n++] = t + 2, e[n++] = t, e[n++] = t + 2, e[n++] = t + 3;
	}
	flushCustomHandler() {
		if (this.activeCustomHandler) {
			var e;
			let t = this.activeCustomHandler;
			this.activeCustomHandler = null, (e = t.flushStage2D) == null || e.call(t, this), this.invalidateProgramState();
		}
	}
	flushSdf() {
		let e = this.sdfBatcher;
		if (!e || e.pending === 0 || this.contextLost) return;
		let t = e.pending;
		this.batchStateBound || Lt(this.gl, this.curBlend), e.flush(this.width, this.height) && (this.curDrawCalls++, this.curFlushes++, this.curQuads += t, this.curTris += t * 2, this.invalidateProgramState());
	}
	flushMsdf() {
		let e = this.msdfBatcher;
		if (!e || e.pending === 0 || this.contextLost) return;
		let t = e.pending;
		this.batchStateBound || Lt(this.gl, this.curBlend), e.flush(this.width, this.height) && (this.curDrawCalls++, this.curFlushes++, this.curQuads += t, this.curTris += t * 2, this.invalidateProgramState());
	}
	flushPixelAa() {
		let e = this.pixelAaBatcher;
		if (!e || e.pending === 0 || this.contextLost) return;
		let t = e.pending;
		this.batchStateBound || Lt(this.gl, this.curBlend), e.flush(this.width, this.height) && (this.curDrawCalls++, this.curFlushes++, this.curQuads += t, this.curTris += t * 2, this.invalidateProgramState());
	}
	flushAll() {
		this.flushCustomHandler(), this.flushSdf(), this.flushMsdf(), this.flushPixelAa(), this.flush();
	}
	flush() {
		if (this.indexCount === 0 || this.contextLost) {
			this.vertCount = 0, this.indexCount = 0, this.batchTexCount = 0, this.batchIsPureQuads = !0;
			return;
		}
		let e = this.gl, t = this.batchTexCount <= 1;
		this.ensureBatchState(t);
		for (let e = 0; e < this.batchTexCount; e++) this.bindTextureAt(e, this.batchTexs[e]);
		this.ensureTexUnitsValid(t ? 1 : this.batchMaxUnits);
		let n = this.batchIsPureQuads;
		if (this.isWebGL2) {
			let t = n ? this.quadVao : this.polyVao;
			this.boundVao !== t && (e.bindVertexArray(t), this.boundVao = t), this.boundArrayBuf !== this.vbo && (e.bindBuffer(e.ARRAY_BUFFER, this.vbo), this.boundArrayBuf = this.vbo), e.bufferData(e.ARRAY_BUFFER, this.f32.subarray(0, this.vertCount * Dt), e.STREAM_DRAW), n || e.bufferData(e.ELEMENT_ARRAY_BUFFER, this.indices.subarray(0, this.indexCount), e.STREAM_DRAW);
		} else e.bindBuffer(e.ARRAY_BUFFER, this.vbo), this.boundArrayBuf = this.vbo, e.bufferData(e.ARRAY_BUFFER, this.f32.subarray(0, this.vertCount * Dt), e.STREAM_DRAW), e.bindBuffer(e.ELEMENT_ARRAY_BUFFER, n ? this.quadIbo : this.polyIbo), n || e.bufferData(e.ELEMENT_ARRAY_BUFFER, this.indices.subarray(0, this.indexCount), e.STREAM_DRAW), this.setupAttribs();
		e.drawElements(e.TRIANGLES, this.indexCount, e.UNSIGNED_SHORT, 0), this.curFlushes++, this.curDrawCalls++, this.curTris += this.indexCount / 3 | 0, n && (this.curQuads += this.vertCount >> 2), this.vertCount = 0, this.indexCount = 0, this.batchTexCount = 0, this.batchIsPureQuads = !0;
	}
	isOffscreen(e, t, n, r, i) {
		if (e.b === 0 && e.c === 0) {
			let a = e.a * t + e.tx, o = e.a * r + e.tx;
			if (a < o ? o <= this.clipMinX || a >= this.clipMaxX : a <= this.clipMinX || o >= this.clipMaxX) return !0;
			let s = e.d * n + e.ty, c = e.d * i + e.ty;
			return s < c ? c <= this.clipMinY || s >= this.clipMaxY : s <= this.clipMinY || c >= this.clipMaxY;
		}
		let a = e.a, o = e.b, s = e.c, c = e.d, l = e.tx, u = e.ty, d = a * t + s * n + l, f = o * t + c * n + u, p = a * r + s * n + l, m = o * r + c * n + u, h = a * r + s * i + l, g = o * r + c * i + u, _ = a * t + s * i + l, v = o * t + c * i + u, y = Math.min(d, p, h, _);
		if (Math.max(d, p, h, _) <= this.clipMinX || y >= this.clipMaxX) return !0;
		let b = Math.min(f, m, g, v);
		return Math.max(f, m, g, v) <= this.clipMinY || b >= this.clipMaxY;
	}
	pushQuad(e, t, n, r, i, a, o, s, c, l, u, d) {
		this.reserve(4, 6);
		let f = this.vertCount, p = f * Dt, m = this.f32, h = this.u32, g = e.a, _ = e.b, v = e.c, y = e.d, b = e.tx, x = e.ty;
		m[p] = g * t + v * n + b, m[p + 1] = _ * t + y * n + x, m[p + 2] = a, m[p + 3] = o, h[p + 4] = l, m[p + 5] = u, m[p + 6] = d, p += Dt, m[p] = g * r + v * n + b, m[p + 1] = _ * r + y * n + x, m[p + 2] = s, m[p + 3] = o, h[p + 4] = l, m[p + 5] = u, m[p + 6] = d, p += Dt, m[p] = g * r + v * i + b, m[p + 1] = _ * r + y * i + x, m[p + 2] = s, m[p + 3] = c, h[p + 4] = l, m[p + 5] = u, m[p + 6] = d, p += Dt, m[p] = g * t + v * i + b, m[p + 1] = _ * t + y * i + x, m[p + 2] = a, m[p + 3] = c, h[p + 4] = l, m[p + 5] = u, m[p + 6] = d;
		let S = this.indexCount;
		if (!this.batchIsPureQuads) {
			let e = this.indices;
			e[S] = f, e[S + 1] = f + 1, e[S + 2] = f + 2, e[S + 3] = f, e[S + 4] = f + 2, e[S + 5] = f + 3;
		}
		this.vertCount = f + 4, this.indexCount = S + 6;
	}
	pushScreenAlignedQuad(e, t, n, r, i, a, o, s, c, l, u) {
		this.reserve(4, 6);
		let d = this.vertCount, f = d * Dt, p = this.f32, m = this.u32;
		p[f] = e, p[f + 1] = t, p[f + 2] = i, p[f + 3] = a, m[f + 4] = c, p[f + 5] = l, p[f + 6] = u, f += Dt, p[f] = n, p[f + 1] = t, p[f + 2] = o, p[f + 3] = a, m[f + 4] = c, p[f + 5] = l, p[f + 6] = u, f += Dt, p[f] = n, p[f + 1] = r, p[f + 2] = o, p[f + 3] = s, m[f + 4] = c, p[f + 5] = l, p[f + 6] = u, f += Dt, p[f] = e, p[f + 1] = r, p[f + 2] = i, p[f + 3] = s, m[f + 4] = c, p[f + 5] = l, p[f + 6] = u;
		let h = this.indexCount;
		if (!this.batchIsPureQuads) {
			let e = this.indices;
			e[h] = d, e[h + 1] = d + 1, e[h + 2] = d + 2, e[h + 3] = d, e[h + 4] = d + 2, e[h + 5] = d + 3;
		}
		this.vertCount = d + 4, this.indexCount = h + 6;
	}
	syncClipBounds() {
		if (this.scissorStack.length === 0) this.clipMinX = 0, this.clipMinY = 0, this.clipMaxX = this.width, this.clipMaxY = this.height;
		else {
			let e = this.scissorStack[this.scissorStack.length - 1];
			this.clipMinX = e.x, this.clipMinY = e.y, this.clipMaxX = e.x + e.w, this.clipMaxY = e.y + e.h;
		}
	}
	applyCurrentScissor() {
		let e = this.gl;
		if (this.syncClipBounds(), this.scissorStack.length === 0) e.disable(e.SCISSOR_TEST);
		else {
			let t = this.scissorStack[this.scissorStack.length - 1];
			e.enable(e.SCISSOR_TEST);
			let n = this.height - (t.y + t.h);
			e.scissor(t.x, n, t.w, t.h);
		}
	}
	pushScissor(e, t, n, r) {
		this.flushAll();
		let i = Math.max(0, Math.floor(Math.min(e, n))), a = Math.max(0, Math.floor(Math.min(t, r))), o = Math.min(this.width, Math.ceil(Math.max(e, n))), s = Math.min(this.height, Math.ceil(Math.max(t, r)));
		if (this.scissorStack.length > 0) {
			let e = this.scissorStack[this.scissorStack.length - 1];
			i = Math.max(i, e.x), a = Math.max(a, e.y), o = Math.min(o, e.x + e.w), s = Math.min(s, e.y + e.h);
		}
		this.scissorStack.push({
			x: i,
			y: a,
			w: Math.max(0, o - i),
			h: Math.max(0, s - a)
		}), this.applyCurrentScissor();
	}
	popScissor() {
		this.flushAll(), this.scissorStack.pop(), this.applyCurrentScissor();
	}
	renderImage(e, t, n, r) {
		var _e$customRenderNodes;
		let i = e.frame;
		if (!i || i.width <= 0 || i.height <= 0) return;
		let a = e.displayOriginX, s = e.displayOriginY, c = i.customPivot && !e.customOrigin && !e.isCropped, l = c && e.flipX ? a - e.width : -a, d = c && e.flipY ? s - e.height : -s, f = c && e.flipX ? a : e.width - a, p = c && e.flipY ? s : e.height - s, m = i.u0, g = i.v0, _ = i.u1, v = i.v1;
		if (e.isCropped) {
			let t = i.width || 1, n = i.height || 1, r = Math.max(0, Math.min(t, e.cropX)), o = Math.max(0, Math.min(n, e.cropY)), c = Math.max(0, Math.min(t - r, e.cropW)), u = Math.max(0, Math.min(n - o, e.cropH));
			if (c <= 0 || u <= 0) return;
			let h = _ - m, y = v - g;
			_ = m + (r + c) / t * h, v = g + (o + u) / n * y, m += r / t * h, g += o / n * y, l = -a + r, d = -s + o, f = l + c, p = d + u;
		}
		if (this.isOffscreen(n, l, d, f, p)) {
			this.curCulled++;
			return;
		}
		let y = (_e$customRenderNodes = e.customRenderNodes) === null || _e$customRenderNodes === void 0 ? void 0 : _e$customRenderNodes.BatchHandler;
		if (y && typeof y.renderStage2DImage == `function`) {
			var _this$sdfBatcher2, _this$msdfBatcher2, _this$pixelAaBatcher2;
			this.activeCustomHandler && this.activeCustomHandler !== y && this.flushCustomHandler(), ((_this$sdfBatcher2 = this.sdfBatcher) === null || _this$sdfBatcher2 === void 0 ? void 0 : _this$sdfBatcher2.pending) && this.flushSdf(), ((_this$msdfBatcher2 = this.msdfBatcher) === null || _this$msdfBatcher2 === void 0 ? void 0 : _this$msdfBatcher2.pending) && this.flushMsdf(), ((_this$pixelAaBatcher2 = this.pixelAaBatcher) === null || _this$pixelAaBatcher2 === void 0 ? void 0 : _this$pixelAaBatcher2.pending) && this.flushPixelAa(), this.indexCount > 0 && this.flush(), this.activeCustomHandler = y, y.renderStage2DImage(this, e, t, n, r);
			return;
		}
		this.activeCustomHandler && this.flushCustomHandler();
		let b = this.ensureGlTexture(i.source);
		if (!b) return;
		if (this.setBlend(e.blendMode), e.pixelAA && !e.isCropped && (!e.isTinted || e.tintMode === o.MULTIPLY)) {
			var _this$sdfBatcher3, _this$msdfBatcher3;
			((_this$sdfBatcher3 = this.sdfBatcher) === null || _this$sdfBatcher3 === void 0 ? void 0 : _this$sdfBatcher3.pending) && this.flushSdf(), ((_this$msdfBatcher3 = this.msdfBatcher) === null || _this$msdfBatcher3 === void 0 ? void 0 : _this$msdfBatcher3.pending) && this.flushMsdf(), this.indexCount > 0 && this.flush();
			let t = this.pixelAaBatcher;
			if (t) {
				let a = t.pending;
				t.push(b, n, l, d, f, p, i.cutX, i.cutY, i.cutWidth, i.cutHeight, i.source.width, i.source.height, e.flipX, e.flipY, e.isTinted ? e.tint : 0xffffff, r, this.width, this.height) && (this.curDrawCalls++, this.curFlushes++, this.curQuads += a, this.curTris += a * 2, this.invalidateProgramState());
				return;
			}
		}
		let x = this.assignTextureUnit(b);
		if (e.flipX) {
			let e = m;
			m = _, _ = e;
		}
		if (e.flipY) {
			let e = g;
			g = v, v = e;
		}
		let S = e.isTinted ? e.tint : u, C = e.isTinted && e.tintMode === o.FILL ? At : kt, w = h(S, r);
		this.pushQuad(n, l, d, f, p, m, g, _, v, w, x, C);
	}
	renderNineSlice(e, t, n) {
		let r = e.frame;
		if (!r || r.width <= 0 || r.height <= 0 || e.width <= 0 || e.height <= 0) return;
		let i = e.width, a = e.height, o = e.displayOriginX, s = e.displayOriginY;
		if (this.isOffscreen(t, -o, -s, i - o, a - s)) {
			this.curCulled++;
			return;
		}
		this.activeCustomHandler && this.flushCustomHandler();
		let c = this.ensureGlTexture(r.source);
		if (!c) return;
		this.setBlend(e.blendMode);
		let l = this.assignTextureUnit(c), d = h(u, n), f = e.leftWidth, p = e.rightWidth, m = e.topHeight, g = e.bottomHeight;
		if (f + p > i && f + p > 0) {
			let e = i / (f + p);
			f *= e, p *= e;
		}
		if (m + g > a && m + g > 0) {
			let e = a / (m + g);
			m *= e, g *= e;
		}
		let _ = r.u1 - r.u0, v = r.v1 - r.v0, y = r.u0 + e.leftWidth / r.width * _, b = r.u1 - e.rightWidth / r.width * _, x = r.v0 + e.topHeight / r.height * v, S = r.v1 - e.bottomHeight / r.height * v, C = -o, w = -o + f, T = -o + i - p, E = -o + i, D = -s, O = -s + m, k = -s + a - g, A = -s + a, j = r.u0, M = r.u1, N = r.v0, P = r.v1;
		O > D && (w > C && this.pushQuad(t, C, D, w, O, j, N, y, x, d, l, kt), T > w && this.pushQuad(t, w, D, T, O, y, N, b, x, d, l, kt), E > T && this.pushQuad(t, T, D, E, O, b, N, M, x, d, l, kt)), k > O && (w > C && this.pushQuad(t, C, O, w, k, j, x, y, S, d, l, kt), T > w && this.pushQuad(t, w, O, T, k, y, x, b, S, d, l, kt), E > T && this.pushQuad(t, T, O, E, k, b, x, M, S, d, l, kt)), A > k && (w > C && this.pushQuad(t, C, k, w, A, j, S, y, P, d, l, kt), T > w && this.pushQuad(t, w, k, T, A, y, S, b, P, d, l, kt), E > T && this.pushQuad(t, T, k, E, A, b, S, M, P, d, l, kt));
	}
	renderTileSprite(e, t, n) {
		let r = e.frame;
		if (!r || r.width <= 0 || r.height <= 0 || e.width <= 0 || e.height <= 0) return;
		let i = e.displayOriginX, a = e.displayOriginY;
		if (this.isOffscreen(t, -i, -a, e.width - i, e.height - a)) {
			this.curCulled++;
			return;
		}
		this.activeCustomHandler && this.flushCustomHandler();
		let o = r.source;
		o.repeat || (o.repeat = !0, o.dirty = !0);
		let s = this.ensureGlTexture(o);
		if (!s) return;
		this.setBlend(e.blendMode);
		let c = this.assignTextureUnit(s), l = h(e.isTinted ? e.tint : u, n);
		if (r.cutX === 0 && r.cutY === 0 && r.cutWidth === o.width && r.cutHeight === o.height && (this.isWebGL2 || Ut(o.width) && Ut(o.height))) {
			if (!o.glRepeat) {
				let e = this.gl;
				this.bindTextureAt(0, s), e.texParameteri(e.TEXTURE_2D, e.TEXTURE_WRAP_S, e.REPEAT), e.texParameteri(e.TEXTURE_2D, e.TEXTURE_WRAP_T, e.REPEAT), o.glRepeat = !0;
			}
			let n = e.tilePositionX / r.width, u = e.tilePositionY / r.height, d = n + e.width / r.width, f = u + e.height / r.height;
			this.pushQuad(t, -i, -a, e.width - i, e.height - a, n, u, d, f, l, c, kt);
			return;
		}
		let d = r.width, f = r.height, p = r.u1 - r.u0, m = r.v1 - r.v0, g = (e.tilePositionX % d + d) % d, _ = (e.tilePositionY % f + f) % f;
		for (let n = 0; n < e.height;) {
			let o = (n + _) % f, s = Math.min(f - o, e.height - n), u = r.v0 + o / f * m, h = r.v0 + (o + s) / f * m;
			for (let o = 0; o < e.width;) {
				let f = (o + g) % d, m = Math.min(d - f, e.width - o), _ = r.u0 + f / d * p, v = r.u0 + (f + m) / d * p;
				this.pushQuad(t, -i + o, -a + n, -i + o + m, -a + n + s, _, u, v, h, l, c, kt), o += m;
			}
			n += s;
		}
	}
	renderRectangle(e, t, n) {
		let r = n * e.fillAlpha;
		if (r <= 0 || e.width <= 0 || e.height <= 0) return;
		let i = e.displayOriginX, a = e.displayOriginY;
		if (this.isOffscreen(t, -i, -a, e.width - i, e.height - a)) {
			this.curCulled++;
			return;
		}
		this.activeCustomHandler && this.flushCustomHandler(), this.setBlend(e.blendMode);
		let o = h(e.fillColor, r);
		this.pushQuad(t, -i, -a, e.width - i, e.height - a, 0, 0, 1, 1, o, 0, jt);
	}
	renderText(e, t, n) {
		if (!e.text || e.width <= 0 || e.height <= 0) return;
		let r = e.displayOriginX, i = e.displayOriginY, a = -r, o = -i, s = e.width - r, c = e.height - i, l = 0, d = 0, f = 1, p = 1;
		if (e.isCropped) {
			let t = e.frame.cutWidth || 1, n = e.frame.cutHeight || 1, u = Math.max(0, Math.min(t, e.cropX)), m = Math.max(0, Math.min(n, e.cropY)), h = Math.max(0, Math.min(t - u, e.cropW)), g = Math.max(0, Math.min(n - m, e.cropH));
			if (h <= 0 || g <= 0) return;
			l = u / t, d = m / n, f = (u + h) / t, p = (m + g) / n;
			let _ = t / e.width, v = n / e.height;
			a = -r + u / _, o = -i + m / v, s = a + h / _, c = o + g / v;
		}
		if (this.isOffscreen(t, a, o, s, c)) {
			this.curCulled++;
			return;
		}
		this.activeCustomHandler && this.flushCustomHandler();
		let m = e.ensureGlTexture(this.gl, this.bindTextSlot0);
		if (!m) return;
		this.setBlend(e.blendMode);
		let g = this.assignTextureUnit(m), _ = h(u, n);
		if (t.b === 0 && t.c === 0) {
			let n = e.style.resolution || 1;
			if (Math.abs(t.a - n) < .02 && Math.abs(t.d - n) < .02) {
				let e = Math.round(t.a * a + t.tx), n = Math.round(t.d * o + t.ty), r = e + Math.round((s - a) * t.a), i = n + Math.round((c - o) * t.d);
				this.pushScreenAlignedQuad(e, n, r, i, l, d, f, p, _, g, kt);
				return;
			}
		}
		this.pushQuad(t, a, o, s, c, l, d, f, p, _, g, kt);
	}
	renderGraphics(e, t, n) {
		var _this$sdfBatcher4, _this$msdfBatcher4, _this$pixelAaBatcher3;
		if (e.opLen === 0) return;
		if (e._hasSdfShapes && !e._hasNonSdfOps && this.sdfBatcher) {
			this.renderGraphicsSdf(e, t, n);
			return;
		}
		let r = e._glCache, i = 2;
		if (!r || r.version !== e.version || r.hasScaleCurves) {
			let e = Math.max(Math.hypot(t.a, t.b), Math.hypot(t.c, t.d));
			i = Math.max(1, Math.min(12, Math.round(e * 2)));
		}
		if ((!r || r.version !== e.version || r.hasScaleCurves && r.scaleBucket !== i) && (r = xn(e, i)), r.indexCount === 0) return;
		if (this.isOffscreen(t, r.minX, r.minY, r.maxX, r.maxY)) {
			this.curCulled++;
			return;
		}
		this.activeCustomHandler && this.flushCustomHandler(), ((_this$sdfBatcher4 = this.sdfBatcher) === null || _this$sdfBatcher4 === void 0 ? void 0 : _this$sdfBatcher4.pending) && this.flushSdf(), ((_this$msdfBatcher4 = this.msdfBatcher) === null || _this$msdfBatcher4 === void 0 ? void 0 : _this$msdfBatcher4.pending) && this.flushMsdf(), ((_this$pixelAaBatcher3 = this.pixelAaBatcher) === null || _this$pixelAaBatcher3 === void 0 ? void 0 : _this$pixelAaBatcher3.pending) && this.flushPixelAa(), this.setBlend(e.blendMode);
		let a = t.a, o = t.b, s = t.c, c = t.d, l = t.tx, u = t.ty, d = r.xy, f = n >= .999, p = r.abgr1, m = r.rgb, g = r.alphas, _ = r.vertCount, v = r.indexCount;
		if (r.isPureQuads) {
			let e = 0;
			for (; e < _;) {
				let t = Math.min(wt - this.vertCount >> 2, Math.floor((Et - this.indexCount) / 6));
				if (t <= 0) {
					this.flush();
					continue;
				}
				let r = Math.min(_ - e, t << 2), i = (r >> 2) * 6, v = this.vertCount, y = v * Dt, b = this.f32, x = this.u32;
				for (let t = 0; t < r; t++) {
					let r = e + t, i = d[r * 2], _ = d[r * 2 + 1];
					b[y] = a * i + s * _ + l, b[y + 1] = o * i + c * _ + u, b[y + 2] = 0, b[y + 3] = 0, x[y + 4] = f ? p[r] : h(m[r], g[r] * n), b[y + 5] = 0, b[y + 6] = jt, y += Dt;
				}
				if (!this.batchIsPureQuads) {
					let e = this.indices, t = this.indexCount;
					for (let n = v; n < v + r; n += 4) e[t++] = n, e[t++] = n + 1, e[t++] = n + 2, e[t++] = n, e[t++] = n + 2, e[t++] = n + 3;
				}
				this.vertCount = v + r, this.indexCount += i, e += r;
			}
			return;
		}
		let y = r.indices;
		if (_ <= wt && v <= Et) {
			this.reserve(_, v), this.ensureDynamicIndices();
			let e = this.vertCount, t = e * Dt, r = this.f32, i = this.u32;
			for (let e = 0; e < _; e++) {
				let _ = d[e * 2], v = d[e * 2 + 1];
				r[t] = a * _ + s * v + l, r[t + 1] = o * _ + c * v + u, r[t + 2] = 0, r[t + 3] = 0, i[t + 4] = f ? p[e] : h(m[e], g[e] * n), r[t + 5] = 0, r[t + 6] = jt, t += Dt;
			}
			let b = this.indices, x = this.indexCount;
			for (let t = 0; t < v; t++) b[x + t] = e + y[t];
			this.vertCount = e + _, this.indexCount = x + v;
		} else for (let e = 0; e + 2 < v; e += 3) {
			this.reserve(3, 3), this.ensureDynamicIndices();
			let t = this.vertCount, r = t * Dt, i = this.f32, _ = this.u32;
			for (let t = 0; t < 3; t++) {
				let v = y[e + t], b = d[v * 2], x = d[v * 2 + 1];
				i[r] = a * b + s * x + l, i[r + 1] = o * b + c * x + u, i[r + 2] = 0, i[r + 3] = 0, _[r + 4] = f ? p[v] : h(m[v], g[v] * n), i[r + 5] = 0, i[r + 6] = jt, r += Dt;
			}
			let v = this.indexCount;
			this.indices[v] = t, this.indices[v + 1] = t + 1, this.indices[v + 2] = t + 2, this.vertCount = t + 3, this.indexCount = v + 3;
		}
	}
	renderPanel(e, t, n) {
		var _this$msdfBatcher5, _this$pixelAaBatcher4;
		var r;
		let i = e.width, a = e.height;
		if (i <= 0 || a <= 0) return;
		let o = e.fillAlpha * n, s = e.borderAlpha * n, c = e.borderWidth;
		if (o <= 0 && (c <= 0 || s <= 0)) return;
		let l = e.displayOriginX, u = e.displayOriginY;
		this.isOffscreen(t, -l, -u, i - l, a - u) ? this.curCulled++ : (this.activeCustomHandler && this.flushCustomHandler(), ((_this$msdfBatcher5 = this.msdfBatcher) === null || _this$msdfBatcher5 === void 0 ? void 0 : _this$msdfBatcher5.pending) && this.flushMsdf(), ((_this$pixelAaBatcher4 = this.pixelAaBatcher) === null || _this$pixelAaBatcher4 === void 0 ? void 0 : _this$pixelAaBatcher4.pending) && this.flushPixelAa(), this.indexCount > 0 && this.flush(), this.setBlend(e.blendMode), this.sdfBatcher && this.sdfBatcher.pending >= 4096 && this.flushSdf(), (r = this.sdfBatcher) == null || r.push(t, l, u, i, a, e.radiusTL, e.radiusTR, e.radiusBR, e.radiusBL, e.fillColor, o, e.borderColor, s, c, e.pixelStep, e.openSide, e.topGlintColor, e.topGlintAlpha, e.topGlintHeight, this.width, this.height));
	}
	renderGraphicsSdf(e, t, n) {
		var _this$msdfBatcher6, _this$pixelAaBatcher5;
		let r = this.sdfBatcher;
		if (!r) return;
		this.activeCustomHandler && this.flushCustomHandler(), ((_this$msdfBatcher6 = this.msdfBatcher) === null || _this$msdfBatcher6 === void 0 ? void 0 : _this$msdfBatcher6.pending) && this.flushMsdf(), ((_this$pixelAaBatcher5 = this.pixelAaBatcher) === null || _this$pixelAaBatcher5 === void 0 ? void 0 : _this$pixelAaBatcher5.pending) && this.flushPixelAa(), this.indexCount > 0 && this.flush(), this.setBlend(e.blendMode);
		let i = Math.hypot(t.a, t.b), a = Math.hypot(t.c, t.d), o = Math.max(.001, Math.min(i, a));
		Jt.length = 0;
		let s = u, c = 1, l = 1, d = u, f = 1, p = -1, m = -1, g = 0, _ = -1, v = -1, y = 0, b = () => {
			let e = c * n;
			return (s !== p || e !== m) && (p = s, m = e, g = h(s, e)), g;
		}, x = () => {
			let e = f * n;
			return (d !== _ || e !== v) && (_ = d, v = e, y = h(d, e)), y;
		}, S = e.ops, C = e.nums, w = 0;
		for (let i = 0; i < e.opLen; i++) switch (S[i]) {
			case 22:
				Jt.push(s, c, l, d, f);
				break;
			case 23:
				Jt.length >= 5 && (f = Jt.pop(), d = Jt.pop(), l = Jt.pop(), c = Jt.pop(), s = Jt.pop());
				break;
			case 1:
				s = C[w++], c = C[w++];
				break;
			case 2:
				l = C[w++], d = C[w++], f = C[w++];
				break;
			case 3: {
				let e = C[w++], i = C[w++], a = C[w++], s = C[w++];
				if (c * n > 0 && a !== 0 && s !== 0) {
					let n = a < 0 ? e + a : e, c = s < 0 ? i + s : i, l = Math.abs(a), u = Math.abs(s);
					this.isOffscreen(t, n, c, n + l, c + u) ? this.curCulled++ : (r.pending >= 4096 && this.flushSdf(), r.pushSimple(t, o, n, c, l, u, 0, b(), 0, 0));
				}
				break;
			}
			case 4: {
				let e = C[w++], i = C[w++], a = C[w++], s = C[w++];
				if (f * n > 0 && l > 0 && a !== 0 && s !== 0) {
					let n = l * .5, c = (a < 0 ? e + a : e) - n, u = (s < 0 ? i + s : i) - n, d = Math.abs(a) + l, f = Math.abs(s) + l;
					this.isOffscreen(t, c, u, c + d, u + f) ? this.curCulled++ : (r.pending >= 4096 && this.flushSdf(), r.pushSimple(t, o, c, u, d, f, 0, 0, x(), l));
				}
				break;
			}
			case 5: {
				let e = C[w++], i = C[w++], a = C[w++], s = C[w++], l = C[w++];
				c * n > 0 && a > 0 && s > 0 && (this.isOffscreen(t, e, i, e + a, i + s) ? this.curCulled++ : (r.pending >= 4096 && this.flushSdf(), r.pushSimple(t, o, e, i, a, s, l, b(), 0, 0)));
				break;
			}
			case 6: {
				let e = C[w++], i = C[w++], a = C[w++], s = C[w++], c = C[w++];
				if (f * n > 0 && l > 0 && a > 0 && s > 0) {
					let n = l * .5, u = e - n, d = i - n, f = a + l, p = s + l;
					this.isOffscreen(t, u, d, u + f, d + p) ? this.curCulled++ : (r.pending >= 4096 && this.flushSdf(), r.pushSimple(t, o, u, d, f, p, Math.max(0, c) + n, 0, x(), l));
				}
				break;
			}
			case 7: {
				let e = C[w++], i = C[w++], a = C[w++];
				if (c * n > 0 && a > 0) {
					let n = a * 2, s = e - a, c = i - a;
					this.isOffscreen(t, s, c, s + n, c + n) ? this.curCulled++ : (r.pending >= 4096 && this.flushSdf(), r.pushSimple(t, o, s, c, n, n, a, b(), 0, 0));
				}
				break;
			}
			case 8: {
				let e = C[w++], i = C[w++], a = C[w++];
				if (f * n > 0 && l > 0 && a > 0) {
					let n = a + l * .5, s = n * 2, c = e - n, u = i - n;
					this.isOffscreen(t, c, u, c + s, u + s) ? this.curCulled++ : (r.pending >= 4096 && this.flushSdf(), r.pushSimple(t, o, c, u, s, s, n, 0, x(), l));
				}
				break;
			}
			case 9: {
				let e = C[w++], i = C[w++], a = C[w++], s = C[w++];
				if (c * n > 0 && a > 0 && s > 0) {
					let n = e - a * .5, c = i - s * .5;
					this.isOffscreen(t, n, c, n + a, c + s) ? this.curCulled++ : (r.pending >= 4096 && this.flushSdf(), r.pushSimple(t, o, n, c, a, s, a * .5, b(), 0, 0));
				}
				break;
			}
			case 10: {
				let e = C[w++], i = C[w++], a = C[w++], s = C[w++];
				if (f * n > 0 && l > 0 && a > 0 && s > 0) {
					let n = a + l, c = s + l, u = e - n * .5, d = i - c * .5;
					this.isOffscreen(t, u, d, u + n, d + c) ? this.curCulled++ : (r.pending >= 4096 && this.flushSdf(), r.pushSimple(t, o, u, d, n, c, n * .5, 0, x(), l));
				}
				break;
			}
		}
	}
	renderShapeBatch(e, t, n) {
		var _this$msdfBatcher7, _this$pixelAaBatcher6, _i$rotation, _i$order;
		let r = this.sdfBatcher, i = e.columns;
		if (!r || !i || i.count <= 0) return;
		let a = Math.min(i.count, e.maxCount, i.x.length, i.y.length);
		if (a <= 0) return;
		this.activeCustomHandler && this.flushCustomHandler(), ((_this$msdfBatcher7 = this.msdfBatcher) === null || _this$msdfBatcher7 === void 0 ? void 0 : _this$msdfBatcher7.pending) && this.flushMsdf(), ((_this$pixelAaBatcher6 = this.pixelAaBatcher) === null || _this$pixelAaBatcher6 === void 0 ? void 0 : _this$pixelAaBatcher6.pending) && this.flushPixelAa(), this.indexCount > 0 && this.flush(), this.setBlend(e.blendMode);
		let o = Math.hypot(t.a, t.b), s = Math.hypot(t.c, t.d), c = Math.max(.001, Math.min(o, s)), l = e.originX, u = e.originY, d = e.pixelStep, f = typeof i.width == `object` && i.width ? i.width : null, p = typeof i.width == `number` ? i.width : e.defaultWidth, m = typeof i.height == `object` && i.height ? i.height : null, g = typeof i.height == `number` ? i.height : typeof i.width == `number` ? i.width : e.defaultHeight, _ = typeof i.radius == `object` && i.radius ? i.radius : null, v = typeof i.radius == `number` ? i.radius : e.defaultRadius, y = typeof i.fillColor == `object` && i.fillColor ? i.fillColor : null, b = typeof i.fillColor == `number` ? i.fillColor : e.defaultFillColor, x = typeof i.fillAlpha == `object` && i.fillAlpha ? i.fillAlpha : null, S = typeof i.fillAlpha == `number` ? i.fillAlpha : e.defaultFillAlpha, C = typeof i.borderColor == `object` && i.borderColor ? i.borderColor : null, w = typeof i.borderColor == `number` ? i.borderColor : e.defaultBorderColor, T = typeof i.borderAlpha == `object` && i.borderAlpha ? i.borderAlpha : null, E = typeof i.borderAlpha == `number` ? i.borderAlpha : e.defaultBorderAlpha, D = typeof i.borderWidth == `object` && i.borderWidth ? i.borderWidth : null, O = typeof i.borderWidth == `number` ? i.borderWidth : e.defaultBorderWidth, k = (_i$rotation = i.rotation) !== null && _i$rotation !== void 0 ? _i$rotation : null, A = (_i$order = i.order) !== null && _i$order !== void 0 ? _i$order : null, j = -1, M = -1, N = 0, P = -1, F = -1, I = 0, L = this.sfMat;
		for (let e = 0; e < a; e++) {
			let a = A ? A[e] : e, o = f ? f[a] : p, s = m ? m[a] : f ? o : g;
			if (o <= 0 || s <= 0) continue;
			let R = (x ? x[a] : S) * n, z = D ? D[a] : O, ee = z > 0 ? (T ? T[a] : E) * n : 0;
			if (R <= 0 && ee <= 0) continue;
			let B = y ? y[a] : b;
			if ((B !== j || R !== M) && (j = B, M = R, N = h(B, R)), z > 0) {
				let e = C ? C[a] : w;
				(e !== P || ee !== F) && (P = e, F = ee, I = h(e, ee));
			} else I = 0;
			let V = _ ? _[a] : v, H = i.x[a], U = i.y[a], W = k ? k[a] : 0;
			if (W === 0) {
				let e = H - o * l, n = U - s * u;
				if (this.isOffscreen(t, e, n, e + o, n + s)) {
					this.curCulled++;
					continue;
				}
				r.pending >= 4096 && this.flushSdf(), r.pushSimple(t, c, e, n, o, s, V, N, I, z, d);
			} else {
				let e = Math.cos(W), n = Math.sin(W);
				L.a = t.a * e + t.c * n, L.b = t.b * e + t.d * n, L.c = t.a * -n + t.c * e, L.d = t.b * -n + t.d * e, L.tx = t.a * H + t.c * U + t.tx, L.ty = t.b * H + t.d * U + t.ty;
				let i = -o * l, a = -s * u;
				if (this.isOffscreen(L, i, a, i + o, a + s)) {
					this.curCulled++;
					continue;
				}
				r.pending >= 4096 && this.flushSdf(), r.pushSimple(L, c, i, a, o, s, V, N, I, z, d);
			}
		}
	}
	renderMsdfIcon(e, t, n) {
		var _e$frame$source, _e$frame3, _this$sdfBatcher5, _this$pixelAaBatcher7;
		var r;
		let i = e.width, a = e.height;
		if (i <= 0 || a <= 0) return;
		let o = e.fillAlpha * n, s = e.outlineAlpha * n, c = e.outlineWidth;
		if (o <= 0 && (c <= 0 || s <= 0)) return;
		let l = (_e$frame$source = (_e$frame3 = e.frame) === null || _e$frame3 === void 0 ? void 0 : _e$frame3.source) !== null && _e$frame$source !== void 0 ? _e$frame$source : (r = e.texture) == null || (r = r.source) == null ? void 0 : r[0];
		if (!l || l.width <= 1 || l.height <= 1) return;
		let u = e.displayOriginX, d = e.displayOriginY, f = i * e.padRatio, p = a * e.padRatio;
		if (this.isOffscreen(t, -u - f, -d - p, i - u + f, a - d + p)) {
			this.curCulled++;
			return;
		}
		let m = this.ensureGlTexture(l);
		if (!m) return;
		this.activeCustomHandler && this.flushCustomHandler(), ((_this$sdfBatcher5 = this.sdfBatcher) === null || _this$sdfBatcher5 === void 0 ? void 0 : _this$sdfBatcher5.pending) && this.flushSdf(), ((_this$pixelAaBatcher7 = this.pixelAaBatcher) === null || _this$pixelAaBatcher7 === void 0 ? void 0 : _this$pixelAaBatcher7.pending) && this.flushPixelAa(), this.indexCount > 0 && this.flush(), this.setBlend(e.blendMode);
		let h = this.msdfBatcher;
		if (!h) return;
		let g = h.pending;
		h.push(m, t, u, d, i, a, e.u0, e.v0, e.u1, e.v1, e.padRatio, e.rangeUnits, e.viewSize, e.fillColor, o, e.outlineColor, s, c, this.width, this.height) && (this.curDrawCalls++, this.curFlushes++, this.curQuads += g, this.curTris += g * 2, this.invalidateProgramState());
	}
	ensureInstancedResources() {
		if (!this.isWebGL2 || this.contextLost) return !1;
		if (this.instProgram && this.instVao && this.instDataVbo) return !0;
		let e = this.gl, t = Ht(e, e.VERTEX_SHADER, Ft), n = Ht(e, e.FRAGMENT_SHADER, It), r = e.createProgram();
		if (!r) return !1;
		if (e.attachShader(r, t), e.attachShader(r, n), e.linkProgram(r), e.deleteShader(t), e.deleteShader(n), !e.getProgramParameter(r, e.LINK_STATUS)) return e.deleteProgram(r), !1;
		e.useProgram(r);
		let i = e.getUniformLocation(r, `uSampler`);
		i && e.uniform1i(i, 0), this.instUres = e.getUniformLocation(r, `uResolution`), this.instProgram = r;
		let a = e.createBuffer(), o = e.createBuffer(), s = e.createVertexArray();
		return !a || !o || !s || !this.quadIbo ? !1 : (this.instCornerVbo = a, this.instDataVbo = o, this.instVao = s, e.bindVertexArray(s), e.bindBuffer(e.ARRAY_BUFFER, a), e.bufferData(e.ARRAY_BUFFER, new Float32Array([
			0,
			0,
			1,
			0,
			1,
			1,
			0,
			1
		]), e.STATIC_DRAW), e.enableVertexAttribArray(0), e.vertexAttribPointer(0, 2, e.FLOAT, !1, 8, 0), e.bindBuffer(e.ARRAY_BUFFER, o), e.enableVertexAttribArray(1), e.vertexAttribPointer(1, 4, e.FLOAT, !1, Pt, 0), e.vertexAttribDivisor(1, 1), e.enableVertexAttribArray(2), e.vertexAttribPointer(2, 2, e.FLOAT, !1, Pt, 16), e.vertexAttribDivisor(2, 1), e.enableVertexAttribArray(3), e.vertexAttribPointer(3, 4, e.FLOAT, !1, Pt, 24), e.vertexAttribDivisor(3, 1), e.enableVertexAttribArray(4), e.vertexAttribPointer(4, 4, e.UNSIGNED_BYTE, !0, Pt, 40), e.vertexAttribDivisor(4, 1), e.bindBuffer(e.ELEMENT_ARRAY_BUFFER, this.quadIbo), e.bindVertexArray(null), this.invalidateProgramState(), !0);
	}
	renderInstancedBatch(e, t, n) {
		let r = e.columns;
		if (!r || r.count <= 0 || !e.texture) return;
		this.setBlend(e.blendMode);
		let i = Math.min(r.count, e.maxCount, r.x.length, r.y.length);
		if (i <= 0) return;
		if (!this.ensureInstancedResources()) {
			let a = null, o = null;
			for (let s = 0; s < i; s++) {
				let i = r.order ? r.order[s] : s, c = r.frameIndex ? e.texture.get(r.frameIndex[i]) : e.defaultFrame;
				if (!c || c.empty || c.width <= 0 || c.height <= 0 || (c.source !== a && (a = c.source, o = this.ensureGlTexture(a)), !o)) continue;
				let l = this.assignTextureUnit(o), d = r.scaleX ? r.scaleX[i] : 1, f = r.scaleY ? r.scaleY[i] : d, p = n * (r.alpha ? r.alpha[i] : 1);
				if (p <= 0) continue;
				let m = h(r.tint ? r.tint[i] : u, p), g = c.width * d, _ = c.height * f, v = r.x[i] - g * e.originX, y = r.y[i] - _ * e.originY;
				this.pushQuad(t, v, y, v + g, y + _, c.u0, c.v0, c.u1, c.v1, m, l, kt);
			}
			return;
		}
		if (this.flushAll(), this.instF32.length < i * Nt) {
			let e = Math.max(1024, this.instF32.length / Nt);
			for (; e < i;) e <<= 1;
			this.instStagingBuf = new ArrayBuffer(e * Pt), this.instF32 = new Float32Array(this.instStagingBuf), this.instU32 = new Uint32Array(this.instStagingBuf);
		}
		let a = this.instF32, o = this.instU32, s = t.a, c = t.b, l = t.c, d = t.d, f = t.tx, p = t.ty, m = e.originX, g = e.originY, _ = this.gl, v = 0, y = null, b = null, x = !1, S = () => {
			v !== 0 && b && (x || (x = (_.useProgram(this.instProgram), this.instUres && _.uniform2f(this.instUres, this.width, this.height), Lt(_, this.curBlend), _.bindVertexArray(this.instVao), _.bindBuffer(_.ARRAY_BUFFER, this.instDataVbo), !0)), this.bindTextureAt(0, b), _.bufferData(_.ARRAY_BUFFER, a.subarray(0, v * Nt), _.STREAM_DRAW), _.drawElementsInstanced(_.TRIANGLES, 6, _.UNSIGNED_SHORT, 0, v), this.curDrawCalls++, this.curFlushes++, this.curQuads += v, this.curTris += v * 2, v = 0);
		};
		for (let t = 0; t < i; t++) {
			let i = r.order ? r.order[t] : t, _ = n * (r.alpha ? r.alpha[i] : 1);
			if (_ <= 0) continue;
			let x = r.frameIndex ? e.texture.get(r.frameIndex[i]) : e.defaultFrame;
			if (!x || x.empty || x.width <= 0 || x.height <= 0 || (x.source !== y && (S(), y = x.source, b = this.ensureGlTexture(y)), !b)) continue;
			let C = (r.scaleX ? r.scaleX[i] : 1) * x.width, w = (r.scaleY ? r.scaleY[i] : r.scaleX ? r.scaleX[i] : 1) * x.height, T = r.rotation ? r.rotation[i] : 0, E = r.x[i], D = r.y[i], O, k, A, j;
			if (T === 0) O = C, k = 0, A = 0, j = w;
			else {
				let e = Math.cos(T), t = Math.sin(T);
				O = e * C, k = t * C, A = -t * w, j = e * w;
			}
			let M = E - O * m - A * g, N = D - k * m - j * g, P = s * O + l * k, F = c * O + d * k, I = s * A + l * j, L = c * A + d * j, R = s * M + l * N + f, z = c * M + d * N + p, ee = r.tint ? r.tint[i] : u, B = v * Nt;
			a[B] = P, a[B + 1] = F, a[B + 2] = I, a[B + 3] = L, a[B + 4] = R, a[B + 5] = z, a[B + 6] = x.u0, a[B + 7] = x.v0, a[B + 8] = x.u1, a[B + 9] = x.v1, o[B + 10] = h(ee, _), v++;
		}
		S(), x && (_.bindVertexArray(null), this.invalidateProgramState());
	}
	createRenderTarget(e, t, n, r, i = s.LINEAR) {
		let a = Math.max(1, Math.round(t)), o = Math.max(1, Math.round(n)), c = this.gl, l = c.createFramebuffer(), u = c.createTexture();
		if (!l || !u) throw Error(`Stage: failed to allocate WebGL RenderTarget`);
		this.bindTextureAt(0, u);
		let d = i === s.NEAREST ? c.NEAREST : c.LINEAR;
		c.texParameteri(c.TEXTURE_2D, c.TEXTURE_WRAP_S, c.CLAMP_TO_EDGE), c.texParameteri(c.TEXTURE_2D, c.TEXTURE_WRAP_T, c.CLAMP_TO_EDGE), c.texParameteri(c.TEXTURE_2D, c.TEXTURE_MIN_FILTER, d), c.texParameteri(c.TEXTURE_2D, c.TEXTURE_MAG_FILTER, d), c.texImage2D(c.TEXTURE_2D, 0, c.RGBA, a, o, 0, c.RGBA, c.UNSIGNED_BYTE, null), this.bindTextureAt(0, this.dummyTex), c.bindFramebuffer(c.FRAMEBUFFER, l), c.framebufferTexture2D(c.FRAMEBUFFER, c.COLOR_ATTACHMENT0, c.TEXTURE_2D, u, 0), c.bindFramebuffer(c.FRAMEBUFFER, this.activeFbo);
		let f = {
			width: a,
			height: o
		}, p = r.addImage(e, f, {
			filterMode: i,
			isRenderTarget: !0
		});
		if (!p) throw Error(`Stage: failed to register WebGL RenderTarget texture`);
		let m = p.source[0];
		m.glTexture = u, m.glWidth = a, m.glHeight = o, m.dirty = !1;
		let h = p.get();
		return h.v0 = 1, h.v1 = 0, {
			key: e,
			width: a,
			height: o,
			texture: p,
			camera: new w(a, o, !0),
			_fbo: l,
			readPixels: (e) => {
				let t = a * o * 4, n = e && e.length >= t ? e : new Uint8Array(t);
				if (this.contextLost) return n;
				this.flushAll();
				let r = new Uint8Array(t), i = this.activeFbo;
				c.bindFramebuffer(c.FRAMEBUFFER, l), c.readPixels(0, 0, a, o, c.RGBA, c.UNSIGNED_BYTE, r), c.bindFramebuffer(c.FRAMEBUFFER, i);
				let s = a * 4;
				for (let e = 0; e < o; e++) {
					let t = (o - 1 - e) * s;
					n.set(r.subarray(t, t + s), e * s);
				}
				return n;
			},
			destroy: () => {
				try {
					this.contextLost || (c.deleteFramebuffer(l), c.deleteTexture(u)), m.glTexture = null, r.remove(e);
				} catch {}
			}
		};
	}
	renderToTarget(e, t, n = e.camera) {
		if (this.contextLost) return;
		this.flushAll();
		let r = this.gl, i = e.texture.source[0];
		if (!(i === null || i === void 0 ? void 0 : i.glTexture)) return;
		this.evictTextureFromUnits(i.glTexture);
		let a = e._fbo;
		if (a) r.bindFramebuffer(r.FRAMEBUFFER, a);
		else {
			let t = r.createFramebuffer();
			if (!t) return;
			r.bindFramebuffer(r.FRAMEBUFFER, t), r.framebufferTexture2D(r.FRAMEBUFFER, r.COLOR_ATTACHMENT0, r.TEXTURE_2D, i.glTexture, 0), a = t, e._fbo = a;
		}
		let o = this.activeFbo, s = this.activeFboTex, c = this.width, l = this.height;
		if (this.activeFbo = a, this.activeFboTex = i.glTexture, this.width = e.width, this.height = e.height, this.updateProjection(), r.viewport(0, 0, e.width, e.height), this.syncClipBounds(), n.syncMetrics(), n.transparent) r.clearColor(0, 0, 0, 0);
		else {
			let e = n.backgroundColor;
			r.clearColor(e.r * e.a, e.g * e.a, e.b * e.a, e.a);
		}
		if (r.clear(r.COLOR_BUFFER_BIT), this.invalidateProgramState(), typeof t == `function`) t(this, n);
		else {
			let e = t.sorted(), r = n.alpha;
			for (let t = 0; t < e.length; t++) this.renderNode(e[t], n, null, r, 0);
		}
		this.flushAll(), s && this.evictTextureFromUnits(s), this.activeFbo = o, this.activeFboTex = s, r.bindFramebuffer(r.FRAMEBUFFER, o), this.width = c, this.height = l, this.updateProjection(), r.viewport(0, 0, c, l), this.invalidateProgramState(), this.applyCurrentScissor();
	}
	renderBlitter(e, t, n) {
		let r = e.children.list;
		if (r.length) {
			this.activeCustomHandler && this.flushCustomHandler(), this.setBlend(e.blendMode);
			for (let e = 0; e < r.length; e++) {
				let i = r[e];
				if (!i.visible || i.alpha <= 0) continue;
				let a = i.frame;
				if (this.isOffscreen(t, i.x, i.y, i.x + a.width, i.y + a.height)) {
					this.curCulled++;
					continue;
				}
				let o = this.ensureGlTexture(a.source);
				if (!o) continue;
				let s = this.assignTextureUnit(o), c = h(u, n * i.alpha);
				this.pushQuad(t, i.x, i.y, i.x + a.width, i.y + a.height, a.u0, a.v0, a.u1, a.v1, c, s, kt);
			}
		}
	}
	renderNode(e, t, n, r, i) {
		if (!e.visible || e.alpha <= 0) return;
		let a = r * e.alpha;
		if (a <= 0) return;
		let o = n;
		o || (o = e.scrollFactorX === 1 && e.scrollFactorY === 1 ? t.matrixCombined : t.matrixForScrollFactor(e.scrollFactorX, e.scrollFactorY, this.sfMat));
		let s;
		switch (e.x === 0 && e.y === 0 && e.scaleX === 1 && e.scaleY === 1 && e.rotation === 0 && e.skewX === 0 && e.skewY === 0 ? s = o : (i >= this.matPool.length && this.matPool.push(f()), s = Wt(o, e.x, e.y, e.scaleX, e.scaleY, e.rotation, this.matPool[i], e.skewX, e.skewY)), e.type) {
			case `Image`:
			case `Sprite`:
				this.renderImage(e, t, s, a);
				break;
			case `NineSlice`:
				this.renderNineSlice(e, s, a);
				break;
			case `TileSprite`:
				this.renderTileSprite(e, s, a);
				break;
			case `Rectangle`:
				this.renderRectangle(e, s, a);
				break;
			case `Panel`:
				this.renderPanel(e, s, a);
				break;
			case `MsdfIcon`:
				this.renderMsdfIcon(e, s, a);
				break;
			case `Text`:
				this.renderText(e, s, a);
				break;
			case `Graphics`:
				this.renderGraphics(e, s, a);
				break;
			case `Blitter`:
				this.renderBlitter(e, s, a);
				break;
			case `InstancedBatch`:
				this.renderInstancedBatch(e, s, a);
				break;
			case `ShapeBatch`:
				this.renderShapeBatch(e, s, a);
				break;
			case `Container`: {
				var _r$graphics2;
				let n = e, r = n.clipMask, o = !1;
				if (r && r.active && ((_r$graphics2 = r.graphics) === null || _r$graphics2 === void 0 ? void 0 : _r$graphics2.maskRect)) {
					let e = r.graphics.maskRect, n = r.graphics.getWorldTransformMatrix(this.maskWorldMat), i = t.matrixCombined, a = n.a * e.x + n.c * e.y + n.tx, s = n.b * e.x + n.d * e.y + n.ty, c = n.a * (e.x + e.w) + n.c * (e.y + e.h) + n.tx, l = n.b * (e.x + e.w) + n.d * (e.y + e.h) + n.ty, u = i.a * a + i.c * s + i.tx, d = i.b * a + i.d * s + i.ty, f = i.a * c + i.c * l + i.tx, p = i.b * c + i.d * l + i.ty;
					this.pushScissor(u, d, f, p), o = !0;
				}
				if (this.clipMaxX > this.clipMinX && this.clipMaxY > this.clipMinY) {
					let e = n.sortedChildren();
					for (let n = 0; n < e.length; n++) this.renderNode(e[n], t, s, a, i + 1);
				}
				o && this.popScissor();
				break;
			}
			case `CustomPass`: {
				let n = e;
				this.flushAll(), this.invalidateProgramState(), n.onRender(n, this, t), n.restoreState ? this.restoreState() : this.invalidateProgramState();
				break;
			}
		}
	}
	render(e, t) {
		var _this$sdfBatcher$fram, _this$sdfBatcher6, _this$sdfBatcher$fram2, _this$sdfBatcher7, _this$msdfBatcher$fra, _this$msdfBatcher8, _this$msdfBatcher$fra2, _this$msdfBatcher9, _this$pixelAaBatcher$, _this$pixelAaBatcher8, _this$pixelAaBatcher$2, _this$pixelAaBatcher9;
		var n, r, i;
		if (this.contextLost) return;
		this.frameId++, this.curDrawCalls = 0, this.curFlushes = 0, this.curQuads = 0, this.curTris = 0, this.curCulled = 0, this.curTexBinds = 0, (n = this.sdfBatcher) == null || n.resetFrameStats(), (r = this.msdfBatcher) == null || r.resetFrameStats(), (i = this.pixelAaBatcher) == null || i.resetFrameStats(), t.syncMetrics();
		let o = this.gl;
		if (o.viewport(0, 0, this.width, this.height), this.scissorStack.length > 0 && (this.scissorStack.length = 0, o.disable(o.SCISSOR_TEST)), this.syncClipBounds(), t.transparent) o.clearColor(0, 0, 0, 0);
		else {
			let e = t.backgroundColor;
			o.clearColor(e.r * e.a, e.g * e.a, e.b * e.a, e.a);
		}
		o.clear(o.COLOR_BUFFER_BIT), this.invalidateProgramState(), this.curBlend = a.NORMAL, o.enable(o.BLEND), o.blendFunc(o.ONE, o.ONE_MINUS_SRC_ALPHA);
		let s = e.sorted(), c = t.alpha;
		for (let e = 0; e < s.length; e++) this.renderNode(s[e], t, null, c, 0);
		this.flushAll(), this.lastStats.drawCalls = this.curDrawCalls, this.lastStats.flushes = this.curFlushes, this.lastStats.quads = this.curQuads, this.lastStats.tris = this.curTris, this.lastStats.culled = this.curCulled, this.lastStats.texBinds = this.curTexBinds, this.lastStats.sdfPanels = (_this$sdfBatcher$fram = (_this$sdfBatcher6 = this.sdfBatcher) === null || _this$sdfBatcher6 === void 0 ? void 0 : _this$sdfBatcher6.framePanels) !== null && _this$sdfBatcher$fram !== void 0 ? _this$sdfBatcher$fram : 0, this.lastStats.sdfDraws = (_this$sdfBatcher$fram2 = (_this$sdfBatcher7 = this.sdfBatcher) === null || _this$sdfBatcher7 === void 0 ? void 0 : _this$sdfBatcher7.frameDraws) !== null && _this$sdfBatcher$fram2 !== void 0 ? _this$sdfBatcher$fram2 : 0, this.lastStats.msdfIcons = (_this$msdfBatcher$fra = (_this$msdfBatcher8 = this.msdfBatcher) === null || _this$msdfBatcher8 === void 0 ? void 0 : _this$msdfBatcher8.frameIcons) !== null && _this$msdfBatcher$fra !== void 0 ? _this$msdfBatcher$fra : 0, this.lastStats.msdfDraws = (_this$msdfBatcher$fra2 = (_this$msdfBatcher9 = this.msdfBatcher) === null || _this$msdfBatcher9 === void 0 ? void 0 : _this$msdfBatcher9.frameDraws) !== null && _this$msdfBatcher$fra2 !== void 0 ? _this$msdfBatcher$fra2 : 0, this.lastStats.pixelAaIcons = (_this$pixelAaBatcher$ = (_this$pixelAaBatcher8 = this.pixelAaBatcher) === null || _this$pixelAaBatcher8 === void 0 ? void 0 : _this$pixelAaBatcher8.frameIcons) !== null && _this$pixelAaBatcher$ !== void 0 ? _this$pixelAaBatcher$ : 0, this.lastStats.pixelAaDraws = (_this$pixelAaBatcher$2 = (_this$pixelAaBatcher9 = this.pixelAaBatcher) === null || _this$pixelAaBatcher9 === void 0 ? void 0 : _this$pixelAaBatcher9.frameDraws) !== null && _this$pixelAaBatcher$2 !== void 0 ? _this$pixelAaBatcher$2 : 0;
	}
	destroy() {
		var e, t, n;
		if (this.canvas.removeEventListener(`webglcontextlost`, this.onLostDom), this.canvas.removeEventListener(`webglcontextrestored`, this.onRestoredDom), this.removeAllListeners(), (e = this.sdfBatcher) == null || e.destroy(this.contextLost), this.sdfBatcher = null, (t = this.msdfBatcher) == null || t.destroy(this.contextLost), this.msdfBatcher = null, (n = this.pixelAaBatcher) == null || n.destroy(this.contextLost), this.pixelAaBatcher = null, !this.contextLost) try {
			let e = this.gl;
			if (this.isWebGL2) {
				let t = e;
				this.quadVao && t.deleteVertexArray(this.quadVao), this.polyVao && t.deleteVertexArray(this.polyVao), this.instVao && t.deleteVertexArray(this.instVao);
			}
			this.vbo && e.deleteBuffer(this.vbo), this.quadIbo && e.deleteBuffer(this.quadIbo), this.polyIbo && e.deleteBuffer(this.polyIbo), this.instCornerVbo && e.deleteBuffer(this.instCornerVbo), this.instDataVbo && e.deleteBuffer(this.instDataVbo), this.dummyTex && e.deleteTexture(this.dummyTex), this.program && e.deleteProgram(this.program), this.singleProgram && e.deleteProgram(this.singleProgram), this.instProgram && e.deleteProgram(this.instProgram);
		} catch {}
		this.quadVao = null, this.polyVao = null, this.vbo = null, this.quadIbo = null, this.polyIbo = null, this.dummyTex = null, this.program = null, this.singleProgram = null, this.activeProgram = null, this.boundTexCache.fill(null), this.activeTexUnit = -1, this.batchStateBound = !1, this.boundVao = null, this.boundArrayBuf = null;
	}
}, Cn = class {
	constructor(e) {
		i(this, `id`, void 0), i(this, `identifier`, -1), i(this, `x`, 0), i(this, `y`, 0), i(this, `worldX`, 0), i(this, `worldY`, 0), i(this, `isDown`, !1), i(this, `wasTouch`, !1), i(this, `button`, 0), i(this, `buttons`, 0), i(this, `deltaX`, 0), i(this, `deltaY`, 0), i(this, `deltaZ`, 0), i(this, `event`, null), i(this, `coalesced`, null), this.id = e;
	}
	updateWorldPoint(e) {
		if (!e) {
			this.worldX = this.x, this.worldY = this.y;
			return;
		}
		let t = e.matrixCombined;
		this.worldX = (this.x - t.tx) / (t.a || 1), this.worldY = (this.y - t.ty) / (t.d || 1);
	}
	positionToCamera(e) {
		let t = e.matrixCombined;
		return {
			x: (this.x - t.tx) / (t.a || 1),
			y: (this.y - t.ty) / (t.d || 1)
		};
	}
};
function wn(e) {
	let t = String(e !== null && e !== void 0 ? e : ``);
	if (t === ` `) return `SPACE`;
	let n = t.trim();
	if (!n) return ``;
	let r = n.toUpperCase();
	return r.length === 1 && r >= `A` && r <= `Z` ? `KEY${r}` : r.length === 1 && r >= `0` && r <= `9` ? `DIGIT${r}` : r;
}
var Tn = class extends g {
	constructor(e, t = () => 0, n = t) {
		super(), i(this, `win`, void 0), i(this, `getFrameSeq`, void 0), i(this, `getWriteFrameSeq`, void 0), i(this, `downCodes`, new Set()), i(this, `pressedUntil`, new Map()), i(this, `releasedUntil`, new Map()), i(this, `onKeyDown`, void 0), i(this, `onKeyUp`, void 0), i(this, `onBlur`, void 0), this.win = e, this.getFrameSeq = t, this.getWriteFrameSeq = n, this.onKeyDown = (e) => {
			let t = wn(e.code || e.key);
			t && (this.downCodes.has(t) || (this.downCodes.add(t), this.pressedUntil.set(t, this.getWriteFrameSeq()))), this.emit(`keydown`, e), t && this.emit(`keydown-${t}`, e);
		}, this.onKeyUp = (e) => {
			let t = wn(e.code || e.key);
			t && this.downCodes.delete(t) && this.releasedUntil.set(t, this.getWriteFrameSeq()), this.emit(`keyup`, e), t && this.emit(`keyup-${t}`, e);
		}, this.onBlur = () => {
			this.resetKeys();
		}, e.addEventListener(`keydown`, this.onKeyDown), e.addEventListener(`keyup`, this.onKeyUp), e.addEventListener(`blur`, this.onBlur);
	}
	isDown(e) {
		let t = wn(e);
		return t ? this.downCodes.has(t) : !1;
	}
	justPressed(e) {
		let t = wn(e);
		if (!t) return !1;
		let n = this.pressedUntil.get(t);
		return n !== void 0 && this.getFrameSeq() <= n;
	}
	justReleased(e) {
		let t = wn(e);
		if (!t) return !1;
		let n = this.releasedUntil.get(t);
		return n !== void 0 && this.getFrameSeq() <= n;
	}
	injectKey(e, t, n) {
		let r = wn(t);
		if (!r) return;
		let i = {
			type: e,
			code: t,
			key: n !== null && n !== void 0 ? n : t,
			repeat: e === `keydown` && this.downCodes.has(r),
			preventDefault() {}
		};
		e === `keydown` ? this.onKeyDown(i) : this.onKeyUp(i);
	}
	resetKeys() {
		let e = this.getWriteFrameSeq();
		for (let t of this.downCodes) this.releasedUntil.set(t, e);
		this.downCodes.clear();
	}
	destroy() {
		this.win.removeEventListener(`keydown`, this.onKeyDown), this.win.removeEventListener(`keyup`, this.onKeyUp), this.win.removeEventListener(`blur`, this.onBlur), this.downCodes.clear(), this.pressedUntil.clear(), this.releasedUntil.clear(), this.removeAllListeners();
	}
}, En = class extends g {
	constructor(e, t, n, r = {}, a = () => 0, o = a) {
		var _r$activePointers, _r$mouse$preventDefau, _r$mouse, _r$mouse$preventDefau2, _r$mouse2, _r$mouse$preventDefau3, _r$mouse3, _r$mouse$preventDefau4, _r$mouse4, _t$ResizeObserver;
		super(), i(this, `manager`, void 0), i(this, `keyboard`, void 0), i(this, `activePointer`, void 0), i(this, `enabled`, !0), i(this, `canvas`, void 0), i(this, `win`, void 0), i(this, `getCamera`, void 0), i(this, `mousePointer`, void 0), i(this, `touchPointers`, void 0), i(this, `bound`, []), i(this, `coalescedPool`, []), i(this, `coalescedScratch`, []), i(this, `resizeObserver`, null), i(this, `lastTouchMs`, -1e9), this.canvas = e, this.win = t, this.getCamera = n;
		let s = Math.max(2, ((_r$activePointers = r.activePointers) !== null && _r$activePointers !== void 0 ? _r$activePointers : 2) + 1);
		this.mousePointer = new Cn(0), this.touchPointers = [];
		for (let e = 1; e <= s; e++) {
			let t = new Cn(e);
			t.wasTouch = !0, this.touchPointers.push(t);
		}
		this.activePointer = this.mousePointer, this.manager = {
			pointers: [this.mousePointer, ...this.touchPointers],
			canvas: e
		}, this.keyboard = r.keyboard === !1 ? null : new Tn(t, a, o);
		let c = (_r$mouse$preventDefau = (_r$mouse = r.mouse) === null || _r$mouse === void 0 ? void 0 : _r$mouse.preventDefaultDown) !== null && _r$mouse$preventDefau !== void 0 ? _r$mouse$preventDefau : !1, l = (_r$mouse$preventDefau2 = (_r$mouse2 = r.mouse) === null || _r$mouse2 === void 0 ? void 0 : _r$mouse2.preventDefaultMove) !== null && _r$mouse$preventDefau2 !== void 0 ? _r$mouse$preventDefau2 : !1, u = (_r$mouse$preventDefau3 = (_r$mouse3 = r.mouse) === null || _r$mouse3 === void 0 ? void 0 : _r$mouse3.preventDefaultUp) !== null && _r$mouse$preventDefau3 !== void 0 ? _r$mouse$preventDefau3 : !1, d = (_r$mouse$preventDefau4 = (_r$mouse4 = r.mouse) === null || _r$mouse4 === void 0 ? void 0 : _r$mouse4.preventDefaultWheel) !== null && _r$mouse$preventDefau4 !== void 0 ? _r$mouse$preventDefau4 : !0, f = null, p = -1e9, m = e.width, h = e.height, g = (t = performance.now()) => (f = e.getBoundingClientRect(), p = t, m = e.width, h = e.height, f), _ = () => {
			f = null, p = -1e9;
		}, v = () => {
			let t = performance.now();
			return !f || f.width === 0 || f.height === 0 || e.width !== m || e.height !== h || t - p > 250 ? g(t) : f;
		}, y = (t, n, r, i = v()) => {
			let a = i.width || 1, o = i.height || 1;
			r.x = (t - i.left) * e.width / a, r.y = (n - i.top) * e.height / o, r.updateWorldPoint(this.getCamera());
		}, b = (t, n) => {
			if (typeof t.getCoalescedEvents != `function`) return null;
			let r = t.getCoalescedEvents(), i = r ? r.length : 0;
			if (i <= 1) return null;
			let a = n.width || 1, o = n.height || 1, s = e.width, c = e.height, l = n.left, u = n.top, d = this.coalescedScratch;
			d.length = i;
			for (let e = 0; e < i; e++) {
				let t = r[e], n = this.coalescedPool[e];
				n || (n = {
					x: 0,
					y: 0
				}, this.coalescedPool[e] = n), n.x = (t.clientX - l) * s / a, n.y = (t.clientY - u) * c / o, d[e] = n;
			}
			return d;
		}, x = (e, t, n) => {
			let r = b(t, n);
			e.coalesced = r, this.activePointer = e;
			try {
				this.emit(`pointermove`, e);
			} finally {
				e.coalesced = null, r && (this.coalescedScratch.length = 0);
			}
		}, S = () => {
			var _n$hasAttribute, _n$hasAttribute2;
			let t = e.ownerDocument, n = t === null || t === void 0 ? void 0 : t.activeElement;
			if (n && typeof n.blur == `function` && n !== e && n !== (t === null || t === void 0 ? void 0 : t.body) && !((_n$hasAttribute = n.hasAttribute) === null || _n$hasAttribute === void 0 ? void 0 : _n$hasAttribute.call(n, `data-stage-keep-focus`)) && !((_n$hasAttribute2 = n.hasAttribute) === null || _n$hasAttribute2 === void 0 ? void 0 : _n$hasAttribute2.call(n, `data-stage2d-keep-focus`)) && (n.tagName === `INPUT` || n.tagName === `TEXTAREA` || n.tagName === `SELECT` || n.isContentEditable)) try {
				n.blur();
			} catch {}
		}, C = () => performance.now() - this.lastTouchMs < 600, w = (e, t, n, r) => {
			e.addEventListener(t, n, r), this.bound.push([
				e,
				t,
				n,
				r
			]);
		};
		w(t, `resize`, _, { passive: !0 }), w(t, `scroll`, _, {
			passive: !0,
			capture: !0
		}), w(t, `orientationchange`, _, { passive: !0 });
		let T = (_t$ResizeObserver = t.ResizeObserver) !== null && _t$ResizeObserver !== void 0 ? _t$ResizeObserver : typeof ResizeObserver == `function` ? ResizeObserver : void 0;
		if (typeof T == `function`) {
			let t = new T(_);
			t.observe(e), this.resizeObserver = t;
		}
		let E = (e) => {
			for (let t = 0; t < this.touchPointers.length; t++) if (this.touchPointers[t].isDown && this.touchPointers[t].identifier === e) return this.touchPointers[t];
			return null;
		}, D = (e) => {
			let t = E(e);
			if (t) return t;
			for (let t = 0; t < this.touchPointers.length; t++) if (!this.touchPointers[t].isDown) {
				let n = this.touchPointers[t];
				return n.identifier = e, n.isDown = !0, n.wasTouch = !0, n;
			}
			return null;
		}, O = () => {
			for (let e = 0; e < this.touchPointers.length; e++) if (this.touchPointers[e].isDown) return !0;
			return !1;
		}, k = (e, t) => {
			if (e) for (let n = 0; n < this.touchPointers.length; n++) {
				var _t$timeStamp;
				let r = this.touchPointers[n];
				if (!r.isDown) continue;
				let i = !1;
				for (let t = 0; t < e.length; t++) if (e[t].identifier === r.identifier) {
					i = !0;
					break;
				}
				i || (r.isDown = !1, r.identifier = -1, r.buttons = 0, r.event = {
					type: `touchcancel`,
					timeStamp: (_t$timeStamp = t === null || t === void 0 ? void 0 : t.timeStamp) !== null && _t$timeStamp !== void 0 ? _t$timeStamp : performance.now()
				}, this.activePointer = r, this.emit(`pointerup`, r));
			}
		};
		if (typeof t.PointerEvent == `function`) {
			w(e, `pointerdown`, ((e) => {
				if (!this.enabled) return;
				if (e.pointerType === `touch`) {
					S();
					let t = performance.now();
					this.lastTouchMs = t;
					let n = g(t), r = D(e.pointerId);
					if (!r) return;
					r.button = 0, r.buttons = e.buttons || 1, r.event = e, y(e.clientX, e.clientY, r, n), this.activePointer = r, this.emit(`pointerdown`, r);
					return;
				}
				c && e.preventDefault();
				let t = g(), n = this.mousePointer;
				n.wasTouch = !1, n.identifier = e.pointerId, n.isDown = !0, n.button = e.button, n.buttons = e.buttons, n.event = e, y(e.clientX, e.clientY, n, t), this.activePointer = n, this.emit(`pointerdown`, n);
			})), w(t, `pointermove`, ((t) => {
				if (!this.enabled) return;
				if (t.pointerType === `touch`) {
					this.lastTouchMs = performance.now();
					let e = E(t.pointerId);
					if (!e) return;
					let n = v();
					e.buttons = t.buttons || 1, e.event = t, y(t.clientX, t.clientY, e, n), x(e, t, n);
					return;
				}
				let n = t.target === e, r = this.mousePointer;
				if (!n && !r.isDown || r.isDown && r.identifier !== -1 && t.pointerId !== r.identifier) return;
				l && n && t.preventDefault();
				let i = v();
				r.wasTouch = !1, r.buttons = t.buttons, r.event = t, y(t.clientX, t.clientY, r, i), x(r, t, i);
			}));
			let n = (t) => {
				if (!this.enabled) return;
				if (t.pointerType === `touch`) {
					this.lastTouchMs = performance.now();
					let e = E(t.pointerId);
					if (!e) return;
					e.isDown = !1, e.identifier = -1, e.buttons = 0, e.event = t, y(t.clientX, t.clientY, e), this.activePointer = e, this.emit(`pointerup`, e);
					return;
				}
				let n = this.mousePointer;
				!n.isDown && t.target !== e || n.isDown && n.identifier !== -1 && t.pointerId !== n.identifier || (u && t.target === e && t.preventDefault(), n.wasTouch = !1, n.isDown = !1, n.identifier = -1, n.button = t.button, n.buttons = t.buttons, n.event = t, y(t.clientX, t.clientY, n), this.activePointer = n, this.emit(t.type === `pointercancel` || t.target === e ? `pointerup` : `pointerupoutside`, n));
			};
			w(t, `pointerup`, n), w(t, `pointercancel`, n), w(e, `pointerleave`, ((e) => {
				this.enabled && e.pointerType !== `touch` && this.emit(`gameout`);
			})), w(e, `touchstart`, ((e) => {
				this.enabled && e.cancelable && e.preventDefault();
			}), { passive: !1 }), w(t, `touchmove`, ((e) => {
				this.enabled && O() && e.cancelable && e.preventDefault();
			}), { passive: !1 });
			let r = (e) => {
				if (this.enabled && e.touches && e.touches.length === 0 && O()) {
					var _e$timeStamp;
					let t = {
						type: `pointercancel`,
						timeStamp: (_e$timeStamp = e.timeStamp) !== null && _e$timeStamp !== void 0 ? _e$timeStamp : performance.now()
					};
					for (let e = 0; e < this.touchPointers.length; e++) {
						let n = this.touchPointers[e];
						n.isDown && (n.isDown = !1, n.identifier = -1, n.buttons = 0, n.event = t, this.activePointer = n, this.emit(`pointerup`, n));
					}
				}
			};
			w(t, `touchend`, r, { passive: !0 }), w(t, `touchcancel`, r, { passive: !0 });
		} else {
			w(e, `mousedown`, ((e) => {
				if (!this.enabled || C()) return;
				c && e.preventDefault(), g();
				let t = this.mousePointer;
				t.wasTouch = !1, t.isDown = !0, t.button = e.button, t.buttons = e.buttons, t.event = e, y(e.clientX, e.clientY, t), this.activePointer = t, this.emit(`pointerdown`, t);
			})), w(t, `mousemove`, ((t) => {
				if (!this.enabled || C()) return;
				let n = t.target === e;
				if (!n && !this.mousePointer.isDown) return;
				l && n && t.preventDefault();
				let r = this.mousePointer;
				r.wasTouch = !1, r.buttons = t.buttons, r.event = t, y(t.clientX, t.clientY, r), this.activePointer = r, this.emit(`pointermove`, r);
			})), w(t, `mouseup`, ((t) => {
				if (!this.enabled || C()) return;
				let n = this.mousePointer;
				(n.isDown || t.target === e) && (u && t.target === e && t.preventDefault(), n.wasTouch = !1, n.isDown = !1, n.button = t.button, n.buttons = t.buttons, n.event = t, y(t.clientX, t.clientY, n), this.activePointer = n, this.emit(t.target === e ? `pointerup` : `pointerupoutside`, n));
			})), w(e, `mouseleave`, (() => {
				this.enabled && this.emit(`gameout`);
			})), w(e, `touchstart`, ((e) => {
				if (!this.enabled) return;
				S(), e.cancelable && e.preventDefault();
				let t = performance.now();
				this.lastTouchMs = t, g(t), k(e.touches, e);
				for (let t = 0; t < e.changedTouches.length; t++) {
					let n = e.changedTouches[t], r = D(n.identifier);
					r && (r.button = 0, r.buttons = 1, r.event = e, y(n.clientX, n.clientY, r), this.activePointer = r, this.emit(`pointerdown`, r));
				}
			}), { passive: !1 }), w(t, `touchmove`, ((e) => {
				if (!this.enabled) return;
				this.lastTouchMs = performance.now();
				let t = !1;
				for (let n = 0; n < e.changedTouches.length; n++) {
					let r = e.changedTouches[n], i = E(r.identifier);
					i && (t || (t = !0, e.cancelable && e.preventDefault()), i.event = e, y(r.clientX, r.clientY, i), this.activePointer = i, this.emit(`pointermove`, i));
				}
			}), { passive: !1 });
			let n = (e) => {
				if (this.enabled) {
					this.lastTouchMs = performance.now();
					for (let t = 0; t < e.changedTouches.length; t++) {
						let n = e.changedTouches[t], r = E(n.identifier);
						r && (r.isDown = !1, r.identifier = -1, r.buttons = 0, r.event = e, y(n.clientX, n.clientY, r), this.activePointer = r, this.emit(`pointerup`, r));
					}
					k(e.touches, e);
				}
			};
			w(t, `touchend`, n, { passive: !0 }), w(t, `touchcancel`, n, { passive: !0 });
		}
		w(t, `blur`, (() => {
			if (!this.enabled) return;
			let e = {
				type: `pointercancel`,
				timeStamp: performance.now()
			};
			if (this.mousePointer.isDown) {
				let t = this.mousePointer;
				t.isDown = !1, t.identifier = -1, t.buttons = 0, t.event = e, this.activePointer = t, this.emit(`pointerup`, t);
			}
			for (let t = 0; t < this.touchPointers.length; t++) {
				let n = this.touchPointers[t];
				n.isDown && (n.isDown = !1, n.identifier = -1, n.buttons = 0, n.event = e, this.activePointer = n, this.emit(`pointerup`, n));
			}
			this.emit(`gameout`);
		})), w(e, `wheel`, ((e) => {
			if (!this.enabled) return;
			d && e.preventDefault(), g();
			let t = this.mousePointer;
			t.wasTouch = !1, t.deltaX = e.deltaX, t.deltaY = e.deltaY, t.deltaZ = e.deltaZ, t.event = e, y(e.clientX, e.clientY, t), this.activePointer = t, this.emit(`wheel`, t, [], e.deltaX, e.deltaY, e.deltaZ);
		}), { passive: !d });
	}
	setPollAlways() {
		return this;
	}
	destroy() {
		var e, t;
		(e = this.resizeObserver) == null || e.disconnect(), this.resizeObserver = null, this.mousePointer.coalesced = null;
		for (let e = 0; e < this.touchPointers.length; e++) this.touchPointers[e].coalesced = null;
		this.coalescedScratch.length = 0, this.coalescedPool.length = 0;
		for (let [e, t, n, r] of this.bound.splice(0)) e.removeEventListener(t, n, r);
		(t = this.keyboard) == null || t.destroy(), this.removeAllListeners();
	}
}, Dn = class {
	constructor(e = typeof performance < `u` ? performance.now() : Date.now()) {
		i(this, `frameSeq`, 0), i(this, `simTimeMs`, 0), i(this, `lastDeltaMs`, 0), i(this, `wallTimeMs`, 0), i(this, `startedAtMs`, void 0), this.startedAtMs = e, this.wallTimeMs = e;
	}
	advance(e, t) {
		let n = t > 0 ? Math.min(100, t) : 0;
		this.frameSeq++, this.simTimeMs += n, this.lastDeltaMs = n, this.wallTimeMs = e;
	}
	snapshot() {
		return {
			frameSeq: this.frameSeq,
			simTimeMs: Math.round(this.simTimeMs),
			lastDeltaMs: +this.lastDeltaMs.toFixed(2),
			wallTimeMs: Math.round(this.wallTimeMs),
			startedAtMs: Math.round(this.startedAtMs)
		};
	}
}, On = 6e3;
function kn(e) {
	if (!/^(?:https?:\/\/|\/)/i.test(e)) return e;
	let t = e.indexOf(`#`), n = t >= 0 ? e.slice(0, t) : e, r = t >= 0 ? e.slice(t) : ``;
	return `${n}${n.includes(`?`) ? `&` : `?`}r=1${r}`;
}
var An = class extends g {
	constructor(e) {
		super(), i(this, `textures`, void 0), i(this, `queue`, []), i(this, `pending`, new Set()), i(this, `activeTimers`, new Set()), i(this, `activeImages`, new Set()), i(this, `cors`, `anonymous`), i(this, `loading`, !1), i(this, `batchToken`, 0), this.textures = e;
	}
	setCORS(e) {
		return this.cors = e, this;
	}
	image(e, t, n) {
		return this.queue.push({
			kind: `image`,
			key: e,
			url: t,
			imageOpts: n
		}), this;
	}
	spritesheet(e, t, n) {
		return this.queue.push({
			kind: `spritesheet`,
			key: e,
			url: t,
			sheet: n
		}), this;
	}
	atlas(e, t, n, r) {
		return this.queue.push({
			kind: `atlas`,
			key: e,
			url: t,
			atlas: n,
			imageOpts: r
		}), this;
	}
	get hasQueued() {
		return this.queue.length > 0;
	}
	pendingKeys() {
		let e = [];
		for (let t of this.pending) e.push(t.key);
		return e;
	}
	cancel() {
		this.batchToken++, this.loading = !1, this.queue.length = 0, this.pending.clear();
		for (let e of this.activeTimers) clearTimeout(e);
		this.activeTimers.clear();
		for (let e of this.activeImages) e.onload = null, e.onerror = null;
		this.activeImages.clear();
	}
	start() {
		if (this.loading) return;
		let e = this.queue.splice(0);
		if (!e.length) {
			this.emit(`progress`, 1), this.emit(`complete`, this, 0, 0);
			return;
		}
		this.loading = !0;
		let t = ++this.batchToken, n = 0, r = 0, i = e.length;
		this.pending.clear();
		for (let t = 0; t < e.length; t++) this.pending.add(e[t]);
		let a = () => t !== this.batchToken, o = (e, t) => {
			if (!a() && (this.pending.delete(e), n++, t || r++, this.emit(`progress`, n / i), !a() && (t ? this.emit(`filecomplete`, e.key, e.kind) : this.emit(`loaderror`, e), !a() && n === i))) {
				this.loading = !1;
				for (let e of this.activeTimers) clearTimeout(e);
				this.activeTimers.clear(), this.activeImages.clear(), this.pending.clear(), this.emit(`complete`, this, i - r, r);
			}
		};
		for (let t = 0; t < e.length; t++) {
			let n = e[t], r = /^(?:https?:\/\/|\/)/i.test(n.url), i = !1, s = !1, c = null, l = null, u = () => {
				l !== null && (clearTimeout(l), this.activeTimers.delete(l), l = null);
			}, d = (e) => {
				e && (e.onload = null, e.onerror = null, this.activeImages.delete(e));
			}, f = (e) => {
				i || a() || (i = !0, u(), d(c), c = null, o(n, e));
			}, p = () => {
				i || a() || s || !r || (s = !0, u(), d(c), c = null, h(kn(n.url)));
			}, m = () => {
				if (u(), i || a() || s || !r) return;
				let e = setTimeout(() => {
					this.activeTimers.delete(e), l === e && (l = null), i || a() || s || (typeof document < `u` && document.hidden ? m() : p());
				}, On);
				l = e, this.activeTimers.add(e);
			}, h = (e) => {
				if (i || a()) return;
				let t = new Image();
				c = t, this.activeImages.add(t), this.cors && !e.startsWith(`data:`) && !e.startsWith(`blob:`) && (t.crossOrigin = this.cors), t.onload = () => {
					if (!(i || a() || c !== t)) try {
						n.kind === `spritesheet` && n.sheet ? this.textures.addSpriteSheet(n.key, t, n.sheet) : n.kind === `atlas` && n.atlas ? this.textures.addAtlas(n.key, t, n.atlas, n.imageOpts) : this.textures.addImage(n.key, t, n.imageOpts), f(!0);
					} catch {
						f(!1);
					}
				}, t.onerror = () => {
					i || a() || c !== t || (!s && r ? p() : f(!1));
				}, t.src = e, s || m();
			};
			h(n.url);
		}
	}
}, jn = class {
	constructor() {
		i(this, `store`, new Map());
	}
	add(e, t) {
		return this.store.set(e, t), this;
	}
	get(e) {
		return this.store.get(e);
	}
	exists(e) {
		return this.store.has(e);
	}
	remove(e) {
		return this.store.delete(e);
	}
	clear() {
		this.store.clear();
	}
}, Mn = class {
	constructor(e, t) {
		i(this, `scene`, void 0), i(this, `addToList`, void 0), this.scene = e, this.addToList = t;
	}
	register(e, t) {
		return (t !== null && t !== void 0 ? t : this.addToList) && this.scene._displayList.add(e), e;
	}
	image(e, t, n, r) {
		return this.register(new F(this.scene, e, t, n, r));
	}
	sprite(e, t, n, r) {
		return this.register(new I(this.scene, e, t, n, r));
	}
	nineslice(e, t, n, r, i, a, o, s, c, l) {
		return this.register(new L(this.scene, e, t, n, r, i, a, o, s, c, l));
	}
	tileSprite(e, t, n, r, i, a) {
		return this.register(new R(this.scene, e, t, n, r, i, a));
	}
	rectangle(e, t, n, r, i, a) {
		return this.register(new z(this.scene, e, t, n, r, i, a));
	}
	panel(e, t, n, r, i) {
		return this.register(new ee(this.scene, e, t, n, r, i));
	}
	msdfIcon(e, t, n, r) {
		return this.register(new B(this.scene, e, t, n, r));
	}
	text(e, t, n, r) {
		return this.register(new U(this.scene, e, t, n, r));
	}
	graphics(e) {
		let t = new W(this.scene);
		return (e === null || e === void 0 ? void 0 : e.x) !== void 0 && (t.x = e.x), (e === null || e === void 0 ? void 0 : e.y) !== void 0 && (t.y = e.y), this.register(t, e === null || e === void 0 ? void 0 : e.add);
	}
	blitter(e, t, n) {
		return this.register(new te(this.scene, e, t, n));
	}
	instancedBatch(e, t = 1024, n) {
		return this.register(new ie(this.scene, e, t, n));
	}
	drawStream(e, t) {
		return this.register(new se(this.scene, e, t));
	}
	shapeBatch(e = 1024, t) {
		return this.register(new ae(this.scene, e, t));
	}
	container(e = 0, t = 0, n) {
		return this.register(new ne(this.scene, e, t, n));
	}
	customPass(e, t) {
		return this.register(new re(this.scene, e, t));
	}
}, Nn = class extends g {
	constructor(e, t, n, r, a = 1, o = c.NONE) {
		super(), i(this, `canvas`, void 0), i(this, `renderer`, void 0), i(this, `width`, void 0), i(this, `height`, void 0), i(this, `logicalWidth`, void 0), i(this, `logicalHeight`, void 0), i(this, `zoom`, void 0), i(this, `mode`, void 0), i(this, `displayScale`, void 0), this.canvas = e, this.renderer = t, this.width = Math.max(1, Math.round(n)), this.height = Math.max(1, Math.round(r)), this.logicalWidth = this.width, this.logicalHeight = this.height, this.zoom = a > 0 ? a : 1, this.mode = o, this.displayScale = {
			x: 1 / this.zoom,
			y: 1 / this.zoom
		};
	}
	resize(e, t) {
		let n = Math.max(1, Math.round(e)), r = Math.max(1, Math.round(t));
		return this.width = n, this.height = r, this.displayScale.x = 1 / (this.zoom || 1), this.displayScale.y = 1 / (this.zoom || 1), this.renderer.resize(n, r), this.emit(`resize`, {
			width: n,
			height: r
		}, {
			width: n,
			height: r
		}, {
			width: n,
			height: r
		}), this;
	}
	fitToContainer(e, t) {
		var _this$canvas3, _r$clientWidth, _r$clientHeight, _ref34, _ref35, _ref36, _ref37, _this$canvas4;
		var n;
		let r = (_this$canvas3 = this.canvas) === null || _this$canvas3 === void 0 ? void 0 : _this$canvas3.parentElement, i = (n = this.canvas) == null || (n = n.ownerDocument) == null ? void 0 : n.defaultView, a = (_r$clientWidth = r === null || r === void 0 ? void 0 : r.clientWidth) !== null && _r$clientWidth !== void 0 ? _r$clientWidth : 0, o = (_r$clientHeight = r === null || r === void 0 ? void 0 : r.clientHeight) !== null && _r$clientHeight !== void 0 ? _r$clientHeight : 0, s = Math.max(1, (_ref34 = (_ref35 = e !== null && e !== void 0 ? e : a > 0 ? a : void 0) !== null && _ref35 !== void 0 ? _ref35 : i === null || i === void 0 ? void 0 : i.innerWidth) !== null && _ref34 !== void 0 ? _ref34 : this.logicalWidth), c = Math.max(1, (_ref36 = (_ref37 = t !== null && t !== void 0 ? t : o > 0 ? o : void 0) !== null && _ref37 !== void 0 ? _ref37 : i === null || i === void 0 ? void 0 : i.innerHeight) !== null && _ref36 !== void 0 ? _ref36 : this.logicalHeight), l = Math.max(1, this.logicalWidth), u = Math.max(1, this.logicalHeight), d = Math.min(s / l, c / u), f = Math.max(1, Math.round(l * d)), p = Math.max(1, Math.round(u * d)), m = Math.floor((s - f) * .5), h = Math.floor((c - p) * .5);
		return ((_this$canvas4 = this.canvas) === null || _this$canvas4 === void 0 ? void 0 : _this$canvas4.style) && (this.canvas.style.width = `${f}px`, this.canvas.style.height = `${p}px`), this.displayScale.x = this.width / f, this.displayScale.y = this.height / p, {
			scale: d,
			cssWidth: f,
			cssHeight: p,
			offsetX: m,
			offsetY: h
		};
	}
	fitToResizeContainer(e, t) {
		var _this$canvas5, _r$clientWidth2, _r$clientHeight2, _ref38, _ref39, _ref40, _ref41, _this$canvas6;
		var n;
		let r = (_this$canvas5 = this.canvas) === null || _this$canvas5 === void 0 ? void 0 : _this$canvas5.parentElement, i = (n = this.canvas) == null || (n = n.ownerDocument) == null ? void 0 : n.defaultView, a = (_r$clientWidth2 = r === null || r === void 0 ? void 0 : r.clientWidth) !== null && _r$clientWidth2 !== void 0 ? _r$clientWidth2 : 0, o = (_r$clientHeight2 = r === null || r === void 0 ? void 0 : r.clientHeight) !== null && _r$clientHeight2 !== void 0 ? _r$clientHeight2 : 0, s = Math.max(1, Math.round((_ref38 = (_ref39 = e !== null && e !== void 0 ? e : a > 0 ? a : void 0) !== null && _ref39 !== void 0 ? _ref39 : i === null || i === void 0 ? void 0 : i.innerWidth) !== null && _ref38 !== void 0 ? _ref38 : this.width)), c = Math.max(1, Math.round((_ref40 = (_ref41 = t !== null && t !== void 0 ? t : o > 0 ? o : void 0) !== null && _ref41 !== void 0 ? _ref41 : i === null || i === void 0 ? void 0 : i.innerHeight) !== null && _ref40 !== void 0 ? _ref40 : this.height));
		return ((_this$canvas6 = this.canvas) === null || _this$canvas6 === void 0 ? void 0 : _this$canvas6.style) && (this.canvas.style.width = `${s}px`, this.canvas.style.height = `${c}px`), this.logicalWidth = s, this.logicalHeight = c, s !== this.width || c !== this.height ? this.resize(s, c) : (this.displayScale.x = 1 / (this.zoom || 1), this.displayScale.y = 1 / (this.zoom || 1)), {
			width: s,
			height: c
		};
	}
	refresh() {
		return this.mode === c.FIT ? (this.fitToContainer(), this) : this.mode === c.RESIZE ? (this.fitToResizeContainer(), this) : (this.displayScale.x = 1 / (this.zoom || 1), this.displayScale.y = 1 / (this.zoom || 1), this);
	}
}, Pn = class {
	constructor(e) {
		var _e$key;
		i(this, `_displayList`, new N()), i(this, `children`, this._displayList), i(this, `events`, new g()), i(this, `tweens`, new de()), i(this, `scripts`, new pe(this.tweens)), i(this, `_drawStreams`, new Map()), i(this, `_animatedSprites`, new Set()), i(this, `_equippedSprites`, new Set()), i(this, `_tooltipLayer`, null), i(this, `_pendingTooltipOptions`, null), i(this, `_cursorLayer`, null), i(this, `_pendingCursorOptions`, null), i(this, `_interactionLayer`, null), i(this, `_pendingInteractionOptions`, null), i(this, `_nodesCreated`, 0), i(this, `_nodesDestroyed`, 0), i(this, `_disposersRan`, 0), i(this, `_disposerErrors`, 0), i(this, `sys`, void 0), i(this, `game`, void 0), i(this, `clock`, void 0), i(this, `renderer`, void 0), i(this, `textures`, void 0), i(this, `anims`, void 0), i(this, `scale`, void 0), i(this, `input`, void 0), i(this, `load`, void 0), i(this, `cache`, void 0), i(this, `cameras`, void 0), i(this, `add`, void 0), i(this, `make`, void 0), i(this, `doc`, void 0);
		let t = typeof e == `string` ? e : (_e$key = e === null || e === void 0 ? void 0 : e.key) !== null && _e$key !== void 0 ? _e$key : `default`;
		this.sys = {
			settings: {
				key: t,
				status: l.PENDING
			},
			displayList: this._displayList,
			events: this.events,
			renderer: void 0,
			isDestroyed: !1,
			isActive: () => this.sys.settings.status === l.RUNNING,
			isSleeping: () => this.sys.settings.status === l.SLEEPING
		};
	}
	_attach(e, t) {
		this.sys.settings.key = t, this.sys.renderer = e.renderer, this.game = e, this.clock = e.clock, this.renderer = e.renderer, this.textures = e.textures, this.anims = e.anims, this.scale = e.scale, this.input = e.input, this.load = new An(e.textures), this.cache = e.cache, this.doc = e.doc;
		let n = new w(e.scale.width, e.scale.height, e.transparent, e.backgroundColor);
		if (this.cameras = { main: n }, this.add = new Mn(this, !0), this.make = new Mn(this, !1), e.scale.on(`resize`, (e) => {
			n.setSize(e.width, e.height);
		}), this._pendingTooltipOptions) {
			let e = this._pendingTooltipOptions;
			this._pendingTooltipOptions = null, Re(this, e);
		}
		if (this._pendingCursorOptions) {
			let e = this._pendingCursorOptions;
			this._pendingCursorOptions = null, Ge(this, e);
		}
		if (this._pendingInteractionOptions) {
			let e = this._pendingInteractionOptions;
			this._pendingInteractionOptions = null, xe(this, e);
		}
	}
	get tooltips() {
		var _this$_pendingTooltip;
		return Re(this, (_this$_pendingTooltip = this._pendingTooltipOptions) !== null && _this$_pendingTooltip !== void 0 ? _this$_pendingTooltip : void 0);
	}
	enableTooltips(e = {}) {
		return this.add ? Re(this, e) : (this._pendingTooltipOptions = {
			...this._pendingTooltipOptions,
			...e
		}, null);
	}
	get cursor() {
		var _this$_pendingCursorO;
		return Ge(this, (_this$_pendingCursorO = this._pendingCursorOptions) !== null && _this$_pendingCursorO !== void 0 ? _this$_pendingCursorO : void 0);
	}
	enableCursor(e = {}) {
		return this.add ? Ge(this, e) : (this._pendingCursorOptions = {
			...this._pendingCursorOptions,
			...e
		}, null);
	}
	get interactions() {
		var _this$_pendingInterac;
		return xe(this, (_this$_pendingInterac = this._pendingInteractionOptions) !== null && _this$_pendingInterac !== void 0 ? _this$_pendingInterac : void 0);
	}
	enableInteractions(e = {}) {
		return this.add ? xe(this, e) : (this._pendingInteractionOptions = {
			...this._pendingInteractionOptions,
			...e
		}, null);
	}
	_ensureInteractions() {
		var _this$_interactionLay, _this$_pendingInterac2;
		return this.sys.isDestroyed ? null : this.add ? (_this$_interactionLay = this._interactionLayer) !== null && _this$_interactionLay !== void 0 ? _this$_interactionLay : xe(this, (_this$_pendingInterac2 = this._pendingInteractionOptions) !== null && _this$_pendingInterac2 !== void 0 ? _this$_pendingInterac2 : void 0) : (this._pendingInteractionOptions || (this._pendingInteractionOptions = {}), null);
	}
	_ensureTooltips() {
		var _this$_tooltipLayer, _this$_pendingTooltip2;
		return this.sys.isDestroyed ? null : this.add ? (_this$_tooltipLayer = this._tooltipLayer) !== null && _this$_tooltipLayer !== void 0 ? _this$_tooltipLayer : Re(this, (_this$_pendingTooltip2 = this._pendingTooltipOptions) !== null && _this$_pendingTooltip2 !== void 0 ? _this$_pendingTooltip2 : void 0) : (this._pendingTooltipOptions || (this._pendingTooltipOptions = {}), null);
	}
	_trackNodeCreated() {
		this._nodesCreated++;
	}
	_trackNodeDestroyed() {
		this._nodesDestroyed++;
	}
	_trackDisposerRan() {
		this._disposersRan++;
	}
	_trackDisposerError(e) {
		this._disposerErrors++, console.error(`Stage2D node disposer error`, e);
	}
	lifecycleStats() {
		return {
			created: this._nodesCreated,
			destroyed: this._nodesDestroyed,
			active: Math.max(0, this._nodesCreated - this._nodesDestroyed),
			disposersRan: this._disposersRan,
			disposerErrors: this._disposerErrors
		};
	}
	tweenStats() {
		return this.tweens.stats();
	}
	script(e, t) {
		return this.scripts.run(e, t);
	}
	scriptStats() {
		return this.scripts.stats();
	}
	drawStream(e, t) {
		var _t$streamId;
		let n = `${e}::${(_t$streamId = t === null || t === void 0 ? void 0 : t.streamId) !== null && _t$streamId !== void 0 ? _t$streamId : `default`}`, r = this._drawStreams.get(n);
		return r && r.active || (r = this.add.drawStream(e, t), this._drawStreams.set(n, r)), r;
	}
	_registerAnimatedSprite(e) {
		this._animatedSprites.add(e);
	}
	_unregisterAnimatedSprite(e) {
		this._animatedSprites.delete(e);
	}
	_stepAnimations(e) {
		if (!(this._animatedSprites.size === 0 || e <= 0)) for (let t of this._animatedSprites) t.active ? t._stepAnim(e) : this._animatedSprites.delete(t);
	}
	_registerEquippedSprite(e) {
		this._equippedSprites.add(e);
	}
	_unregisterEquippedSprite(e) {
		this._equippedSprites.delete(e);
	}
	_syncEquipmentBindings() {
		if (this._equippedSprites.size !== 0) for (let e of this._equippedSprites) e.active ? e._syncEquipment() : this._equippedSprites.delete(e);
	}
	_invalidateTextGl() {
		let e = (t) => {
			for (let n = 0; n < t.length; n++) {
				let r = t[n];
				r.type === `Text` ? r.invalidateGl() : r.type === `Container` && e(r.list);
			}
		};
		e(this._displayList.list);
	}
	_destroy() {
		var e, t;
		if (this.sys.isDestroyed) return;
		if (this.sys.isDestroyed = !0, this.sys.settings.status = l.DESTROYED, this.events.emit(`shutdown`, this), this.events.emit(`destroy`, this), this.events.removeAllListeners(), (e = this.load) == null || e.cancel(), (t = this.load) == null || t.removeAllListeners(), this._tooltipLayer) {
			let e = this._tooltipLayer;
			this._tooltipLayer = null;
			try {
				e.destroy();
			} catch {}
		}
		if (this._cursorLayer) {
			let e = this._cursorLayer;
			this._cursorLayer = null;
			try {
				e.destroy();
			} catch {}
		}
		if (this._interactionLayer) {
			let e = this._interactionLayer;
			this._interactionLayer = null;
			try {
				e.destroy();
			} catch {}
		}
		let n = this._displayList.list.slice();
		this._displayList.clear();
		for (let e = 0; e < n.length; e++) try {
			n[e].destroy(!0);
		} catch {}
		this._animatedSprites.clear(), this._equippedSprites.clear(), this._drawStreams.clear(), this.scripts.clear(), this.tweens.clear();
	}
}, Fn = class {
	constructor(e) {
		i(this, `scenes`, []), i(this, `byKey`, new Map()), i(this, `game`, void 0), this.game = e;
	}
	add(e, t, n = !1, r) {
		let i = typeof t == `function` ? new t(e) : t, a = e || i.sys.settings.key || `scene-${this.scenes.length}`;
		return i._attach(this.game, a), this.scenes.push(i), this.byKey.set(a, i), n && this.start(a, r), i;
	}
	getScene(e) {
		var _this$byKey$get;
		return (_this$byKey$get = this.byKey.get(e)) !== null && _this$byKey$get !== void 0 ? _this$byKey$get : null;
	}
	start(e, t) {
		let n = this.byKey.get(e);
		if (!n || n.sys.isDestroyed) return;
		n.sys.settings.status = l.INIT;
		try {
			var r;
			(r = n.init) == null || r.call(n, t);
		} catch (e) {
			throw console.error(`Stage2D scene.init error`, e), e;
		}
		n.sys.settings.status = l.LOADING;
		try {
			var i;
			(i = n.preload) == null || i.call(n);
		} catch (e) {
			throw console.error(`Stage2D scene.preload error`, e), e;
		}
		let a = () => {
			if (!(n.sys.isDestroyed || this.game.pendingDestroy)) {
				n.sys.settings.status = l.CREATING;
				try {
					var e;
					(e = n.create) == null || e.call(n, t), n.sys.isDestroyed || (n.sys.settings.status = l.RUNNING, n.events.emit(`create`, n));
				} catch (e) {
					console.error(`Stage2D scene.create error`, e);
				}
			}
		};
		n.load.hasQueued ? (n.load.once(`complete`, a), n.load.start()) : (n.load.emit(`progress`, 1), a());
	}
	getPrimaryCamera() {
		for (let e = this.scenes.length - 1; e >= 0; e--) {
			var _t$cameras;
			let t = this.scenes[e];
			if (!t.sys.isDestroyed && ((_t$cameras = t.cameras) === null || _t$cameras === void 0 ? void 0 : _t$cameras.main)) return t.cameras.main;
		}
		return null;
	}
	destroy() {
		let e = this.scenes.slice();
		this.scenes.length = 0, this.byKey.clear();
		for (let t = 0; t < e.length; t++) e[t]._destroy();
	}
}, In = class {
	constructor(e, t) {
		i(this, `started`, !1), i(this, `running`, !1), i(this, `frame`, 0), i(this, `now`, 0), i(this, `delta`, 16.666), i(this, `actualFps`, 60), i(this, `game`, void 0), i(this, `win`, void 0), i(this, `rafId`, 0), i(this, `lastTime`, 0), this.game = e, this.win = t;
	}
	start() {
		this.started || (this.started = !0, this.running = !0, this.lastTime = performance.now(), this.schedule());
	}
	schedule() {
		this.running && (this.rafId = this.win.requestAnimationFrame((e) => {
			this.rafId = 0, this.running && (this.step(e), this.running && this.schedule());
		}));
	}
	step(e) {
		let t = this.lastTime > 0 ? Math.max(0, Math.min(100, e - this.lastTime)) : 16.666;
		this.lastTime = e, this.frame++, this.now = e, this.delta = t, t > 0 && (this.actualFps = this.actualFps * .9 + 1e3 / t * .1), this.game.step(e, t);
	}
	sleep() {
		this.running = !1, this.rafId && (this.rafId = (this.win.cancelAnimationFrame(this.rafId), 0));
	}
	wake() {
		this.started && !this.running && (this.running = !0, this.lastTime = performance.now(), this.schedule());
	}
	destroy() {
		this.sleep(), this.started = !1;
	}
};
function Ln(e, t) {
	if (!t) return null;
	if (typeof t != `string`) return t;
	if (!e) return null;
	let n = t.trim();
	if (!n) return null;
	if (typeof e.getElementById == `function`) {
		let t = e.getElementById(n);
		if (t) return t;
		if (n.startsWith(`#`) && !/[\s>+~.\[:]/.test(n.slice(1))) {
			let t = e.getElementById(n.slice(1));
			if (t) return t;
		}
	}
	if (typeof e.querySelector == `function`) try {
		var _e$querySelector;
		return (_e$querySelector = e.querySelector(n)) !== null && _e$querySelector !== void 0 ? _e$querySelector : null;
	} catch {
		return null;
	}
	return null;
}
var Rn = class {
	static create(e = {}) {
		return zn(e);
	}
	constructor(e = {}) {
		var _e$canvas$ownerDocume, _e$canvas2, _ref42, _e$canvas$ownerDocume2, _e$canvas3, _this$doc$defaultView, _this$doc, _ref43, _e$width3, _ref44, _e$height3, _this$canvas$ownerDoc4, _this$doc$defaultView2, _ref45, _e$gpu$device, _e$gpu, _ref46, _e$gpu$context, _e$gpu2, _e$gpu$format, _e$gpu3, _e$type, _e$scale$mode, _e$scale;
		var t, n, r, a;
		i(this, `config`, void 0), i(this, `doc`, void 0), i(this, `win`, void 0), i(this, `canvas`, void 0), i(this, `renderer`, void 0), i(this, `textures`, void 0), i(this, `anims`, void 0), i(this, `scale`, void 0), i(this, `input`, void 0), i(this, `cache`, void 0), i(this, `events`, new g()), i(this, `clock`, new Dn()), i(this, `kernel`, void 0), i(this, `scene`, void 0), i(this, `loop`, void 0), i(this, `transparent`, void 0), i(this, `backgroundColor`, void 0), i(this, `isPaused`, !1), i(this, `pendingDestroy`, !1), i(this, `destroyed`, !1), i(this, `_ownedCanvas`, !1), i(this, `inStep`, !1), i(this, `onWindowResize`, null), i(this, `resizeObserver`, null), this.config = e;
		let o = typeof document < `u` ? document : void 0, s = typeof window < `u` ? window : void 0, l = Ln((_e$canvas$ownerDocume = (_e$canvas2 = e.canvas) === null || _e$canvas2 === void 0 ? void 0 : _e$canvas2.ownerDocument) !== null && _e$canvas$ownerDocume !== void 0 ? _e$canvas$ownerDocume : o, e.parent);
		this.doc = (_ref42 = (_e$canvas$ownerDocume2 = (_e$canvas3 = e.canvas) === null || _e$canvas3 === void 0 ? void 0 : _e$canvas3.ownerDocument) !== null && _e$canvas$ownerDocume2 !== void 0 ? _e$canvas$ownerDocume2 : l === null || l === void 0 ? void 0 : l.ownerDocument) !== null && _ref42 !== void 0 ? _ref42 : o, this.win = (_this$doc$defaultView = (_this$doc = this.doc) === null || _this$doc === void 0 ? void 0 : _this$doc.defaultView) !== null && _this$doc$defaultView !== void 0 ? _this$doc$defaultView : s;
		let u = Math.max(1, Math.round((_ref43 = (_e$width3 = e.width) !== null && _e$width3 !== void 0 ? _e$width3 : this.win.innerWidth) !== null && _ref43 !== void 0 ? _ref43 : 800)), d = Math.max(1, Math.round((_ref44 = (_e$height3 = e.height) !== null && _e$height3 !== void 0 ? _e$height3 : this.win.innerHeight) !== null && _ref44 !== void 0 ? _ref44 : 600)), f = e.zoom && e.zoom > 0 ? e.zoom : 1;
		e.canvas ? (this.canvas = e.canvas, this._ownedCanvas = !1) : (this.canvas = this.doc.createElement(`canvas`), this._ownedCanvas = !0), e.canvasStyle && (this.canvas.style.cssText = e.canvasStyle), l && !this.canvas.parentNode && l.appendChild(this.canvas), this.doc = (_this$canvas$ownerDoc4 = this.canvas.ownerDocument) !== null && _this$canvas$ownerDoc4 !== void 0 ? _this$canvas$ownerDoc4 : this.doc, this.win = (_this$doc$defaultView2 = this.doc.defaultView) !== null && _this$doc$defaultView2 !== void 0 ? _this$doc$defaultView2 : this.win, this.canvas.width = u, this.canvas.height = d, f !== 1 && (this.canvas.style.width = `${Math.round(u * f)}px`, this.canvas.style.height = `${Math.round(d * f)}px`), this.transparent = !!e.transparent, this.backgroundColor = e.backgroundColor;
		let p = (_ref45 = (_e$gpu$device = (_e$gpu = e.gpu) === null || _e$gpu === void 0 ? void 0 : _e$gpu.device) !== null && _e$gpu$device !== void 0 ? _e$gpu$device : e.gpuDevice) !== null && _ref45 !== void 0 ? _ref45 : null, m = (_ref46 = (_e$gpu$context = (_e$gpu2 = e.gpu) === null || _e$gpu2 === void 0 ? void 0 : _e$gpu2.context) !== null && _e$gpu$context !== void 0 ? _e$gpu$context : e.gpuContext) !== null && _ref46 !== void 0 ? _ref46 : null, h = (_e$gpu$format = (_e$gpu3 = e.gpu) === null || _e$gpu3 === void 0 ? void 0 : _e$gpu3.format) !== null && _e$gpu$format !== void 0 ? _e$gpu$format : e.gpuFormat, _ = (_e$type = e.type) !== null && _e$type !== void 0 ? _e$type : p ? 3 : 0;
		if (_ === 1) this.renderer = new k(this.canvas, u, d, e.context);
		else if ((_ === 3 || _ === 0) && p) {
			let e = M();
			if (!e) throw Error("Game: import \"@holtjs/stage/webgpu\" (or boot via `await createGame(...)`) before passing a raw `gpuDevice` to synchronous `new Game()`.");
			this.renderer = e(this.canvas, u, d, {
				device: p,
				context: m,
				format: h,
				transparent: this.transparent
			});
		} else try {
			var _e$antialias, _e$preserveDrawingBuf;
			this.renderer = new Sn(this.canvas, u, d, {
				transparent: this.transparent,
				antialias: (_e$antialias = e.antialias) !== null && _e$antialias !== void 0 ? _e$antialias : !e.pixelArt,
				preserveDrawingBuffer: (_e$preserveDrawingBuf = e.preserveDrawingBuffer) !== null && _e$preserveDrawingBuf !== void 0 ? _e$preserveDrawingBuf : !1,
				powerPreference: e.powerPreference,
				context: e.context
			});
		} catch (e) {
			if (_ === 2) throw e;
			this.renderer = new k(this.canvas, u, d);
		}
		let v = this.renderer.type === 2 ? this.renderer : null;
		this.textures = new Qe(!!e.pixelArt, v, this.doc), this.anims = new C(this.textures), v && (v.onContextLost = () => {
			this.textures.invalidateAllGl();
			for (let e = 0; e < this.scene.scenes.length; e++) this.scene.scenes[e]._invalidateTextGl();
		});
		let y = (_e$scale$mode = (_e$scale = e.scale) === null || _e$scale === void 0 ? void 0 : _e$scale.mode) !== null && _e$scale$mode !== void 0 ? _e$scale$mode : c.NONE;
		if (this.scale = new Nn(this.canvas, this.renderer, u, d, f, y), y === c.FIT || y === c.RESIZE) {
			var _this$canvas7;
			this.scale.refresh(), this.onWindowResize = () => {
				this.destroyed || this.scale.refresh();
			}, this.win && typeof this.win.addEventListener == `function` && (this.win.addEventListener(`resize`, this.onWindowResize), this.win.addEventListener(`orientationchange`, this.onWindowResize));
			let e = (_this$canvas7 = this.canvas) === null || _this$canvas7 === void 0 ? void 0 : _this$canvas7.parentElement;
			if (e && typeof ResizeObserver == `function`) {
				let t = new ResizeObserver(() => {
					this.destroyed || this.scale.refresh();
				});
				t.observe(e), this.resizeObserver = t;
			}
		}
		if (this.cache = { json: new jn() }, this.scene = new Fn(this), this.input = new En(this.canvas, this.win, () => this.scene.getPrimaryCamera(), e.input, () => this.clock.frameSeq, () => this.inStep ? this.clock.frameSeq : this.clock.frameSeq + 1), this.kernel = new je(this), e.plugins) for (let t = 0; t < e.plugins.length; t++) this.kernel.use(e.plugins[t]);
		this.loop = new In(this, this.win), (t = e.callbacks) == null || (n = t.preBoot) == null || n.call(t, this);
		let b = e.scene ? Array.isArray(e.scene) ? e.scene : [e.scene] : [];
		(r = e.callbacks) == null || (a = r.postBoot) == null || a.call(r, this);
		let x = e.autoStart !== !1;
		if (b.length) {
			if (x) queueMicrotask(() => {
				if (!(this.pendingDestroy || this.destroyed)) for (let e = 0; e < b.length; e++) this.scene.add(``, b[e], e === 0);
			});
			else for (let e = 0; e < b.length; e++) this.scene.add(``, b[e], e === 0);
		}
		x && this.loop.start();
	}
	stepSimOnly(e, t) {
		if (this.pendingDestroy || this.destroyed || this.isPaused) return !1;
		let n = this.inStep;
		this.inStep = !0;
		try {
			this.clock.advance(e, t), this.kernel._prestep(e, t), this.events.emit(`prestep`, e, t);
			let n = this.scene.scenes;
			for (let s = 0; s < n.length; s++) {
				let c = n[s];
				if (c.sys.settings.status === l.RUNNING) {
					var r, i, a, o;
					c.events.emit(`preupdate`, e, t), c.tweens.hasActive && c.tweens.step(this.clock.lastDeltaMs), c.scripts.hasActive && c.scripts.step(this.clock.lastDeltaMs), c._stepAnimations(this.clock.lastDeltaMs), (r = c.update) == null || r.call(c, e, t), this.kernel._updateScene(c, e, t), c.cameras.main.stepFollow(this.clock.lastDeltaMs), c._syncEquipmentBindings(), (i = c._interactionLayer) == null || i.step(this.clock.lastDeltaMs), (a = c._tooltipLayer) == null || a.step(this.clock.lastDeltaMs), (o = c._cursorLayer) == null || o.step(this.clock.lastDeltaMs), c.events.emit(`update`, e, t), c.events.emit(`postupdate`, e, t);
				}
			}
			return !0;
		} finally {
			this.inStep = n;
		}
	}
	step(e, t) {
		let n = this.inStep;
		this.inStep = !0;
		try {
			if (!this.stepSimOnly(e, t)) return;
			let n = this.scene.scenes, i = this.clock.lastDeltaMs;
			this.events.emit(`prerender`, this.renderer);
			for (let t = 0; t < n.length; t++) {
				let a = n[t];
				if (a.sys.settings.status === l.RUNNING) {
					var r;
					(r = a.preRender) == null || r.call(a, e, i), a._syncEquipmentBindings(), this.kernel._prerenderScene(a, this.renderer, e, i), a.events.emit(`prerender`, this.renderer, e, i), this.renderer.render(a._displayList, a.cameras.main);
				}
			}
			this.kernel._postrender(this.renderer), this.events.emit(`postrender`, this.renderer);
		} finally {
			this.inStep = n;
		}
	}
	destroy(e = !1) {
		this.destroyed || (this.pendingDestroy = !0, this.destroyed = !0, this.loop.destroy(), this.resizeObserver && (this.resizeObserver = (this.resizeObserver.disconnect(), null)), this.onWindowResize && this.win && typeof this.win.removeEventListener == `function` && (this.win.removeEventListener(`resize`, this.onWindowResize), this.win.removeEventListener(`orientationchange`, this.onWindowResize), this.onWindowResize = null), this.events.emit(`destroy`, this), this.kernel.dispose(), this.scene.destroy(), this.input.destroy(), this.anims.clear(), this.textures.destroy(), this.cache.json.clear(), this.renderer.destroy(), this.scale.removeAllListeners(), this.events.removeAllListeners(), (e && this._ownedCanvas || e) && this.canvas.remove());
	}
};
async function zn(t = {}) {
	var _t$type, _t$gpu, _t$canvas$ownerDocume, _t$canvas, _ref47, _t$canvas$ownerDocume2, _t$canvas2, _t$canvas3, _s$defaultView, _ref48, _t$width2, _ref49, _t$height2;
	let n = (_t$type = t.type) !== null && _t$type !== void 0 ? _t$type : 0, r = !!(((_t$gpu = t.gpu) === null || _t$gpu === void 0 ? void 0 : _t$gpu.device) || t.gpuDevice);
	if (n === 1 || n === 2 || r) return new Rn(t);
	let i = typeof document < `u` ? document : void 0, a = typeof window < `u` ? window : void 0, o = Ln((_t$canvas$ownerDocume = (_t$canvas = t.canvas) === null || _t$canvas === void 0 ? void 0 : _t$canvas.ownerDocument) !== null && _t$canvas$ownerDocume !== void 0 ? _t$canvas$ownerDocume : i, t.parent), s = (_ref47 = (_t$canvas$ownerDocume2 = (_t$canvas2 = t.canvas) === null || _t$canvas2 === void 0 ? void 0 : _t$canvas2.ownerDocument) !== null && _t$canvas$ownerDocume2 !== void 0 ? _t$canvas$ownerDocume2 : o === null || o === void 0 ? void 0 : o.ownerDocument) !== null && _ref47 !== void 0 ? _ref47 : i;
	if (!t.canvas && !s) return new Rn(t);
	let c = !t.canvas, l = (_t$canvas3 = t.canvas) !== null && _t$canvas3 !== void 0 ? _t$canvas3 : s.createElement(`canvas`), u = (_s$defaultView = s === null || s === void 0 ? void 0 : s.defaultView) !== null && _s$defaultView !== void 0 ? _s$defaultView : a, d = Math.max(1, Math.round((_ref48 = (_t$width2 = t.width) !== null && _t$width2 !== void 0 ? _t$width2 : u === null || u === void 0 ? void 0 : u.innerWidth) !== null && _ref48 !== void 0 ? _ref48 : 800)), f = Math.max(1, Math.round((_ref49 = (_t$height2 = t.height) !== null && _t$height2 !== void 0 ? _t$height2 : u === null || u === void 0 ? void 0 : u.innerHeight) !== null && _ref49 !== void 0 ? _ref49 : 600));
	l.width = d, l.height = f, t.canvasStyle && (l.style.cssText = t.canvasStyle), o && !l.parentNode && o.appendChild(l);
	let p = n === 3 || typeof navigator < `u` && !!navigator.gpu, m = null;
	if (p) {
		let { requestWebGpuDevice: n } = await e(async () => {
			let { requestWebGpuDevice: e } = await import(`./renderer-webgpu._BPYl1Ku.js`);
			return { requestWebGpuDevice: e };
		}, []);
		m = await n(l, {
			powerPreference: t.powerPreference === `low-power` || t.powerPreference === `high-performance` ? t.powerPreference : `high-performance`,
			transparent: !!t.transparent,
			...t.gpuOptions
		});
	}
	if (!m && n === 3) throw c && l.parentNode && l.parentNode.removeChild(l), Error("createGame: WebGPU is unavailable in this environment (omit `type` or pass `type: AUTO` to fall back automatically to WebGL2 / Canvas2D).");
	let h = new Rn({
		...t,
		canvas: l,
		gpu: m,
		type: m ? 3 : n
	});
	return h._ownedCanvas = c, h;
}
var Bn = (e, t) => e > 0 ? e > t ? t : e : 0;
function Vn(e) {
	var _e$originX4, _e$originY4;
	let t = Math.max(1e-6, e.cellSize), n = Math.max(1, Math.ceil(e.width / t)), r = Math.max(1, Math.ceil(e.height / t)), i = n * r, a = Math.max(1, Math.floor(e.maxItems));
	return {
		cols: n,
		rows: r,
		cellSize: t,
		originX: (_e$originX4 = e.originX) !== null && _e$originX4 !== void 0 ? _e$originX4 : 0,
		originY: (_e$originY4 = e.originY) !== null && _e$originY4 !== void 0 ? _e$originY4 : 0,
		cellStart: new Int32Array(i + 1),
		cellItems: new Int32Array(a),
		cellOf: new Int32Array(a),
		cursor: new Int32Array(i)
	};
}
function Hn(e, t, n, r, i, a, o, s, c, l, u = 0, d = 0) {
	let f = c * l;
	e.fill(0, 0, f + 1);
	let p = Math.max(0, Math.min(o | 0, t.length, n.length)), m = c - 1, h = l - 1;
	for (let t = 0; t < p; t++) {
		let r = Bn(Math.floor((i[t] - u) / s), m), o = Bn(Math.floor((a[t] - d) / s), h) * c + r;
		n[t] = o, e[o + 1]++;
	}
	for (let t = 0; t < f; t++) e[t + 1] += e[t];
	r.set(e.subarray(0, f));
	for (let e = 0; e < p; e++) t[r[n[e]]++] = e;
}
function Un(e, t, n, r, i, a, o, s, c = 1, l = 0, u = 0) {
	let d = Math.floor((n - l) / i), f = Math.floor((r - u) / i), p = Math.max(0, f - c), m = Math.min(o - 1, f + c), h = Math.max(0, d - c), g = Math.min(a - 1, d + c);
	for (let n = p; n <= m; n++) for (let r = h; r <= g; r++) {
		let i = n * a + r;
		for (let n = e[i], r = e[i + 1]; n < r; n++) if (s(t[n])) return;
	}
}
function Wn(e, t, n, r, i, a, o, s, c, l, u, d = 0, f = 0) {
	if (!(o >= 0)) return;
	let p = o * o, m = Math.max(0, Math.floor((i - o - d) / s)), h = Math.min(c - 1, Math.floor((i + o - d) / s)), g = Math.max(0, Math.floor((a - o - f) / s)), _ = Math.min(l - 1, Math.floor((a + o - f) / s));
	for (let o = g; o <= _; o++) for (let s = m; s <= h; s++) {
		let l = o * c + s;
		for (let o = e[l], s = e[l + 1]; o < s; o++) {
			let e = t[o], s = n[e] - i, c = r[e] - a, l = s * s + c * c;
			if (l <= p && u(e, l)) return;
		}
	}
}
function Gn(e, t, n, r, i, a, o, s, c, l, u = 0, d = 0) {
	let f = Math.max(0, Math.floor((n - u) / o)), p = Math.min(s - 1, Math.floor((i - u) / o)), m = Math.max(0, Math.floor((r - d) / o)), h = Math.min(c - 1, Math.floor((a - d) / o));
	for (let n = m; n <= h; n++) for (let r = f; r <= p; r++) {
		let i = n * s + r;
		for (let n = e[i], r = e[i + 1]; n < r; n++) if (l(t[n])) return;
	}
}
function Kn(e, t, n, r, i, a, o, s, c, l, u, d, f = 1, p = 0, m = 0) {
	let h = 0, g = 0, _ = s * s, v = Math.floor((a - p) / c), y = Math.floor((o - m) / c), b = Math.max(0, y - f), x = Math.min(u - 1, y + f), S = Math.max(0, v - f), C = Math.min(l - 1, v + f);
	for (let c = b; c <= x; c++) for (let u = S; u <= C; u++) {
		let d = c * l + u;
		for (let c = e[d], l = e[d + 1]; c < l; c++) {
			let e = t[c];
			if (e === i) continue;
			let l = a - n[e], u = o - r[e], d = l * l + u * u;
			if (d < _ && d > 1e-6) {
				let e = Math.sqrt(d), t = (s - e) / e;
				h += l * t, g += u * t;
			}
		}
	}
	return d.x = h, d.y = g, d;
}
var qn = class {
	constructor(e) {
		i(this, `buffers`, void 0), this.buffers = Vn(e);
	}
	get cols() {
		return this.buffers.cols;
	}
	get rows() {
		return this.buffers.rows;
	}
	get cellSize() {
		return this.buffers.cellSize;
	}
	rebuild(e, t, n) {
		let r = this.buffers;
		Hn(r.cellStart, r.cellItems, r.cellOf, r.cursor, t, n, e, r.cellSize, r.cols, r.rows, r.originX, r.originY);
	}
	queryNeighborhood(e, t, n, r = 1) {
		let i = this.buffers;
		Un(i.cellStart, i.cellItems, e, t, i.cellSize, i.cols, i.rows, n, r, i.originX, i.originY);
	}
	queryRadius(e, t, n, r, i, a) {
		let o = this.buffers;
		Wn(o.cellStart, o.cellItems, r, i, e, t, n, o.cellSize, o.cols, o.rows, a, o.originX, o.originY);
	}
	queryRect(e, t, n, r, i) {
		let a = this.buffers;
		Gn(a.cellStart, a.cellItems, e, t, n, r, a.cellSize, a.cols, a.rows, i, a.originX, a.originY);
	}
	accumulateSeparation(e, t, n, r, i, a, o, s = 1) {
		let c = this.buffers;
		return Kn(c.cellStart, c.cellItems, i, a, e, t, n, r, c.cellSize, c.cols, c.rows, o, s, c.originX, c.originY);
	}
}, Jn = 20, Yn = (1 << Jn) - 1, Xn = 2047, Zn = 32, Qn = [
	701,
	301,
	132,
	57,
	23,
	10,
	4,
	1
];
function $n(e) {
	let t = 64;
	for (; t < e;) t <<= 1;
	return t;
}
function er(e, t) {
	switch (e) {
		case `f32`: return new Float32Array(t);
		case `f64`: return new Float64Array(t);
		case `i32`: return new Int32Array(t);
		case `u32`: return new Uint32Array(t);
		case `i16`: return new Int16Array(t);
		case `u16`: return new Uint16Array(t);
		case `i8`: return new Int8Array(t);
		case `u8`: return new Uint8Array(t);
	}
}
function tr(e, t) {
	let n = new e.constructor(t);
	return n.set(e), n;
}
function nr(e, t, n) {
	let r = new Int32Array(t);
	return r.set(e), r.fill(n, e.length), r;
}
function rr(e, t) {
	let n = Object.freeze(Object.keys(t));
	return Object.freeze({
		name: e,
		schema: Object.freeze({ ...t }),
		fields: n
	});
}
var ir = class {
	constructor(e, t = 64) {
		i(this, `def`, void 0), i(this, `columns`, void 0), i(this, `count`, 0), i(this, `capacity`, void 0), i(this, `rawCols`, {}), this.def = e;
		let n = $n(Math.max(16, t | 0));
		this.capacity = n;
		for (let t = 0; t < e.fields.length; t++) {
			let r = e.fields[t];
			this.rawCols[r] = er(e.schema[r], n);
		}
		this.columns = this.rawCols;
	}
	ensureEventCapacity(e) {
		if (e <= this.capacity) return;
		let t = $n(e);
		this.capacity = t;
		for (let e = 0; e < this.def.fields.length; e++) {
			let n = this.def.fields[e];
			this.rawCols[n] = tr(this.rawCols[n], t);
		}
	}
	pushSlot() {
		let e = this.count;
		this.ensureEventCapacity(e + 1), this.count = e + 1;
		let t = this.def.fields;
		for (let n = 0; n < t.length; n++) this.rawCols[t[n]][e] = 0;
		return e;
	}
	emit(e) {
		let t = this.count;
		this.ensureEventCapacity(t + 1), this.count = t + 1;
		let n = this.def.fields;
		if (e) for (let r = 0; r < n.length; r++) {
			let i = n[r], a = e[i];
			this.rawCols[i][t] = a === void 0 ? 0 : a;
		}
		else for (let e = 0; e < n.length; e++) this.rawCols[n[e]][t] = 0;
		return t;
	}
	each(e) {
		let t = this.count, n = this.columns;
		for (let r = 0; r < t; r++) e(r, n);
	}
	clear() {
		this.count = 0;
	}
}, ar = class {
	constructor(e = 128) {
		i(this, `count`, 0), i(this, `capacity`, void 0), i(this, `masks`, void 0), i(this, `entities`, void 0), i(this, `handleCapacity`, void 0), i(this, `nextHandle`, 0), i(this, `freeCount`, 0), i(this, `freeHandles`, void 0), i(this, `handleToSlot`, void 0), i(this, `handleGen`, void 0), i(this, `stores`, []), i(this, `defToStore`, new Map()), i(this, `eventTables`, new Map()), i(this, `eventTableList`, []), i(this, `grid`, null), i(this, `gridOriginX`, 0), i(this, `gridOriginY`, 0), i(this, `gridWidth`, 0), i(this, `gridHeight`, 0), i(this, `gridCellSize`, 4), i(this, `gridMaxItems`, 0);
		let t = $n(Math.max(16, e | 0));
		this.capacity = t, this.handleCapacity = t, this.masks = new Uint32Array(t), this.entities = new Uint32Array(t), this.freeHandles = new Int32Array(t), this.handleToSlot = new Int32Array(t).fill(-1), this.handleGen = new Uint16Array(t);
	}
	register(e) {
		let t = this.defToStore.get(e);
		if (t) return t.columns;
		if (this.stores.length >= Zn) throw Error(`SoaWorld: maximum ${Zn} components per world exceeded`);
		let n = 1 << this.stores.length >>> 0, r = {};
		for (let t = 0; t < e.fields.length; t++) {
			let n = e.fields[t];
			r[n] = er(e.schema[n], this.capacity);
		}
		let i = {
			def: e,
			bit: n,
			columns: r
		};
		return this.stores.push(i), this.defToStore.set(e, i), r;
	}
	store(e) {
		let t = this.defToStore.get(e);
		return t ? t.columns : this.register(e);
	}
	bitOf(e) {
		let t = this.defToStore.get(e);
		return t || (t = (this.register(e), this.defToStore.get(e))), t.bit;
	}
	maskOf(...e) {
		let t = 0;
		for (let n = 0; n < e.length; n++) t = (t | this.bitOf(e[n])) >>> 0;
		return t;
	}
	ensureCapacity(e) {
		if (e <= this.capacity) return;
		let t = $n(e);
		this.capacity = t, this.masks = tr(this.masks, t), this.entities = tr(this.entities, t);
		for (let e = 0; e < this.stores.length; e++) {
			let n = this.stores[e], r = n.def.fields;
			for (let e = 0; e < r.length; e++) {
				let i = r[e];
				n.columns[i] = tr(n.columns[i], t);
			}
		}
	}
	ensureHandleCapacity(e) {
		if (e <= this.handleCapacity) return;
		let t = $n(e);
		if (t > 1048576) throw Error(`SoaWorld: maximum entity handle capacity (1,048,576) exceeded`);
		this.handleCapacity = t, this.freeHandles = tr(this.freeHandles, t), this.handleToSlot = nr(this.handleToSlot, t, -1), this.handleGen = tr(this.handleGen, t);
	}
	spawn() {
		let e = this.count;
		this.ensureCapacity(e + 1);
		let t;
		this.freeCount > 0 ? t = this.freeHandles[--this.freeCount] : (t = this.nextHandle++, this.ensureHandleCapacity(t + 1));
		let n = ((this.handleGen[t] & Xn) << Jn | t) >>> 0;
		this.count = e + 1, this.masks[e] = 0, this.entities[e] = n, this.handleToSlot[t] = e;
		for (let t = 0; t < this.stores.length; t++) {
			let n = this.stores[t], r = n.def.fields;
			for (let t = 0; t < r.length; t++) n.columns[r[t]][e] = 0;
		}
		return n;
	}
	alive(e) {
		let t = e & Yn;
		return t >= this.nextHandle ? !1 : this.handleToSlot[t] >= 0 && this.handleGen[t] === (e >>> Jn & Xn);
	}
	slotOf(e) {
		let t = e & Yn;
		return t >= this.nextHandle || this.handleGen[t] !== (e >>> Jn & Xn) ? -1 : this.handleToSlot[t];
	}
	entityAt(e) {
		return this.entities[e];
	}
	despawn(e) {
		let t = e & Yn;
		if (t >= this.nextHandle || this.handleGen[t] !== (e >>> Jn & Xn)) return !1;
		let n = this.handleToSlot[t];
		if (n < 0) return !1;
		let r = this.count - 1;
		if (n !== r) {
			let e = this.entities[r];
			this.entities[n] = e, this.masks[n] = this.masks[r], this.handleToSlot[e & Yn] = n;
			for (let e = 0; e < this.stores.length; e++) {
				let t = this.stores[e], i = t.def.fields;
				for (let e = 0; e < i.length; e++) {
					let a = t.columns[i[e]];
					a[n] = a[r];
				}
			}
		}
		return this.count = r, this.masks[r] = 0, this.handleToSlot[t] = -1, this.handleGen[t] = this.handleGen[t] + 1 & Xn, this.freeHandles[this.freeCount++] = t, !0;
	}
	add(e, t, n) {
		let r = this.slotOf(e);
		if (r < 0) return -1;
		let i = this.defToStore.get(t);
		i || (i = (this.register(t), this.defToStore.get(t))), this.masks[r] = (this.masks[r] | i.bit) >>> 0;
		let a = i.def.fields;
		if (n) for (let e = 0; e < a.length; e++) {
			let t = a[e], o = n[t];
			i.columns[t][r] = o === void 0 ? 0 : o;
		}
		else for (let e = 0; e < a.length; e++) i.columns[a[e]][r] = 0;
		return r;
	}
	remove(e, t) {
		let n = this.slotOf(e);
		if (n < 0) return !1;
		let r = this.defToStore.get(t);
		return !r || (this.masks[n] & r.bit) === 0 ? !1 : (this.masks[n] = (this.masks[n] & ~r.bit) >>> 0, !0);
	}
	has(e, t) {
		let n = this.slotOf(e);
		if (n < 0) return !1;
		let r = this.defToStore.get(t);
		return !!(r && (this.masks[n] & r.bit) !== 0);
	}
	events(e) {
		let t = this.eventTables.get(e);
		return t || (t = new ir(e, 64), this.eventTables.set(e, t), this.eventTableList.push(t)), t;
	}
	clearEvents() {
		for (let e = 0; e < this.eventTableList.length; e++) this.eventTableList[e].clear();
	}
	select(e) {
		var _e$read, _e$write, _e$with, _e$without;
		let t = (_e$read = e.read) !== null && _e$read !== void 0 ? _e$read : [], n = (_e$write = e.write) !== null && _e$write !== void 0 ? _e$write : [], r = (_e$with = e.with) !== null && _e$with !== void 0 ? _e$with : [], i = (_e$without = e.without) !== null && _e$without !== void 0 ? _e$without : [], a = 0;
		for (let e = 0; e < t.length; e++) a = (a | this.bitOf(t[e])) >>> 0;
		for (let e = 0; e < n.length; e++) a = (a | this.bitOf(n[e])) >>> 0;
		for (let e = 0; e < r.length; e++) a = (a | this.bitOf(r[e])) >>> 0;
		let o = 0;
		for (let e = 0; e < i.length; e++) o = (o | this.bitOf(i[e])) >>> 0;
		let s = {};
		for (let e = 0; e < t.length; e++) {
			let n = t[e];
			s[n.name] = this.defToStore.get(n).columns;
		}
		for (let e = 0; e < n.length; e++) {
			let t = n[e];
			s[t.name] = this.defToStore.get(t).columns;
		}
		let c = s, l = new Int32Array(Math.max(64, this.capacity));
		return {
			includeMask: a,
			excludeMask: o,
			columns: c,
			count: () => {
				let e = this.count, t = this.masks, n = 0;
				for (let r = 0; r < e; r++) {
					let e = t[r];
					(e & a) === a && (o === 0 || (e & o) === 0) && n++;
				}
				return n;
			},
			each: (e) => {
				let t = this.count, n = this.masks, r = this.entities;
				for (let i = 0; i < t; i++) {
					let t = n[i];
					(t & a) === a && (o === 0 || (t & o) === 0) && e(i, r[i], c);
				}
			},
			collectSlots: (e) => {
				let t = e;
				t || (t = (l.length < this.count && (l = new Int32Array(this.capacity)), l));
				let n = this.query(a, t, o);
				return {
					slots: t,
					count: n,
					columns: c
				};
			}
		};
	}
	query(e, t, n = 0) {
		if (typeof e != `number`) return this.select(e);
		let r = e, i = t, a = this.count, o = this.masks, s = i.length, c = 0, l = r >>> 0, u = n >>> 0;
		for (let e = 0; e < a; e++) {
			let t = o[e];
			if ((t & l) === l && (u === 0 || (t & u) === 0)) {
				if (c >= s) break;
				i[c++] = e;
			}
		}
		return c;
	}
	forEach(e, t, n = 0) {
		let r = this.count, i = this.masks, a = this.entities, o = e >>> 0, s = n >>> 0;
		for (let e = 0; e < r; e++) {
			let n = i[e];
			(n & o) === o && (s === 0 || (n & s) === 0) && t(e, a[e]);
		}
	}
	syncSpatial(e, t, n) {
		let r = Math.max(1, n.cellSize), i = Math.max(128, this.capacity);
		return (!this.grid || this.gridOriginX !== n.originX || this.gridOriginY !== n.originY || this.gridWidth !== n.width || this.gridHeight !== n.height || this.gridCellSize !== r || this.gridMaxItems < i) && (this.gridOriginX = n.originX, this.gridOriginY = n.originY, this.gridWidth = n.width, this.gridHeight = n.height, this.gridCellSize = r, this.gridMaxItems = i, this.grid = new qn({
			originX: n.originX,
			originY: n.originY,
			width: n.width,
			height: n.height,
			cellSize: r,
			maxItems: i
		})), this.grid.rebuild(this.count, e, t), this.grid;
	}
	queryRadius(e, t, n, r, i, a, o = 0) {
		if (!this.grid || this.count === 0) return 0;
		let s = o >>> 0, c = this.masks, l = a.length, u = 0;
		return this.grid.queryRadius(e, t, n, r, i, (e) => {
			if (s === 0 || (c[e] & s) === s) {
				if (u >= l) return !0;
				a[u++] = e;
			}
		}), u;
	}
	queryRect(e, t, n, r, i, a, o, s = 0) {
		if (!this.grid || this.count === 0) return 0;
		let c = s >>> 0, l = this.masks, u = o.length, d = 0;
		return this.grid.queryRect(e, t, n, r, (s) => {
			if (c !== 0 && (l[s] & c) !== c) return;
			let f = i[s], p = a[s];
			if (!(f < e || f > n || p < t || p > r)) {
				if (d >= u) return !0;
				o[d++] = s;
			}
		}), d;
	}
	clear() {
		for (let e = 0; e < this.count; e++) {
			let t = this.entities[e] & Yn;
			this.handleToSlot[t] = -1, this.handleGen[t] = this.handleGen[t] + 1 & Xn, this.freeHandles[this.freeCount++] = t, this.masks[e] = 0;
		}
		this.count = 0;
	}
	stats() {
		return {
			entities: this.count,
			capacity: this.capacity,
			components: this.stores.length,
			spatialCells: this.grid ? this.grid.cols * this.grid.rows : 0
		};
	}
	computeSchemaHash() {
		let e = 0x811c9dc5;
		for (let t = 0; t < this.stores.length; t++) {
			let n = this.stores[t].def, r = n.isTag ? `${n.name}:tag` : `${n.name}:${n.fields.map((e) => `${e}=${n.schema[e]}`).join(`,`)}`;
			for (let t = 0; t < r.length; t++) e ^= r.charCodeAt(t), e = Math.imul(e, 16777619) >>> 0;
		}
		return e >>> 0;
	}
	snapshotByteLength(e = this.count, t = this.nextHandle, n = this.freeCount) {
		let r = (e) => e + 7 & -8, i = 32;
		i = r(i + e * 4), i = r(i + e * 4), i = r(i + n * 4), i = r(i + t * 4), i = r(i + t * 2);
		for (let t = 0; t < this.stores.length; t++) {
			let n = this.stores[t];
			if (n.def.isTag) continue;
			let a = n.def.fields;
			for (let t = 0; t < a.length; t++) {
				let o = n.columns[a[t]].BYTES_PER_ELEMENT;
				i = r(i + e * o);
			}
		}
		return i;
	}
	snapshot(e) {
		let t = this.count, n = this.nextHandle, r = this.freeCount, i = this.snapshotByteLength(t, n, r), a = e && e.byteLength >= i ? e.subarray(0, i) : new Uint8Array(i), o = new DataView(a.buffer, a.byteOffset, i);
		o.setUint32(0, 0x414f5348, !0), o.setUint32(4, 1, !0), o.setUint32(8, t, !0), o.setUint32(12, n, !0), o.setUint32(16, r, !0), o.setUint32(20, this.stores.length, !0), o.setUint32(24, this.computeSchemaHash(), !0), o.setUint32(28, 0, !0);
		let s = 32, c = (e, t) => {
			t > 0 && a.set(new Uint8Array(e.buffer, e.byteOffset, t), s);
			let n = s + t + 7 & -8;
			for (let e = s + t; e < n; e++) a[e] = 0;
			s = n;
		};
		c(this.masks, t * 4), c(this.entities, t * 4), c(this.freeHandles, r * 4), c(this.handleToSlot, n * 4), c(this.handleGen, n * 2);
		for (let e = 0; e < this.stores.length; e++) {
			let n = this.stores[e];
			if (n.def.isTag) continue;
			let r = n.def.fields;
			for (let e = 0; e < r.length; e++) {
				let i = n.columns[r[e]];
				c(i, t * i.BYTES_PER_ELEMENT);
			}
		}
		return a;
	}
	restore(e) {
		if (!e || e.byteLength < 32) throw Error(`SoaWorld.restore: invalid snapshot buffer (< 32 bytes)`);
		let t = new DataView(e.buffer, e.byteOffset, e.byteLength), n = t.getUint32(0, !0), r = t.getUint32(4, !0);
		if (n !== 0x414f5348 || r !== 1) throw Error(`SoaWorld.restore: unrecognized HSOA snapshot header`);
		let i = t.getUint32(8, !0), a = t.getUint32(12, !0), o = t.getUint32(16, !0), s = t.getUint32(20, !0), c = t.getUint32(24, !0);
		if (s !== this.stores.length || c !== this.computeSchemaHash()) throw Error(`SoaWorld.restore: registered component schema does not match snapshot`);
		let l = this.snapshotByteLength(i, a, o);
		if (e.byteLength < l) throw Error(`SoaWorld.restore: truncated snapshot (${e.byteLength} < ${l})`);
		let u = this.count, d = this.nextHandle;
		this.ensureCapacity(Math.max(16, i)), this.ensureHandleCapacity(Math.max(16, a, o));
		let f = 32, p = (t, n) => {
			n > 0 && new Uint8Array(t.buffer, t.byteOffset, n).set(e.subarray(f, f + n)), f = f + n + 7 & -8;
		};
		p(this.masks, i * 4), u > i && this.masks.fill(0, i, u), p(this.entities, i * 4), u > i && this.entities.fill(0, i, u), p(this.freeHandles, o * 4), p(this.handleToSlot, a * 4), this.handleToSlot.fill(-1, a), p(this.handleGen, a * 2), d > a && this.handleGen.fill(0, a, d);
		for (let e = 0; e < this.stores.length; e++) {
			let t = this.stores[e];
			if (t.def.isTag) continue;
			let n = t.def.fields;
			for (let e = 0; e < n.length; e++) {
				let r = t.columns[n[e]];
				p(r, i * r.BYTES_PER_ELEMENT);
			}
		}
		this.count = i, this.nextHandle = a, this.freeCount = o, this.clearEvents();
	}
	checksum() {
		let e = this.count, t = 0x811c9dc5, n = (e) => {
			t ^= e & 255, t = Math.imul(t, 16777619) >>> 0;
		}, r = (e) => {
			n(e), n(e >>> 8), n(e >>> 16), n(e >>> 24);
		};
		r(e);
		for (let t = 0; t < e; t++) r(this.masks[t]), r(this.entities[t]);
		let i = new DataView(new ArrayBuffer(8));
		for (let t = 0; t < this.stores.length; t++) {
			let a = this.stores[t];
			if (a.def.isTag) continue;
			let o = a.def.fields;
			for (let t = 0; t < o.length; t++) {
				let s = o[t], c = a.def.schema[s], l = a.columns[s];
				if (c === `f32`) for (let t = 0; t < e; t++) {
					let e = l[t];
					i.setFloat32(0, e === 0 || Number.isNaN(e) ? 0 : e, !0), r(i.getUint32(0, !0));
				}
				else if (c === `f64`) for (let t = 0; t < e; t++) {
					let e = l[t];
					i.setFloat64(0, e === 0 || Number.isNaN(e) ? 0 : e, !0), r(i.getUint32(0, !0)), r(i.getUint32(4, !0));
				}
				else {
					let t = new Uint8Array(l.buffer, l.byteOffset, e * l.BYTES_PER_ELEMENT);
					for (let e = 0; e < t.length; e++) n(t[e]);
				}
			}
		}
		return t >>> 0;
	}
};
function or(e, t, n, r) {
	if (!(t <= 1)) {
		if (!r) {
			if (t <= 48) {
				for (let r = 1; r < t; r++) {
					let t = e[r], i = n[t], a = r - 1;
					for (; a >= 0 && n[e[a]] > i;) e[a + 1] = e[a], a--;
					e[a + 1] = t;
				}
				return;
			}
			for (let r = 0; r < Qn.length; r++) {
				let i = Qn[r];
				if (!(i >= t)) for (let r = i; r < t; r++) {
					let t = e[r], a = n[t], o = r;
					for (; o >= i && n[e[o - i]] > a;) e[o] = e[o - i], o -= i;
					e[o] = t;
				}
			}
		} else if (t <= 48) for (let i = 1; i < t; i++) {
			let t = e[i], a = n[t], o = r[t], s = i - 1;
			for (; s >= 0;) {
				let t = e[s], i = n[t];
				if (i < a || i === a && r[t] <= o) break;
				e[s + 1] = t, s--;
			}
			e[s + 1] = t;
		}
		else for (let i = 0; i < Qn.length; i++) {
			let a = Qn[i];
			if (!(a >= t)) for (let i = a; i < t; i++) {
				let t = e[i], o = n[t], s = r[t], c = i;
				for (; c >= a;) {
					let t = e[c - a], i = n[t];
					if (i < o || i === o && r[t] <= s) break;
					e[c] = t, c -= a;
				}
				e[c] = t;
			}
		}
	}
}
function sr(e, t) {
	if (t.has(e)) throw TypeError(`Cannot initialize the same private elements twice on an object`);
}
function cr(e, t, n) {
	sr(e, t), t.set(e, n);
}
function lr(e, t, n) {
	if (typeof e == `function` ? e === t : e.has(t)) return arguments.length < 3 ? t : n;
	throw TypeError(`Private element is not present on this object`);
}
function ur(e, t, n) {
	return e.set(lr(e, t), n), n;
}
function dr(e, t) {
	return e.get(lr(e, t));
}
var fr = [
	[1, 0],
	[-1, 0],
	[0, 1],
	[0, -1],
	[1, 1],
	[1, -1],
	[-1, 1],
	[-1, -1]
], pr = (e, t, n) => e < t ? t : e > n ? n : e;
function mr(e, t) {
	var _t$wallMargin, _t$obstacleMargin, _t$originX, _t$originY;
	let n = Math.max(1e-6, t.cellSize), r = Math.max(1, Math.ceil(t.width / n)), i = Math.max(1, Math.ceil(t.height / n)), a = (_t$wallMargin = t.wallMargin) !== null && _t$wallMargin !== void 0 ? _t$wallMargin : 0, o = (_t$obstacleMargin = t.obstacleMargin) !== null && _t$obstacleMargin !== void 0 ? _t$obstacleMargin : 0, s = (_t$originX = t.originX) !== null && _t$originX !== void 0 ? _t$originX : 0, c = (_t$originY = t.originY) !== null && _t$originY !== void 0 ? _t$originY : 0, l = new Uint8Array(r * i), u = s + a, d = c + a, f = s + t.width - a, p = c + t.height - a;
	for (let t = 0; t < i; t++) {
		let i = c + (t + .5) * n;
		for (let a = 0; a < r; a++) {
			let c = s + (a + .5) * n;
			if (!(c > u && i > d && c < f && i < p)) continue;
			let m = !0;
			for (let t = 0; t < e.length; t++) {
				let n = e[t], r = c - n.x, a = i - n.y, s = n.r + o;
				if (r * r + a * a < s * s) {
					m = !1;
					break;
				}
			}
			l[t * r + a] = +!!m;
		}
	}
	return {
		free: l,
		cols: r,
		rows: i,
		cellSize: n,
		originX: s,
		originY: c
	};
}
function hr(e, t, n, r = 0, i = 0) {
	let a = new Uint8Array(e * t);
	for (let o = 0; o < t; o++) {
		let t = i + o;
		for (let i = 0; i < e; i++) a[o * e + i] = +!!n(r + i, t);
	}
	return a;
}
function gr(e, t, n, r, i, a, o, s, c = 0, l = 0) {
	t.fill(-1);
	let u = pr(Math.floor((o - c) / a), 0, r - 1), d = pr(Math.floor((s - l) / a), 0, i - 1), f = 0, p = 0, m = d * r + u;
	for (t[m] = 0, n[p++] = m; f < p;) {
		let a = n[f++], o = a % r, s = a / r | 0, c = t[a] + 1;
		for (let a = 0; a < 4; a++) {
			let l = o + fr[a][0], u = s + fr[a][1];
			if (l < 0 || u < 0 || l >= r || u >= i) continue;
			let d = u * r + l;
			t[d] >= 0 || !e[d] || (t[d] = c, n[p++] = d);
		}
	}
}
function _r(e, t, n, r, i, a, o, s, c, l = 8, u = 2, d = 0, f = 0) {
	let p = c !== null && c !== void 0 ? c : Math.sqrt((o - i) * (o - i) + (s - a) * (s - a)), m = Math.ceil(p / Math.max(1e-6, l));
	for (let c = u; c < m; c++) {
		let l = c / m, u = pr(Math.floor((i + (o - i) * l - d) / r), 0, t - 1);
		if (!e[pr(Math.floor((a + (s - a) * l - f) / r), 0, n - 1) * t + u]) return !1;
	}
	return !0;
}
function vr(e, t, n, r, i, a, o, s, c, l, u) {
	var _u$minDist, _u$originX, _u$originY, _u$losStep, _u$losSkip;
	let d = l !== null && l !== void 0 ? l : Math.sqrt((s - a) * (s - a) + (c - o) * (c - o));
	if (d < ((_u$minDist = u === null || u === void 0 ? void 0 : u.minDist) !== null && _u$minDist !== void 0 ? _u$minDist : 0)) return null;
	let f = (_u$originX = u === null || u === void 0 ? void 0 : u.originX) !== null && _u$originX !== void 0 ? _u$originX : 0, p = (_u$originY = u === null || u === void 0 ? void 0 : u.originY) !== null && _u$originY !== void 0 ? _u$originY : 0;
	if (_r(e, n, r, i, a, o, s, c, d, (_u$losStep = u === null || u === void 0 ? void 0 : u.losStep) !== null && _u$losStep !== void 0 ? _u$losStep : i * .5, (_u$losSkip = u === null || u === void 0 ? void 0 : u.losSkip) !== null && _u$losSkip !== void 0 ? _u$losSkip : 2, f, p)) return null;
	let m = pr(Math.floor((a - f) / i), 0, n - 1), h = pr(Math.floor((o - p) / i), 0, r - 1), g = t[h * n + m], _ = g < 0, v = _ ? 32767 : g, y = -1, b = -1;
	for (let i = 0; i < 8; i++) {
		let a = m + fr[i][0], o = h + fr[i][1];
		if (a < 0 || o < 0 || a >= n || o >= r || i >= 4 && !_ && (!e[h * n + a] || !e[o * n + m])) continue;
		let s = t[o * n + a];
		s >= 0 && s < v && (v = s, y = a, b = o);
	}
	if (_ && y < 0) {
		let e = Math.max(0, h - 2), i = Math.min(r - 1, h + 2), a = Math.max(0, m - 2), o = Math.min(n - 1, m + 2);
		for (let r = e; r <= i; r++) for (let e = a; e <= o; e++) {
			let i = t[r * n + e];
			i >= 0 && i < v && (v = i, y = e, b = r);
		}
	}
	if (y < 0) return null;
	let x = f + (y + .5) * i, S = p + (b + .5) * i;
	return (u === null || u === void 0 ? void 0 : u.out) ? (u.out[0] = x, u.out[1] = S, u.out) : [x, S];
}
var yr = new WeakMap(), br = class e {
	constructor(e) {
		var _e$originX5, _e$originY5, _e$maxTargets;
		i(this, `cols`, void 0), i(this, `rows`, void 0), i(this, `cellSize`, void 0), i(this, `originX`, void 0), i(this, `originY`, void 0), i(this, `free`, void 0), i(this, `fields`, void 0), i(this, `ready`, void 0), cr(this, yr, void 0), this.cols = e.cols, this.rows = e.rows, this.cellSize = e.cellSize, this.originX = (_e$originX5 = e.originX) !== null && _e$originX5 !== void 0 ? _e$originX5 : 0, this.originY = (_e$originY5 = e.originY) !== null && _e$originY5 !== void 0 ? _e$originY5 : 0, this.free = e.free;
		let t = Math.max(1, (_e$maxTargets = e.maxTargets) !== null && _e$maxTargets !== void 0 ? _e$maxTargets : 1), n = this.cols * this.rows;
		this.fields = Array.from({ length: t }, () => new Int16Array(n).fill(-1)), this.ready = new Uint8Array(t), ur(yr, this, new Int32Array(n));
	}
	static fromCircleObstacles(t, n) {
		let r = mr(t, n);
		return new e({
			...r,
			...n.maxTargets === void 0 ? {} : { maxTargets: n.maxTargets }
		});
	}
	static fromTilePredicate(t) {
		var _t$cellSize, _t$originTileX, _t$originTileY, _t$originTileX2, _t$originTileY2;
		let n = (_t$cellSize = t.cellSize) !== null && _t$cellSize !== void 0 ? _t$cellSize : 1, r = ((_t$originTileX = t.originTileX) !== null && _t$originTileX !== void 0 ? _t$originTileX : 0) * n, i = ((_t$originTileY = t.originTileY) !== null && _t$originTileY !== void 0 ? _t$originTileY : 0) * n, a = hr(t.cols, t.rows, t.tileOk, (_t$originTileX2 = t.originTileX) !== null && _t$originTileX2 !== void 0 ? _t$originTileX2 : 0, (_t$originTileY2 = t.originTileY) !== null && _t$originTileY2 !== void 0 ? _t$originTileY2 : 0);
		return new e({
			cols: t.cols,
			rows: t.rows,
			cellSize: n,
			free: a,
			originX: r,
			originY: i,
			...t.maxTargets === void 0 ? {} : { maxTargets: t.maxTargets }
		});
	}
	reset() {
		this.ready.fill(0);
		for (let e of this.fields) e.fill(-1);
	}
	compute(e, t, n) {
		e < 0 || e >= this.fields.length || (gr(this.free, this.fields[e], dr(yr, this), this.cols, this.rows, this.cellSize, t, n, this.originX, this.originY), this.ready[e] = 1);
	}
	sample(e, t, n, r, i, a, o) {
		return e < 0 || e >= this.fields.length || !this.ready[e] ? null : vr(this.free, this.fields[e], this.cols, this.rows, this.cellSize, t, n, r, i, a, {
			...o,
			originX: this.originX,
			originY: this.originY
		});
	}
}, xr = (e, t, n) => e < t ? t : e > n ? n : e;
function Sr(e, t, n, r, i) {
	let a = i ? i.length : n.length;
	for (let r = 0; r < a; r++) {
		let a = n[i ? i[r] : r];
		if (!a) continue;
		let o = a.r + t, s = e.x - a.x, c = e.y - a.y, l = s * s + c * c;
		if (l >= o * o) continue;
		let u = Math.sqrt(l);
		u < 1e-6 ? e.x = a.x + o : (e.x = a.x + s / u * o, e.y = a.y + c / u * o);
	}
	r && (e.x = xr(e.x, r.minX + t, r.maxX - t), e.y = xr(e.y, r.minY + t, r.maxY - t));
}
function Cr(e, t = .07) {
	return Math.exp(-e / Math.max(1e-6, t));
}
function wr(e, t, n = 4) {
	return e.x *= t, e.y *= t, e.x * e.x + e.y * e.y < n ? (e.x = 0, e.y = 0, !1) : !0;
}
var Tr = new WeakMap(), Er = new WeakMap(), Dr = class {
	constructor(e) {
		i(this, `capacity`, void 0), i(this, `overwriteOldest`, void 0), i(this, `px`, void 0), i(this, `py`, void 0), i(this, `pz`, void 0), i(this, `vx`, void 0), i(this, `vy`, void 0), i(this, `vz`, void 0), i(this, `drag`, void 0), i(this, `gravZ`, void 0), i(this, `gravY`, void 0), i(this, `wobbleAmp`, void 0), i(this, `wobbleFreq`, void 0), i(this, `phase`, void 0), i(this, `life`, void 0), i(this, `maxLife`, void 0), i(this, `col`, void 0), i(this, `size`, void 0), i(this, `alpha`, void 0), i(this, `grow`, void 0), i(this, `shape`, void 0), i(this, `fade`, void 0), i(this, `flags`, void 0), cr(this, Tr, 0), cr(this, Er, 0);
		let t = typeof e == `number` ? { capacity: e } : e, n = Math.max(1, Math.floor(t.capacity));
		this.capacity = n, this.overwriteOldest = t.overwriteOldest !== !1, this.px = new Float32Array(n), this.py = new Float32Array(n), this.pz = new Float32Array(n), this.vx = new Float32Array(n), this.vy = new Float32Array(n), this.vz = new Float32Array(n), this.drag = new Float32Array(n), this.gravZ = new Float32Array(n), this.gravY = new Float32Array(n), this.wobbleAmp = new Float32Array(n), this.wobbleFreq = new Float32Array(n), this.phase = new Float32Array(n), this.life = new Float32Array(n), this.maxLife = new Float32Array(n), this.col = new Uint32Array(n), this.size = new Float32Array(n), this.alpha = new Float32Array(n), this.grow = new Float32Array(n), this.shape = new Uint8Array(n), this.fade = new Uint8Array(n), this.flags = new Uint8Array(n);
	}
	get activeCount() {
		return dr(Er, this);
	}
	isAnimating() {
		return dr(Er, this) > 0;
	}
	clear() {
		this.life.fill(0), ur(Er, this, 0), ur(Tr, this, 0);
	}
	allocSlot(e) {
		let t = Math.max(1, Math.min(this.capacity, Math.floor(e)));
		if (this.overwriteOldest) {
			let e = dr(Tr, this) % t;
			return ur(Tr, this, (e + 1) % t), e;
		}
		for (let e = 0; e < t; e++) {
			let n = (dr(Tr, this) + e) % t;
			if (this.life[n] <= 0) return ur(Tr, this, (n + 1) % t), n;
		}
		return -1;
	}
	writeSlot(e, t, n, r, i, a, o, s, c, l, u, d, f, p, m, h, g, _, v, y, b) {
		var x;
		if (!(p > 0)) return -1;
		let S = this.allocSlot(e);
		if (S < 0) return -1;
		let C = this.life[S] <= 0;
		return this.px[S] = t, this.py[S] = n, this.pz[S] = r, this.vx[S] = i, this.vy[S] = a, this.vz[S] = o, this.drag[S] = s, this.gravZ[S] = c, this.gravY[S] = l, this.wobbleAmp[S] = u, this.wobbleFreq[S] = d, this.phase[S] = f, this.life[S] = p, this.maxLife[S] = p, this.col[S] = m >>> 0, this.size[S] = h, this.alpha[S] = g, this.grow[S] = _, this.shape[S] = v, this.fade[S] = y, this.flags[S] = b, C && ur(Er, this, (x = dr(Er, this), x++, x)), S;
	}
	spawn(e, t = this.capacity) {
		var _e$z, _e$vx, _e$vy, _e$vz, _e$drag, _e$gravityZ, _e$gravityY, _e$wobbleAmp, _e$wobbleFreq, _e$phase, _e$size, _e$alpha3, _e$grow, _e$shape, _e$fade, _e$flags;
		return this.writeSlot(t, e.x, e.y, (_e$z = e.z) !== null && _e$z !== void 0 ? _e$z : 0, (_e$vx = e.vx) !== null && _e$vx !== void 0 ? _e$vx : 0, (_e$vy = e.vy) !== null && _e$vy !== void 0 ? _e$vy : 0, (_e$vz = e.vz) !== null && _e$vz !== void 0 ? _e$vz : 0, (_e$drag = e.drag) !== null && _e$drag !== void 0 ? _e$drag : 0, (_e$gravityZ = e.gravityZ) !== null && _e$gravityZ !== void 0 ? _e$gravityZ : 0, (_e$gravityY = e.gravityY) !== null && _e$gravityY !== void 0 ? _e$gravityY : 0, (_e$wobbleAmp = e.wobbleAmp) !== null && _e$wobbleAmp !== void 0 ? _e$wobbleAmp : 0, (_e$wobbleFreq = e.wobbleFreq) !== null && _e$wobbleFreq !== void 0 ? _e$wobbleFreq : 0, (_e$phase = e.phase) !== null && _e$phase !== void 0 ? _e$phase : 0, e.life, e.color, (_e$size = e.size) !== null && _e$size !== void 0 ? _e$size : 2, (_e$alpha3 = e.alpha) !== null && _e$alpha3 !== void 0 ? _e$alpha3 : 1, (_e$grow = e.grow) !== null && _e$grow !== void 0 ? _e$grow : 6.5, (_e$shape = e.shape) !== null && _e$shape !== void 0 ? _e$shape : 0, (_e$fade = e.fade) !== null && _e$fade !== void 0 ? _e$fade : 0, (_e$flags = e.flags) !== null && _e$flags !== void 0 ? _e$flags : 0);
	}
	burst(e, t, n, r = this.capacity) {
		var _n$liteScale, _n$color, _n$size, _n$life, _n$drag, _n$gravityZ, _n$zMin, _n$zSpan, _n$yScale, _n$shape;
		let i = (_n$liteScale = n.liteScale) !== null && _n$liteScale !== void 0 ? _n$liteScale : 1, a = Math.max(1, Math.round(n.count * i)), o = (_n$color = n.color2) !== null && _n$color !== void 0 ? _n$color : n.color, s = (_n$size = n.size) !== null && _n$size !== void 0 ? _n$size : 2, c = (_n$life = n.life) !== null && _n$life !== void 0 ? _n$life : .35, l = (_n$drag = n.drag) !== null && _n$drag !== void 0 ? _n$drag : 3, u = (_n$gravityZ = n.gravityZ) !== null && _n$gravityZ !== void 0 ? _n$gravityZ : 260, d = (_n$zMin = n.zMin) !== null && _n$zMin !== void 0 ? _n$zMin : 40, f = (_n$zSpan = n.zSpan) !== null && _n$zSpan !== void 0 ? _n$zSpan : 70, p = (_n$yScale = n.yScale) !== null && _n$yScale !== void 0 ? _n$yScale : .7, m = (_n$shape = n.shape) !== null && _n$shape !== void 0 ? _n$shape : 0;
		for (let i = 0; i < a; i++) {
			let h = i / a * Math.PI * 2 + Math.random() * .6, g = n.speed * (.55 + Math.random() * .6);
			this.writeSlot(r, e, t, 0, Math.cos(h) * g, Math.sin(h) * g * p, d + Math.random() * f, l, u, 0, 0, 0, 0, c * (.75 + Math.random() * .5), i % 2 ? o : n.color, s, 1, 6.5, m, 0, 1);
		}
	}
	sparks(e, t, n, r, i = this.capacity) {
		var _r$liteScale, _r$speed, _r$spread, _r$size, _r$drag, _r$gravityZ, _r$life;
		let a = (_r$liteScale = r.liteScale) !== null && _r$liteScale !== void 0 ? _r$liteScale : 1, o = Math.max(1, Math.round(r.count * a)), s = (_r$speed = r.speed) !== null && _r$speed !== void 0 ? _r$speed : 110, c = (_r$spread = r.spread) !== null && _r$spread !== void 0 ? _r$spread : 1.6, l = (_r$size = r.size) !== null && _r$size !== void 0 ? _r$size : 1, u = (_r$drag = r.drag) !== null && _r$drag !== void 0 ? _r$drag : 3, d = (_r$gravityZ = r.gravityZ) !== null && _r$gravityZ !== void 0 ? _r$gravityZ : 260, f = (_r$life = r.life) !== null && _r$life !== void 0 ? _r$life : .18;
		for (let a = 0; a < o; a++) {
			let o = n + (Math.random() - .5) * c, p = s * (.6 + Math.random() * .7);
			this.writeSlot(i, e, t, 0, Math.cos(o) * p, Math.sin(o) * p * .75, 20 + Math.random() * 50, u, d, 0, 0, 0, 0, f + Math.random() * .12, r.color, l + +(a === 0), 1, 6.5, 0, 0, 1);
		}
	}
	puff(e, t, n, r = this.capacity) {
		var _n$shape2, _n$vx, _n$vy, _n$gravityY, _n$alpha2, _n$grow;
		let i = (_n$shape2 = n.shape) !== null && _n$shape2 !== void 0 ? _n$shape2 : 0;
		return this.writeSlot(r, e, t, 0, (_n$vx = n.vx) !== null && _n$vx !== void 0 ? _n$vx : 0, (_n$vy = n.vy) !== null && _n$vy !== void 0 ? _n$vy : 0, 0, 0, 0, (_n$gravityY = n.gravityY) !== null && _n$gravityY !== void 0 ? _n$gravityY : i === 3 ? 0 : 12, 0, 0, 0, n.life, n.color, n.size, (_n$alpha2 = n.alpha) !== null && _n$alpha2 !== void 0 ? _n$alpha2 : .75, (_n$grow = n.grow) !== null && _n$grow !== void 0 ? _n$grow : 6.5, i, i === 3 ? 4 : 3, 0);
	}
	step(e, t = 0) {
		if (dr(Er, this) === 0 || !(e > 0)) return dr(Er, this);
		let n = Math.min(e, .1), r = this.life, i = this.capacity, a = 0, o = t / 1e3;
		for (let e = 0; e < i; e++) {
			if (r[e] <= 0) continue;
			let t = r[e] - n;
			if (r[e] = t, t <= 0) continue;
			a++;
			let i = this.wobbleAmp[e] ? Math.sin(o * this.wobbleFreq[e] + this.phase[e]) * this.wobbleAmp[e] : 0;
			this.px[e] += (this.vx[e] + i) * n, this.py[e] += this.vy[e] * n;
			let s = this.gravY[e];
			s && (this.vy[e] += s * n);
			let c = this.drag[e];
			if (c) {
				let t = Math.max(0, 1 - c * n);
				this.vx[e] *= t, this.vy[e] *= t;
			}
			let l = this.gravZ[e];
			if (l || this.vz[e] || this.pz[e]) {
				this.vz[e] -= l * n;
				let t = this.pz[e] + this.vz[e] * n;
				this.pz[e] = t > 0 ? t : 0;
			}
		}
		return ur(Er, this, a), a;
	}
};
function Or(e, t, n = 0, r, i = 16) {
	if (t.activeCount === 0) return;
	let a = t.life, o = t.maxLife, s = t.capacity, c = r ? r.x - i : -1 / 0, l = r ? r.right + i : 1 / 0, u = r ? r.y - i : -1 / 0, d = r ? r.bottom + i : 1 / 0;
	for (let r = 0; r < s; r++) {
		let i = a[r];
		if (i <= 0) continue;
		let s = t.px[r], f = t.py[r] - t.pz[r];
		if (s < c || s > l || f < u || f > d) continue;
		let p = i / o[r], m = 1 - p, h = t.alpha[r], g = t.fade[r], _;
		if (_ = g === 0 ? h * (p * 1.6 > 1 ? 1 : p * 1.6) : g === 1 ? h * Math.sin(m * Math.PI) : g === 2 ? h * Math.sin(m * Math.PI) * (.55 + .45 * Math.sin(n / 180 + t.phase[r])) : g === 3 ? h * p * (1 - m * .35) : h * p, _ <= .005) continue;
		let v = t.col[r], y = t.shape[r], b = t.size[r];
		if (y === 3) {
			let n = b + (1 - p * p) * t.grow[r], i = n * .45;
			e.lineStyle(1, v, _), e.strokeEllipse(s, f, n * 2, i * 2);
		} else if (y === 2) e.lineStyle(1, v, _), e.strokeCircle(s, f, b);
		else if (y === 1) {
			let t = b * (.6 + .4 * Math.sin(m * Math.PI));
			e.fillStyle(v, _), e.fillRect(s - t, f - .5, t * 2, 1), e.fillRect(s - .5, f - t, 1, t * 2);
		} else {
			let n = b + (t.flags[r] & 1 && p > .6 ? 1 : 0);
			e.fillStyle(v, _), e.fillRect(Math.round(s - n / 2), Math.round(f - n / 2), n, n);
		}
	}
}
var kr = new WeakMap(), Ar = new WeakMap(), jr = new WeakMap(), Mr = new WeakMap(), Nr = new WeakMap(), Pr = class {
	constructor(e) {
		var _e$level, _e$hitstopMaxMs, _e$hitstopGapMs, _e$lagMaxMs, _e$shakePx, _e$traumaDecayPerSec;
		i(this, `level`, void 0), i(this, `stop`, 0), i(this, `lag`, 0), i(this, `lastStop`, -1e9), i(this, `trauma`, 0), i(this, `ox`, 0), i(this, `oy`, 0), cr(this, kr, void 0), cr(this, Ar, void 0), cr(this, jr, void 0), cr(this, Mr, void 0), cr(this, Nr, void 0), this.level = (_e$level = e === null || e === void 0 ? void 0 : e.level) !== null && _e$level !== void 0 ? _e$level : 2, ur(kr, this, (_e$hitstopMaxMs = e === null || e === void 0 ? void 0 : e.hitstopMaxMs) !== null && _e$hitstopMaxMs !== void 0 ? _e$hitstopMaxMs : 60), ur(Ar, this, (_e$hitstopGapMs = e === null || e === void 0 ? void 0 : e.hitstopGapMs) !== null && _e$hitstopGapMs !== void 0 ? _e$hitstopGapMs : 220), ur(jr, this, (_e$lagMaxMs = e === null || e === void 0 ? void 0 : e.lagMaxMs) !== null && _e$lagMaxMs !== void 0 ? _e$lagMaxMs : 120), ur(Mr, this, (_e$shakePx = e === null || e === void 0 ? void 0 : e.shakePx) !== null && _e$shakePx !== void 0 ? _e$shakePx : [
			0,
			2,
			4
		]), ur(Nr, this, (_e$traumaDecayPerSec = e === null || e === void 0 ? void 0 : e.traumaDecayPerSec) !== null && _e$traumaDecayPerSec !== void 0 ? _e$traumaDecayPerSec : 1.8);
	}
	reset() {
		this.stop = 0, this.lag = 0, this.trauma = 0, this.ox = 0, this.oy = 0;
	}
	setLevel(e) {
		this.level = e, e || (this.trauma = 0, this.ox = 0, this.oy = 0);
	}
	hitstop(e, t, n = dr(Ar, this)) {
		t - this.lastStop < n || this.stop > 0 || (this.lastStop = t, this.stop = Math.min(dr(kr, this), e));
	}
	shake(e) {
		this.level && (this.trauma = Math.min(1, this.trauma + e));
	}
	tick(e, t, n = !1) {
		let r = e > 0 ? e : 0;
		if (this.stop > 0) {
			let e = Math.min(r, this.stop);
			this.stop -= e, this.lag = Math.min(dr(jr, this), this.lag + e);
		} else this.lag > 0 && (this.lag = Math.max(0, this.lag - r * .5));
		if (n) this.trauma = 0, this.ox = 0, this.oy = 0;
		else if (this.trauma > 0 && this.level) {
			var _dr$this$level;
			this.trauma = Math.max(0, this.trauma - dr(Nr, this) * r / 1e3);
			let e = ((_dr$this$level = dr(Mr, this)[this.level]) !== null && _dr$this$level !== void 0 ? _dr$this$level : dr(Mr, this)[2]) * this.trauma * this.trauma, n = t / 1e3;
			this.ox = Math.round(e * (Math.sin(n * 71) * .6 + Math.sin(n * 113 + 1.3) * .4)), this.oy = Math.round(e * (Math.sin(n * 89 + 2.1) * .6 + Math.sin(n * 131 + .4) * .4));
		} else this.ox = 0, this.oy = 0;
		return this.stop > 0 ? 0 : r / 1e3;
	}
}, Fr = Math.PI * 2;
function Ir(e) {
	let t = e >>> 0 || 1;
	return () => {
		t = t + 0x6d2b79f5 >>> 0;
		let e = Math.imul(t ^ t >>> 15, 1 | t);
		return e = e + Math.imul(e ^ e >>> 7, 61 | e) ^ e, ((e ^ e >>> 14) >>> 0) / 4294967296;
	};
}
function Lr(e, t) {
	if (!(e > 0) || !(t > 0)) return 1;
	let n = Math.min(e, t * .45);
	return 1 - Math.exp(-Fr * n / t);
}
function Rr(e, t = .85) {
	let n = Math.abs(e);
	if (n <= t) return e;
	let r = Math.max(.05, 1 - t);
	return Math.sign(e) * (t + r * Math.tanh((n - t) / r));
}
function zr(e) {
	let t = 0;
	for (let n of e) {
		var _n$t, _n$a, _n$h, _n$d, _n$durMax, _n$a2, _n$h2, _n$d2, _n$a3, _n$d3;
		let e = (_n$t = n.t) !== null && _n$t !== void 0 ? _n$t : 0, r = n.kind === `noise` ? ((_n$a = n.a) !== null && _n$a !== void 0 ? _n$a : .006) + ((_n$h = n.h) !== null && _n$h !== void 0 ? _n$h : .01) + ((_n$d = n.d) !== null && _n$d !== void 0 ? _n$d : .08) : n.kind === `bubbles` ? n.span + ((_n$durMax = n.durMax) !== null && _n$durMax !== void 0 ? _n$durMax : .024) + .01 : n.kind === `voice` ? ((_n$a2 = n.a) !== null && _n$a2 !== void 0 ? _n$a2 : .03) + ((_n$h2 = n.h) !== null && _n$h2 !== void 0 ? _n$h2 : .1) + ((_n$d2 = n.d) !== null && _n$d2 !== void 0 ? _n$d2 : .15) : ((_n$a3 = n.a) !== null && _n$a3 !== void 0 ? _n$a3 : .002) + ((_n$d3 = n.d) !== null && _n$d3 !== void 0 ? _n$d3 : .05);
		e + r > t && (t = e + r);
	}
	return t;
}
function Br(e, t, n) {
	var _n$a4, _n$h3, _n$d4, _n$t2, _n$vol, _n$color2, _n$curve, _n$seed, _n$q;
	let r = Math.max(5e-4, (_n$a4 = n.a) !== null && _n$a4 !== void 0 ? _n$a4 : .006), i = Math.max(0, (_n$h3 = n.h) !== null && _n$h3 !== void 0 ? _n$h3 : .01), a = Math.max(.002, (_n$d4 = n.d) !== null && _n$d4 !== void 0 ? _n$d4 : .08), o = r + i + a, s = Math.max(0, Math.round(((_n$t2 = n.t) !== null && _n$t2 !== void 0 ? _n$t2 : 0) * t)), c = Math.min(Math.ceil(o * t), e.length - s);
	if (c <= 0) return;
	let l = Math.max(1, r * t), u = i * t, d = Math.max(1, a * t), f = (_n$vol = n.vol) !== null && _n$vol !== void 0 ? _n$vol : .5, p = (_n$color2 = n.color) !== null && _n$color2 !== void 0 ? _n$color2 : `pink`, m = (_n$curve = n.curve) !== null && _n$curve !== void 0 ? _n$curve : `exp`, h = Ir((_n$seed = n.seed) !== null && _n$seed !== void 0 ? _n$seed : 0x9e3779b9), g = 0, _ = 0, v = 0, y = 0, b = typeof n.bp == `number` && Number.isFinite(n.bp) && n.bp > 0, x = Math.max(20, t * .32), S = b ? Math.max(20, Math.min(n.bp, x)) : 0, C = b ? Math.max(20, Math.min(typeof n.bp1 == `number` && Number.isFinite(n.bp1) ? n.bp1 : S, x)) : 0, w = 1 / Math.max(.35, Math.min(8, (_n$q = n.q) !== null && _n$q !== void 0 ? _n$q : .85)), T = 0, E = 0, D = 0, O = typeof n.lp == `number` && Number.isFinite(n.lp) && n.lp > 0, k = Math.max(20, t * .45), A = O ? Math.max(20, Math.min(n.lp, k)) : 0, j = O ? Math.max(20, Math.min(typeof n.lp1 == `number` && Number.isFinite(n.lp1) ? n.lp1 : A, k)) : 0, M = 0, N = 0, P = typeof n.hp == `number` && n.hp > 0 ? Math.exp(-Fr * Math.min(n.hp, t * .4) / t) : 0, F = 0, I = 0;
	for (let n = 0; n < c; n++) {
		let r = n / c, i = h() * 2 - 1, a;
		if (p === `pink` ? (g = .99765 * g + i * .099046, _ = .963 * _ + i * .2965164, v = .57 * v + i * 1.0526913, a = (g + _ + v + i * .1848) * .22) : p === `brown` ? (y = .985 * y + i * .095, a = y * 1.9) : a = i, b) {
			if (!(n & 15)) {
				let e = S * (C / S) ** +r;
				D = Math.min(.92, 2 * Math.sin(Math.PI * e / t));
			}
			T += D * E;
			let e = a - T - w * E;
			E += D * e, a = E;
		}
		if (O && (n & 15 || (N = Lr(A * (j / A) ** +r, t)), M += (a - M) * N, a = M), P) {
			let e = P * (I + a - F);
			F = a, I = e, a = e;
		}
		let o;
		if (n < l) {
			let e = n / l;
			o = m === `cosine` ? .5 - .5 * Math.cos(Math.PI * e) : e;
		} else if (n < l + u) o = 1;
		else {
			let e = Math.min(1, (n - l - u) / d);
			if (m === `cosine`) {
				let t = .5 + .5 * Math.cos(Math.PI * e);
				o = t * t;
			} else {
				let t = 1 - e;
				o = t * t * t;
			}
		}
		e[s + n] += a * o * f;
	}
}
function Vr(e, t, n) {
	var _n$a5, _n$d5, _n$t3, _n$f, _n$slide, _n$vol2, _n$harm;
	let r = Math.max(5e-4, (_n$a5 = n.a) !== null && _n$a5 !== void 0 ? _n$a5 : .002), i = Math.max(.004, (_n$d5 = n.d) !== null && _n$d5 !== void 0 ? _n$d5 : .05), a = r + i, o = Math.max(0, Math.round(((_n$t3 = n.t) !== null && _n$t3 !== void 0 ? _n$t3 : 0) * t)), s = Math.min(Math.ceil(a * t), e.length - o);
	if (s <= 0) return;
	let c = Math.max(1, r * t), l = Math.max(1, i * t), u = Math.max(20, n.f), d = Math.max(20, (_n$f = n.f1) !== null && _n$f !== void 0 ? _n$f : u), f = Math.max(1, ((_n$slide = n.slide) !== null && _n$slide !== void 0 ? _n$slide : a) * t), p = u === d ? 1 : (d / u) ** (1 / f), m = (_n$vol2 = n.vol) !== null && _n$vol2 !== void 0 ? _n$vol2 : .4, h = Math.max(0, Math.min(.5, (_n$harm = n.harm2) !== null && _n$harm !== void 0 ? _n$harm : 0)), g = u, _ = 0;
	for (let n = 0; n < s; n++) {
		n < f && (g *= p), _ += Fr * g / t;
		let r = Math.sin(_);
		h > 0 && (r += h * Math.sin(_ * 2));
		let i;
		if (n < c) i = .5 - .5 * Math.cos(n / c * Math.PI);
		else {
			let e = (n - c) / l;
			i = Math.exp(-4.6 * e) * (1 - e);
		}
		e[o + n] += r * i * m;
	}
}
function Hr(e, t, n) {
	var _n$t4, _n$rise, _n$durMin, _n$durMax2, _n$vol3, _n$seed2;
	let r = Math.max(1, Math.min(48, Math.floor(n.count))), i = (_n$t4 = n.t) !== null && _n$t4 !== void 0 ? _n$t4 : 0, a = Math.max(.01, n.span), o = Math.max(120, n.fMin), s = Math.max(o, n.fMax), c = Math.max(1, Math.min(1.6, (_n$rise = n.rise) !== null && _n$rise !== void 0 ? _n$rise : 1.24)), l = Math.max(.004, (_n$durMin = n.durMin) !== null && _n$durMin !== void 0 ? _n$durMin : .008), u = Math.max(l, (_n$durMax2 = n.durMax) !== null && _n$durMax2 !== void 0 ? _n$durMax2 : .022), d = (_n$vol3 = n.vol) !== null && _n$vol3 !== void 0 ? _n$vol3 : .22, f = Ir((_n$seed2 = n.seed) !== null && _n$seed2 !== void 0 ? _n$seed2 : 726343225);
	for (let n = 0; n < r; n++) {
		let p = (n + .15 + f() * .7) / r, m = i + p * a, h = Math.sin(Math.PI * Math.min(1, Math.max(.05, p))), g = o * (s / o) ** +f(), _ = g * (1 + (c - 1) * (.65 + f() * .7)), v = l + f() * (u - l);
		Vr(e, t, {
			kind: `modal`,
			t: m,
			f: g,
			f1: _,
			slide: v,
			a: .0018,
			d: v,
			vol: d * (.45 + .55 * f()) * (.45 + .55 * h)
		});
	}
}
var Ur = [
	640,
	1150,
	2400
];
function Wr(e, t, n) {
	var _n$a6, _n$h4, _n$d6, _n$t5, _n$f2, _n$breath, _n$rough, _n$vol4, _n$seed3, _n$formants, _n$close, _n$q2;
	let r = Math.max(5e-4, (_n$a6 = n.a) !== null && _n$a6 !== void 0 ? _n$a6 : .03), i = Math.max(0, (_n$h4 = n.h) !== null && _n$h4 !== void 0 ? _n$h4 : .1), a = Math.max(.002, (_n$d6 = n.d) !== null && _n$d6 !== void 0 ? _n$d6 : .15), o = Math.max(0, Math.round(((_n$t5 = n.t) !== null && _n$t5 !== void 0 ? _n$t5 : 0) * t)), s = Math.min(Math.ceil((r + i + a) * t), e.length - o);
	if (s <= 0) return;
	let c = Math.max(1, r * t), l = i * t, u = Math.max(1, a * t), d = t * .4, f = Math.max(20, Math.min(n.f, d)), p = (Math.max(20, Math.min((_n$f2 = n.f1) !== null && _n$f2 !== void 0 ? _n$f2 : n.f, d)) / f) ** (1 / s), m = Math.max(0, Math.min(1, (_n$breath = n.breath) !== null && _n$breath !== void 0 ? _n$breath : .12)), h = Math.max(0, Math.min(1, (_n$rough = n.rough) !== null && _n$rough !== void 0 ? _n$rough : .1)), g = (_n$vol4 = n.vol) !== null && _n$vol4 !== void 0 ? _n$vol4 : .5, _ = Ir((_n$seed3 = n.seed) !== null && _n$seed3 !== void 0 ? _n$seed3 : 528734635), v = ((_n$formants = n.formants) !== null && _n$formants !== void 0 ? _n$formants : Ur).filter((e) => e > 0), y = Math.max(.25, Math.min(4, (_n$close = n.close) !== null && _n$close !== void 0 ? _n$close : .9)), b = Math.max(1, Math.min(20, (_n$q2 = n.q) !== null && _n$q2 !== void 0 ? _n$q2 : 6)), x = v.length, S = new Float64Array(x), C = new Float64Array(x), w = new Float64Array(x), T = new Float64Array(x), E = new Float64Array(x), D = 0, O = 0, k = 0, A = 1 + h * (_() - .5);
	for (let n = 0; n < s; n++) {
		if (!(n & 31)) {
			let e = y ** +(n / s);
			for (let n = 0; n < x; n++) {
				let r = Fr * Math.max(20, Math.min(v[n] * e, d)) / t, i = Math.sin(r) / (2 * b);
				S[n] = i / (1 + i), C[n] = -2 * Math.cos(r) / (1 + i), w[n] = (1 - i) / (1 + i);
			}
		}
		f *= p, k += f * A / t, k >= 1 && (k -= Math.floor(k), A = 1 + h * (_() - .5));
		let r = (2 * k - 1) * (1 - m) + (_() * 2 - 1) * m, i = 0;
		for (let e = 0; e < x; e++) {
			let t = S[e] * (r - O) - C[e] * T[e] - w[e] * E[e];
			E[e] = T[e], T[e] = t, i += t / (1 + e * .6);
		}
		O = D, D = r;
		let a;
		if (n < c) a = .5 - .5 * Math.cos(n / c * Math.PI);
		else if (n < c + l) a = 1;
		else {
			let e = Math.max(0, 1 - (n - c - l) / u);
			a = e * e;
		}
		e[o + n] += i * 2 * a * g;
	}
}
function Gr(e, t = 44100, n = {}) {
	var _n$peak, _n$clip2;
	let r = zr(e), i = Math.max(1, Math.ceil((r + .015) * t)), a = new Float32Array(i);
	for (let n of e) n.kind === `noise` ? Br(a, t, n) : n.kind === `bubbles` ? Hr(a, t, n) : n.kind === `voice` ? Wr(a, t, n) : Vr(a, t, n);
	let o = 0, s = 0, c = 0;
	for (let e = 0; e < a.length; e++) {
		let t = a[e], n = t - o + .995 * s;
		o = t, s = n, a[e] = n;
		let r = Math.abs(n);
		r > c && (c = r);
	}
	let l = (_n$peak = n.peak) !== null && _n$peak !== void 0 ? _n$peak : .82, u = (_n$clip2 = n.clip) !== null && _n$clip2 !== void 0 ? _n$clip2 : .85, d = l > 0 && c > 1e-5 ? Math.min(2.2, l / c) : 1;
	for (let e = 0; e < a.length; e++) a[e] = Rr(a[e] * d, u);
	return a;
}
function Kr(e = 0) {
	let t = (e % 3 + 3) % 3, n = [
		1,
		.94,
		1.06
	][t], r = 1103 + t * 131;
	return [
		{
			kind: `modal`,
			t: 0,
			f: 250 * n,
			f1: 115 * n,
			slide: .052,
			a: .004,
			d: .068,
			vol: .24
		},
		{
			kind: `modal`,
			t: .032,
			f: 330 * n,
			f1: 455 * n,
			slide: .026,
			a: .003,
			d: .032,
			vol: .16
		},
		{
			kind: `noise`,
			color: `pink`,
			t: .01,
			a: .014,
			h: .024,
			d: .23,
			curve: `exp`,
			vol: .42,
			bp: 1280 * n,
			bp1: 460 * n,
			q: .85,
			lp: 2300 * n,
			lp1: 760 * n,
			hp: 260,
			seed: r + 29
		},
		{
			kind: `bubbles`,
			t: .035,
			span: .24,
			count: 11,
			fMin: 460 * n,
			fMax: 1380 * n,
			rise: 1.28,
			durMin: .007,
			durMax: .021,
			vol: .15,
			seed: r + 53
		}
	];
}
var qr = (e) => 440 * 2 ** ((e - 69) / 12), Jr = {
	c: 0,
	d: 2,
	e: 4,
	f: 5,
	g: 7,
	a: 9,
	b: 11
};
function Yr(e) {
	let t = /^([a-g])([#b]?)(-?\d)$/.exec(e);
	if (!t) throw Error(`note ` + e);
	return Jr[t[1]] + (t[2] === `#` ? 1 : t[2] === `b` ? -1 : 0) + (+t[3] + 1) * 12;
}
var Xr = (e) => qr(Yr(e));
function Zr(e) {
	let t = e >>> 0 || 1;
	return () => (t ^= t << 13, t ^= t >>> 17, t ^= t << 5, (t >>> 0) / 4294967296 * 2 - 1);
}
function Qr(e, t, n) {
	var _n$a7, _n$h5, _n$d7, _n$t6, _n$f3, _n$slide2, _n$vol5, _sq$tri$saw$sin$noise, _n$w, _n$duty, _n$duty2, _n$punch, _n$lp, _n$lp2, _g$, _n$seed4;
	let r = (_n$a7 = n.a) !== null && _n$a7 !== void 0 ? _n$a7 : .003, i = (_n$h5 = n.h) !== null && _n$h5 !== void 0 ? _n$h5 : .05, a = (_n$d7 = n.d) !== null && _n$d7 !== void 0 ? _n$d7 : .1, o = r + i + a, s = Math.round(((_n$t6 = n.t) !== null && _n$t6 !== void 0 ? _n$t6 : 0) * t), c = Math.min(Math.ceil(o * t), e.length - s), l = n.f, u = (_n$f3 = n.f1) !== null && _n$f3 !== void 0 ? _n$f3 : n.f, d = ((_n$slide2 = n.slide) !== null && _n$slide2 !== void 0 ? _n$slide2 : o) * t, f = (_n$vol5 = n.vol) !== null && _n$vol5 !== void 0 ? _n$vol5 : .5, p = (_sq$tri$saw$sin$noise = {
		sq: 0,
		tri: 1,
		saw: 2,
		sin: 3,
		noise: 4
	}[(_n$w = n.w) !== null && _n$w !== void 0 ? _n$w : `sq`]) !== null && _sq$tri$saw$sin$noise !== void 0 ? _sq$tri$saw$sin$noise : 4, m = (_n$duty = n.duty) !== null && _n$duty !== void 0 ? _n$duty : .5, h = (((_n$duty2 = n.duty1) !== null && _n$duty2 !== void 0 ? _n$duty2 : m) - m) / (o * t), g = n.vib, _ = n.arp, v = (_n$punch = n.punch) !== null && _n$punch !== void 0 ? _n$punch : 0, y = (_n$lp = n.lp) !== null && _n$lp !== void 0 ? _n$lp : 0, b = (((_n$lp2 = n.lp1) !== null && _n$lp2 !== void 0 ? _n$lp2 : y) - y) / (o * t), x = n.hp ? Math.exp(-2 * Math.PI * n.hp / t) : 0, S = n.bits ? 2 ** (n.bits - 1) : 0, C = l === u ? 1 : (u / l) ** (1 / d), w = r * t, T = i * t, E = a * t, D = g ? Fr * g[1] / t : 0, O = g ? g[0] / 12 : 0, k = g ? ((_g$ = g[2]) !== null && _g$ !== void 0 ? _g$ : 0) * t : 0, A = Zr((_n$seed4 = n.seed) !== null && _n$seed4 !== void 0 ? _n$seed4 : 7), j = 0, M = A(), N = 0, P = 0, F = 0, I = 0, L = l, R = 1, z = 0;
	for (let n = 0; n < c; n++) {
		n < d && (L *= C), _ && z < _.length && n >= _[z][0] * t && (R = _[z++][1]);
		let r = L * R;
		g && n > k && (r *= 1 + O * .693 * Math.sin(D * n)), j += r / t;
		let i;
		j >= 1 && (j -= Math.floor(j), p === 4 && (M = A())), p === 0 ? i = j < m + h * n ? 1 : -1 : p === 1 ? i = Math.round((j < .5 ? 4 * j - 1 : 3 - 4 * j) * 7.5) / 7.5 : p === 2 ? i = 2 * j - 1 : p === 3 ? i = Math.sin(Fr * j) : (r > t / 2 && (M = A()), i = M);
		let a;
		if (n < w) a = n / w;
		else if (n < w + T) a = 1 + v * (1 - (n - w) / T);
		else {
			let e = 1 - (n - w - T) / E;
			a = e * e;
		}
		if (i *= a * f, y && (n & 31 || (P = 1 - Math.exp(-Fr * (y + b * n) / t)), N += (i - N) * P, i = N), x) {
			let e = x * (I + i - F);
			F = i, I = e, i = e;
		}
		S && (i = Math.round(i * S) / S), e[s + n] += i;
	}
}
var $r = (e) => Math.max(...e.map((e) => {
	var _e$t, _e$a, _e$h, _e$d;
	return ((_e$t = e.t) !== null && _e$t !== void 0 ? _e$t : 0) + ((_e$a = e.a) !== null && _e$a !== void 0 ? _e$a : .003) + ((_e$h = e.h) !== null && _e$h !== void 0 ? _e$h : .05) + ((_e$d = e.d) !== null && _e$d !== void 0 ? _e$d : .1);
})), ei = (e, t, n, r = 0) => {
	var _n$h6;
	let i = r, a = [];
	for (let [r, o] of e) r && a.push({
		...n,
		t: i,
		f: Xr(r),
		h: (_n$h6 = n.h) !== null && _n$h6 !== void 0 ? _n$h6 : t * o * .6
	}), i += t * o;
	return a;
};
function ti(e, t = 44100) {
	let n = new Float32Array(Math.ceil(($r(e) + .01) * t));
	for (let r of e) Qr(n, t, r);
	for (let e = 0; e < n.length; e++) n[e] = Math.tanh(n[e]);
	return n;
}
var ni = null;
function ri() {
	if (typeof window > `u`) return null;
	let e = window.AudioContext || window.webkitAudioContext;
	return e ? (ni || (ni = new e()), ni.state === `suspended` && ni.resume().catch(() => {}), ni) : null;
}
function ii(e, t = 0, n = .45) {
	let r = ri();
	if (!r) return;
	let i = r.createBuffer(1, e.length, 44100);
	i.getChannelData(0).set(e);
	let a = r.createBufferSource();
	a.buffer = i;
	let o = r.createGain();
	if (o.gain.value = n, typeof r.createStereoPanner == `function`) {
		let e = r.createStereoPanner();
		e.pan.value = Math.max(-1, Math.min(1, t)), a.connect(e), e.connect(o);
	} else a.connect(o);
	o.connect(r.destination), a.start();
}
function ai() {
	return {
		splash: Gr(Kr(1), 44100),
		chime: ti(ei([
			[`e5`, 1],
			[`g5`, 1],
			[`b5`, 1.4]
		], .055, {
			w: `tri`,
			a: .004,
			h: .015,
			d: .12,
			vol: .28
		}), 44100),
		coin: ti(ei([[`b5`, .8], [`e6`, 1.5]], .05, {
			w: `square`,
			a: .002,
			h: .02,
			d: .09,
			vol: .22
		}), 44100)
	};
}
var oi = {
	"#": `#231712`,
	B: `#8f5334`,
	L: `#b56f48`,
	D: `#6b3b22`,
	C: `#f9edd6`,
	P: `#f48c94`,
	W: `#ffffff`,
	G: `#fbbf24`,
	Y: `#fef08a`
}, si = [
	`....###..###....`,
	`...#BBB##BBB#...`,
	`..#BLLLLLLLLB#..`,
	`..#BLBBBBBBBLB#.`,
	`.#BLB#WBB#WBBL#.`,
	`.#BLB##BB##BBL#.`,
	`.#BCCCCCCCCCCB#.`,
	`.#BCPCC##CCPCB#.`,
	`..#BCCCCCCCCB#..`,
	`..#DBCCCCCCBD#..`,
	`.#DDBCCYYCCBDD#.`,
	`.#D#BCCGGCCB#D#.`,
	`..#.#CCCCCC#.#..`,
	`....#BBBBBB#....`,
	`...#DBBBBBBD#...`,
	`...#DD####DD#...`,
	`....##....##....`
], ci = [
	`....###..###....`,
	`...#BBB##BBB#...`,
	`..#BLLLLLLLLB#..`,
	`..#BLBBBBBBBLB#.`,
	`.#BLB#WBB#WBBL#.`,
	`.#BLB##BB##BBL#.`,
	`.#BCCCCCCCCCCB#.`,
	`.#BCPCC##CCPCB#.`,
	`..#BCCCCCCCCB#..`,
	`.#DDBCCCCCCBDD#.`,
	`#D#BCCYYYYCCB#D#`,
	`.#.#BCCGGCCB#.#.`,
	`....#CCCCCC#....`,
	`...#DBBBBBBD#...`,
	`..#DDBBBBBBDD#..`,
	`...##.####.##...`,
	`................`
], li = [
	`.....######.....`,
	`...##YYYYYY##...`,
	`..#YYGGGGGGYY#..`,
	`.#YGG#YYYY#GGY#.`,
	`.#YG#YGGGGY#GY#.`,
	`.#YGYG#YY#GYGY#.`,
	`..#YGGGGGGGGY#..`,
	`...##GGGGGG##...`,
	`....#GGGGGG#....`,
	`.....######.....`
], ui = [
	`......####......`,
	`.....#YYYY#.....`,
	`....#YYGGYY#....`,
	`.####YGGGGY####.`,
	`#YYYYGGGGGGYYYY#`,
	`.#YYGGGGGGGGYY#.`,
	`..#YYGGGGGGYY#..`,
	`..#YGG####GGY#..`,
	`.#YYG#....#GYY#.`,
	`.###........###.`
];
function di(e, t, n, r, i, a = oi) {
	for (let o = 0; o < t.length; o++) {
		let s = t[o];
		for (let t = 0; t < s.length; t++) {
			let c = a[s[t]];
			c && (e.fillStyle = c, e.fillRect(n + t * i, r + o * i, i, i));
		}
	}
}
function fi(e = document) {
	let t = e.createElement(`canvas`);
	t.width = 256, t.height = 64;
	let n = t.getContext(`2d`);
	return n.imageSmoothingEnabled = !1, di(n, si, 8, 6, 3), di(n, ci, 72, 7, 3), di(n, li, 136, 17, 3), di(n, ui, 200, 17, 3), {
		canvas: t,
		frameSize: 64
	};
}
function pi() {
	document.querySelectorAll(`[data-copy-text]`).forEach((e) => {
		e.addEventListener(`click`, async () => {
			var _e$dataset$copyText, _n$textContent;
			let t = (_e$dataset$copyText = e.dataset.copyText) !== null && _e$dataset$copyText !== void 0 ? _e$dataset$copyText : ``;
			if (!t) return;
			try {
				var _navigator$clipboard;
				await ((_navigator$clipboard = navigator.clipboard) === null || _navigator$clipboard === void 0 ? void 0 : _navigator$clipboard.writeText(t));
			} catch {}
			let n = e.querySelector(`[data-copy-label]`), r = (_n$textContent = n === null || n === void 0 ? void 0 : n.textContent) !== null && _n$textContent !== void 0 ? _n$textContent : ``;
			e.classList.add(`is-copied`), n && (n.textContent = `Copied!`), window.setTimeout(() => {
				e.classList.remove(`is-copied`), n && (n.textContent = r);
			}, 1400);
		});
	});
}
var mi = rr(`KpStagePos`, {
	x: `f32`,
	y: `f32`,
	depth: `f32`
}), hi = rr(`KpStageVel`, {
	vx: `f32`,
	vy: `f32`
}), gi = rr(`KpStageKnock`, {
	kx: `f32`,
	ky: `f32`
}), _i = rr(`KpHeroSwarmPos`, {
	x: `f32`,
	y: `f32`,
	depth: `f32`
}), vi = rr(`KpHeroSwarmVel`, {
	vx: `f32`,
	vy: `f32`
}), yi = 10;
function bi() {
	pi(), Si(), xi();
	let e = Ti(), t = Ei();
	window.__holtKaplayHome = {
		heroStage: e,
		playground: t
	};
}
function xi() {
	if (typeof window > `u`) return;
	let e = () => {
		ri(), window.removeEventListener(`pointerdown`, e, !0), window.removeEventListener(`keydown`, e, !0);
	};
	window.addEventListener(`pointerdown`, e, {
		capture: !0,
		passive: !0
	}), window.addEventListener(`keydown`, e, {
		capture: !0,
		passive: !0
	});
}
function Si() {
	let e = document.getElementById(`kp-mobile-menu-btn`), t = document.getElementById(`kp-sidebar`), n = document.getElementById(`kp-drawer-backdrop`);
	if (!e || !t || !n) return;
	let r = (r) => {
		t.classList.toggle(`is-open`, r), n.hidden = !r, e.setAttribute(`aria-expanded`, r ? `true` : `false`);
	};
	e.addEventListener(`click`, () => {
		r(!t.classList.contains(`is-open`));
	}), n.addEventListener(`click`, () => r(!1)), t.querySelectorAll(`a`).forEach((e) => {
		e.addEventListener(`click`, () => r(!1));
	}), window.addEventListener(`keydown`, (e) => {
		e.key === `Escape` && r(!1);
	});
}
function Ci(e) {
	let t = e.createElement(`canvas`);
	t.width = 520, t.height = 300;
	let n = t.getContext(`2d`);
	n.lineJoin = `round`, n.lineCap = `round`;
	let r = (e, t, r = `#ffffff`, i = `#171921`) => {
		n.save(), e(), n.strokeStyle = r, n.lineWidth = 14, n.stroke(), n.strokeStyle = i, n.lineWidth = 7, n.stroke(), n.fillStyle = t, n.fill(), n.restore();
	};
	r(() => {
		n.beginPath(), n.moveTo(205, 76), n.lineTo(216, 40), n.lineTo(238, 62), n.lineTo(260, 32), n.lineTo(282, 62), n.lineTo(304, 42), n.lineTo(314, 78), n.closePath();
	}, `#fb7185`);
	for (let e of [196, 324]) r(() => {
		n.beginPath(), n.arc(e, 92, 20, 0, Math.PI * 2);
	}, `#8b4f2f`), n.fillStyle = `#fde68a`, n.beginPath(), n.arc(e, 92, 9, 0, Math.PI * 2), n.fill();
	r(() => {
		n.beginPath(), n.ellipse(260, 114, 70, 56, 0, 0, Math.PI * 2);
	}, `#a8643b`), n.strokeStyle = `#c87f52`, n.lineWidth = 9, n.beginPath(), n.arc(260, 112, 48, Math.PI * 1.18, Math.PI * 1.82), n.stroke(), n.fillStyle = `#fef3c7`, n.strokeStyle = `#171921`, n.lineWidth = 4.5, n.beginPath(), n.ellipse(260, 128, 46, 29, 0, 0, Math.PI * 2), n.fill(), n.stroke(), n.fillStyle = `rgba(251, 113, 133, 0.72)`, n.beginPath(), n.arc(220, 128, 8, 0, Math.PI * 2), n.arc(300, 128, 8, 0, Math.PI * 2), n.fill();
	for (let e of [235, 285]) n.fillStyle = `#ffffff`, n.strokeStyle = `#171921`, n.lineWidth = 4, n.beginPath(), n.arc(e, 108, 10.5, 0, Math.PI * 2), n.fill(), n.stroke();
	n.fillStyle = `#171921`, n.beginPath(), n.ellipse(260, 121, 8.5, 6, 0, 0, Math.PI * 2), n.fill(), n.strokeStyle = `#171921`, n.lineWidth = 4, n.beginPath(), n.moveTo(260, 126), n.lineTo(260, 134), n.moveTo(248, 132), n.quadraticCurveTo(260, 141, 272, 132), n.stroke(), n.fillStyle = `#ffffff`, n.beginPath(), n.roundRect(72, 142, 376, 116, 38), n.fill(), n.fillStyle = `#171921`, n.beginPath(), n.roundRect(80, 150, 360, 100, 31), n.fill();
	let i = n.createLinearGradient(0, 158, 0, 238);
	i.addColorStop(0, `#d9f968`), i.addColorStop(.5, `#a6e236`), i.addColorStop(.52, `#84cc16`), i.addColorStop(1, `#bef264`), n.font = `900 84px "Rubik Bubbles", "Fredoka", sans-serif`, n.textAlign = `center`, n.textBaseline = `middle`, n.lineWidth = 11, n.strokeStyle = `#0f1117`, n.strokeText(`HOLT`, 260, 203), n.fillStyle = i, n.fillText(`HOLT`, 260, 203);
	for (let e of [178, 342]) n.fillStyle = `#8b4f2f`, n.strokeStyle = `#171921`, n.lineWidth = 5, n.beginPath(), n.ellipse(e, 152, 16, 11, 0, 0, Math.PI * 2), n.fill(), n.stroke();
	return t;
}
function wi(e) {
	let t = e.createElement(`canvas`);
	t.width = 768, t.height = 96;
	let n = t.getContext(`2d`);
	n.lineJoin = `round`, n.lineCap = `round`;
	let r = (e, t) => {
		n.save(), e(), n.strokeStyle = `#ffffff`, n.lineWidth = 11, n.stroke(), n.strokeStyle = `#171921`, n.lineWidth = 5.5, n.stroke(), n.fillStyle = t, n.fill(), n.restore();
	};
	return r(() => {
		n.beginPath(), n.arc(28, 34, 9, 0, Math.PI * 2), n.arc(68, 34, 9, 0, Math.PI * 2);
	}, `#8b4f2f`), r(() => {
		n.beginPath(), n.ellipse(48, 50, 27, 24, 0, 0, Math.PI * 2);
	}, `#a8643b`), n.fillStyle = `#fef3c7`, n.beginPath(), n.ellipse(48, 57, 17, 11, 0, 0, Math.PI * 2), n.fill(), n.fillStyle = `#171921`, n.beginPath(), n.arc(39, 47, 3.5, 0, Math.PI * 2), n.arc(57, 47, 3.5, 0, Math.PI * 2), n.ellipse(48, 54, 4, 2.8, 0, 0, Math.PI * 2), n.fill(), r(() => {
		n.beginPath(), n.ellipse(144, 48, 24, 27, 0, 0, Math.PI * 2);
	}, `#fde047`), n.strokeStyle = `#ca8a04`, n.lineWidth = 4, n.beginPath(), n.ellipse(144, 48, 15, 18, 0, 0, Math.PI * 2), n.moveTo(144, 38), n.lineTo(144, 58), n.stroke(), r(() => {
		n.beginPath(), n.roundRect(213, 21, 54, 54, 12);
	}, `#fb923c`), n.fillStyle = `#171921`, n.font = `900 32px "Fredoka", sans-serif`, n.textAlign = `center`, n.textBaseline = `middle`, n.fillText(`?`, 240, 50), r(() => {
		n.beginPath();
		for (let e = 0; e < 10; e++) {
			let t = e % 2 == 0 ? 29 : 14, r = e * Math.PI / 5 - Math.PI / 2, i = 336 + Math.cos(r) * t, a = 49 + Math.sin(r) * t;
			e === 0 ? n.moveTo(i, a) : n.lineTo(i, a);
		}
		n.closePath();
	}, `#fef08a`), n.fillStyle = `#171921`, n.beginPath(), n.arc(331, 49, 2.8, 0, Math.PI * 2), n.arc(341, 49, 2.8, 0, Math.PI * 2), n.fill(), r(() => {
		n.beginPath(), n.moveTo(432, 73), n.bezierCurveTo(400, 54, 402, 26, 419, 26), n.bezierCurveTo(428, 26, 432, 34, 432, 37), n.bezierCurveTo(432, 34, 436, 26, 445, 26), n.bezierCurveTo(462, 26, 464, 54, 432, 73), n.closePath();
	}, `#fb7185`), n.strokeStyle = `#ffe4e6`, n.lineWidth = 4, n.beginPath(), n.arc(420, 38, 6, Math.PI * 1.1, Math.PI * 1.65), n.stroke(), r(() => {
		n.beginPath(), n.moveTo(506, 70), n.lineTo(506, 44), n.arc(528, 44, 22, Math.PI, 0, !1), n.lineTo(550, 70), n.lineTo(542, 63), n.lineTo(535, 70), n.lineTo(528, 63), n.lineTo(521, 70), n.lineTo(514, 63), n.closePath();
	}, `#f5f3ff`), n.fillStyle = `#171921`, n.beginPath(), n.arc(521, 45, 3.5, 0, Math.PI * 2), n.arc(535, 45, 3.5, 0, Math.PI * 2), n.fill(), r(() => {
		n.beginPath(), n.roundRect(594, 28, 60, 40, 18);
	}, `#c084fc`), n.strokeStyle = `#171921`, n.lineWidth = 4.5, n.beginPath(), n.moveTo(609, 48), n.lineTo(619, 48), n.moveTo(614, 43), n.lineTo(614, 53), n.stroke(), n.fillStyle = `#fde047`, n.beginPath(), n.arc(636, 45, 3.8, 0, Math.PI * 2), n.fill(), n.fillStyle = `#4ade80`, n.beginPath(), n.arc(642, 51, 3.8, 0, Math.PI * 2), n.fill(), r(() => {
		n.beginPath(), n.moveTo(720, 21), n.lineTo(744, 44), n.lineTo(720, 75), n.lineTo(696, 44), n.closePath();
	}, `#38bdf8`), n.fillStyle = `rgba(255, 255, 255, 0.45)`, n.beginPath(), n.moveTo(720, 26), n.lineTo(730, 44), n.lineTo(710, 44), n.closePath(), n.fill(), {
		canvas: t,
		frameSize: 96
	};
}
function Ti() {
	let e = document.getElementById(`kp-green-stage-host`);
	if (!e) return null;
	let t = document.getElementById(`kp-hero-stat`), n = document.getElementById(`kp-hero-combo`), r = Array.from(document.querySelectorAll(`[data-hero-mode]`)), i = document.getElementById(`kp-hero-sfx`), a = `magnet`, o = !0, { splash: c, coin: l, chime: u } = ai();
	class d extends Pn {
		constructor(..._args) {
			super(..._args);
			this.dpr = 1;
			this.vw = 720;
			this.vh = 620;
			this.texReady = !1;
			this.root = null;
			this.bgGfx = void 0;
			this.swarmBlitter = void 0;
			this.swarmBobs = [];
			this.toyLayer = void 0;
			this.mascotGroup = void 0;
			this.mascotImg = void 0;
			this.eyeGfx = void 0;
			this.overlayGfx = void 0;
			this.particleGfx = void 0;
			this.toys = [];
			this.ripples = [];
			this.mascotScale = 1;
			this.pointerX = 360;
			this.pointerY = 310;
			this.prevPointerX = 360;
			this.prevPointerY = 310;
			this.pointerTrailTick = 0;
			this.pressedToy = null;
			this.pressDownX = 0;
			this.pressDownY = 0;
			this.isDraggingToy = !1;
			this.draggedToy = null;
			this.dragStartX = 0;
			this.dragStartY = 0;
			this.activePointerId = null;
			this.swarmWorld = new ar(64);
			this.sPos = this.swarmWorld.store(_i);
			this.sVel = this.swarmWorld.store(vi);
			this.sSort = new Int32Array(64);
			this.sSpatial = null;
			this.sFlow = null;
			this.sCols = 20;
			this.sRows = 16;
			this.sBlocked = new Set();
			this.sMascotBlocked = new Set();
			this.sPath = [];
			this.sSpawn = {
				x: 162,
				y: 520
			};
			this.sGoal = {
				x: 560,
				y: 180
			};
			this.sPointerDown = !1;
			this.sDraggingWall = !1;
			this.sPaintAdd = !0;
			this.sDownX = 0;
			this.sDownY = 0;
			this.sSep = {
				x: 0,
				y: 0
			};
			this.sWp = [0, 0];
			this.sTmp = {
				x: 0,
				y: 0
			};
			this.particles = new Dr({ capacity: 360 });
			this.juice = new Pr();
			this.statAccum = 0;
		}
		create() {
			if (!this.texReady) {
				var _document$fonts, _this$textures$addSpr;
				let e = Ci(document), t = this.textures.addCanvas(`kp-hero-mascot`, e);
				((_document$fonts = document.fonts) === null || _document$fonts === void 0 ? void 0 : _document$fonts.ready) && document.fonts.ready.then(() => {
					var _t$source, _t$source$update;
					let n = Ci(document), r = e.getContext(`2d`);
					r && (r.clearRect(0, 0, e.width, e.height), r.drawImage(n, 0, 0), t && typeof t.refresh == `function` ? t.refresh() : t === null || t === void 0 || (_t$source = t.source) === null || _t$source === void 0 || (_t$source = _t$source[0]) === null || _t$source === void 0 || (_t$source$update = _t$source.update) === null || _t$source$update === void 0 ? void 0 : _t$source$update.call(_t$source));
				});
				let { canvas: n, frameSize: r } = wi(document);
				this.textures.addSpriteSheet(`kp-hero-toys`, n, {
					frameWidth: r,
					frameHeight: r
				});
				let { canvas: i, frameSize: a } = fi(document), o = document.createElement(`canvas`);
				o.width = 108, o.height = 36;
				let c = o.getContext(`2d`);
				c.imageSmoothingEnabled = !1, c.drawImage(i, 0, 0, a * 3, a, 0, 0, 108, 36), (_this$textures$addSpr = this.textures.addSpriteSheet(`kp-hero-swarm`, o, {
					frameWidth: 36,
					frameHeight: 36
				})) === null || _this$textures$addSpr === void 0 || (_this$textures$addSpr = _this$textures$addSpr.source[0]) === null || _this$textures$addSpr === void 0 ? void 0 : _this$textures$addSpr.setFilter(s.NEAREST), this.texReady = !0;
			}
			this.applyDprCamera(), this.rebuild(), this.syncModeVisuals();
			let t = (t) => {
				let n = e.getBoundingClientRect(), r = t.clientX - n.left, i = t.clientY - n.top;
				return {
					x: r,
					y: i,
					inside: r >= 0 && r <= n.width && i >= 0 && i <= n.height
				};
			};
			e.addEventListener(`pointerdown`, (e) => {
				let { x: n, y: r } = t(e);
				this.activePointerId = e.pointerId, this.onPointerDown(n, r);
			}), window.addEventListener(`pointermove`, (e) => {
				let { x: n, y: r, inside: i } = t(e);
				(i || this.pressedToy || this.draggedToy || this.sPointerDown) && (this.activePointerId !== null && e.pointerId !== this.activePointerId && (this.pressedToy || this.draggedToy || this.sPointerDown) || this.onPointerMove(n, r, i));
			}, { passive: !0 });
			let n = (e) => {
				if (e && this.activePointerId !== null && e.pointerId !== this.activePointerId) return;
				let n = e ? t(e) : {
					x: this.pointerX,
					y: this.pointerY,
					inside: !0
				};
				this.activePointerId = null, this.onPointerUp(n.x, n.y);
			};
			window.addEventListener(`pointerup`, n, { passive: !0 }), window.addEventListener(`pointercancel`, n, { passive: !0 }), window.addEventListener(`blur`, () => n()), new ResizeObserver(() => {
				let t = Math.max(320, Math.round(e.clientWidth || 720)), n = Math.max(420, Math.round(e.clientHeight || 620));
				(Math.abs(t - this.vw) >= 8 || Math.abs(n - this.vh) >= 8) && (this.applyDprCamera(), this.rebuild(), this.syncModeVisuals());
			}).observe(e);
		}
		applyDprCamera() {
			var _this$game$renderer;
			let t = ((_this$game$renderer = this.game.renderer) === null || _this$game$renderer === void 0 ? void 0 : _this$game$renderer.type) === 2 ? 2 : 1;
			this.dpr = Math.min(t, Math.max(1, window.devicePixelRatio || 1));
			let n = Math.max(320, Math.round(e.clientWidth || 720)), r = Math.max(420, Math.round(e.clientHeight || 620));
			this.vw = n, this.vh = r, this.game.scale.zoom = 1 / this.dpr, this.game.scale.resize(Math.round(n * this.dpr), Math.round(r * this.dpr)), this.game.canvas && (this.game.canvas.style.width = `${n}px`, this.game.canvas.style.height = `${r}px`);
			let i = this.cameras.main, a = i.width / 2, o = i.height / 2;
			i.setZoom(this.dpr), i.setScroll(a / this.dpr - a, o / this.dpr - o);
		}
		rebuild() {
			this.root && (this.root = (this.root.destroy(!0), null)), this.toys = [], this.swarmBobs = [], this.pressedToy = null, this.draggedToy = null, this.isDraggingToy = !1;
			let e = this.vw, t = this.vh, n = e >= 860, r = e < 640, i = Math.round(n ? e * .71 : e * .5), a = Math.round(n ? t * .47 : t - 168);
			this.pointerX = i + 70, this.pointerY = a - 50, this.root = this.add.container(0, 0), this.bgGfx = this.add.graphics(), this.swarmBlitter = this.add.blitter(0, 0, `kp-hero-swarm`), this.toyLayer = this.add.container(0, 0), this.mascotGroup = this.add.container(i, a);
			let o = n ? Math.min(.86, Math.max(.68, e / 1320)) : Math.min(.52, Math.max(.39, e / 760));
			this.mascotScale = o, this.mascotImg = this.add.image(0, 0, `kp-hero-mascot`), this.mascotImg.trackId = `holt.hero.mascot`, this.mascotImg.role = `button`, this.mascotImg.alt = `HOLT Mascot`, this.eyeGfx = this.add.graphics(), this.mascotGroup.add([this.mascotImg, this.eyeGfx]), this.mascotGroup.setScale(o), this.overlayGfx = this.add.graphics(), this.particleGfx = this.add.graphics(), this.root.add([
				this.bgGfx,
				this.swarmBlitter,
				this.toyLayer,
				this.mascotGroup,
				this.overlayGfx,
				this.particleGfx
			]);
			let s = r ? 14 : 32;
			for (let o = 0; o < s; o++) {
				let c = o / s * Math.PI * 2 + o % 3 * .19, l = n ? o % 2 == 0 ? e * .22 : e * .27 : e * .36, u = n ? o % 2 == 0 ? t * .31 : t * .39 : 95, d = i + Math.cos(c) * l, f = a + Math.sin(c) * u;
				n && o < 8 && (d = 70 + o * 58, f = o % 2 == 0 ? t - 108 : 66), d = Math.max(42, Math.min(e - 42, d)), f = n ? Math.max(66, Math.min(t - 82, f)) : Math.max(t - 285, Math.min(t - 88, f));
				let p = o % 8, m = this.add.image(d, f, `kp-hero-toys`, p), h = (r ? .44 : .56) + o % 3 * .06;
				m.setScale(h), m.trackId = `holt.hero.toy-${o}`, this.toyLayer.add(m), this.toys.push({
					sprite: m,
					x: d,
					y: f,
					vx: Math.cos(c + 1.3) * (36 + o % 4 * 14),
					vy: Math.sin(c + 1.3) * (36 + o % 4 * 14),
					vr: (o % 2 == 0 ? 1 : -1) * (.4 + o % 3 * .25),
					radius: 26 * h + 8,
					baseScale: h,
					squash: 0,
					phase: o * .7
				});
			}
			this.sCols = Math.max(9, Math.floor(e / 36)), this.sRows = Math.max(10, Math.floor(t / 36)), this.sSpatial = new qn({
				width: e,
				height: t,
				cellSize: 28,
				maxItems: 64
			}), this.sFlow = new br({
				cols: this.sCols,
				rows: this.sRows,
				cellSize: 36,
				free: new Uint8Array(this.sCols * this.sRows).fill(1)
			}), this.sMascotBlocked.clear();
			let c = Math.round(118 * o), l = n ? Math.min(this.sCols - 8, 13) : -1, u = n ? -1 : Math.min(this.sRows - 7, 12);
			for (let e = 0; e < this.sRows; e++) for (let t = 0; t < this.sCols; t++) {
				let r = (t + .5) * 36, o = (e + .5) * 36;
				(Math.hypot(r - i, o - (a + 6)) < c || n && t <= l && e >= 2 && e <= Math.min(this.sRows - 3, 18) || !n && e <= u) && this.sMascotBlocked.add(`${t},${e}`);
			}
			if (n) {
				let e = Math.min(this.sCols - 6, Math.max(14, l + 2)), t = Math.max(3, this.sRows - 4), n = Math.max(e + 3, this.sCols - 4);
				this.sSpawn = {
					x: (e + .5) * 36,
					y: (t + .5) * 36
				}, this.sGoal = {
					x: (n + .5) * 36,
					y: 126
				};
			} else {
				let e = Math.max(u + 2, this.sRows - 3), t = Math.max(4, this.sCols - 3), n = Math.max(u + 1, this.sRows - 6);
				this.sSpawn = {
					x: 90,
					y: (e + .5) * 36
				}, this.sGoal = {
					x: (t + .5) * 36,
					y: (n + .5) * 36
				};
			}
			this.seedSwarmMaze(n);
			let d = r ? 20 : 56;
			for (; this.swarmWorld.count < d;) {
				let e = this.swarmWorld.spawn();
				this.swarmWorld.add(e, _i, {
					x: this.sSpawn.x,
					y: this.sSpawn.y,
					depth: this.sSpawn.y
				}), this.swarmWorld.add(e, vi, {
					vx: 0,
					vy: 0
				});
			}
			this.sPos = this.swarmWorld.store(_i), this.sVel = this.swarmWorld.store(vi), this.distributeSwarmAlongPath(d);
			for (let e = 0; e < d; e++) this.swarmBobs.push(this.swarmBlitter.create(0, 0, e % 2));
		}
		seedSwarmMaze(e) {
			this.sBlocked.clear();
			let t = (e, t) => {
				if (e <= 1 || t <= 1 || e >= this.sCols - 2 || t >= this.sRows - 2) return;
				let n = `${e},${t}`;
				if (this.sMascotBlocked.has(n)) return;
				let r = Math.floor(this.sSpawn.x / 36), i = Math.floor(this.sSpawn.y / 36), a = Math.floor(this.sGoal.x / 36), o = Math.floor(this.sGoal.y / 36);
				Math.abs(e - r) <= 1 && Math.abs(t - i) <= 1 || Math.abs(e - a) <= 1 && Math.abs(t - o) <= 1 || this.sBlocked.add(n);
			};
			if (e) {
				let e = Math.floor(this.sSpawn.x / 36), n = Math.floor(this.sGoal.x / 36), r = Math.min(n - 3, e + 3), i = Math.max(r + 3, n - 3);
				for (let e = Math.floor(this.sRows * .56); e < this.sRows - 2; e++) t(r, e);
				for (let e = 2; e <= Math.floor(this.sRows * .44); e++) t(i, e);
			} else {
				let e = Math.floor(this.sCols * .5);
				for (let n = Math.max(3, this.sRows - 6); n <= this.sRows - 3; n++) t(e, n);
			}
			this.rebuildSwarmFlow() || (this.sBlocked.clear(), this.rebuildSwarmFlow());
		}
		distributeSwarmAlongPath(e = this.swarmWorld.count) {
			let t = Math.min(e, this.swarmWorld.count), n = this.sPath.length;
			for (let e = 0; e < t; e++) {
				let r = n > 0 ? this.sPath[Math.min(n - 1, Math.floor(e / t * n))] : [this.sSpawn.x, this.sSpawn.y], i = e * 2.39996 % (Math.PI * 2), a = e % 4 * 2.6;
				this.sPos.x[e] = r[0] + Math.cos(i) * a, this.sPos.y[e] = r[1] + Math.sin(i) * a, this.sPos.depth[e] = this.sPos.y[e], this.sVel.vx[e] = 0, this.sVel.vy[e] = 0;
			}
		}
		rebuildSwarmFlow() {
			if (!this.sFlow) return !1;
			let e = this.sCols, t = this.sRows, n = this.sFlow.free;
			n.fill(1);
			for (let r = 0; r < e; r++) n[r] = 0, n[(t - 1) * e + r] = 0;
			for (let r = 0; r < t; r++) n[r * e] = 0, n[r * e + (e - 1)] = 0;
			for (let r of this.sMascotBlocked) {
				let [i, a] = r.split(`,`).map(Number);
				i >= 0 && a >= 0 && i < e && a < t && (n[a * e + i] = 0);
			}
			for (let r of this.sBlocked) {
				let [i, a] = r.split(`,`).map(Number);
				i >= 0 && a >= 0 && i < e && a < t && (n[a * e + i] = 0);
			}
			let r = Math.max(1, Math.min(e - 2, Math.floor(this.sSpawn.x / 36))), i = Math.max(1, Math.min(t - 2, Math.floor(this.sSpawn.y / 36))), a = Math.max(1, Math.min(e - 2, Math.floor(this.sGoal.x / 36))), o = Math.max(1, Math.min(t - 2, Math.floor(this.sGoal.y / 36)));
			n[i * e + r] = 1, n[o * e + a] = 1, this.sFlow.compute(0, this.sGoal.x, this.sGoal.y);
			let s = this.sFlow.fields[0], c = s[i * e + r] >= 0;
			if (this.sPath = [], c) {
				let a = r, o = i, c = [
					[1, 0],
					[-1, 0],
					[0, 1],
					[0, -1],
					[1, 1],
					[1, -1],
					[-1, 1],
					[-1, -1]
				];
				for (let r = 0; r < e * t; r++) {
					this.sPath.push([(a + .5) * 36, (o + .5) * 36]);
					let r = s[o * e + a];
					if (r <= 0) break;
					let i = a, l = o, u = r;
					for (let [r, d] of c) {
						let c = a + r, f = o + d;
						if (c < 0 || f < 0 || c >= e || f >= t || r && d && (!n[o * e + c] || !n[f * e + a])) continue;
						let p = s[f * e + c];
						p >= 0 && p < u && (u = p, i = c, l = f);
					}
					if (i === a && l === o) break;
					a = i, o = l;
				}
			}
			return c;
		}
		paintSwarmWallAt(e, t, n) {
			let r = Math.floor(e / 36), i = Math.floor(t / 36);
			if (r <= 1 || i <= 1 || r >= this.sCols - 2 || i >= this.sRows - 2) return;
			let a = `${r},${i}`;
			if (this.sMascotBlocked.has(a)) return;
			let s = Math.floor(this.sSpawn.x / 36), c = Math.floor(this.sSpawn.y / 36), u = Math.floor(this.sGoal.x / 36), d = Math.floor(this.sGoal.y / 36);
			if (r === s && i === c || r === u && i === d) return;
			let f = this.sBlocked.has(a);
			if (n && !f) {
				if (this.sBlocked.add(a), !this.rebuildSwarmFlow()) {
					this.sBlocked.delete(a), this.rebuildSwarmFlow(), this.juice.shake(.12);
					return;
				}
				this.particles.burst((r + .5) * 36, (i + .5) * 36, {
					count: 8,
					speed: 90,
					color: 0xffffff,
					size: 3.2,
					life: .28,
					shape: 1
				}), o && ii(l, (e / this.vw - .5) * 1.1, .14);
			} else !n && f && (this.sBlocked.delete(a), this.rebuildSwarmFlow(), this.particles.burst((r + .5) * 36, (i + .5) * 36, {
				count: 12,
				speed: 120,
				color: 0xfde047,
				size: 3.6,
				life: .34,
				shape: 1
			}), o && ii(l, (e / this.vw - .5) * 1.1, .16));
		}
		moveSwarmGoalTo(e, t) {
			let n = Math.max(2, Math.min(this.sCols - 3, Math.floor(e / 36))), r = Math.max(2, Math.min(this.sRows - 3, Math.floor(t / 36))), i = `${n},${r}`;
			if (this.sMascotBlocked.has(i)) return;
			let a = Math.floor(this.sSpawn.x / 36), s = Math.floor(this.sSpawn.y / 36);
			if (n === a && r === s) return;
			let c = this.sGoal.x, l = this.sGoal.y, d = this.sBlocked.delete(i);
			this.sGoal.x = (n + .5) * 36, this.sGoal.y = (r + .5) * 36, this.rebuildSwarmFlow() ? (this.ripples.push({
				x: this.sGoal.x,
				y: this.sGoal.y,
				r: 14,
				alpha: .92
			}), this.particles.burst(this.sGoal.x, this.sGoal.y, {
				count: 24,
				speed: 190,
				color: 0xfde047,
				color2: 0xffffff,
				size: 4.4,
				life: .5,
				shape: 1
			}), this.juice.shake(.2), o && ii(u, (this.sGoal.x / this.vw - .5) * 1.1, .24)) : (this.sGoal.x = c, this.sGoal.y = l, d && this.sBlocked.add(i), this.rebuildSwarmFlow());
		}
		syncModeVisuals() {
			if (!this.root) return;
			let e = a === `swarm`;
			if (this.toyLayer.visible = !e, this.swarmBlitter.visible = e, a === `gravity`) for (let e of this.toys) e.vy = -180 - Math.random() * 220, e.vx = (Math.random() - .5) * 240, e.squash = .28;
		}
		burstMascot(e, t) {
			let n = this.mascotScale;
			this.tweens.spring({
				from: n * .84,
				to: n,
				velocity: 3.4,
				stiffness: 360,
				damping: 12,
				onUpdate: (e) => this.mascotGroup.setScale(e)
			}), this.ripples.push({
				x: e,
				y: t,
				r: 24,
				alpha: .95
			}), this.particles.burst(e, t - 24, {
				count: 32,
				speed: 240,
				color: 0xfde047,
				color2: 0xffffff,
				size: 5,
				life: .62,
				shape: 1
			});
			for (let n of this.toys) {
				let r = n.x - e, i = n.y - t, o = Math.hypot(r, i) || 1, s = Math.max(120, 340 - o * .5);
				n.vx += r / o * s, n.vy += i / o * s - (a === `gravity` ? 180 : 0), n.vr += (Math.random() - .5) * 5, n.squash = .32;
			}
			this.juice.shake(.3), o && ii(u, 0, .26);
		}
		burstToyOnClick(e) {
			this.ripples.push({
				x: e.x,
				y: e.y,
				r: 12,
				alpha: .92
			}), this.particles.burst(e.x, e.y, {
				count: 24,
				speed: 215,
				color: 0xfde047,
				color2: 0xffffff,
				size: 4.5,
				life: .52,
				shape: 1
			}), this.particles.burst(e.x, e.y, {
				count: 8,
				speed: 90,
				color: 1513761,
				size: 3.6,
				life: .4,
				shape: 2
			});
			let t = -Math.PI * .5 + (Math.random() - .5) * 1.1;
			e.vx += Math.cos(t) * 260, e.vy += Math.sin(t) * 280 - (a === `gravity` ? 140 : 0), e.vr = (Math.random() >= .5 ? 1 : -1) * 5.5, e.squash = .42, this.juice.shake(.18), o && ii(l, (e.x / this.vw - .5) * 1.1, .22);
		}
		onPointerMove(e, t, n) {
			let r = e - this.prevPointerX, i = t - this.prevPointerY;
			if (this.prevPointerX = e, this.prevPointerY = t, this.pointerX = e, this.pointerY = t, this.pressedToy && !this.isDraggingToy && Math.hypot(e - this.pressDownX, t - this.pressDownY) >= yi && (this.isDraggingToy = !0, this.draggedToy = this.pressedToy, this.dragStartX = this.pressedToy.x, this.dragStartY = this.pressedToy.y, this.pressedToy.vx = 0, this.pressedToy.vy = 0, this.pressedToy.squash = .26), a === `swarm`) {
				if (this.sPointerDown && (!this.sDraggingWall && Math.hypot(e - this.sDownX, t - this.sDownY) >= 12 && (this.sDraggingWall = !0, this.paintSwarmWallAt(this.sDownX, this.sDownY, this.sPaintAdd)), this.sDraggingWall && this.paintSwarmWallAt(e, t, this.sPaintAdd)), !n) return;
			} else {
				if (!n) return;
				if (!this.draggedToy && !this.pressedToy) {
					let n = Math.hypot(r, i);
					for (let a of this.toys) {
						let o = a.x - e, s = a.y - t, c = Math.hypot(o, s);
						if (c > .1 && c < 92) {
							let e = (1 - c / 92) * Math.min(26, 8 + n * .65);
							a.vx += o / c * e + r * .35, a.vy += s / c * e + i * .35, a.vr += (o * i - s * r) * .0025, a.squash = Math.max(a.squash, .22);
						}
					}
				}
			}
			this.pointerTrailTick++, this.pointerTrailTick % 3 == 0 && this.particles.burst(e, t, {
				count: 2,
				speed: 45,
				color: 0xffffff,
				color2: 0xfef08a,
				size: 3.2,
				life: .34,
				shape: 1
			});
		}
		onPointerDown(e, t) {
			this.pointerX = e, this.pointerY = t, this.prevPointerX = e, this.prevPointerY = t;
			let n = this.mascotGroup.x, r = this.mascotGroup.y;
			if (Math.abs(e - n) < 138 * this.mascotScale && Math.abs(t - r) < 92 * this.mascotScale) this.burstMascot(e, t);
			else if (a === `swarm`) {
				this.sPointerDown = !0, this.sDraggingWall = !1, this.sDownX = e, this.sDownY = t;
				let n = Math.floor(e / 36), r = Math.floor(t / 36);
				this.sPaintAdd = !this.sBlocked.has(`${n},${r}`);
			} else {
				for (let n = this.toys.length - 1; n >= 0; n--) {
					let r = this.toys[n];
					if (Math.hypot(e - r.x, t - r.y) <= r.radius + 16) {
						this.pressedToy = r, this.pressDownX = e, this.pressDownY = t, this.isDraggingToy = !1;
						return;
					}
				}
				this.ripples.push({
					x: e,
					y: t,
					r: 14,
					alpha: .9
				}), this.particles.burst(e, t, {
					count: 24,
					speed: 195,
					color: 0xffffff,
					color2: 0xfde047,
					size: 4.4,
					life: .52,
					shape: 1
				}), this.particles.burst(e, t, {
					count: 10,
					speed: 95,
					color: 1513761,
					size: 3.8,
					life: .42,
					shape: 2
				});
				for (let n of this.toys) {
					let r = n.x - e, i = n.y - t, o = Math.hypot(r, i) || 1;
					if (o < 260) {
						let e = (1 - o / 260) * 320;
						n.vx += r / o * e, n.vy += i / o * e - (a === `gravity` ? 210 : 0), n.squash = .26;
					}
				}
				this.juice.shake(.22), o && ii(c, (e / this.vw - .5) * 1.1, .24);
			}
		}
		onPointerUp(e, t) {
			if (a === `swarm` && this.sPointerDown) {
				let n = this.sDraggingWall;
				if (this.sPointerDown = !1, this.sDraggingWall = !1, !n) {
					let n = Math.floor(e / 36), r = Math.floor(t / 36);
					this.sBlocked.has(`${n},${r}`) ? this.paintSwarmWallAt(e, t, !1) : this.moveSwarmGoalTo(e, t);
				}
			} else if (this.sPointerDown = !1, this.sDraggingWall = !1, this.isDraggingToy && this.draggedToy) {
				let t = this.draggedToy;
				this.draggedToy = null, this.pressedToy = null, this.isDraggingToy = !1;
				let n = this.dragStartX - t.x, r = this.dragStartY - t.y, i = Math.hypot(n, r);
				t.vx = Math.max(-1150, Math.min(1150, n * 7.4)), t.vy = Math.max(-1150, Math.min(1150, r * 7.4)), t.vr = (n >= 0 ? 1 : -1) * (5 + Math.min(8, i * .05)), t.squash = .42, t.x = Math.max(32, Math.min(this.vw - 32, t.x)), t.y = Math.max(58, Math.min(this.vh - 68, t.y)), this.ripples.push({
					x: this.dragStartX,
					y: this.dragStartY,
					r: 12,
					alpha: .9
				}), this.particles.burst(t.x, t.y, {
					count: 22,
					speed: 210,
					color: 0xfde047,
					color2: 0xffffff,
					size: 4.5,
					life: .5,
					shape: 1
				}), this.juice.shake(Math.min(.3, .08 + i * .0014)), o && ii(u, (Math.max(0, Math.min(this.vw, e)) / this.vw - .5) * 1.1, .26);
			} else if (this.pressedToy) {
				let e = this.pressedToy;
				this.pressedToy = null, this.draggedToy = null, this.isDraggingToy = !1, this.burstToyOnClick(e);
			}
		}
		update(e, n) {
			let r = Math.min(.04, Math.max(.001, n / 1e3)), i = e * .001, s = this.vw, c = this.vh, u = this.mascotGroup.x, d = this.mascotGroup.y, f = this.pointerX - u, p = this.pointerY - d, m = Math.atan2(p, f), h = Math.min(4.2, Math.hypot(f, p) * .025), g = Math.round(s >= 860 ? c * .47 : c - 168);
			this.mascotGroup.y = g + Math.sin(i * 2.4) * 4, this.mascotGroup.rotation = Math.sin(i * 1.6) * .022 + Math.max(-.04, Math.min(.04, f * 1e-4)), this.eyeGfx.clear();
			for (let e of [-25, 25]) {
				let t = e + Math.cos(m) * h, n = -42 + Math.sin(m) * h;
				this.eyeGfx.fillStyle(1513761, 1), this.eyeGfx.fillCircle(t, n, 5.8), this.eyeGfx.fillStyle(0xffffff, 1), this.eyeGfx.fillCircle(t - 1.8, n - 2, 2.1);
			}
			let _ = s < 640 ? c - 76 : c - 68, v = s - 32, y = 128 * this.mascotScale;
			if (a !== `swarm`) {
				let e = a === `gravity`;
				for (let t = 0; t < this.toys.length; t++) {
					let n = this.toys[t];
					if (n === this.draggedToy && this.isDraggingToy) {
						let e = this.pointerX - this.dragStartX, t = this.pointerY - this.dragStartY, i = Math.hypot(e, t), a = i > 175 ? this.dragStartX + e / i * 175 : this.pointerX, o = i > 175 ? this.dragStartY + t / i * 175 : this.pointerY, s = Math.max(32, Math.min(v, a)), c = Math.max(58, Math.min(_, o));
						n.x += (s - n.x) * Math.min(1, r * 24), n.y += (c - n.y) * Math.min(1, r * 24), n.sprite.x = n.x, n.sprite.y = n.y;
						let l = Math.min(.28, i / 650);
						n.sprite.rotation = Math.atan2(this.dragStartY - n.y, this.dragStartX - n.x), n.sprite.setScale(n.baseScale * (1.15 + l), n.baseScale * (1.05 - l * .5));
						continue;
					}
					if (e) n.vy += 680 * r, n.vx *= .995 ** (r * 60);
					else {
						let e = n.x - u, t = n.y - d, a = Math.hypot(e, t) || 1;
						Math.hypot(n.vx, n.vy) < 95 ? (n.vx += -t / a * 14 * r + Math.cos(i * 1.4 + n.phase) * 12 * r, n.vy += e / a * 14 * r + Math.sin(i * 1.7 + n.phase) * 12 * r, s >= 860 && n.x < 520 && n.y > 84 && n.y < 525 ? n.vx += 135 * r : s < 860 && n.y < c - 290 && (n.vy += 155 * r)) : (n.vx *= .9965 ** (r * 60), n.vy *= .9965 ** (r * 60));
					}
					n.x += n.vx * r, n.y += n.vy * r;
					let a = !1;
					if (n.x < 32 ? (n.x = 32, n.vx = Math.abs(n.vx) * .92, a = !0) : n.x > v && (n.x = v, n.vx = -Math.abs(n.vx) * .92, a = !0), n.y < 58 ? (n.y = 58, n.vy = Math.abs(n.vy) * .92, a = !0) : n.y > _ && (n.y = _, n.vy = e ? -Math.max(210, Math.abs(n.vy) * .86) : -Math.abs(n.vy) * .92, a = !0), a) {
						let e = Math.hypot(n.vx, n.vy);
						n.squash = Math.min(.42, .18 + e * 3e-4), e > 260 && (this.particles.burst(n.x, n.y, {
							count: 8,
							speed: 120,
							color: 0xffffff,
							color2: 0xfde047,
							size: 3.5,
							life: .32,
							shape: 1
						}), o && ii(l, (n.x / s - .5) * 1.1, .12));
					}
					let f = n.x - u, p = n.y - d, m = Math.hypot(f, p) || 1, h = y + n.radius * .65;
					if (m < h) {
						let e = f / m, t = p / m;
						n.x = u + e * h, n.y = d + t * h;
						let r = n.vx * e + n.vy * t;
						r < 0 && (n.vx -= 1.94 * r * e, n.vy -= 1.94 * r * t, n.squash = .32);
					}
				}
				for (let e = 0; e < this.toys.length; e++) {
					let t = this.toys[e];
					for (let n = e + 1; n < this.toys.length; n++) {
						let e = this.toys[n], r = e.x - t.x, i = e.y - t.y, a = t.radius + e.radius, o = r * r + i * i;
						if (o > .01 && o < a * a) {
							let n = Math.sqrt(o), s = r / n, c = i / n, l = (a - n) * .5;
							t !== this.draggedToy && (t.x -= s * l, t.y -= c * l), e !== this.draggedToy && (e.x += s * l, e.y += c * l);
							let u = e.vx - t.vx, d = e.vy - t.vy, f = u * s + d * c;
							if (f < 0) {
								let n = -f * .92;
								t.vx -= n * s, t.vy -= n * c, e.vx += n * s, e.vy += n * c, t.squash = Math.max(t.squash, .2), e.squash = Math.max(e.squash, .2);
							}
						}
					}
				}
				for (let e of this.toys) {
					if (e === this.draggedToy && this.isDraggingToy) continue;
					e.squash *= .84 ** (r * 60), e.vr *= .988 ** (r * 60), e.sprite.x = e.x, e.sprite.y = e.y, e.sprite.rotation += e.vr * r;
					let t = e.baseScale * (1 + e.squash), n = e.baseScale * Math.max(.7, 1 - e.squash * .85);
					e.sprite.setScale(t, n);
				}
			} else {
				var _this$sSpatial, _this$sFlow;
				let e = this.swarmBobs.length;
				(_this$sSpatial = this.sSpatial) === null || _this$sSpatial === void 0 ? void 0 : _this$sSpatial.rebuild(e, this.sPos.x, this.sPos.y);
				let t = (_this$sFlow = this.sFlow) === null || _this$sFlow === void 0 ? void 0 : _this$sFlow.free, n = this.sCols, a = this.sRows;
				for (let o = 0; o < e; o++) {
					var _this$sFlow2;
					let e = this.sPos.x[o], s = this.sPos.y[o], c = this.sVel.vx[o], l = this.sVel.vy[o];
					if (Math.hypot(this.sGoal.x - e, this.sGoal.y - s) < 22) {
						o % 4 == 0 && this.particles.burst(this.sGoal.x, this.sGoal.y - 8, {
							count: 2,
							speed: 65,
							color: 0xfde047,
							size: 3,
							life: .26,
							shape: 1
						});
						let t = (o * 1.7 + i * 2.1) % (Math.PI * 2);
						e = this.sSpawn.x + Math.cos(t) * 10, s = this.sSpawn.y + Math.sin(t) * 10, c = 0, l = 0;
					}
					let f = 0, p = 0, m = (_this$sFlow2 = this.sFlow) === null || _this$sFlow2 === void 0 ? void 0 : _this$sFlow2.sample(0, e, s, this.sGoal.x, this.sGoal.y, void 0, { out: this.sWp });
					if (m) {
						let t = m[0] - e, n = m[1] - s, r = Math.hypot(t, n) || 1;
						f = t / r, p = n / r;
					}
					this.sSpatial && (this.sSpatial.accumulateSeparation(o, e, s, 19, this.sPos.x, this.sPos.y, this.sSep, 1), f += this.sSep.x * 1.9, p += this.sSep.y * 1.9), c += (f * 145 - c) * Math.min(1, r * 5), l += (p * 145 - l) * Math.min(1, r * 5);
					let h = e + c * r, g = s + l * r;
					if (t) {
						let r = Math.floor(h / 36), i = Math.floor(g / 36);
						if (r <= 0 || i <= 0 || r >= n - 1 || i >= a - 1 || !t[i * n + r]) {
							let o = Math.floor(e / 36), u = Math.floor(s / 36);
							r !== o && o > 0 && o < n - 1 && u > 0 && u < a - 1 && t[u * n + r] ? (g = s, l *= -.25) : i !== u && o > 0 && o < n - 1 && u > 0 && u < a - 1 && t[i * n + o] ? (h = e, c *= -.25) : (h = e, g = s, c *= -.25, l *= -.25);
						}
					}
					let y = h - u, b = g - (d + 6), x = Math.hypot(y, b) || 1, S = 114 * this.mascotScale;
					x < S && (h = u + y / x * S, g = d + 6 + b / x * S), this.sPos.x[o] = Math.max(32, Math.min(v, h)), this.sPos.y[o] = Math.max(58, Math.min(_, g)), this.sPos.depth[o] = this.sPos.y[o], this.sVel.vx[o] = c, this.sVel.vy[o] = l;
				}
				for (let t = 0; t < e; t++) this.sSort[t] = t;
				or(this.sSort, e, this.sPos.depth);
				let o = this.textures.get(`kp-hero-swarm`);
				for (let t = 0; t < e; t++) {
					let e = this.sSort[t], n = this.swarmBobs[t];
					n && (n.frame = o.get(Math.floor(i * 5 + e) % 2), n.x = Math.round(this.sPos.x[e] - 18), n.y = Math.round(this.sPos.y[e] - 18));
				}
			}
			this.juice.tick(n, e);
			let b = this.cameras.main, x = b.width / 2, S = b.height / 2;
			b.setScroll(x / this.dpr - x + this.juice.ox, S / this.dpr - S + this.juice.oy);
			let C = this.bgGfx;
			C.clear(), C.fillStyle(0xa6e236, 1), C.fillRect(0, 0, s, c), C.fillStyle(9884454, .72), C.fillCircle(s * .08, c * .16, 150), C.fillCircle(s * .52, c * .18, 130), C.fillCircle(s * .9, c * .24, 175), C.fillCircle(s * .84, c * .82, 165), C.fillCircle(s * .38, c * .86, 140), C.lineStyle(1, 8568345, .42);
			for (let e = 36; e < s; e += 36) C.lineBetween(e, 0, e, c);
			for (let e = 36; e < c; e += 36) C.lineBetween(0, e, s, e);
			if (C.fillStyle(5604107, .28), C.fillCircle(u, d + 78 * this.mascotScale, 118 * this.mascotScale), a !== `swarm`) {
				C.fillStyle(5604107, .22);
				for (let e of this.toys) C.fillCircle(e.x, e.y + e.radius * .65, e.radius * .72);
			} else {
				for (let e = 0; e < this.sPath.length; e++) {
					let [t, n] = this.sPath[e], r = .35 + .45 * Math.sin(i * 7.5 - e * .55);
					C.fillStyle(1513761, r * .6), C.fillCircle(t, n, 5.2), C.fillStyle(0xfde047, r), C.fillCircle(t, n, 3.4);
				}
				for (let e of this.sBlocked) {
					let [t, n] = e.split(`,`).map(Number), r = t * 36 + 2, i = n * 36 + 2;
					C.fillStyle(5604107, .34), C.fillRoundedRect(r, i + 4, 32, 32, 8), C.fillStyle(0xffffff, 1), C.fillRoundedRect(r - 1.5, i - 1.5, 35, 35, 9), C.fillStyle(1513761, 1), C.fillRoundedRect(r, i, 32, 32, 8), C.fillStyle(3359061, 1), C.fillRoundedRect(r + 3, i + 3, 26, 24, 6), C.fillStyle(6583435, .7), C.fillRoundedRect(r + 5, i + 5, 22, 6, 3);
				}
			}
			let w = this.overlayGfx;
			w.clear();
			for (let e = this.ripples.length - 1; e >= 0; e--) {
				let t = this.ripples[e];
				t.r += 240 * r, t.alpha -= 1.65 * r, t.alpha <= 0 ? this.ripples.splice(e, 1) : (w.lineStyle(3, 0xffffff, t.alpha), w.strokeCircle(t.x, t.y, t.r));
			}
			if (this.draggedToy && this.isDraggingToy) {
				let e = this.dragStartX, t = this.dragStartY, n = this.draggedToy.x, r = this.draggedToy.y, i = e - n, a = t - r, o = Math.hypot(i, a), s = o > 1 ? -a / o * 7 : 0, c = o > 1 ? i / o * 7 : 0;
				if (w.lineStyle(4, 1513761, .92), w.lineBetween(e + s, t + c, n, r), w.lineBetween(e - s, t - c, n, r), w.fillStyle(0xffffff, 1), w.fillCircle(e, t, 7), w.lineStyle(2.5, 1513761, 1), w.strokeCircle(e, t, 7), o > 8) for (let n = 1; n <= 6; n++) {
					let r = e + n * .34 * i, o = t + n * .34 * a, s = Math.max(2.5, 6.2 - n * .55);
					w.fillStyle(1513761, .9 - n * .1), w.fillCircle(r, o, s + 1.8), w.fillStyle(0xfde047, 1 - n * .1), w.fillCircle(r, o, s);
				}
			}
			if (a === `swarm`) {
				let e = this.sSpawn.x, t = this.sSpawn.y;
				w.fillStyle(1513761, .85), w.fillCircle(e, t, 18), w.lineStyle(3, 0xffffff, 1), w.strokeCircle(e, t, 18), w.fillStyle(3718648, .95), w.fillCircle(e, t, 11 + Math.sin(i * 4) * 1.8);
				let n = this.sGoal.x, r = this.sGoal.y;
				w.fillStyle(0xfde047, .34), w.fillCircle(n, r, 22 + Math.sin(i * 5) * 3), w.lineStyle(3, 1513761, .92), w.strokeCircle(n, r, 16), w.fillStyle(0xffffff, 1), w.fillCircle(n, r, 5.5), w.lineStyle(5, 1513761, 1), w.lineBetween(n - 4, r + 4, n - 4, r - 26), w.lineStyle(2.5, 0xffffff, 1), w.lineBetween(n - 4, r + 4, n - 4, r - 26);
				let a = Math.sin(i * 7) * 2.5;
				w.fillStyle(1513761, 1), w.fillTriangle(n - 3, r - 28, n + 21, r - 19 + a, n - 3, r - 10), w.fillStyle(0xfde047, 1), w.fillTriangle(n - 2, r - 26, n + 18, r - 19 + a, n - 2, r - 12);
			}
			if (this.particles.step(r), this.particleGfx.clear(), Or(this.particleGfx, this.particles, e), this.statAccum += n, this.statAccum >= 400 && t) {
				var _this$game$renderer2;
				this.statAccum = 0;
				let e = ((_this$game$renderer2 = this.game.renderer) === null || _this$game$renderer2 === void 0 ? void 0 : _this$game$renderer2.type) === 2 ? `WebGL2` : `Canvas2D`;
				t.textContent = a === `swarm` ? `${e} · ${this.swarmBobs.length} Pathfinding Agents` : `${e} · Live Playground`;
			}
		}
	}
	let f = new d(), p = new Rn({
		type: 0,
		parent: e,
		width: Math.max(320, e.clientWidth || 720),
		height: Math.max(420, e.clientHeight || 620),
		backgroundColor: `#a6e236`,
		antialias: !0,
		scene: f
	});
	return r.forEach((e) => {
		e.addEventListener(`click`, () => {
			let t = e.dataset.heroMode || `magnet`;
			a = t, r.forEach((t) => t.classList.toggle(`is-active`, t === e)), f.syncModeVisuals(), n && (n.textContent = t === `swarm` ? `Click grass to move Goal Flag · Drag to build or clear walls` : t === `gravity` ? `Click sprites to burst · Drag to slingshot with gravity` : `Click sprites to burst · Drag to slingshot`), o && ii(l, 0, .22);
		});
	}), i === null || i === void 0 ? void 0 : i.addEventListener(`click`, () => {
		o = !o, i.classList.toggle(`is-on`, o), i.setAttribute(`aria-pressed`, o ? `true` : `false`), i.title = o ? `Sound effects: On` : `Sound effects: Muted`, o && ii(u, 0, .24);
	}), {
		game: p,
		scene: f
	};
}
function Ei() {
	let e = document.getElementById(`kp-sticky-stage`);
	if (!e) return null;
	let t = Array.from(document.querySelectorAll(`[data-kp-step]`)), n = document.getElementById(`kp-win-title`), r = document.getElementById(`kp-win-sfx`), i = 0, a = !0, { splash: o, coin: c, chime: l } = ai(), u = [
		`Step 1 · Scene & game loop`,
		`Step 2 · Crowd pathfinding`,
		`Step 3 · Canvas UI & sound`,
		`Step 4 · 60 FPS video capture`
	];
	class d extends Pn {
		constructor(..._args2) {
			super(..._args2);
			this.dpr = 1;
			this.vw = 480;
			this.vh = 410;
			this.texReady = !1;
			this.root = null;
			this.bgGfx = void 0;
			this.blitter = void 0;
			this.bobs = [];
			this.heroOtter = void 0;
			this.treatSprite = void 0;
			this.dialogGroup = void 0;
			this.dialogPanel = void 0;
			this.dialogText = void 0;
			this.traceGroup = void 0;
			this.tracePanel = void 0;
			this.traceText = void 0;
			this.particleGfx = void 0;
			this.heroBaseY = 205;
			this.heroHopV = 0;
			this.heroHopOffset = 0;
			this.score = 100;
			this.traceAccum = 0;
			this.world = new ar(80);
			this.pos = this.world.store(mi);
			this.vel = this.world.store(hi);
			this.knock = this.world.store(gi);
			this.sortBuf = new Int32Array(80);
			this.islets = [];
			this.spatial = null;
			this.flowField = null;
			this.goal = {
				x: 240,
				y: 190
			};
			this.lastGoalKey = ``;
			this.tmpPos = {
				x: 0,
				y: 0
			};
			this.tmpKb = {
				x: 0,
				y: 0
			};
			this.sepOut = {
				x: 0,
				y: 0
			};
			this.flowWp = [0, 0];
			this.particles = new Dr({ capacity: 240 });
			this.juice = new Pr();
		}
		create() {
			if (!this.texReady) {
				var _this$textures$addSpr2;
				let { canvas: e, frameSize: t } = fi(document);
				(_this$textures$addSpr2 = this.textures.addSpriteSheet(`kp-play`, e, {
					frameWidth: t,
					frameHeight: t
				})) === null || _this$textures$addSpr2 === void 0 || (_this$textures$addSpr2 = _this$textures$addSpr2.source[0]) === null || _this$textures$addSpr2 === void 0 ? void 0 : _this$textures$addSpr2.setFilter(s.NEAREST), this.texReady = !0;
			}
			this.applyDprCamera(), this.rebuild(), this.applyStepState(i, !1), this.input.on(`pointerdown`, (e) => {
				let t = e.x / this.dpr, n = e.y / this.dpr;
				this.onStageClick(t, n);
			}), new ResizeObserver(() => {
				let t = Math.max(280, Math.round(e.clientWidth || 480)), n = Math.max(300, Math.round(e.clientHeight || 410));
				(Math.abs(t - this.vw) >= 8 || Math.abs(n - this.vh) >= 8) && (this.applyDprCamera(), this.rebuild(), this.applyStepState(i, !1));
			}).observe(e);
		}
		applyDprCamera() {
			var _this$game$renderer3;
			let t = ((_this$game$renderer3 = this.game.renderer) === null || _this$game$renderer3 === void 0 ? void 0 : _this$game$renderer3.type) === 2 ? 2 : 1;
			this.dpr = Math.min(t, Math.max(1, window.devicePixelRatio || 1));
			let n = Math.max(280, Math.round(e.clientWidth || 480)), r = Math.max(300, Math.round(e.clientHeight || 410));
			this.vw = n, this.vh = r, this.game.scale.zoom = 1 / this.dpr, this.game.scale.resize(Math.round(n * this.dpr), Math.round(r * this.dpr)), this.game.canvas && (this.game.canvas.style.width = `${n}px`, this.game.canvas.style.height = `${r}px`);
			let i = this.cameras.main, a = i.width / 2, o = i.height / 2;
			i.setZoom(this.dpr), i.setScroll(a / this.dpr - a, o / this.dpr - o);
		}
		rebuild() {
			this.root && (this.root = (this.root.destroy(!0), null)), this.bobs = [];
			let e = this.vw, t = this.vh;
			this.heroBaseY = Math.round(t * .45), this.root = this.add.container(0, 0), this.bgGfx = this.add.graphics(), this.blitter = this.add.blitter(0, 0, `kp-play`), this.treatSprite = this.add.image(Math.round(e * .72), Math.round(t * .36), `kp-play`, 2), this.treatSprite.setScale(.85), this.heroOtter = this.add.image(Math.round(e * .5), this.heroBaseY, `kp-play`, 0), this.heroOtter.setScale(1.45);
			let n = Math.min(390, e - 36);
			this.dialogGroup = this.add.container(Math.round(e / 2), t - 56), this.dialogPanel = this.add.panel(-n / 2, -37, n, 74, {
				fillColor: 1514018,
				fillAlpha: .96,
				borderColor: 0xb5e853,
				borderWidth: 3,
				radius: 12,
				pixelStep: 2
			}), this.dialogText = this.add.text(-n / 2 + 16, -21, `Found a Golden Shell! (+100)
Click anywhere to steer the group`, {
				fontFamily: `JetBrains Mono, monospace`,
				fontSize: `12px`,
				color: `#f8fafc`,
				lineSpacing: 5,
				resolution: this.dpr
			}), this.dialogGroup.add([this.dialogPanel, this.dialogText]);
			let r = Math.min(390, e - 36);
			this.traceGroup = this.add.container(Math.round(e / 2), 58), this.tracePanel = this.add.panel(-r / 2, -41, r, 82, {
				fillColor: 1250846,
				fillAlpha: .94,
				borderColor: 0xc084fc,
				borderWidth: 2,
				radius: 12
			}), this.traceText = this.add.text(-r / 2 + 14, -29, ``, {
				fontFamily: `JetBrains Mono, monospace`,
				fontSize: `11px`,
				color: `#e9d5ff`,
				lineSpacing: 5,
				resolution: this.dpr
			}), this.traceGroup.add([this.tracePanel, this.traceText]), this.particleGfx = this.add.graphics(), this.root.add([
				this.bgGfx,
				this.blitter,
				this.treatSprite,
				this.heroOtter,
				this.dialogGroup,
				this.traceGroup,
				this.particleGfx
			]), this.islets = [{
				x: e * .24,
				y: t * .34,
				r: 26
			}, {
				x: e * .76,
				y: t * .56,
				r: 28
			}], this.spatial = new qn({
				width: e,
				height: t,
				cellSize: 24,
				maxItems: 80
			});
			let i = mr(this.islets, {
				width: e,
				height: t,
				cellSize: 24,
				wallMargin: 14,
				obstacleMargin: 8
			});
			for (this.flowField = new br(i); this.world.count < 32;) {
				let n = this.world.spawn();
				this.tmpPos.x = 30 + Math.random() * (e - 60), this.tmpPos.y = 40 + Math.random() * (t - 100), Sr(this.tmpPos, 16, this.islets), this.world.add(n, mi, {
					x: this.tmpPos.x,
					y: this.tmpPos.y,
					depth: this.tmpPos.y
				}), this.world.add(n, hi, {
					vx: 0,
					vy: 0
				}), this.world.add(n, gi, {
					kx: 0,
					ky: 0
				});
			}
			this.pos = this.world.store(mi), this.vel = this.world.store(hi), this.knock = this.world.store(gi);
			for (let e = 0; e < 32; e++) this.bobs.push(this.blitter.create(0, 0, e % 2));
			this.setGoal(e * .72, t * .36);
		}
		setGoal(e, t) {
			if (this.goal.x = Math.max(28, Math.min(this.vw - 28, e)), this.goal.y = Math.max(36, Math.min(this.vh - 96, t)), Sr(this.goal, 18, this.islets), this.treatSprite && (this.treatSprite.x = this.goal.x, this.treatSprite.y = this.goal.y), !this.flowField) return;
			let n = `${Math.floor(this.goal.x / 24)},${Math.floor(this.goal.y / 24)}`;
			n !== this.lastGoalKey && (this.lastGoalKey = n, this.flowField.compute(0, this.goal.x, this.goal.y));
		}
		applyStepState(e, t) {
			this.root && (this.blitter.visible = e >= 1, this.treatSprite.visible = e >= 1, this.dialogGroup.visible = e >= 2, this.traceGroup.visible = e >= 3, this.heroOtter.setScale(e === 0 ? 1.65 : 1.22), t && (this.heroHopV = -230, this.particles.burst(this.heroOtter.x, this.heroOtter.y, {
				count: 22,
				speed: 155,
				color: 0xb5e853,
				color2: 0xfde047,
				size: 3.8,
				life: .48,
				shape: 1
			}), e >= 2 && (this.tweens.spring({
				from: .84,
				to: 1,
				velocity: 2.6,
				stiffness: 330,
				damping: 14,
				onUpdate: (e) => this.dialogGroup.setScale(e)
			}), this.juice.shake(.3)), e >= 3 && this.tweens.spring({
				from: .86,
				to: 1,
				velocity: 2.2,
				stiffness: 320,
				damping: 16,
				onUpdate: (e) => this.traceGroup.setScale(e)
			}), a && ii(e >= 2 ? l : c, 0, .24)));
		}
		onStageClick(e, t) {
			this.heroHopV = -260, this.score += 100, i >= 1 && this.setGoal(e, t), this.dialogText && this.dialogText.setText(`Collected Golden Shell! Score: ${this.score}\nClick anywhere to move the target`), this.particles.burst(e, t, {
				count: 24,
				speed: 170,
				color: 0xfde047,
				color2: 0xf472b6,
				size: 4,
				life: .5,
				shape: 1
			}), this.particles.burst(e, t, {
				count: 10,
				speed: 85,
				color: 3718648,
				size: 4.5,
				life: .52,
				shape: 2
			}), this.juice.shake(.32), a && ii(o, (e / Math.max(1, this.vw) - .5) * 1.1, .26);
		}
		update(e, t) {
			let n = Math.min(.05, Math.max(.001, t / 1e3)), r = e * .001;
			if (this.heroHopV += 680 * n, this.heroHopOffset += this.heroHopV * n, this.heroHopOffset > 0 && (this.heroHopOffset = 0, this.heroHopV = 0), this.heroOtter.y = this.heroBaseY + Math.sin(r * 3.4) * 5 + this.heroHopOffset, this.heroOtter.rotation = Math.sin(r * 2.6) * .07, i >= 1) {
				var _this$spatial;
				let e = this.world.count;
				(_this$spatial = this.spatial) === null || _this$spatial === void 0 ? void 0 : _this$spatial.rebuild(e, this.pos.x, this.pos.y);
				let t = Cr(n);
				for (let r = 0; r < e; r++) {
					var _this$flowField;
					let e = this.pos.x[r], i = this.pos.y[r], a = this.vel.vx[r], o = this.vel.vy[r], s = 0, c = 0, l = (_this$flowField = this.flowField) === null || _this$flowField === void 0 ? void 0 : _this$flowField.sample(0, e, i, this.goal.x, this.goal.y, void 0, { out: this.flowWp });
					if (l) {
						let t = l[0] - e, n = l[1] - i, r = Math.hypot(t, n) || 1;
						s = t / r, c = n / r;
					}
					let u = Math.hypot(this.goal.x - e, this.goal.y - i);
					u < 42 && u > 1 && (s = -(this.goal.y - i) / u, c = (this.goal.x - e) / u), this.spatial && (this.spatial.accumulateSeparation(r, e, i, 22, this.pos.x, this.pos.y, this.sepOut, 1), s += this.sepOut.x * 2, c += this.sepOut.y * 2), a += (s * 105 - a) * Math.min(1, n * 4.2), o += (c * 105 - o) * Math.min(1, n * 4.2), this.tmpKb.x = this.knock.kx[r], this.tmpKb.y = this.knock.ky[r], wr(this.tmpKb, t), this.knock.kx[r] = this.tmpKb.x, this.knock.ky[r] = this.tmpKb.y, e += (a + this.tmpKb.x) * n, i += (o + this.tmpKb.y) * n, this.tmpPos.x = e, this.tmpPos.y = i, Sr(this.tmpPos, 15, this.islets), this.pos.x[r] = Math.max(20, Math.min(this.vw - 20, this.tmpPos.x)), this.pos.y[r] = Math.max(30, Math.min(this.vh - 90, this.tmpPos.y)), this.pos.depth[r] = this.pos.y[r], this.vel.vx[r] = a, this.vel.vy[r] = o;
				}
				for (let t = 0; t < e; t++) this.sortBuf[t] = t;
				or(this.sortBuf, e, this.pos.depth);
				let i = this.textures.get(`kp-play`);
				for (let t = 0; t < e; t++) {
					let e = this.sortBuf[t], n = this.bobs[t];
					n && (n.frame = i.get(Math.floor(r * 4.5 + e) % 2), n.x = Math.round(this.pos.x[e] - 32), n.y = Math.round(this.pos.y[e] - 32));
				}
			}
			this.juice.tick(t, e);
			let a = this.cameras.main, o = a.width / 2, s = a.height / 2;
			a.setScroll(o / this.dpr - o + this.juice.ox, s / this.dpr - s + this.juice.oy);
			let c = this.bgGfx;
			c.clear(), c.fillStyle(i === 0 ? 2500918 : 1909294, 1), c.fillRect(0, 0, this.vw, this.vh), c.lineStyle(1, 3093830, .65);
			for (let e = 32; e < this.vw; e += 32) c.lineBetween(e, 0, e, this.vh);
			for (let e = 32; e < this.vh; e += 32) c.lineBetween(0, e, this.vw, e);
			if (i >= 1) for (let e of this.islets) c.lineStyle(2, 3718648, .25), c.strokeCircle(e.x, e.y, e.r + 6), c.fillStyle(5078095, 1), c.fillCircle(e.x, e.y, e.r), c.fillStyle(8702998, .85), c.fillCircle(e.x - 4, e.y - 4, e.r * .52);
			if (i >= 3 && (c.lineStyle(1.5, 0xc084fc, .75), c.strokeRect(10, 10, this.vw - 20, this.vh - 20)), this.particles.step(n), this.particleGfx.clear(), Or(this.particleGfx, this.particles, e), this.traceAccum += t, this.traceAccum >= 240 && i >= 3) {
				var _this$clock$simTimeMs, _this$clock;
				this.traceAccum = 0;
				let e = (((_this$clock$simTimeMs = (_this$clock = this.clock) === null || _this$clock === void 0 ? void 0 : _this$clock.simTimeMs) !== null && _this$clock$simTimeMs !== void 0 ? _this$clock$simTimeMs : 0) / 1e3).toFixed(1);
				this.traceText.setText(`● REC 60 FPS · ${e}s elapsed · 32 active entities\nBun / Node.js · Alpha overlay + FFmpeg 60 FPS composite\nClick anywhere inside the frame to interact while recording`);
			}
		}
	}
	let f = new d(), p = new Rn({
		type: 0,
		parent: e,
		width: Math.max(280, e.clientWidth || 480),
		height: Math.max(300, e.clientHeight || 410),
		backgroundColor: `#1d222e`,
		pixelArt: !0,
		antialias: !1,
		scene: f
	});
	function m(e, r = !0) {
		let a = Math.max(0, Math.min(3, e));
		a === i && r ? f.applyStepState(a, !0) : (i = a, t.forEach((e, t) => e.classList.toggle(`is-active`, t === a)), n && (n.textContent = u[a]), f.applyStepState(a, r));
	}
	if (t.forEach((e, t) => {
		e.addEventListener(`click`, () => m(t, !0));
	}), typeof IntersectionObserver == `function`) {
		let e = new IntersectionObserver((e) => {
			for (let t of e) if (t.isIntersecting && t.intersectionRatio >= .55) {
				let e = Number(t.target.dataset.kpStep || 0);
				e !== i && m(e, !0);
			}
		}, { threshold: [.55] });
		t.forEach((t) => e.observe(t));
	}
	return r === null || r === void 0 ? void 0 : r.addEventListener(`click`, () => {
		a = !a, r.classList.toggle(`is-active`, a), r.setAttribute(`aria-pressed`, a ? `true` : `false`), r.title = a ? `Sound: On` : `Sound: Muted`, a && ii(c, 0, .22);
	}), {
		game: p,
		scene: f,
		selectStep: m
	};
}
document.readyState === `loading` ? document.addEventListener(`DOMContentLoaded`, () => bi(), { once: !0 }) : bi();
export { g as a, u as c, i as d, a as i, f as l, k as n, s as o, j as r, o as s, w as t, h as u };
