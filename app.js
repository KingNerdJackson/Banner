"use strict";
/*
 * The Banner of Students — static proxy front-end.
 *
 * Two modes, switched by the toggle on the home page:
 *
 *  PROXY mode — pages load through Scramjet 2.x (Mercury Workshop) running
 *  in a service worker, with a libcurl/epoxy Wisp transport pointed at a
 *  public Wisp relay. Everything is vendored locally (see README.md for
 *  versions). Wiring follows the ProxDocs "Wiring Scramjet" guide:
 *  register sw.js, load the core / controller / utils bundles in order,
 *  build a transport, construct one Controller, await wait(), then navigate
 *  a Frame.
 *
 *  EMBED mode — no proxy at all. The address is loaded directly in a
 *  fullscreen iframe. Fast and simple, but sites that refuse framing
 *  (X-Frame-Options / frame-ancestors) show a blank page — YouTube watch
 *  links are auto-converted to /embed/ URLs, which are made for framing.
 *
 * Everything is computed from the page's own URL, so the site works hosted
 * at a domain root (user.github.io) AND under a subpath
 * (user.github.io/banner-static/).
 */

/* ------------------------------------------------------------------ */
/* Site base                                                           */
/* ------------------------------------------------------------------ */

// BASE is the directory this page lives in, with a trailing slash.
const BASE = new URL("./", location.href);
const BASE_PATH = BASE.pathname; // "/" or "/banner-static/"
const abs = (p) => new URL(p, BASE).href;

/* ------------------------------------------------------------------ */
/* Wisp relays (public relays). They are tried by live probing; the    */
/* first one that answers a WebSocket handshake wins. Relays die and   */
/* come back — that is why there are several and a "Switch relay"      */
/* button. List refreshed 2026-12-15: the previous eight (harvested    */
/* from reference proxies) were all dead or accepted handshakes but    */
/* forwarded nothing (SSL connect error / empty reply on real loads).  */
/* The four below were verified the same day with real proxied page    */
/* loads (example.com on each; youtube.com via lichology.com). Pruned  */
/* that day: wisp.terbiumon.top + proxy.crllect.dev (no answer),       */
/* anura.pro (answers probe, cannot connect to targets).               */
/* ------------------------------------------------------------------ */
const WISP_RELAYS = [
	"wss://lichology.com/wisp/",
	"wss://wisp.mercurywork.shop/",
	"wss://definitelyscience.com/wisp/",
	"wss://mages.io/wisp/",
];

/* ------------------------------------------------------------------ */
/* Transports, search engines, quick links, games                      */
/* ------------------------------------------------------------------ */
const TRANSPORT_MODULES = {
	libcurl: "libcurl/index.mjs", // default — best compatibility (ProxDocs)
	epoxy: "epoxy/index.mjs", // lighter/faster alternative
};

const SEARCH_ENGINES = {
	ddgLite: {
		name: "DuckDuckGo Lite",
		url: (q) => "https://lite.duckduckgo.com/lite/?q=" + encodeURIComponent(q),
	},
	ddg: {
		name: "DuckDuckGo",
		url: (q) => "https://html.duckduckgo.com/html/?q=" + encodeURIComponent(q),
	},
	google: {
		name: "Google",
		url: (q) => "https://www.google.com/search?q=" + encodeURIComponent(q),
	},
	bing: {
		name: "Bing",
		url: (q) => "https://www.bing.com/search?q=" + encodeURIComponent(q),
	},
	brave: {
		name: "Brave Search",
		url: (q) => "https://search.brave.com/search?q=" + encodeURIComponent(q),
	},
	custom: {
		name: "Custom",
		url: (q) => {
			const tpl = storeGet("banner.engineCustom", "");
			if (tpl && tpl.includes("%s")) return tpl.replace("%s", encodeURIComponent(q));
			return SEARCH_ENGINES.ddgLite.url(q);
		},
	},
};

const QUICK_LINKS = [
	{ name: "YouTube", url: "https://www.youtube.com/", emoji: "▶️" },
	{ name: "Google", url: "https://www.google.com/", emoji: "🔍" },
	{ name: "Wikipedia", url: "https://www.wikipedia.org/", emoji: "📚" },
	{ name: "DuckDuckGo", url: "https://lite.duckduckgo.com/lite/", emoji: "🦆" },
];

// Every URL here was verified to resolve (2026-11-20). In Proxy mode all
// of them open THROUGH the proxy — never as a direct link. In Embed mode
// they open directly in an iframe.
const GAMES = [
	{ name: "YouTube", url: "https://www.youtube.com/", emoji: "▶️", desc: "Videos, music & streams" },
	{ name: "Poki", url: "https://poki.com/", emoji: "🎮", desc: "1,500+ free browser games" },
	{ name: "CrazyGames", url: "https://www.crazygames.com/", emoji: "🕹️", desc: "Site loads, games may stay blank — try direct game tiles" },
	{ name: "Geometry Dash", url: "https://geometrydash.gg/", emoji: "🔷", desc: "Lite in your browser — 15 levels" },
	{ name: "Geometry Dash on CrazyGames", url: "https://www.crazygames.com/game/geometry-dash-online", emoji: "🟦", desc: "The classic Scratch version" },
	{ name: "Repuls", url: "https://repuls.io/", emoji: "🤖", desc: "Sci-fi FPS battlefield" },
	{ name: "Shell Shockers", url: "https://shellshock.io/", emoji: "🍳", desc: "Egg FPS battles" },
	{ name: "Krunker", url: "https://krunker.io/", emoji: "🎯", desc: "Fast multiplayer FPS" },
	{ name: "Smash Karts", url: "https://smashkarts.io/", emoji: "🏎️", desc: "Kart racing + battles" },
	{ name: "Cool Math Games", url: "https://www.coolmathgames.com/", emoji: "🧮", desc: "Puzzles, classics & more" },
];

