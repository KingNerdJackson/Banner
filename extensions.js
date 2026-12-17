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
					// Chewie himself: cut out of his real photo, background removed.
					const chewieImg = new Image();
					chewieImg.src = "data:image/webp;base64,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";
					let t = 0;
					function draw() {
						t++;
						if (state !== "sleep" && Date.now() > stateUntil) state = "idle";
						ctx.clearRect(0, 0, 260, 240);
						const breathe = Math.sin(t / 28);
						const jump = state === "happy" ? Math.abs(Math.sin(t / 7)) * 20 : state === "play" ? Math.abs(Math.sin(t / 6)) * 13 : 0;
						const tilt = state === "eat" ? 0.10 + Math.sin(t / 5) * 0.03
							: state === "sleep" ? 0.05
							: state === "happy" ? Math.sin(t / 7) * 0.05
							: Math.sin(t / 55) * 0.012;
						const squash = 1 + breathe * 0.008 + (state === "happy" ? Math.sin(t / 7) * 0.02 : 0);
						// soft shadow under him (just him, no room)
						ctx.fillStyle = "rgba(0,0,0,0.25)";
						ctx.beginPath(); ctx.ellipse(130, 228, 58 - jump * 0.8, 8, 0, 0, 7); ctx.fill();
						if (chewieImg.complete && chewieImg.naturalWidth) {
							const h = 218 * squash, w = h * (chewieImg.naturalWidth / chewieImg.naturalHeight);
							ctx.save();
							ctx.translate(130, 230 - jump);
							ctx.rotate(tilt);
							if (state === "sleep") ctx.globalAlpha = 0.92;
							ctx.drawImage(chewieImg, -w / 2, -h, w, h);
							ctx.restore();
						}
						if (state === "eat") {
							ctx.fillStyle = "#e8e8f0";
							ctx.beginPath(); ctx.ellipse(130, 226, 36, 11, 0, 0, 7); ctx.fill();
							ctx.fillStyle = "#a9743f";
							ctx.beginPath(); ctx.ellipse(130, 222, 27, 7.5, 0, 0, 7); ctx.fill();
						}
						if (ball) {
							ball.vy += 0.35; ball.x += ball.vx; ball.y += ball.vy;
							if (ball.y > 208) { ball.y = 208; ball.vy *= -0.72; }
							if (ball.x > 240 || ball.x < 20) ball.vx *= -1;
							const g = ctx.createRadialGradient(ball.x - 3, ball.y - 3, 2, ball.x, ball.y, 12);
							g.addColorStop(0, "#ffb3cd"); g.addColorStop(1, "#e56b8c");
							ctx.fillStyle = g;
							ctx.beginPath(); ctx.arc(ball.x, ball.y, 11, 0, 7); ctx.fill();
							if (state !== "play") ball = null;
						}
						hearts = hearts.filter((hh) => hh.life > 0);
						ctx.fillStyle = "#ff5d8f"; ctx.font = "16px system-ui"; ctx.textAlign = "center";
						for (const hh of hearts) { hh.y += hh.vy; hh.life--; ctx.fillText("\u2665", hh.x, hh.y); }
						if (state === "sleep") {
							ctx.fillStyle = "#8ab6ff"; ctx.font = "700 18px system-ui";
							const z = (t / 40) % 3;
							ctx.fillText("z", 196, 52 - z * 8);
							ctx.font = "700 25px system-ui";
							ctx.fillText("Z", 212, 30 - z * 8);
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
