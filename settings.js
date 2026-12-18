"use strict";
/*
 * The Banner of Students — settings page (Bull-33 style: stacked cards,
 * option grids, no dropdowns, everything applies immediately).
 * Writes the same localStorage keys app.js / cloak.js / theme.js read.
 */
(function () {
	// Keep in sync with WISP_RELAYS in app.js (verified forwarding relays).
	const WISP_RELAYS = [
		"wss://lichology.com/wisp/",
		"wss://wisp.mercurywork.shop/",
		"wss://definitelyscience.com/wisp/",
		"wss://mages.io/wisp/",
	];

	const THEMES = [
		{ id: "lavender", name: "Lavender", dots: ["#c084fc", "#14101f", "#f3e8ff"] },
		{ id: "forest", name: "Forest", dots: ["#34d399", "#052e22", "#d1fae5"] },
		{ id: "indigo", name: "Indigo", dots: ["#6366f1", "#1e1b4b", "#eef2ff"] },
		{ id: "crimson", name: "Crimson", dots: ["#fb7185", "#4c0519", "#ffe4e6"] },
	];
	const ENGINES = [
		{ id: "ddgLite", name: "DuckDuckGo Lite" },
		{ id: "ddg", name: "DuckDuckGo" },
		{ id: "google", name: "Google" },
		{ id: "bing", name: "Bing" },
		{ id: "brave", name: "Brave Search" },
		{ id: "custom", name: "Custom" },
	];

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
	const $ = (id) => document.getElementById(id);

	function markSelected(container, attr, value) {
		container.querySelectorAll("[" + attr + "]").forEach((el) => {
			el.classList.toggle("selected", el.getAttribute(attr) === value);
		});
	}

	/* ---------------- Theme ---------------- */
	const themeGrid = $("themeGrid");
	for (const theme of THEMES) {
		const btn = document.createElement("button");
		btn.type = "button";
		btn.className = "opt-card";
		btn.setAttribute("data-theme-choice", theme.id);
		btn.innerHTML =
			'<span class="opt-main">' + theme.name + "</span>" +
			'<span class="theme-dots">' +
			theme.dots.map((c) => '<i style="background:' + c + '"></i>').join("") +
			"</span>";
		btn.addEventListener("click", () => {
			window.BannerTheme.setTheme(theme.id);
			markSelected(themeGrid, "data-theme-choice", theme.id);
		});
		themeGrid.appendChild(btn);
	}
	markSelected(themeGrid, "data-theme-choice", window.BannerTheme.getTheme());

	const appearanceSeg = $("appearanceSeg");
	appearanceSeg.querySelectorAll("[data-mode]").forEach((btn) => {
		btn.addEventListener("click", () => {
			window.BannerTheme.setMode(btn.getAttribute("data-mode"));
			markSelected(appearanceSeg, "data-mode", btn.getAttribute("data-mode"));
		});
	});
	markSelected(appearanceSeg, "data-mode", window.BannerTheme.getMode());

	/* ---------------- Tab cloak ---------------- */
	const cloakGrid = $("cloakGrid");
	const presets = window.BannerCloak.presets;
	const cloakOrder = ["none", "classroom", "aeries", "canvas", "docs", "drive", "gmail", "ixl", "khan", "schoology", "powerschool", "clever", "spc", "newtab", "custom"];
	for (const id of cloakOrder) {
		const preset = presets[id];
		if (!preset) continue;
		const btn = document.createElement("button");
		btn.type = "button";
		btn.className = "opt-card";
		btn.setAttribute("data-cloak", id);
		if (id === "custom") btn.style.gridColumn = "1 / -1";
		const sub = id === "custom"
			? "Your title & favicon"
			: preset.title || "Show the real title";
		btn.innerHTML =
			(preset.favicon ? '<img class="opt-icon" alt="" src="' + preset.favicon + '">' : "") +
			'<span class="opt-main">' + preset.name +
			'<span class="opt-sub">' + sub + "</span></span>";
		btn.addEventListener("click", () => {
			window.BannerCloak.set(id);
			markSelected(cloakGrid, "data-cloak", id);
			$("customCloakFields").classList.toggle("hidden", id !== "custom");
		});
		cloakGrid.appendChild(btn);
	}
	markSelected(cloakGrid, "data-cloak", window.BannerCloak.get());
	$("customCloakFields").classList.toggle("hidden", window.BannerCloak.get() !== "custom");
	const custom = window.BannerCloak.customCloak();
	$("customCloakTitle").value = custom.title || "";
	$("customCloakFavicon").value = custom.favicon || "";
	function saveCustomCloak() {
		window.BannerCloak.setCustomCloak(
			$("customCloakTitle").value.trim(),
			$("customCloakFavicon").value.trim(),
		);
	}
	$("customCloakTitle").addEventListener("input", saveCustomCloak);
	$("customCloakFavicon").addEventListener("input", saveCustomCloak);

	/* ---------------- Auto cloak ---------------- */
	const autoGrid = $("autoCloakGrid");
	function syncAutoCloak() {
		const mode = get("banner.autoCloak", "off");
		markSelected(autoGrid, "data-autocloak", mode);
		$("openCloakedBtn").disabled = mode === "off";
		$("autoCloakStatus").textContent = mode === "off"
			? "Ready"
			: "Opens the Banner in a " + (mode === "about" ? "about:blank" : "blob:") + " tab.";
	}
	autoGrid.querySelectorAll("[data-autocloak]").forEach((btn) => {
		btn.addEventListener("click", () => {
			set("banner.autoCloak", btn.getAttribute("data-autocloak"));
			syncAutoCloak();
		});
	});
	syncAutoCloak();

	$("openCloakedBtn").addEventListener("click", () => {
		const mode = get("banner.autoCloak", "off");
		if (mode === "off") return;
		const target = new URL("index.html", location.href).href;
		const preset = presets[window.BannerCloak.get()] || presets.none;
		const customC = window.BannerCloak.customCloak();
		const title = window.BannerCloak.get() === "custom"
			? customC.title || "New Tab"
			: preset.title || "New Tab";
		const favicon = window.BannerCloak.get() === "custom"
			? customC.favicon
			: preset.favicon;
		const html =
			"<!doctype html><title>" + title.replace(/</g, "&lt;") + "</title>" +
			(favicon ? '<link rel="icon" href="' + favicon + '">' : "") +
			'<style>html,body{margin:0;height:100%}iframe{border:0;width:100%;height:100%}</style>' +
			'<iframe src="' + target + '"></iframe>';
		if (mode === "about") {
			const win = window.open("about:blank", "_blank");
			if (!win) {
				$("autoCloakStatus").textContent = "Pop-up blocked — allow pop-ups for this site and try again.";
				return;
			}
			win.document.write(html);
			win.document.close();
		} else {
			const url = URL.createObjectURL(new Blob([html], { type: "text/html" }));
			window.open(url, "_blank");
		}
		$("autoCloakStatus").textContent = "Cloaked tab opened.";
	});

	/* ---------------- Panic key ---------------- */
	const panicKeyBox = $("panicKeyBox");
	function syncPanicKey() {
		const k = window.BannerCloak.panicKey();
		panicKeyBox.textContent = k === "`" ? "`  (backtick)" : k;
		panicKeyBox.classList.remove("listening");
	}
	syncPanicKey();
	panicKeyBox.addEventListener("click", () => {
		panicKeyBox.textContent = "Press a key…";
		panicKeyBox.classList.add("listening");
		const handler = (e) => {
			e.preventDefault();
			e.stopPropagation();
			document.removeEventListener("keydown", handler, true);
			if (e.key !== "Escape" && e.key.length === 1) {
				window.BannerCloak.setPanicKey(e.key);
			}
			syncPanicKey();
		};
		document.addEventListener("keydown", handler, true);
	});
	$("panicKeyReset").addEventListener("click", () => {
		window.BannerCloak.setPanicKey(null);
		syncPanicKey();
	});
	$("panicUrlInput").value = window.BannerCloak.panicUrl();
	$("panicUrlInput").addEventListener("input", () => {
		const v = $("panicUrlInput").value.trim();
		window.BannerCloak.setPanicUrl(/^https?:\/\//i.test(v) ? v : null);
	});

	/* ---------------- Search engine ---------------- */
	const engineGrid = $("engineGrid");
	for (const engine of ENGINES) {
		const btn = document.createElement("button");
		btn.type = "button";
		btn.className = "opt-card";
		btn.setAttribute("data-engine", engine.id);
		btn.innerHTML = '<span class="opt-main">' + engine.name + "</span>";
		btn.addEventListener("click", () => {
			set("banner.engine", engine.id);
			markSelected(engineGrid, "data-engine", engine.id);
			$("customEngineFields").classList.toggle("hidden", engine.id !== "custom");
		});
		engineGrid.appendChild(btn);
	}
	markSelected(engineGrid, "data-engine", get("banner.engine", "ddgLite"));
	$("customEngineFields").classList.toggle("hidden", get("banner.engine", "ddgLite") !== "custom");
	$("customEngineInput").value = get("banner.engineCustom", "");
	$("customEngineInput").addEventListener("input", () => {
		set("banner.engineCustom", $("customEngineInput").value.trim());
	});

	/* ---------------- Proxy ---------------- */
	const browseModeSeg = $("browseModeSeg");
	browseModeSeg.querySelectorAll("[data-browsemode]").forEach((btn) => {
		btn.addEventListener("click", () => {
			set("banner.mode", btn.getAttribute("data-browsemode"));
			markSelected(browseModeSeg, "data-browsemode", btn.getAttribute("data-browsemode"));
		});
	});
	markSelected(browseModeSeg, "data-browsemode", get("banner.mode", "proxy"));

	const relayGrid = $("relayGrid");
	const relayOptions = [{ value: "auto", label: "Auto", sub: "Fastest relay that answers" }]
		.concat(WISP_RELAYS.map((url) => ({
			value: url,
			label: url.replace(/^wss:\/\//, "").replace(/\/.*$/, ""),
			sub: url,
		})));
	for (const opt of relayOptions) {
		const btn = document.createElement("button");
		btn.type = "button";
		btn.className = "opt-card";
		btn.setAttribute("data-relay", opt.value);
		btn.innerHTML = '<span class="opt-main">' + opt.label +
			'<span class="opt-sub">' + opt.sub + "</span></span>";
		btn.addEventListener("click", () => {
			set("banner.relay", opt.value);
			markSelected(relayGrid, "data-relay", opt.value);
		});
		relayGrid.appendChild(btn);
	}
	const savedRelay = get("banner.relay", "auto");
	markSelected(relayGrid, "data-relay",
		WISP_RELAYS.includes(savedRelay) ? savedRelay : "auto");

	const transportGrid = $("transportGrid");
	transportGrid.querySelectorAll("[data-transport]").forEach((btn) => {
		btn.addEventListener("click", () => {
			set("banner.transport", btn.getAttribute("data-transport"));
			markSelected(transportGrid, "data-transport", btn.getAttribute("data-transport"));
		});
	});
	markSelected(transportGrid, "data-transport", get("banner.transport", "libcurl"));

	function probeRelay(url, timeoutMs) {
		return new Promise((resolve) => {
			let done = false;
			let ws;
			const finish = (ok) => {
				if (done) return;
				done = true;
				try { if (ws) ws.close(); } catch { /* already closed */ }
				resolve(ok);
			};
			try {
				ws = new WebSocket(url);
			} catch {
				finish(false);
				return;
			}
			ws.onopen = () => finish(true);
			ws.onerror = () => finish(false);
			setTimeout(() => finish(false), timeoutMs);
		});
	}
	$("testRelaysBtn").addEventListener("click", async () => {
		const status = $("relayTestStatus");
		status.textContent = "Probing all relays… (up to ~6s)";
		const results = await Promise.all(WISP_RELAYS.map(async (url) => ({
			label: url.replace(/^wss:\/\//, "").replace(/\/.*$/, ""),
			ok: await probeRelay(url, 5000),
		})));
		const alive = results.filter((r) => r.ok).length;
		status.textContent =
			results.map((r) => (r.ok ? "✅ " : "❌ ") + r.label).join("  ·  ") +
			" — " + alive + " of " + results.length + " relays answered.";
	});

	/* ---------------- Extensions ---------------- */
	const extensionGrid = $("extensionGrid");
	if (window.BannerExtensions) {
		const enabled = window.BannerExtensions.enabledMap();
		for (const ext of window.BannerExtensions.catalog) {
			const row = document.createElement("div");
			row.className = "opt-card";
			row.innerHTML =
				'<span class="ext-row-icon">' + ext.icon + "</span>" +
				'<span class="opt-main">' + ext.name +
				'<span class="opt-sub">' + ext.desc + "</span></span>";
			const toggle = document.createElement("button");
			toggle.type = "button";
			toggle.className = "toggle" + (enabled[ext.id] ? " on" : "");
			toggle.setAttribute("aria-label", "Toggle " + ext.name);
			toggle.style.marginLeft = "auto";
			toggle.addEventListener("click", () => {
				const on = !toggle.classList.contains("on");
				toggle.classList.toggle("on", on);
				window.BannerExtensions.setEnabled(ext.id, on);
				$("customExtStatus").textContent =
					ext.name + (on ? " on — find it in the bottom-left dock." : " off.");
			});
			row.appendChild(toggle);
			extensionGrid.appendChild(row);
		}
	}

	const secretBtn = $("secretCodeBtn");
	if (secretBtn) {
		const tryCode = () => {
			const got = window.BannerExtensions && window.BannerExtensions.redeemCode($("secretCode").value);
			if (got === "chewie") {
				$("secretCodeStatus").textContent = "Chewie unlocked! Reloading…";
				setTimeout(() => location.reload(), 700);
			} else {
				$("secretCodeStatus").textContent = "That code doesn't unlock anything.";
			}
		};
		secretBtn.addEventListener("click", tryCode);
		$("secretCode").addEventListener("keydown", (e) => { if (e.key === "Enter") tryCode(); });
		if (window.BannerExtensions && window.BannerExtensions.chewieUnlocked()) {
			$("secretCodeStatus").textContent = "Chewie is unlocked — he's in the list above and the dock.";
		}
	}

	function renderCustomExts() {
		const list = $("customExtList");
		list.innerHTML = "";
		const customs = window.BannerExtensions ? window.BannerExtensions.customList() : [];
		if (!customs.length) {
			list.innerHTML = '<p class="set-status">None yet — add one below.</p>';
			return;
		}
		customs.forEach((ext, i) => {
			const row = document.createElement("div");
			row.className = "opt-card";
			row.style.marginBottom = "8px";
			row.innerHTML =
				'<span class="ext-row-icon">' + (window.BannerExtensions ? window.BannerExtensions.puzzleIcon : "") + "</span>" +
				'<span class="opt-main"></span>';
			row.querySelector(".opt-main").textContent = ext.name;
			const toggle = document.createElement("button");
			toggle.type = "button";
			toggle.className = "toggle" + (ext.enabled ? " on" : "");
			toggle.style.marginLeft = "auto";
			toggle.addEventListener("click", () => {
				const all = window.BannerExtensions.customList();
				all[i].enabled = !all[i].enabled;
				window.BannerExtensions.saveCustom(all);
				renderCustomExts();
			});
			const del = document.createElement("button");
			del.type = "button";
			del.className = "set-btn";
			del.textContent = "Delete";
			del.addEventListener("click", () => {
				const all = window.BannerExtensions.customList();
				all.splice(i, 1);
				window.BannerExtensions.saveCustom(all);
				renderCustomExts();
			});
			row.appendChild(toggle);
			row.appendChild(del);
			list.appendChild(row);
		});
	}
	renderCustomExts();

	$("customExtExample").addEventListener("click", () => {
		$("customExtName").value = "Hello widget";
		$("customExtCode").value =
			"const body = BannerExt.addWidget('👋 Hello', '<p>Hi from my extension!</p>');\n" +
			"BannerExt.toast('Hello widget opened');";
	});
	$("customExtAdd").addEventListener("click", () => {
		const name = $("customExtName").value.trim();
		const code = $("customExtCode").value.trim();
		if (!name || !code) {
			$("customExtStatus").textContent = "Give it a name and some code first.";
			return;
		}
		const all = window.BannerExtensions.customList();
		all.push({ name, code, enabled: true });
		window.BannerExtensions.saveCustom(all);
		$("customExtName").value = "";
		$("customExtCode").value = "";
		renderCustomExts();
		$("customExtStatus").textContent =
			'"' + name + '" added — tap its puzzle button in the bottom-left dock to run it (reload if the dock isn\'t there yet).';
	});

	/* ---------------- Banner AI ---------------- */
	$("aiCountStat").textContent = get("banner.aiCount", "0");
	$("clearAiBtn").addEventListener("click", () => {
		set("banner.aiHistory", null);
		$("dataStatus").textContent = "AI chat cleared.";
	});

	/* ---------------- Activity data ---------------- */
	function bannerKeys() {
		const keys = [];
		try {
			for (let i = 0; i < localStorage.length; i++) {
				const k = localStorage.key(i);
				if (k && k.startsWith("banner.")) keys.push(k);
			}
		} catch { /* storage blocked */ }
		return keys;
	}
	$("exportBtn").addEventListener("click", () => {
		const data = {};
		for (const k of bannerKeys()) data[k] = get(k, "");
		const blob = new Blob([JSON.stringify({ app: "banner-of-students", data }, null, 2)],
			{ type: "application/json" });
		const a = document.createElement("a");
		a.href = URL.createObjectURL(blob);
		a.download = "banner-backup.json";
		a.click();
		URL.revokeObjectURL(a.href);
		$("dataStatus").textContent = "Backup downloaded (" + Object.keys(data).length + " settings).";
	});
	$("importBtn").addEventListener("click", () => $("importFile").click());
	$("importFile").addEventListener("change", () => {
		const file = $("importFile").files[0];
		if (!file) return;
		file.text().then((text) => {
			const parsed = JSON.parse(text);
			const data = parsed && parsed.data ? parsed.data : parsed;
			let count = 0;
			for (const [k, v] of Object.entries(data || {})) {
				if (k.startsWith("banner.") && typeof v === "string") {
					set(k, v);
					count++;
				}
			}
			$("dataStatus").textContent = "Imported " + count + " settings — reloading…";
			setTimeout(() => location.reload(), 700);
		}).catch(() => {
			$("dataStatus").textContent = "That file isn't a Banner backup.";
		});
	});
	$("clearDataBtn").addEventListener("click", () => {
		for (const k of ["banner.session", "banner.recents", "banner.games.status",
			"banner.aiHistory", "banner.aiName"]) set(k, null);
		$("dataStatus").textContent = "Saved data cleared (settings kept).";
	});
	$("resetBtn").addEventListener("click", () => {
		for (const k of bannerKeys()) set(k, null);
		$("dataStatus").textContent = "Settings reset — reloading…";
		setTimeout(() => location.reload(), 700);
	});
})();

/* ---------------- Screen disguise ---------------- */
(function () {
	const grid = document.getElementById("screenCloakGrid");
	if (!grid) return;
	function sync() {
		const on = localStorage.getItem("banner.screenCloak") !== "off";
		grid.querySelectorAll("[data-screencloak]").forEach((b) =>
			b.classList.toggle("selected", (b.getAttribute("data-screencloak") === "on") === on));
	}
	grid.querySelectorAll("[data-screencloak]").forEach((b) =>
		b.addEventListener("click", () => {
			localStorage.setItem("banner.screenCloak", b.getAttribute("data-screencloak"));
			sync();
		}));
	sync();
})();

/* ---------------- Screen disguise choices ---------------- */
(function () {
	const grid = document.getElementById("screenChoiceGrid");
	if (!grid) return;
	const status = document.getElementById("screenChoiceStatus");
	function sync() {
		const cur = localStorage.getItem("banner.screenChoice") || "newtab";
		grid.querySelectorAll("[data-screenchoice]").forEach((b) =>
			b.classList.toggle("selected", b.getAttribute("data-screenchoice") === cur));
	}
	grid.querySelectorAll("[data-screenchoice]").forEach((b) =>
		b.addEventListener("click", () => {
			localStorage.setItem("banner.screenChoice", b.getAttribute("data-screenchoice"));
			localStorage.setItem("banner.screenCloak", "on");
			status.textContent = "Screen will show: " + b.textContent.trim();
			sync();
		}));
	const link = document.getElementById("screenLinkInput");
	link.value = localStorage.getItem("banner.screenLink") || "";
	link.addEventListener("input", () => {
		let v = link.value.trim();
		if (v && !/^https?:\/\//i.test(v)) v = "https://" + v;
		localStorage.setItem("banner.screenLink", v);
		status.textContent = v ? "Custom link saved. Note: some sites refuse to embed and may show blank — screenshot always works." : "Ready";
	});
	document.getElementById("screenShotInput").addEventListener("change", (e) => {
		const file = e.target.files[0];
		if (!file) return;
		const img = new Image();
		img.onload = () => {
			const scale = Math.min(1, 1600 / img.width);
			const c = document.createElement("canvas");
			c.width = Math.round(img.width * scale);
			c.height = Math.round(img.height * scale);
			c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
			try {
				localStorage.setItem("banner.screenShot", c.toDataURL("image/jpeg", 0.82));
				localStorage.setItem("banner.screenChoice", "screenshot");
				status.textContent = "Screenshot saved — screen will show it.";
				sync();
			} catch (err) {
				status.textContent = "Screenshot too big to save — try a smaller image.";
			}
		};
		img.src = URL.createObjectURL(file);
	});
	document.getElementById("screenPreviewBtn").addEventListener("click", () => {
		if (window.BannerCloak) window.BannerCloak.showDisguise();
	});
	sync();
})();