/* ------------------------------------------------------------------ */
/* Small storage helpers (localStorage may be blocked in some embeds)  */
/* ------------------------------------------------------------------ */
function storeGet(key, fallback) {
	try {
		const v = localStorage.getItem(key);
		return v === null ? fallback : v;
	} catch {
		return fallback;
	}
}
function storeSet(key, value) {
	try {
		localStorage.setItem(key, value);
	} catch {
		/* storage blocked — settings just won't persist */
	}
}

const state = {
	mode: storeGet("banner.mode", "proxy"), // "proxy" or "embed"
	transportKind: storeGet("banner.transport", "libcurl"),
	relay: storeGet("banner.relay", "auto"), // "auto" or a wss:// URL
	engine: storeGet("banner.engine", "ddgLite"),
};

/* ------------------------------------------------------------------ */
/* Session save + resume                                               */
/* ------------------------------------------------------------------ */
// Saved on every navigation (and right before a panic jump) so a panic
// jump, an accidental tab close, or a crash never loses your place.
// Lightweight: just the last page, the mode, and a recent list (max 10).
const SESSION_KEY = "banner.session";
const RECENT_MAX = 10;
let recentList = [];
try {
	const saved = JSON.parse(storeGet(SESSION_KEY, "") || "null");
	if (saved && Array.isArray(saved.recent)) recentList = saved.recent;
} catch {
	recentList = [];
}

// The page the user is on right now: the embedded URL in Embed mode, the
// proxied page in Proxy mode, or the last URL we navigated to.
function sessionUrl() {
	if (
		els.embedView &&
		!els.embedView.classList.contains("hidden") &&
		currentEmbedUrl
	) {
		return currentEmbedUrl;
	}
	if (frame) {
		try {
			return currentFrameUrl();
		} catch {
			/* fall through to currentUrl */
		}
	}
	return currentUrl;
}

function saveSession() {
	const url = sessionUrl();
	if (!url && recentList.length === 0) return;
	storeSet(
		SESSION_KEY,
		JSON.stringify({
			url: url || "",
			mode: state.mode,
			recent: recentList,
			savedAt: Date.now(),
		}),
	);
}

// Record a navigation (search or page) in the recent list, then save.
function recordNavigation(url) {
	if (!url) return;
	recentList = recentList.filter((r) => r.url !== url);
	recentList.unshift({ url: url, at: Date.now() });
	recentList = recentList.slice(0, RECENT_MAX);
	saveSession();
}

/* ------------------------------------------------------------------ */
/* DOM + status                                                        */
/* ------------------------------------------------------------------ */
const $ = (id) => document.getElementById(id);
const els = {};
let currentUrl = "";
let currentEmbedUrl = "";
let currentWisp = "";
let activeTransportKey = ""; // "[kind, wisp]" of the live transport

function setStatus(text, kind) {
	const pill = els.statusPill;
	if (!pill) return;
	pill.textContent = text;
	pill.className = "status-pill" + (kind ? " " + kind : "");
}

function setLoading(text) {
	els.loadingText.textContent = text || "";
	els.loadingOverlay.classList.remove("hidden");
}
function hideLoading() {
	els.loadingOverlay.classList.add("hidden");
}

/* ------------------------------------------------------------------ */
/* Mode switch (Proxy / Embed)                                         */
/* ------------------------------------------------------------------ */
const MODE_NOTES = {
	proxy: "Proxy mode: pages load through the service worker and a Wisp relay, so sites that block embedding still work. The first load takes a few seconds.",
	embed: "Embed mode: pages load directly in an iframe — no proxy, no relay, nothing to start. YouTube links open as embeds. Some sites refuse to be embedded and will show a blank page — if that happens, switch back to Proxy mode.",
};

function setMode(mode, opts) {
	state.mode = mode === "embed" ? "embed" : "proxy";
	storeSet("banner.mode", state.mode);
	els.modeProxyBtn.classList.toggle("active", state.mode === "proxy");
	els.modeEmbedBtn.classList.toggle("active", state.mode === "embed");
	els.modeProxyBtn.setAttribute(
		"aria-pressed",
		state.mode === "proxy" ? "true" : "false",
	);
	els.modeEmbedBtn.setAttribute(
		"aria-pressed",
		state.mode === "embed" ? "true" : "false",
	);
	els.modeNote.textContent = MODE_NOTES[state.mode];
	if (opts && opts.updateStatus === false) return;
	if (state.mode === "embed") {
		setStatus("Embed mode — pages load directly, no proxy.");
	} else if (controller && currentWisp) {
		setStatus(
			"Ready — " + state.transportKind + " via " + relayLabel(currentWisp),
			"ok",
		);
	} else {
		setStatus("Ready — type an address or pick a game.");
	}
}

/* ------------------------------------------------------------------ */
/* Relay probing (Proxy mode only)                                     */
/* ------------------------------------------------------------------ */

