"use strict";
/*
 * The Banner of Students — simple extensions.
 *
 * A tiny extension system: built-in mini-tools you can switch on/off in
 * Settings, plus custom extensions you write yourself (name + JavaScript,
 * stored only in your browser). Enabled extensions show as buttons in a
 * dock at the bottom-left; click one to open its widget.
 *
 * Custom extension code runs in this page with a small API:
 *   BannerExt.addWidget(title, html) -> element you can fill
 *   BannerExt.toast(message)
 *   BannerExt.store.get(key) / .set(key, value)  (namespaced storage)
 * Only run code you wrote or trust — it has the same access as the page.
 */
(function () {
	const ENABLED_KEY = "banner.extensions"; // {id: true}
	const CUSTOM_KEY = "banner.customExtensions"; // [{name, code, enabled}]

	function get(key, fallback) {
		try {
			const v = localStorage.getItem(key);
			return v === null ? fallback : v;
		} catch {
			return fallback;
		}
	}
	function set(key, value) {
		try {
			if (value === null) localStorage.removeItem(key);
			else localStorage.setItem(key, value);
		} catch { /* storage blocked */ }
	}
	function enabledMap() {
		try {
			return JSON.parse(get(ENABLED_KEY, "{}")) || {};
		} catch {
			return {};
		}
	}
	function customList() {
		try {
			const v = JSON.parse(get(CUSTOM_KEY, "[]"));
			return Array.isArray(v) ? v : [];
		} catch {
			return [];
		}
	}

	/* ---------------- dock + widgets ---------------- */
	const dock = document.createElement("div");
	dock.className = "ext-dock";
	document.body.appendChild(dock);

	const widgets = {}; // id -> {el, cleanup}
	function addWidget(id, title, build) {
		if (widgets[id]) {
			widgets[id].el.classList.toggle("hidden");
			return widgets[id].el;
		}
		const el = document.createElement("div");
		el.className = "ext-widget";
		el.innerHTML =
			'<div class="ext-widget-head"><strong></strong>' +
			'<button type="button" class="ai-link-btn ext-close">✕</button></div>' +
			'<div class="ext-widget-body"></div>';
		el.querySelector("strong").textContent = title;
		el.querySelector(".ext-close").addEventListener("click", () => el.classList.add("hidden"));
		document.body.appendChild(el);
		const cleanup = build(el.querySelector(".ext-widget-body")) || null;
		widgets[id] = { el, cleanup };
		return el;
	}

	function toast(message) {
		const el = document.createElement("div");
		el.className = "ext-toast";
		el.textContent = message;
		document.body.appendChild(el);
		setTimeout(() => el.remove(), 3200);
	}

	function dockButton(id, icon, label, onClick) {
		const btn = document.createElement("button");
		btn.type = "button";
		btn.className = "ext-dock-btn";
		btn.title = label;
		btn.setAttribute("aria-label", label);
		btn.textContent = icon;
		btn.addEventListener("click", onClick);
		dock.appendChild(btn);
		return btn;
	}

	/* ---------------- built-in catalog ---------------- */
	const CATALOG = [
		{
			id: "clock", icon: "🕐", name: "Clock",
			desc: "Time and date, always one tap away.",
			open() {
				addWidget("clock", "🕐 Clock", (body) => {
					const render = () => {
						const now = new Date();
						body.innerHTML =
							'<div class="ext-big">' +
							now.toLocaleTimeString([], { hour: "numeric", minute: "2-digit", second: "2-digit" }) +
							'</div><div class="ext-sub">' +
							now.toLocaleDateString([], { weekday: "long", month: "long", day: "numeric", year: "numeric" }) +
							"</div>";
					};
					render();
					const t = setInterval(render, 1000);
					return () => clearInterval(t);
				});
			},
		},
		{
			id: "notes", icon: "📝", name: "Sticky notes",
			desc: "A note pad that saves itself on this device.",
			open() {
				addWidget("notes", "📝 Sticky notes", (body) => {
					body.innerHTML = '<textarea class="ext-notes" placeholder="Type here — it saves automatically…"></textarea>';
					const area = body.querySelector("textarea");
					area.value = get("banner.ext.notes", "");
					area.addEventListener("input", () => set("banner.ext.notes", area.value));
				});
			},
		},
		{
			id: "pomodoro", icon: "🍅", name: "Focus timer",
			desc: "25-minute focus timer with a break reminder.",
			open() {
				addWidget("pomodoro", "🍅 Focus timer", (body) => {
					let left = 25 * 60;
					let timer = null;
					body.innerHTML =
						'<div class="ext-big">25:00</div>' +
						'<div class="ext-row">' +
						'<button type="button" class="set-btn" data-act="start">Start</button>' +
						'<button type="button" class="set-btn" data-act="reset">Reset</button></div>' +
						'<div class="ext-sub">Focus for 25, break for 5.</div>';
					const display = body.querySelector(".ext-big");
					const render = () => {
						display.textContent =
							String(Math.floor(left / 60)).padStart(2, "0") + ":" +
							String(left % 60).padStart(2, "0");
					};
					body.querySelector('[data-act="start"]').addEventListener("click", (e) => {
						if (timer) {
							clearInterval(timer); timer = null;
							e.target.textContent = "Start";
							return;
						}
						e.target.textContent = "Pause";
						timer = setInterval(() => {
							left--;
							render();
							if (left <= 0) {
								clearInterval(timer); timer = null;
								toast("🍅 Focus done — take a 5-minute break!");
								left = 25 * 60; render();
								e.target.textContent = "Start";
							}
						}, 1000);
					});
					body.querySelector('[data-act="reset"]').addEventListener("click", () => {
						if (timer) clearInterval(timer);
						timer = null; left = 25 * 60; render();
					});
					return () => { if (timer) clearInterval(timer); };
				});
			},
		},
		{
			id: "calculator", icon: "🧮", name: "Calculator",
			desc: "Quick maths without leaving the page.",
			open() {
				addWidget("calculator", "🧮 Calculator", (body) => {
					body.innerHTML =
						'<input class="ext-calc-input" type="text" placeholder="e.g. (4+5)*2" spellcheck="false">' +
						'<div class="ext-big ext-calc-out">= ?</div>';
					const input = body.querySelector("input");
					const out = body.querySelector(".ext-calc-out");
					input.addEventListener("input", () => {
						const expr = input.value.trim();
						if (!expr) { out.textContent = "= ?"; return; }
						if (!/^[\d\s+\-*/%^().]+$/.test(expr)) {
							out.textContent = "Numbers and + - * / % ^ ( ) only";
							return;
						}
						try {
							const v = Function('"use strict";return(' +
								expr.replace(/\^/g, "**") + ")")();
							out.textContent = "= " + (Number.isInteger(v) ? v.toLocaleString() : Math.round(v * 1e10) / 1e10);
						} catch {
							out.textContent = "…";
						}
					});
					input.focus();
				});
			},
		},
		{
			id: "fps", icon: "📈", name: "FPS counter",
			desc: "Frames per second overlay — handy in games.",
			open() {
				addWidget("fps", "📈 FPS", (body) => {
					body.innerHTML = '<div class="ext-big">—</div><div class="ext-sub">frames per second</div>';
					const display = body.querySelector(".ext-big");
					let frames = 0;
					let last = performance.now();
					let raf;
					const loop = (now) => {
						frames++;
						if (now - last >= 500) {
							display.textContent = Math.round(frames * 1000 / (now - last));
							frames = 0; last = now;
						}
						raf = requestAnimationFrame(loop);
					};
					raf = requestAnimationFrame(loop);
					return () => cancelAnimationFrame(raf);
				});
			},
		},
		{
			id: "playtime", icon: "⏱️", name: "Playtime tracker",
			desc: "Tracks how long you've spent on the Banner today.",
			open() {
				addWidget("playtime", "⏱️ Playtime", (body) => {
					const render = () => {
						const mins = Math.floor((parseInt(get("banner.ext.playtimeMs", "0"), 10) || 0) / 60000);
						body.innerHTML =
							'<div class="ext-big">' + Math.floor(mins / 60) + "h " + (mins % 60) + "m</div>" +
							'<div class="ext-sub">total time on the Banner (this device)</div>';
					};
					render();
					const t = setInterval(render, 15000);
					return () => clearInterval(t);
				});
			},
		},
		{
			id: "dice", icon: "🎲", name: "Dice & coin",
			desc: "Roll dice or flip a coin.",
			open() {
				addWidget("dice", "🎲 Dice & coin", (body) => {
					body.innerHTML =
						'<div class="ext-big">🎲</div>' +
						'<div class="ext-row">' +
						'<button type="button" class="set-btn" data-act="die">Roll d6</button>' +
						'<button type="button" class="set-btn" data-act="coin">Flip coin</button></div>';
					const display = body.querySelector(".ext-big");
					body.querySelector('[data-act="die"]').addEventListener("click", () => {
						display.textContent = "🎲 " + (1 + Math.floor(Math.random() * 6));
					});
					body.querySelector('[data-act="coin"]').addEventListener("click", () => {
						display.textContent = "🪙 " + (Math.random() < 0.5 ? "Heads" : "Tails");
					});
				});
			},
		},
		{
			id: "shortcuts", icon: "⌨️", name: "Shortcut helper",
			desc: "The Banner's keyboard shortcuts in one place.",
			open() {
				addWidget("shortcuts", "⌨️ Shortcuts", (body) => {
					const key = window.BannerCloak ? window.BannerCloak.panicKey() : "`";
					body.innerHTML =
						'<div class="ext-sub" style="text-align:left;line-height:1.9">' +
						"<b>" + key + "</b> — panic jump<br>" +
						"<b>Esc</b> — close AI panel / leave embed<br>" +
						"<b>Enter</b> — go (search box &amp; address bar)<br>" +
						"<b>Shift+Enter</b> — new line in AI chat</div>";
				});
			},
		},
	];

	// Playtime accumulates whenever the extension is enabled.
	if (enabledMap().playtime) {
		setInterval(() => {
			const cur = parseInt(get("banner.ext.playtimeMs", "0"), 10) || 0;
			set("banner.ext.playtimeMs", String(cur + 15000));
		}, 15000);
	}

	/* ---------------- custom extensions ---------------- */
	window.BannerExt = {
		addWidget(title, html) {
			const id = "custom-" + title;
			const el = addWidget(id, title, (body) => { body.innerHTML = html || ""; });
			return el.querySelector(".ext-widget-body");
		},
		toast,
		store: {
			get: (key) => get("banner.ext.custom." + key, null),
			set: (key, value) => set("banner.ext.custom." + key, value),
		},
	};

	function runCustom(ext) {
		try {
			Function('"use strict";\n' + ext.code)();
		} catch (err) {
			toast('Extension "' + ext.name + '" error: ' + err.message);
		}
	}

	/* ---------------- boot dock ---------------- */
	const enabled = enabledMap();
	for (const ext of CATALOG) {
		if (enabled[ext.id]) dockButton(ext.id, ext.icon, ext.name, () => ext.open());
	}
	for (const ext of customList()) {
		if (ext.enabled) {
			dockButton("custom-" + ext.name, "🧩", ext.name, () => runCustom(ext));
		}
	}
	if (!dock.children.length) dock.remove();

	window.BannerExtensions = {
		catalog: CATALOG.map(({ id, icon, name, desc }) => ({ id, icon, name, desc })),
		enabledMap,
		setEnabled(id, on) {
			const map = enabledMap();
			if (on) map[id] = true;
			else delete map[id];
			set(ENABLED_KEY, JSON.stringify(map));
		},
		customList,
		saveCustom(list) {
			set(CUSTOM_KEY, JSON.stringify(list));
		},
	};
})();
