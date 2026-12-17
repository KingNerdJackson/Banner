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
	function chewieUnlocked() { return get("banner.chewieUnlocked", "") === "1"; }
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
		btn.dataset.ext = id;
		btn.title = label;
		btn.setAttribute("aria-label", label);
		btn.innerHTML = icon;
		btn.addEventListener("click", onClick);
		dock.appendChild(btn);
		return btn;
	}


	/* Custom hand-drawn icons (no plain emoji in buttons). */
	const ICON = {
		clock: '<svg class="ext-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/></svg>',
		note: '<svg class="ext-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 3h9l4 4v14a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1Z"/><path d="M15 3v4h4M9 12h6M9 16h6"/></svg>',
		timer: '<svg class="ext-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 2h4M12 6v6l3 2"/><circle cx="12" cy="14" r="8"/></svg>',
		calc: '<svg class="ext-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8.5 7h7"/><circle cx="8.5" cy="12" r="0.6" fill="currentColor"/><circle cx="12" cy="12" r="0.6" fill="currentColor"/><circle cx="15.5" cy="12" r="0.6" fill="currentColor"/><circle cx="8.5" cy="16" r="0.6" fill="currentColor"/><circle cx="12" cy="16" r="0.6" fill="currentColor"/><circle cx="15.5" cy="16" r="0.6" fill="currentColor"/></svg>',
		chart: '<svg class="ext-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20V4"/><path d="m6 15 4-5 3.5 3L19 6"/><path d="M15 6h4v4"/></svg>',
		stopwatch: '<svg class="ext-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 2h6M12 6v5l3 2"/><circle cx="12" cy="14" r="8"/></svg>',
		dice: '<svg class="ext-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="3"/><circle cx="9" cy="9" r="1" fill="currentColor"/><circle cx="15" cy="9" r="1" fill="currentColor"/><circle cx="12" cy="12" r="1" fill="currentColor"/><circle cx="9" cy="15" r="1" fill="currentColor"/><circle cx="15" cy="15" r="1" fill="currentColor"/></svg>',
		keyboard: '<svg class="ext-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2.5" y="6" width="19" height="12" rx="2"/><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M6 14h.01M18 14h.01M9 14h6"/></svg>',
		paw: '<svg viewBox="0 0 24 24" fill="currentColor"><ellipse cx="12" cy="15.5" rx="4.6" ry="3.8"/><circle cx="5.6" cy="10.5" r="2"/><circle cx="9.2" cy="7.6" r="2.1"/><circle cx="14.8" cy="7.6" r="2.1"/><circle cx="18.4" cy="10.5" r="2"/></svg>',
		puzzle: '<svg class="ext-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 3a2 2 0 0 1 4 0v2h3a2 2 0 0 1 2 2v3h2a2 2 0 0 1 0 4h-2v3a2 2 0 0 1-2 2h-3v-2a2 2 0 0 0-4 0v2H7a2 2 0 0 1-2-2v-3H3a2 2 0 0 1 0-4h2V7a2 2 0 0 1 2-2h3V3Z" transform="translate(-1 0)"/></svg>',
		file: '<svg class="ext-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 3h8l5 5v13a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1Z"/><path d="M14 3v5h5M9 13h6M9 17h6"/></svg>',
		bulb: '<svg class="ext-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 1 3.5 10.9c-.7.5-1 1.2-1 2.1h-5c0-.9-.3-1.6-1-2.1A6 6 0 0 1 12 3Z"/></svg>',
		gamepad: '<svg class="ext-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 12h4M8 10v4"/><circle cx="15" cy="13" r="1" fill="currentColor"/><circle cx="18" cy="10" r="1" fill="currentColor"/><path d="M17.3 5H6.7a4.7 4.7 0 0 0-4.6 5.6l.9 4.5A3 3 0 0 0 5.9 17.6c.8 0 1.6-.4 2.1-1L9.4 15h5.2l1.4 1.6c.5.6 1.3 1 2.1 1a3 3 0 0 0 2.9-2.5l.9-4.5A4.7 4.7 0 0 0 17.3 5Z"/></svg>',
		help: '<svg class="ext-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M9.5 9.3A2.6 2.6 0 1 1 12 12.4V14"/><circle cx="12" cy="17.2" r="0.6" fill="currentColor"/></svg>',
		shield: '<svg class="ext-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 22s8-3.6 8-10V5l-8-3-8 3v7c0 6.4 8 10 8 10Z"/></svg>',
		image: '<svg class="ext-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="1.6"/><path d="m4 18 5-5 3 3 3.5-3.5L20 17"/></svg>',
		flag: '<svg class="ext-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 22V3"/><path d="M5 4c4-2.2 7 2.2 11 0v8c-4 2.2-7-2.2-11 0"/></svg>',
		sliders: '<svg class="ext-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2.2"/><circle cx="9" cy="17" r="2.2"/></svg>',
		lock: '<svg class="ext-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/><circle cx="12" cy="15.5" r="1.2" fill="currentColor"/></svg>',
	};

	/* ---------------- built-in catalog ---------------- */
	const CATALOG = [
		{
			id: "clock", icon: ICON.clock, name: "Clock",
			desc: "Time and date, always one tap away.",
			open() {
				addWidget("clock", "Clock", (body) => {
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
			id: "notes", icon: ICON.note, name: "Sticky notes",
			desc: "A note pad that saves itself on this device.",
			open() {
				addWidget("notes", "Sticky notes", (body) => {
					body.innerHTML = '<textarea class="ext-notes" placeholder="Type here — it saves automatically…"></textarea>';
					const area = body.querySelector("textarea");
					area.value = get("banner.ext.notes", "");
					area.addEventListener("input", () => set("banner.ext.notes", area.value));
				});
			},
		},
		{
			id: "pomodoro", icon: ICON.timer, name: "Focus timer",
			desc: "25-minute focus timer with a break reminder.",
			open() {
				addWidget("pomodoro", "Focus timer", (body) => {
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
								toast("Focus done — take a 5-minute break!");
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
			id: "calculator", icon: ICON.calc, name: "Calculator",
			desc: "Quick maths without leaving the page.",
			open() {
				addWidget("calculator", "Calculator", (body) => {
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
			id: "fps", icon: ICON.chart, name: "FPS counter",
			desc: "Frames per second overlay — handy in games.",
			open() {
				addWidget("fps", "FPS counter", (body) => {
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
			id: "playtime", icon: ICON.stopwatch, name: "Playtime tracker",
			desc: "Tracks how long you've spent on the Banner today.",
			open() {
				addWidget("playtime", "Playtime", (body) => {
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
			id: "dice", icon: ICON.dice, name: "Dice & coin",
			desc: "Roll dice or flip a coin.",
			open() {
				addWidget("dice", "Dice & coin", (body) => {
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
			id: "shortcuts", icon: ICON.keyboard, name: "Shortcut helper",
			desc: "The Banner's keyboard shortcuts in one place.",
			open() {
				addWidget("shortcuts", "Shortcuts", (body) => {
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
		{
			id: "chewie", icon: ICON.paw, name: "Chewie",
			desc: "Your virtual pet doodle. Pet, feed, play ball, sleep.",
			secret: true,
			open() {
				addWidget("chewie", "Chewie", (body) => {
					body.innerHTML =
						'<canvas id="vp-c" width="260" height="240" style="display:block;margin:0 auto;background:transparent"></canvas>' +
						'<div id="vp-meters" style="font-size:13px;text-align:center"></div>' +
						'<div style="display:flex;gap:6px;justify-content:center;margin-top:6px;flex-wrap:wrap">' +
						'<button id="vp-pet">Pet</button><button id="vp-feed">Feed</button>' +
						'<button id="vp-play">Play ball</button><button id="vp-sleep">Sleep</button></div>';
					const cv = body.querySelector("#vp-c"), ctx = cv.getContext("2d");
					let happy = Number(get("banner.ext.chewie.happy", null) || 70);
					let hunger = Number(get("banner.ext.chewie.hunger", null) || 60);
					let state = "idle", stateUntil = 0, hearts = [], ball = null;
					function save() { set("banner.ext.chewie.happy", String(happy)); set("banner.ext.chewie.hunger", String(hunger)); }
					function meters() { body.querySelector("#vp-meters").textContent =
					  "Happiness " + Math.round(happy) + "% · Fullness " + Math.round(hunger) + "%"; }
					function setState(s, ms) { state = s; stateUntil = Date.now() + ms; }
					body.querySelector("#vp-pet").onclick = () => {
					  if (state === "sleep") return toast("Shh — he is sleeping");
					  setState("happy", 1600); happy = Math.min(100, happy + 8); save(); meters();
					  for (let i = 0; i < 6; i++) hearts.push({ x: 130 + (Math.random() * 70 - 35), y: 80, vy: -0.8 - Math.random(), life: 70 });
					};
					body.querySelector("#vp-feed").onclick = () => {
					  if (state === "sleep") return toast("Shh — he is sleeping");
					  setState("eat", 2200); hunger = Math.min(100, hunger + 30); happy = Math.min(100, happy + 4); save(); meters();
					};
					body.querySelector("#vp-play").onclick = () => {
					  if (state === "sleep") return toast("Shh — he is sleeping");
					  setState("play", 2400); ball = { x: 30, y: 60, vx: 3.4, vy: 0 };
					  happy = Math.min(100, happy + 10); hunger = Math.max(0, hunger - 5); save(); meters();
					};
					body.querySelector("#vp-sleep").onclick = (e) => {
					  if (state === "sleep") { state = "idle"; e.target.textContent = "Sleep"; }
					  else { state = "sleep"; stateUntil = Infinity; e.target.textContent = "Wake up"; }
					};
					cv.onclick = () => body.querySelector("#vp-pet").click();
					// Realistic Chewie: layered curly fur, shading, shiny nose.
					function rng(seed) {
						let n = seed * 7919 + 13;
						return () => { n = (n * 16807) % 2147483647; return n / 2147483647; };
					}
					const TONES = ["#e6d7bf", "#d9c6a8", "#c9b18d", "#b89a74", "#efe3cd", "#a98a64"];
					function furPatch(cx, cy, rx, ry, seed, count, curl) {
						const r = rng(seed);
						const g = ctx.createRadialGradient(cx - rx * 0.3, cy - ry * 0.4, 6, cx, cy, Math.max(rx, ry) * 1.15);
						g.addColorStop(0, "#f0e2c9"); g.addColorStop(0.55, "#dcc7a6"); g.addColorStop(1, "#b3946e");
						ctx.fillStyle = g;
						ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, 7); ctx.fill();
						ctx.save();
						ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, 7); ctx.clip();
						for (let i = 0; i < count; i++) {
							const a = r() * Math.PI * 2, d = Math.sqrt(r());
							const x = cx + Math.cos(a) * rx * d, y = cy + Math.sin(a) * ry * d;
							const len = (curl || 9) * (0.6 + r() * 0.9);
							const dir = Math.atan2(y - cy, x - cx) + (r() - 0.5) * 1.6;
							ctx.strokeStyle = TONES[(r() * TONES.length) | 0];
							ctx.globalAlpha = 0.5 + r() * 0.5;
							ctx.lineWidth = 1.6 + r() * 1.8;
							ctx.beginPath();
							ctx.moveTo(x, y);
							ctx.quadraticCurveTo(
								x + Math.cos(dir + 0.9) * len * 0.6, y + Math.sin(dir + 0.9) * len * 0.6 + 2,
								x + Math.cos(dir) * len, y + Math.sin(dir) * len + 3);
							ctx.stroke();
						}
						ctx.restore();
						ctx.globalAlpha = 1;
					}
					function softEllipse(cx, cy, rx, ry, c0, c1) {
						const g = ctx.createRadialGradient(cx - rx * 0.3, cy - ry * 0.4, 4, cx, cy, Math.max(rx, ry) * 1.2);
						g.addColorStop(0, c0); g.addColorStop(1, c1);
						ctx.fillStyle = g;
						ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, 7); ctx.fill();
					}
					let t = 0;
					function draw() {
						t++;
						if (state !== "sleep" && Date.now() > stateUntil) state = "idle";
						ctx.clearRect(0, 0, 260, 240);
						const breathe = Math.sin(t / 28) * 1.6;
						const jump = state === "happy" ? Math.abs(Math.sin(t / 7)) * 18 : state === "play" ? Math.abs(Math.sin(t / 6)) * 11 : 0;
						const headDown = state === "eat" ? 22 + Math.sin(t / 5) * 5 : state === "sleep" ? 13 : 0;
						const wag = Math.sin(t / (state === "happy" || state === "play" ? 3 : 9)) * 0.5;
						const cx = 130, baseY = 208 - jump;
						// soft ground shadow (him only, no room)
						ctx.fillStyle = "rgba(0,0,0,0.22)";
						ctx.beginPath(); ctx.ellipse(cx, 224, 62 - jump * 0.7, 9, 0, 0, 7); ctx.fill();
						// tail behind body
						ctx.save(); ctx.translate(cx + 50, baseY - 34); ctx.rotate(-0.75 + wag);
						furPatch(20, 0, 26, 12, 21, 90, 8); ctx.restore();
						// haunches + sitting body
						furPatch(cx - 42, baseY - 26, 26, 34, 22, 150, 10);
						furPatch(cx + 42, baseY - 26, 26, 34, 23, 150, 10);
						furPatch(cx, baseY - 56 + breathe * 0.4, 50, 58, 24, 320, 11);
						// white chest patch like his photo
						softEllipse(cx, baseY - 44, 23, 34, "#faf3e6", "#e3d5bc");
						furPatch(cx, baseY - 44, 20, 30, 25, 60, 7);
						softEllipse(cx, baseY - 48, 15, 24, "rgba(250,243,230,0.85)", "rgba(227,213,188,0.4)");
						// front legs + paws with toe lines
						furPatch(cx - 25, baseY - 20, 13, 30, 26, 130, 9);
						furPatch(cx + 25, baseY - 20, 13, 30, 27, 130, 9);
						for (const dx of [-27, 27]) {
							softEllipse(cx + dx, baseY + 8, 16, 9, "#e9dbc2", "#bfa37c");
							ctx.strokeStyle = "rgba(120,95,64,0.55)"; ctx.lineWidth = 1.4;
							for (const toe of [-6, 0, 6]) {
								ctx.beginPath();
								ctx.moveTo(cx + dx + toe, baseY + 3);
								ctx.lineTo(cx + dx + toe, baseY + 11);
								ctx.stroke();
							}
						}
						// long floppy ears
						const earFlop = state === "happy" ? Math.sin(t / 7) * 5 : Math.sin(t / 30) * 1.6;
						const hy = baseY - 140 + headDown + breathe;
						furPatch(cx - 46, hy + 16 + earFlop, 17, 38, 28, 220, 11);
						furPatch(cx + 46, hy + 16 - earFlop, 17, 38, 29, 220, 11);
						// head + topknot curls
						furPatch(cx, hy, 45, 42, 30, 380, 10);
						furPatch(cx, hy - 34, 34, 18, 31, 200, 9);
						// muzzle + white chin beard
						softEllipse(cx, hy + 20, 25, 19, "#f7efdd", "#dcc7a6");
						furPatch(cx, hy + 26, 20, 14, 32, 90, 7);
						softEllipse(cx, hy + 30, 13, 9, "#fdf8ec", "#e8dcc4");
						// shiny black nose
						softEllipse(cx, hy + 9, 10.5, 8, "#3a3a42", "#0c0c10");
						ctx.fillStyle = "rgba(255,255,255,0.75)";
						ctx.beginPath(); ctx.ellipse(cx - 3.5, hy + 6, 3.4, 2.1, -0.5, 0, 7); ctx.fill();
						// mouth
						ctx.strokeStyle = "rgba(90,68,44,0.8)"; ctx.lineWidth = 2; ctx.lineCap = "round";
						ctx.beginPath(); ctx.moveTo(cx, hy + 17); ctx.lineTo(cx, hy + 22); ctx.stroke();
						ctx.beginPath(); ctx.arc(cx - 7, hy + 20, 7, 0.1 * Math.PI, 0.75 * Math.PI); ctx.stroke();
						ctx.beginPath(); ctx.arc(cx + 7, hy + 20, 7, 0.25 * Math.PI, 0.9 * Math.PI); ctx.stroke();
						if (state === "happy" || state === "eat") {
							softEllipse(cx, hy + 30, 7, 9, "#ff9db4", "#e56b8c"); // tongue
						}
						// eyes: dark, glossy, with lids when blinking/sleeping
						const blink = state === "sleep" || (t % 190) > 182;
						for (const dx of [-19, 19]) {
							if (blink) {
								ctx.strokeStyle = "#4a3826"; ctx.lineWidth = 2.6;
								ctx.beginPath(); ctx.arc(cx + dx, hy - 14, 7, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
							} else {
								softEllipse(cx + dx, hy - 13, 6.4, 7.4, "#4a3421", "#140d07");
								ctx.fillStyle = "#fff";
								ctx.beginPath(); ctx.arc(cx + dx + 2.2, hy - 16, 2, 0, 7); ctx.fill();
								ctx.beginPath(); ctx.arc(cx + dx - 2, hy - 10.5, 1.1, 0, 7); ctx.fill();
								ctx.strokeStyle = "rgba(74,56,38,0.65)"; ctx.lineWidth = 2;
								ctx.beginPath(); ctx.arc(cx + dx, hy - 15, 7.6, 1.15 * Math.PI, 1.85 * Math.PI); ctx.stroke();
							}
							// shaggy brow
							furPatch(cx + dx, hy - 25, 11, 6, 40 + dx, 40, 6);
						}
						// blue collar + gold tag (like his photo)
						ctx.fillStyle = "#5b8fd6";
						ctx.beginPath(); ctx.ellipse(cx, hy + 43, 33, 9, 0, 0, 7); ctx.fill();
						ctx.fillStyle = "rgba(255,255,255,0.35)";
						ctx.beginPath(); ctx.ellipse(cx, hy + 40, 33, 4, 0, 0, 7); ctx.fill();
						softEllipse(cx, hy + 52, 5.5, 5.5, "#ffe27a", "#d9a514");
						if (state === "eat") {
							softEllipse(cx, 224, 36, 11, "#f2f2f8", "#b9b9c9");
							softEllipse(cx, 220, 27, 7.5, "#b9834e", "#7d5327");
						}
						if (ball) {
							ball.vy += 0.35; ball.x += ball.vx; ball.y += ball.vy;
							if (ball.y > 208) { ball.y = 208; ball.vy *= -0.72; }
							if (ball.x > 240 || ball.x < 20) ball.vx *= -1;
							softEllipse(ball.x, ball.y, 11, 11, "#ffb3cd", "#e56b8c");
							if (state !== "play") ball = null;
						}
						hearts = hearts.filter((h) => h.life > 0);
						ctx.fillStyle = "#ff5d8f"; ctx.font = "16px system-ui"; ctx.textAlign = "center";
						for (const h of hearts) { h.y += h.vy; h.life--; ctx.fillText("♥", h.x, h.y); }
						if (state === "sleep") {
							ctx.fillStyle = "#8ab6ff"; ctx.font = "700 18px system-ui";
							const z = (t / 40) % 3;
							ctx.fillText("z", cx + 54, hy - 34 - z * 8);
							ctx.font = "700 25px system-ui";
							ctx.fillText("Z", cx + 70, hy - 56 - z * 8);
						}
						requestAnimationFrame(draw);
					}
					setInterval(() => {
					  hunger = Math.max(0, hunger - 1);
					  if (hunger < 25) happy = Math.max(0, happy - 1);
					  save(); meters();
					}, 60000);
					meters(); draw();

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
		if (enabled[ext.id] && (!ext.secret || chewieUnlocked())) dockButton(ext.id, ext.icon, ext.name, () => ext.open());
	}
	for (const ext of customList()) {
		if (ext.enabled) {
			dockButton("custom-" + ext.name, ICON.puzzle, ext.name, () => runCustom(ext));
		}
	}
	if (!dock.children.length) dock.remove();

	window.BannerExtensions = {
		puzzleIcon: ICON.puzzle,
		catalog: CATALOG.filter((e) => !e.secret || chewieUnlocked()).map(({ id, icon, name, desc }) => ({ id, icon, name, desc })),
		enabledMap,
		setEnabled(id, on) {
			const map = enabledMap();
			if (on) map[id] = true;
			else delete map[id];
			set(ENABLED_KEY, JSON.stringify(map));
		},
		customList,
		redeemCode(code) {
			if (String(code || "").trim().toLowerCase() === "chewie") {
				set("banner.chewieUnlocked", "1");
				const map = enabledMap();
				map.chewie = true;
				set(ENABLED_KEY, JSON.stringify(map));
				return "chewie";
			}
			return null;
		},
		chewieUnlocked,
		saveCustom(list) {
			set(CUSTOM_KEY, JSON.stringify(list));
		},
		// Used by Banner AI: save a homemade extension, add its dock
		// button right away, and run it once so the user sees it.
		installCustom(name, code) {
			const list = customList().filter((e) => e.name !== name);
			const ext = { name, code, enabled: true };
			list.push(ext);
			set(CUSTOM_KEY, JSON.stringify(list));
			if (!dock.isConnected) document.body.appendChild(dock);
			const existing = dock.querySelector('[data-ext="custom-' + name + '"]');
			if (!existing) {
				dockButton("custom-" + name, ICON.puzzle, name, () => runCustom(ext));
			}
			runCustom(ext);
			toast('Extension "' + name + '" installed — find it in the dock, bottom-left.');
		},
	};
})();
