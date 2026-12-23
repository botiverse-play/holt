var e = `_top`, t = class extends HTMLElement {
	set current(e) {
		e !== this._current && (this._current && this._current.removeAttribute(`aria-current`), e.setAttribute(`aria-current`, `true`), this._current = e);
	}
	constructor() {
		var _super = (..._args) => (super(..._args), this._current = this.querySelector(`a[aria-current="true"]`), this.minH = parseInt(this.dataset.minH || `2`, 10), this.maxH = parseInt(this.dataset.maxH || `3`, 10), this.tocHeadingSelector = `h1#${e},:where(${[...Array.from({ length: 1 + this.maxH - this.minH }).map((e, t) => `h${this.minH + t}`)].join()})[id]`, this.onIdle = (e) => (window.requestIdleCallback || ((e) => setTimeout(e, 1)))(e), this.init = () => {
			let t = [...this.querySelectorAll(`a`)], n = (e) => e.matches(this.tocHeadingSelector), r = (t) => {
				for (; t;) {
					var _i;
					if (t.matches(`.sl-markdown-content, main > *`)) return document.getElementById(e);
					if (n(t)) return t;
					let r = t.querySelector(this.tocHeadingSelector);
					if (r) return r;
					let i = t.previousElementSibling;
					for (; i === null || i === void 0 ? void 0 : i.lastElementChild;) i = i.lastElementChild;
					t = (_i = i) !== null && _i !== void 0 ? _i : t.parentElement;
				}
				return null;
			}, i = (e) => {
				for (let { isIntersecting: n, target: i } of e) {
					if (!n) continue;
					let e = r(i);
					if (!e) continue;
					let a = t.find((t) => t.hash === `#` + encodeURIComponent(e.id));
					if (a) {
						this.current = a;
						break;
					}
				}
			}, a = document.querySelectorAll([
				`main :where(${this.tocHeadingSelector})`,
				`main :where(${this.tocHeadingSelector}, .sl-heading-wrapper) ~ *:not(:has(${this.tocHeadingSelector}))`,
				`main .sl-markdown-content > *:not(:has(${this.tocHeadingSelector}))`,
				`main > *:not(:has(${this.tocHeadingSelector}))`
			].join()), o, s = () => {
				o || (o = new IntersectionObserver(i, { rootMargin: this.getRootMargin() }), a.forEach((e) => o.observe(e)));
			};
			s();
			let c;
			window.addEventListener(`resize`, () => {
				o && (o = (o.disconnect(), void 0)), clearTimeout(c), c = setTimeout(() => this.onIdle(s), 200);
			});
		}, this);
		_super(), this.onIdle(() => this.init());
	}
	getRootMargin() {
		var _document$querySelect, _this$querySelector;
		let e = (((_document$querySelect = document.querySelector(`header`)) === null || _document$querySelect === void 0 ? void 0 : _document$querySelect.getBoundingClientRect().height) || 0) + (((_this$querySelector = this.querySelector(`summary`)) === null || _this$querySelector === void 0 ? void 0 : _this$querySelector.getBoundingClientRect().height) || 0) + 32;
		return `-${e}px 0% ${e + 53 - document.documentElement.clientHeight}px`;
	}
};
customElements.define(`starlight-toc`, t);
export { t };