// A raw WebSocket handshake: if the server accepts the upgrade, the relay is
// alive. (Some relays close idle sockets quickly — onopen firing first is
// what counts.)
function probeRelay(url, timeoutMs) {
	return new Promise((resolve) => {
		let settled = false;
		let ws = null;
		const done = (ok) => {
			if (settled) return;
			settled = true;
			clearTimeout(timer);
			try {
				if (ws) ws.close();
			} catch {
				/* already closed */
			}
			resolve(ok);
		};
		const timer = setTimeout(() => done(false), timeoutMs || 5000);
		try {
			ws = new WebSocket(url);
		} catch {
			done(false);
			return;
		}
		ws.onopen = () => done(true);
		ws.onerror = () => done(false);
	});
}

// Probe every relay in parallel; the first one to answer wins. Overall cap
// 6 seconds. Returns null when nothing answered.
function relayOrder() {
	try {
		const last = localStorage.getItem("banner.lastGoodRelay");
		if (last && WISP_RELAYS.includes(last)) {
			return [last, ...WISP_RELAYS.filter((r) => r !== last)];
		}
	} catch {}
	return WISP_RELAYS;
}
function pickRelay() {
	return new Promise((resolve) => {
		let settled = false;
		const done = (url) => {
			if (settled) return;
			settled = true;
			clearTimeout(timer);
			resolve(url);
		};
		const timer = setTimeout(() => done(null), 6000);
		for (const url of relayOrder()) {
			probeRelay(url, 5500).then((ok) => {
				if (ok) done(url);
			});
		}
	});
}

async function resolveWisp() {
	if (state.relay !== "auto" && WISP_RELAYS.includes(state.relay)) {
		return { wisp: state.relay, probed: false };
	}
	setLoading("Finding a working relay…");
	const found = await pickRelay();
	if (found) return { wisp: found, probed: true };
	// Nothing answered the probe — the probe itself can be flaky (a relay
	// may reject a bare handshake but accept the real transport), so fall
	// back to the first relay and let the user switch if it fails.
	return { wisp: WISP_RELAYS[0], probed: false, warned: true };
}

function relayLabel(wisp) {
	try {
		return new URL(wisp).hostname;
	} catch {
		return wisp;
	}
}

/* ------------------------------------------------------------------ */
/* Transport (Proxy mode only)                                         */
/* ------------------------------------------------------------------ */
async function buildTransport(kind, wispUrl) {
	const path = TRANSPORT_MODULES[kind] || TRANSPORT_MODULES.libcurl;
	const { default: Transport } = await import(abs(path));
	return new Transport({ wisp: wispUrl });
}

// Swap the live transport, but only when the resolved choice actually
// changed — every setTransport() builds a fresh WASM client + socket.
async function applyTransport(kind, wispUrl) {
	try { localStorage.setItem("banner.lastGoodRelay", wispUrl); } catch {}
	const key = JSON.stringify([kind, wispUrl]);
	if (key === activeTransportKey) return;
	const transport = await buildTransport(kind, wispUrl);
	controller.setTransport(transport);
	activeTransportKey = key;
	currentWisp = wispUrl;
	state.transportKind = kind;
	state.relay = wispUrl;
	storeSet("banner.transport", kind);
	storeSet("banner.relay", wispUrl);
	setStatus(
		"Ready — " + kind + " via " + relayLabel(wispUrl),
		"ok",
	);
}

/* ------------------------------------------------------------------ */
/* Boot (follows the ProxDocs "Wiring Scramjet" client-boot sequence)  */
/* ------------------------------------------------------------------ */
let controller = null;
let frame = null;
let bootPromise = null;

const loadScript = (src) =>
	new Promise((resolve, reject) => {
		const script = document.createElement("script");
		script.src = src;
		script.onload = resolve;
		script.onerror = () =>
			reject(new Error("Failed to load " + src));
		document.head.append(script);
	});

async function boot() {
	if (bootPromise) return bootPromise;
	bootPromise = (async () => {
		if (!("serviceWorker" in navigator)) {
			throw new Error(
				"Service workers are not available in this browser.",
			);
		}
		if (location.protocol === "file:") {
			throw new Error(
				"This page must be opened from a real website (https://). " +
					"It cannot work from a downloaded file — service workers " +
					"need an http(s) origin. Deploy it with GitHub Pages (see README).",
			);
		}

		setLoading("Registering the service worker…");
		const registration = await navigator.serviceWorker.register(
			abs("sw.js"),
			{ scope: BASE_PATH, updateViaCache: "none" },
		);
		await navigator.serviceWorker.ready;
		if (!navigator.serviceWorker.controller) {
			await new Promise((resolve) =>
				navigator.serviceWorker.addEventListener(
					"controllerchange",
					resolve,
					{ once: true },
				),
			);
		}
		const serviceworker =
			navigator.serviceWorker.controller ?? registration.active;
		if (!serviceworker)
			throw new Error("The service worker did not become active");

		setLoading("Loading the proxy engine…");
		for (const src of [
			abs("scram/scramjet.js"),
			abs("controller/controller.api.js"),
			abs("utils/scramjet-utils.js"),
		]) {
			await loadScript(src);
		}

		// Read the global at call time (the controller doc warns against
		// reading it at module scope).
		const api = window.$scramjetController;
		if (!api || !api.Controller)
			throw new Error("The controller bundle failed to load.");

		const { wisp, warned } = await resolveWisp();
		currentWisp = wisp;
		setLoading("Connecting to " + relayLabel(wisp) + "…");
		const transport = await buildTransport(state.transportKind, wisp);
		activeTransportKey = JSON.stringify([state.transportKind, wisp]);

		controller = new api.Controller({
			serviceworker,
			transport,
			config: {
				prefix: BASE_PATH + "~/sj/",
				scramjetPath: abs("scram/scramjet.js"),
				wasmPath: abs("scram/scramjet.wasm"),
				injectPath: abs("controller/controller.inject.js"),
			},
		});
		await controller.wait();

		// Keep the worker warm: browsers terminate an idle service worker
		// after ~30s, and a cold worker loses its routing table.
		setInterval(() => {
			navigator.serviceWorker.controller?.postMessage("keepalive");
		}, 15000);

		restoreTabs();

		if (warned) {
			setStatus(
				"No relay answered the probe — trying " +
					relayLabel(wisp) +
					". If pages fail, use Switch relay.",
				"warn",
			);
		} else {
			setStatus(
				"Ready — " +
					state.transportKind +
					" via " +
					relayLabel(wisp),
				"ok",
			);
		}
	})().catch((err) => {
		bootPromise = null; // allow a retry on the next navigation
		throw err;
	});
	return bootPromise;
}

