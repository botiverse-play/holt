var e = {}, t = new Set(), n = new WeakSet(), r = !0, i = void 0, a = !1;
function o(e) {
	var _r, _e$prefetchAll, _i, _e$defaultStrategy;
	a || (a = !0, (_r = r) !== null && _r !== void 0 ? _r : r = (_e$prefetchAll = e === null || e === void 0 ? void 0 : e.prefetchAll) !== null && _e$prefetchAll !== void 0 ? _e$prefetchAll : !1, (_i = i) !== null && _i !== void 0 ? _i : i = (_e$defaultStrategy = e === null || e === void 0 ? void 0 : e.defaultStrategy) !== null && _e$defaultStrategy !== void 0 ? _e$defaultStrategy : `hover`, s(), c(), l(), d());
}
function s() {
	for (let e of [`touchstart`, `mousedown`]) document.addEventListener(e, (e) => {
		let t = e.target.closest(`a`);
		m(t, `tap`) && f(t.href, { ignoreSlowConnection: !0 });
	}, { passive: !0 });
}
function c() {
	let e;
	document.body.addEventListener(`focusin`, (e) => {
		let n = e.target.closest(`a`);
		m(n, `hover`) && t(n.href);
	}, { passive: !0 }), document.body.addEventListener(`focusout`, r, { passive: !0 }), g(() => {
		for (let e of document.getElementsByTagName(`a`)) n.has(e) || m(e, `hover`) && (n.add(e), e.addEventListener(`mouseenter`, (e) => t(e.currentTarget.href), { passive: !0 }), e.addEventListener(`mouseleave`, r, { passive: !0 }));
	});
	function t(t) {
		e && clearTimeout(e), e = setTimeout(() => {
			f(t);
		}, 80);
	}
	function r() {
		e && (e = (clearTimeout(e), 0));
	}
}
function l() {
	let e;
	g(() => {
		var _e;
		for (let t of document.getElementsByTagName(`a`)) n.has(t) || m(t, `viewport`) && (n.add(t), (_e = e) !== null && _e !== void 0 ? _e : e = u(), e.observe(t));
	});
}
function u() {
	let e = new WeakMap();
	return new IntersectionObserver((t, n) => {
		for (let r of t) {
			let t = r.target, i = e.get(t);
			r.isIntersecting ? (i && clearTimeout(i), e.set(t, setTimeout(() => {
				n.unobserve(t), e.delete(t), f(t.href);
			}, 300))) : i && (clearTimeout(i), e.delete(t));
		}
	});
}
function d() {
	g(() => {
		for (let e of document.getElementsByTagName(`a`)) m(e, `load`) && f(e.href);
	});
}
function f(n, r) {
	var _r$ignoreSlowConnecti;
	n = n.replace(/#.*/, ``);
	let i = (_r$ignoreSlowConnecti = r === null || r === void 0 ? void 0 : r.ignoreSlowConnection) !== null && _r$ignoreSlowConnecti !== void 0 ? _r$ignoreSlowConnecti : !1;
	if (p(n, i)) {
		var _document$createEleme, _document$createEleme2;
		if (t.add(n), (_document$createEleme = document.createElement(`link`).relList) === null || _document$createEleme === void 0 || (_document$createEleme2 = _document$createEleme.supports) === null || _document$createEleme2 === void 0 ? void 0 : _document$createEleme2.call(_document$createEleme, `prefetch`)) {
			let e = document.createElement(`link`);
			e.rel = `prefetch`, e.setAttribute(`href`, n), document.head.append(e);
		} else {
			let t = new Headers();
			for (let [n, r] of Object.entries(e)) t.set(n, r);
			fetch(n, {
				priority: `low`,
				headers: t
			}).catch(() => {});
		}
	}
}
function p(e, n) {
	if (!navigator.onLine || !n && h()) return !1;
	try {
		let n = new URL(e, location.href);
		return location.origin === n.origin && (location.pathname !== n.pathname || location.search !== n.search) && !t.has(e);
	} catch {}
	return !1;
}
function m(e, t) {
	if ((e === null || e === void 0 ? void 0 : e.tagName) !== `A`) return !1;
	let n = e.dataset.astroPrefetch;
	return n === `false` ? !1 : t === `tap` && (n != null || r) && h() ? !0 : n == null && r || n === `` ? t === i : n === t;
}
function h() {
	if (`connection` in navigator) {
		let e = navigator.connection;
		return e.saveData || /2g/.test(e.effectiveType);
	}
	return !1;
}
function g(e) {
	e();
	let t = !1;
	document.addEventListener(`astro:page-load`, () => {
		t ? e() : t = !0;
	}), new MutationObserver((t) => {
		var _t$querySelector;
		for (let n of t) for (let t of n.addedNodes) if (t instanceof Element && (t.tagName === `A` || ((_t$querySelector = t.querySelector) === null || _t$querySelector === void 0 ? void 0 : _t$querySelector.call(t, `a`)))) {
			e();
			return;
		}
	}).observe(document.body, {
		childList: !0,
		subtree: !0
	});
}
o();