/* ------------------------------------------------------------------ */
/* Navigation                                                          */
/* ------------------------------------------------------------------ */
function parseInput(raw) {
	const q = raw.trim();
	if (!q) return null;
	if (/^https?:\/\//i.test(q)) return q;
	// Looks like an address (a domain, no spaces) — go direct.
	if (
		!/\s/.test(q) &&
		/^[a-z0-9-]+(\.[a-z0-9-]+)+(:\d+)?(\/\S*)?$/i.test(q)
	) {
		return "https://" + q;
	}
	// Anything else is a search.
	const engine = SEARCH_ENGINES[state.engine] || SEARCH_ENGINES.ddgLite;
	return engine.url(q);
}

// YouTube watch / Shorts / youtu.be pages send X-Frame-Options and refuse
// to load in an iframe; their /embed/ URLs are made for framing. Used in
// Embed mode only — Proxy mode rewrites the page, so no conversion needed.
function toEmbedUrl(raw) {
	let u;
	try {
		u = new URL(raw);
	} catch {
		return raw;
	}
	const host = u.hostname.replace(/^www\./, "");
	let id = "";
	if (host === "youtu.be") {
		id = u.pathname.split("/").filter(Boolean)[0] || "";
	} else if (host === "youtube.com" || host.endsWith(".youtube.com")) {
		if (u.pathname === "/watch") {
			id = u.searchParams.get("v") || "";
		} else if (u.pathname.startsWith("/shorts/")) {
			id = u.pathname.split("/")[2] || "";
		} else if (u.pathname.startsWith("/embed/")) {
			return raw; // already an embed URL
		}
	}
	if (!id) return raw;
	let embed = "https://www.youtube.com/embed/" + id;
	// Keep a timestamp (?t=90s) as the embed's start time.
	const t = u.searchParams.get("t");
	if (t) {
		const secs = parseInt(t.replace(/s$/i, ""), 10);
		if (!Number.isNaN(secs) && secs > 0) embed += "?start=" + secs;
	}
	return embed;
}

function showBrowserView() {
	els.homeView.classList.add("hidden");
	els.embedView.classList.add("hidden");
	els.browserView.classList.remove("hidden");
	document.body.classList.add("in-browser");
}

function showHomeView() {
	els.browserView.classList.add("hidden");
	els.embedView.classList.add("hidden");
	els.homeView.classList.remove("hidden");
	document.body.classList.remove("in-browser");
	// Stop any embedded video/audio when leaving embed view.
	if (els.embedFrame) els.embedFrame.src = "about:blank";
}

// Embed mode: load the URL directly in a fullscreen iframe. No proxy, no
// service worker, no relay — so it also works when every relay is down.
function embedGo(url) {
	currentEmbedUrl = url;
	const embedUrl = toEmbedUrl(url);
	els.embedUrlBar.value = embedUrl;
	els.embedFrame.src = embedUrl;
	els.homeView.classList.add("hidden");
	els.browserView.classList.add("hidden");
	els.embedView.classList.remove("hidden");
	document.body.classList.add("in-browser");
}


/* ------------------------------------------------------------------ */
/* Tabs (Proxy mode): several pages open at once, like a real browser. */
/* `frame`/`currentUrl` always point at the active tab, so the rest of */
/* the app (toolbar, AI page help, session save) keeps working.       */
/* ------------------------------------------------------------------ */
const TABS_KEY = "banner.tabs";
const MAX_TABS = 8;
let tabs = [];
let activeTabId = null;
let tabSeq = 0;

function activeTab() {
	return tabs.find((t) => t.id === activeTabId) || null;
}

function persistTabs() {
	try {
		localStorage.setItem(
			TABS_KEY,
			JSON.stringify({
				urls: tabs.map((t) => t.url),
				active: Math.max(0, tabs.findIndex((t) => t.id === activeTabId)),
			}),
		);
	} catch {
		/* storage blocked */
	}
}

function tabLabel(tab) {
	if (tab.title) return tab.title;
	if (!tab.url) return "New tab";
	try {
		return new URL(tab.url).hostname.replace(/^www\./, "");
	} catch {
		return tab.url;
	}
}

function renderTabStrip() {
	if (!els.tabStrip) return;
	els.tabStrip.innerHTML = "";
	for (const tab of tabs) {
		const el = document.createElement("div");
		el.className = "browser-tab" + (tab.id === activeTabId ? " active" : "");
		el.setAttribute("role", "tab");
		el.title = tab.url || "New tab";
		const label = document.createElement("span");
		label.className = "browser-tab-label";
		label.textContent = tabLabel(tab);
		const close = document.createElement("button");
		close.type = "button";
		close.className = "browser-tab-close";
		close.title = "Close tab (Alt+W)";
		close.innerHTML = window.BannerIcons ? window.BannerIcons.icon("x") : "×";
		close.addEventListener("click", (e) => {
			e.stopPropagation();
			closeTab(tab.id);
		});
		el.append(label, close);
		el.addEventListener("click", () => activateTab(tab.id));
		els.tabStrip.append(el);
	}
	const add = document.createElement("button");
	add.type = "button";
	add.className = "browser-tab-add";
	add.title = "New tab (Alt+T)";
	add.innerHTML = window.BannerIcons ? window.BannerIcons.icon("plus") : "+";
	add.addEventListener("click", () => openNewTab(""));
	els.tabStrip.append(add);
}

function createTab(url) {
	const iframe = document.createElement("iframe");
	iframe.className = "proxy-frame hidden";
	iframe.title = "Proxied page";
	iframe.setAttribute("allowfullscreen", "");
	iframe.setAttribute(
		"allow",
		"accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen",
	);
	els.frameWrap.append(iframe);
	const tabFrame = controller.createFrame(iframe, {
		plugins: [new window.$scramjetUtils.HttpCachePlugin()],
	});
	const tab = {
		id: ++tabSeq,
		url: url || "",
		title: "",
		iframe,
		frame: tabFrame,
		loaded: false,
	};
	iframe.addEventListener("load", () => {
		if (tab.id === activeTabId) { updateAddressSoon(); updateTabHome(); }
		refreshTabTitle(tab);
	});
	tabs.push(tab);
	return tab;
}

function refreshTabTitle(tab) {
	try {
		const t = tab.iframe.contentDocument && tab.iframe.contentDocument.title;
		if (t && t !== tab.title) {
			tab.title = t.slice(0, 60);
			renderTabStrip();
		}
	} catch {
		/* cross-origin moment; keep hostname label */
	}
}


/* New-tab home page: shown instead of a blank white page. */
const TAB_HOME_LINKS = [
	["YouTube", "https://www.youtube.com"],
	["Geometry Dash", "https://geometrydash.gg"],
	["Infinite Craft", "https://neal.fun/infinite-craft"],
	["CrazyGames", "https://www.crazygames.com"],
	["Repuls", "https://repuls.io"],
	["DuckDuckGo", "https://lite.duckduckgo.com"],
];
function renderTabHome() {
	if (!els.tabHomeGrid) return;
	els.tabHomeGrid.innerHTML = "";
	for (const [name, url] of TAB_HOME_LINKS) {
		const b = document.createElement("button");
		b.type = "button";
		b.className = "tab-home-tile";
		const icon = window.BannerIcons ? window.BannerIcons.forName(name) : "";
		b.innerHTML = '<span class="tile-icon">' + icon + "</span><span></span>";
		b.lastChild.textContent = name;
		b.addEventListener("click", () => go(url));
		els.tabHomeGrid.appendChild(b);
	}
	els.tabHomeRecents.innerHTML = "";
	const recents = recentList.slice(0, 8);
	els.tabHomeRecentLabel.classList.toggle("hidden", recents.length === 0);
	for (const r of recents) {
		const b = document.createElement("button");
		b.type = "button";
		b.className = "tab-home-recent";
		try { b.textContent = new URL(r.url).hostname.replace(/^www\./, ""); }
		catch { b.textContent = r.url; }
		b.title = r.url;
		b.addEventListener("click", () => go(r.url));
		els.tabHomeRecents.appendChild(b);
	}
}
function updateTabHome() {
	if (!els.tabHome) return;
	const show = !currentUrl;
	els.tabHome.classList.toggle("hidden", !show);
	if (show) renderTabHome();
}

function activateTab(id) {
	const tab = tabs.find((t) => t.id === id);
	if (!tab) return;
	activeTabId = id;
	for (const t of tabs) {
		const on = t.id === id;
		t.iframe.classList.toggle("hidden", !on);
		// The AI's page help reads #proxyFrame — always the active tab.
		if (on) t.iframe.id = "proxyFrame";
		else t.iframe.removeAttribute("id");
	}
	frame = tab.frame;
	currentUrl = tab.url;
	els.addressBar.value = tab.url;
	if (!tab.loaded && tab.url) {
		tab.loaded = true;
		tab.frame.go(tab.url);
		armStallTimer();
	}
	renderTabStrip();
	persistTabs();
	updateTabHome();
}

function closeTab(id) {
	const idx = tabs.findIndex((t) => t.id === id);
	if (idx === -1) return;
	const [tab] = tabs.splice(idx, 1);
	tab.iframe.remove();
	if (tabs.length === 0) {
		activeTabId = null;
		frame = null;
		currentUrl = "";
		persistTabs();
		showHomeView();
		return;
	}
	if (activeTabId === id) {
		activateTab(tabs[Math.min(idx, tabs.length - 1)].id);
	} else {
		renderTabStrip();
		persistTabs();
	}
}

async function openNewTab(url) {
	showBrowserView();
	try {
		await boot();
	} catch (err) {
		setStatus("Error: " + err.message, "error");
		showHomeView();
		return;
	}
	if (tabs.length >= MAX_TABS) {
		setStatus("That's " + MAX_TABS + " tabs — close one to open another.", "warn");
		return;
	}
	const tab = createTab(url || "");
	activateTab(tab.id);
	if (url) {
		recordNavigation(url);
		tab.loaded = true;
		tab.frame.go(url);
		armStallTimer();
	} else {
		els.addressBar.value = "";
		els.addressBar.placeholder = "Type an address or search, then press Enter";
		updateTabHome();
		if (els.tabHomeInput) els.tabHomeInput.focus();
	}
}

function restoreTabs() {
	if (tabs.length > 0) return;
	let saved = null;
	try {
		saved = JSON.parse(localStorage.getItem(TABS_KEY) || "null");
	} catch {
		saved = null;
	}
	const urls = saved && Array.isArray(saved.urls) ? saved.urls.slice(0, MAX_TABS) : [];
	if (urls.length === 0) return;
	for (const url of urls) createTab(url);
	const idx = Math.min(saved.active || 0, tabs.length - 1);
	activateTab(tabs[idx].id);
}

async function go(url) {
	if (!url) return;
	recordNavigation(url);
	if (state.mode === "embed") {
		embedGo(url);
		return;
	}
	currentUrl = url;
	els.addressBar.value = url;
	showBrowserView();
	updateTabHome();
	setLoading("Starting the proxy… (first load takes a few seconds)");
	try {
		await boot();
	} catch (err) {
		hideLoading();
		setStatus("Error: " + err.message, "error");
		showHomeView();
		els.errorBox.textContent =
			"Couldn't start the proxy: " + err.message;
		els.errorBox.classList.remove("hidden");
		return;
	}
	els.errorBox.classList.add("hidden");
	hideLoading();
	let tab = activeTab();
	if (!tab) {
		tab = createTab(url);
		activateTab(tab.id);
	}
	tab.url = url;
	tab.title = "";
	tab.loaded = true;
	currentUrl = url;
	frame = tab.frame;
	frame.go(url);
	renderTabStrip();
	persistTabs();
	updateAddressSoon();
	armStallTimer();
}

// Decode the real URL of the page currently in the proxy frame, from its
// proxied address (prefix + encoded URL). Falls back to the last URL we
// navigated to.
function currentFrameUrl() {
	try {
		const src = new URL(frame.element.src);
		const rest = src.pathname.slice(frame.prefix.length);
		if (!rest) return currentUrl;
		return decodeURIComponent(rest.split(/[?#]/)[0]) || currentUrl;
	} catch {
		return currentUrl;
	}
}

function updateAddressSoon() {
	// The frame's URL settles a beat after navigation.
	setTimeout(() => {
		if (frame) els.addressBar.value = currentFrameUrl();
	}, 800);
}

/* Stall helper: big games can take a while through a relay, and a slow
   relay looks exactly like a frozen game. After 25s on the same page,
   offer the two things that actually help. */
let stallTimer = null;
let autoSwitchesFor = null;
function hideStallBar() {
	if (els.stallBar) els.stallBar.classList.add("hidden");
}
function armStallTimer() {
	clearTimeout(stallTimer);
	hideStallBar();
	const url = currentUrl;
	stallTimer = setTimeout(() => {
		if (currentUrl !== url || els.browserView.classList.contains("hidden")) return;
		// Auto-recovery: blank page or proxy error after 15s usually means
		// a bad relay — switch once automatically, then show the bar.
		let blankOrError = false;
		try {
			const doc = frame && frame.frame && frame.frame.contentDocument;
			const text = doc && doc.body ? doc.body.innerText.trim() : "";
			blankOrError = !text || /Internal Service Worker Error|Request failed/i.test(text);
		} catch { blankOrError = false; }
		if (blankOrError && autoSwitchesFor !== url) {
			autoSwitchesFor = url;
			setStatus("Page looks stuck — auto-switching relay…");
			switchRelay();
			return;
		}
		if (els.stallBar) els.stallBar.classList.remove("hidden");
	}, 15000);
}

async function switchRelay() {
	if (!controller) return;
	const current = state.relay;
	let idx = WISP_RELAYS.indexOf(current);
	// In auto mode (or an unknown value) start from the top.
	idx = idx < 0 ? 0 : (idx + 1) % WISP_RELAYS.length;
	const next = WISP_RELAYS[idx];
	setStatus("Switching to " + relayLabel(next) + "…");
	try {
		await applyTransport(state.transportKind, next);
		frame.reload();
		armStallTimer();
	} catch (err) {
		setStatus("Relay switch failed: " + err.message, "error");
	}
}

/* ------------------------------------------------------------------ */
/* Resume card + panic buttons                                         */
/* ------------------------------------------------------------------ */
function fmtSavedAt(ts) {
	const mins = Math.round((Date.now() - ts) / 60000);
	if (mins < 1) return "just now";
	if (mins < 60) return mins + " min ago";
	const hours = Math.round(mins / 60);
	if (hours < 24) return hours + "h ago";
	const d = new Date(ts);
	return (
		d.toLocaleDateString([], { month: "short", day: "numeric" }) +
		" " +
		d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })
	);
}

// If a saved session exists (and this load isn't already opening a deep
// link), offer to resume it in the same mode.
function showResumeCard() {
	let saved = null;
	try {
		saved = JSON.parse(storeGet(SESSION_KEY, "") || "null");
	} catch {
		saved = null;
	}
	if (!saved || !saved.url) return;
	let label = saved.url;
	try {
		const u = new URL(saved.url);
		label = u.hostname + (u.pathname !== "/" ? u.pathname : "");
		if (label.length > 60) label = label.slice(0, 57) + "…";
	} catch {
		/* keep the raw URL */
	}
	els.resumeText.textContent =
		label +
		" · " +
		(saved.mode === "embed" ? "Embed mode" : "Proxy mode") +
		" · saved " +
		fmtSavedAt(saved.savedAt || Date.now());
	els.resumeCard.classList.remove("hidden");
	els.resumeBtn.onclick = () => {
		els.resumeCard.classList.add("hidden");
		setMode(saved.mode === "embed" ? "embed" : "proxy");
		go(saved.url);
	};
	els.resumeDismissBtn.onclick = () => {
		try {
			localStorage.removeItem(SESSION_KEY);
		} catch {
			/* storage blocked */
		}
		els.resumeCard.classList.add("hidden");
	};
}

// Panic buttons are labelled with the site they jump to (e.g. "Classroom").
function syncPanicButtons() {
	const label = window.BannerCloak
		? window.BannerCloak.destinationShort()
		: "Classroom";
	for (const btn of [els.panicBtn, els.panicToolBtn, els.panicEmbedBtn]) {
		if (btn) btn.textContent = label;
	}
	if (els.panicDestLabel) els.panicDestLabel.textContent = label;
}

// Same as the ` key. cloak.js normally handles the jump (and calls the
// BannerBeforePanic hook to save first); this is the fallback if cloak.js
// failed to load.
function panicNow() {
	if (window.BannerCloak) {
		window.BannerCloak.panic();
		return;
	}
	try {
		saveSession();
	} catch {
		/* ignore */
	}
	location.href = "https://classroom.google.com";
}

/* ------------------------------------------------------------------ */
/* Rendering + wiring                                                  */
/* ------------------------------------------------------------------ */
function renderLists() {
	els.quickLinks.innerHTML = QUICK_LINKS.map(
		(l) =>
			'<button type="button" class="quick-link" data-url="' +
			l.url +
			'">' +
			window.BannerIcons.forName(l.name) +
			" " +
			l.name +
			"</button>",
	).join("");
	els.gamesGrid.innerHTML = GAMES.map(
		(g) =>
			'<button type="button" class="game-card" data-url="' +
			g.url +
			'"><span class="game-emoji">' +
			window.BannerIcons.forName(g.name) +
			'</span><span class="game-name">' +
			g.name +
			'</span><span class="game-desc">' +
			g.desc +
			"</span></button>",
	).join("");
	for (const btn of document.querySelectorAll(
		".quick-link, .game-card",
	)) {
		btn.addEventListener("click", (e) => {
			if ((e.ctrlKey || e.metaKey || e.shiftKey) && state.mode === "proxy") {
				openNewTab(btn.dataset.url);
			} else {
				go(btn.dataset.url);
			}
		});
	}
}

function wire() {
	els.searchForm.addEventListener("submit", (e) => {
		e.preventDefault();
		const url = parseInput(els.searchInput.value);
		if (url) go(url);
	});
	const tabHomeSubmit = () => {
		const url = parseInput(els.tabHomeInput.value);
		if (url) go(url);
	};
	if (els.tabHomeGo) els.tabHomeGo.addEventListener("click", tabHomeSubmit);
	if (els.tabHomeInput) {
		els.tabHomeInput.addEventListener("keydown", (e) => {
			if (e.key === "Enter") tabHomeSubmit();
		});
	}
	// Mode switch.
	els.modeProxyBtn.addEventListener("click", () => setMode("proxy"));
	els.modeEmbedBtn.addEventListener("click", () => setMode("embed"));
	// Proxy browser toolbar.
	els.homeBtn.addEventListener("click", showHomeView);
	els.backBtn.addEventListener("click", () => frame && frame.back());
	els.forwardBtn.addEventListener("click", () => frame && frame.forward());
	els.reloadBtn.addEventListener("click", () => {
		if (frame) frame.reload();
		armStallTimer();
	});
	els.switchRelayBtn.addEventListener("click", switchRelay);
	if (els.stallSwitchBtn)
		els.stallSwitchBtn.addEventListener("click", switchRelay);
	if (els.stallReloadBtn)
		els.stallReloadBtn.addEventListener("click", () => {
			if (frame) frame.reload();
			armStallTimer();
		});
	if (els.stallDismissBtn)
		els.stallDismissBtn.addEventListener("click", hideStallBar);
	// Custom drawn icons on the toolbar (no plain glyphs).
	if (window.BannerIcons) {
		const ic = (n) => window.BannerIcons.icon(n);
		els.homeBtn.innerHTML = ic("home") + "<span>Home</span>";
		els.backBtn.innerHTML = ic("back");
		els.forwardBtn.innerHTML = ic("forward");
		els.reloadBtn.innerHTML = ic("reload");
		els.switchRelayBtn.innerHTML = ic("swap") + "<span>Switch relay</span>";
		els.fullscreenBtn.innerHTML = ic("expand");
		els.newTabBtn.innerHTML = ic("plus") + "<span>New tab</span>";
		if (els.popOutBtn) els.popOutBtn.innerHTML = ic("external");
	}
	els.fullscreenBtn.addEventListener("click", () => {
		const target = els.browserView;
		if (document.fullscreenElement) {
			document.exitFullscreen();
		} else if (target.requestFullscreen) {
			target.requestFullscreen();
		}
	});
	els.newTabBtn.addEventListener("click", () => openNewTab(""));
	if (els.popOutBtn)
		els.popOutBtn.addEventListener("click", () => {
			const url = frame ? currentFrameUrl() : currentUrl;
			window.open(
				abs("index.html") + "?go=" + encodeURIComponent(url),
				"_blank",
				"noopener",
			);
		});
	els.addressBar.addEventListener("keydown", (e) => {
		if (e.key === "Enter") {
			const url = parseInput(els.addressBar.value);
			if (url) go(url);
		}
	});
	// Embed view bar.
	els.embedBackBtn.addEventListener("click", showHomeView);
	els.embedNewTabBtn.addEventListener("click", () => {
		if (currentEmbedUrl)
			window.open(currentEmbedUrl, "_blank", "noopener");
	});
	els.embedProxyBtn.addEventListener("click", () => {
		if (!currentEmbedUrl) return;
		setMode("proxy");
		go(currentEmbedUrl);
	});
	document.addEventListener("keydown", (e) => {
		if (e.altKey && (e.key === "t" || e.key === "T")) {
			e.preventDefault();
			if (state.mode === "proxy") openNewTab("");
		}
		if (e.altKey && (e.key === "w" || e.key === "W")) {
			e.preventDefault();
			if (activeTabId !== null) closeTab(activeTabId);
		}
		if (
			e.key === "Escape" &&
			!els.embedView.classList.contains("hidden")
		) {
			showHomeView();
		}
	});
	// Panic buttons (same as the ` key): jump to the real school site.
	for (const btn of [els.panicBtn, els.panicToolBtn, els.panicEmbedBtn]) {
		if (btn) btn.addEventListener("click", panicNow);
	}
	// Save the session if the tab closes or crashes.
	window.addEventListener("beforeunload", saveSession);
	// Refresh the address bar while browsing (in-page navigation).
	setInterval(() => {
		if (frame && !els.browserView.classList.contains("hidden")) {
			const u = currentFrameUrl();
			const tab = activeTab();
			if (tab && u && u !== tab.url) {
				tab.url = u;
				currentUrl = u;
				persistTabs();
			}
			if (tab) refreshTabTitle(tab);
			if (u && u !== els.addressBar.value) {
				els.addressBar.value = u;
				recordNavigation(u);
			}
		}
	}, 1500);
}

/* ------------------------------------------------------------------ */
/* Init                                                                */
/* ------------------------------------------------------------------ */
document.addEventListener("DOMContentLoaded", () => {
	for (const id of [
		"homeView",
		"browserView",
		"embedView",
		"statusPill",
		"errorBox",
		"modeProxyBtn",
		"modeEmbedBtn",
		"modeNote",
		"searchForm",
		"searchInput",
		"quickLinks",
		"gamesGrid",
		"loadingOverlay",
		"loadingText",
		"frameWrap",
		"tabHome",
		"tabHomeInput",
		"tabHomeGo",
		"tabHomeGrid",
		"tabHomeRecents",
		"tabHomeRecentLabel",
		"tabStrip",
		"popOutBtn",
		"addressBar",
		"homeBtn",
		"backBtn",
		"forwardBtn",
		"reloadBtn",
		"switchRelayBtn",
		"fullscreenBtn",
		"newTabBtn",
		"embedFrame",
		"embedUrlBar",
		"embedBackBtn",
		"embedProxyBtn",
		"embedNewTabBtn",
		"panicBtn",
		"panicToolBtn",
		"stallBar",
		"stallSwitchBtn",
		"stallReloadBtn",
		"stallDismissBtn",
		"panicEmbedBtn",
		"resumeCard",
		"resumeText",
		"resumeBtn",
		"resumeDismissBtn",
	]) {
		els[id] = $(id);
	}

	const canProxy =
		location.protocol !== "file:" && "serviceWorker" in navigator;
	if (location.protocol === "file:") {
		setStatus(
			"Opened as a file — Proxy mode will not work. Deploy it to a real host (see README).",
			"error",
		);
		els.errorBox.textContent =
			"You opened index.html straight from your computer. Proxy mode " +
			"needs a real https:// address — service workers can't start " +
			"from a file. Put these files on GitHub Pages (free — steps in " +
			"README.md) and open the Pages link instead. Embed mode below " +
			"still works from a file: it just puts the site in a frame.";
		els.errorBox.classList.remove("hidden");
	} else if (!("serviceWorker" in navigator)) {
		setStatus(
			"This browser doesn't support service workers, so Proxy mode can't start. Embed mode still works.",
			"error",
		);
	} else {
		setStatus("Ready — type an address or pick a game.");
	}

	renderLists();
	syncPanicButtons();
	wire();
	// The panic key/button (cloak.js) saves the session before jumping.
	window.BannerBeforePanic = saveSession;
	// Sync the toggle with the saved mode. Don't let it overwrite the
	// file:// / no-service-worker status above.
	setMode(state.mode, { updateStatus: canProxy });

	// Deep link: index.html?go=<url> opens the URL in the current mode.
	const params = new URLSearchParams(location.search);
	const deep = params.get("go");
	if (deep) {
		try {
			go(new URL(deep, location.href).href);
		} catch {
			/* bad ?go= value — stay on the home page */
		}
	} else {
		showResumeCard();
	}
});
