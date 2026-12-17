"use strict";
/*
 * The Banner of Students — Banner AI.
 *
 * A homemade assistant: the whole brain is the code in this file.
 * No outside AI service, no API key, no network calls — it runs
 * entirely on the visitor's device, so it also works where outside
 * AI sites are blocked. It is a rule-based engine (intent matching,
 * a small knowledge base, a math parser, and extractive page
 * analysis), not a giant language model: great at Banner help, game
 * picks, math, and summarizing/explaining the page you're viewing;
 * honest when a question is outside what it knows.
 *
 * Page help: in Proxy mode the proxied frame is same-origin, so the
 * panel can read the page's title, headings, links and visible text.
 * In Embed mode the frame is cross-origin and unreadable, so only the
 * address is known. Nothing is read until the user asks about the page.
 */
(function () {
	const HISTORY_STORE = "banner.aiHistory";
	const NAME_STORE = "banner.aiName";
	const PAGE_TEXT_CAP = 60000;
	const HISTORY_CAP = 24;

	/* ---------------- knowledge ---------------- */
	const GAMES = [
		{ name: "YouTube", url: "https://www.youtube.com/", cat: "Video", tags: "video music watch stream", desc: "Videos, music & streams" },
		{ name: "Poki", url: "https://poki.com/", cat: "Portal", tags: "portal lots games everything", desc: "1,500+ free browser games" },
		{ name: "CrazyGames", url: "https://www.crazygames.com/", cat: "Portal", tags: "portal lots games everything", desc: "4,500+ free games" },
		{ name: "Cool Math Games", url: "https://www.coolmathgames.com/", cat: "Portal", tags: "portal puzzle classic school math", desc: "Puzzles, classics & more" },
		{ name: "Hooda Math", url: "https://www.hoodamath.com/", cat: "Portal", tags: "portal math logic school", desc: "1,000+ math & logic games" },
		{ name: "Armor Games", url: "https://armorgames.com/", cat: "Portal", tags: "portal strategy rpg tower defense", desc: "Strategy, RPG & tower defense" },
		{ name: "Classroom 6x", url: "https://sites.google.com/view/classroom6x", cat: "Portal", tags: "portal school hub", desc: "School-friendly game hub" },
		{ name: "Scratch", url: "https://scratch.mit.edu/", cat: "Create", tags: "create make coding build own game", desc: "Play & make games (MIT)" },
		{ name: "Google Doodles", url: "https://www.google.com/doodles", cat: "Classic", tags: "classic doodle mini", desc: "Playable Google Doodles" },
		{ name: "Repuls", url: "https://repuls.io/", cat: "Multiplayer", tags: "fps shooter sci-fi battle multiplayer gun", desc: "Sci-fi FPS battlefield" },
		{ name: "Shell Shockers", url: "https://shellshock.io/", cat: "Multiplayer", tags: "fps shooter egg battle multiplayer gun", desc: "Egg FPS battles" },
		{ name: "Krunker", url: "https://krunker.io/", cat: "Multiplayer", tags: "fps shooter fast multiplayer gun", desc: "Fast multiplayer FPS" },
		{ name: "Smash Karts", url: "https://smashkarts.io/", cat: "Multiplayer", tags: "kart racing car battle multiplayer drive", desc: "Kart racing + battles" },
		{ name: "1v1.LOL", url: "https://1v1lol.org/", cat: "Multiplayer", tags: "build battle shooter 1v1 fortnite multiplayer", desc: "Build & battle 1v1" },
		{ name: "Paper.io 2", url: "https://paper-io.com/", cat: "Multiplayer", tags: "territory conquer io multiplayer chill", desc: "Conquer territory" },
		{ name: "Slither.io", url: "https://slither.io/", cat: "Multiplayer", tags: "snake io grow multiplayer chill", desc: "Grow the longest snake" },
		{ name: "Geometry Dash", url: "https://geometrydash.gg/", cat: "Action", tags: "rhythm jump cube hard level music", desc: "Lite in your browser — 15 levels" },
		{ name: "Run 3", url: "https://www.coolmathgames.com/0-run-3", cat: "Action", tags: "runner space tunnel jump", desc: "Space tunnel runner" },
		{ name: "Basket Random", url: "https://basketrandom.com/", cat: "Action", tags: "basketball sports wobbly 2 player funny", desc: "Wobbly 2-player basketball" },
		{ name: "Minecraft Classic", url: "https://classic.minecraft.net/", cat: "Action", tags: "minecraft build blocks sandbox creative", desc: "Free old-school Minecraft" },
		{ name: "2048", url: "https://2048game.com/", cat: "Puzzle", tags: "puzzle numbers merge slide chill brain", desc: "Slide & merge number tiles" },
		{ name: "Chess.com", url: "https://www.chess.com/", cat: "Puzzle", tags: "chess strategy board brain", desc: "Play chess vs bots or friends" },
		{ name: "Infinite Craft", url: "https://neal.fun/infinite-craft/", cat: "Puzzle", tags: "craft combine everything discovery chill", desc: "Combine everything" },
		{ name: "Math Playground", url: "https://www.mathplayground.com/", cat: "Puzzle", tags: "math puzzle logic school brain", desc: "Math puzzles & logic" },
	];

	const JOKES = [
		"Why did the computer go to the doctor? It had a virus.",
		"What do you call a fish without eyes? A fsh.",
		"Why don't scientists trust atoms? Because they make up everything.",
		"What did the zero say to the eight? Nice belt!",
		"Why did the math book look sad? It had too many problems.",
		"How does a penguin build its house? Igloos it together.",
		"What do you call cheese that isn't yours? Nacho cheese.",
		"Why did the scarecrow win an award? He was outstanding in his field.",
		"What did one wall say to the other? I'll meet you at the corner.",
		"Why do bees have sticky hair? Because they use honeycombs.",
	];

	const FACTS = [
		"Octopuses have three hearts, and their blood is blue.",
		"Honey never spoils — archaeologists found 3,000-year-old honey in Egyptian tombs and it was still edible.",
		"Bananas are berries, but strawberries aren't (botanically speaking).",
		"The first computer bug was a real moth, found in a Harvard computer in 1947.",
		"Sea otters hold hands while they sleep so they don't drift apart.",
		"There are more possible chess games than atoms in the observable universe.",
		"Wombat poop is cube-shaped.",
		"The unicorn is the national animal of Scotland.",
		"Hot water can freeze faster than cold water — it's called the Mpemba effect.",
		"A day on Venus is longer than a year on Venus.",
	];

	const HELP = [
		{ keys: ["proxy mode", "embed mode", "difference", "which mode"],
		  text: "**Proxy mode** loads pages through a relay, so sites that refuse embedding still work — use it for most things, especially games and YouTube.\n**Embed mode** loads the site directly in a frame: faster, but some sites show blank because they refuse framing. If a page is blank in Embed mode, switch to Proxy mode." },
		{ keys: ["not loading", "won't load", "wont load", "blank", "error", "broken", "ssl", "stuck"],
		  text: "Page not loading? Try these in order:\n- Tap **⇄ Switch relay** in the toolbar — relays go down sometimes, the next one usually works.\n- Make sure you're in **Proxy mode** (Embed mode shows blank on sites that refuse framing).\n- Reload the page once — the first load through a relay takes a few seconds.\n- In Settings, **Test all relays** shows which relays are answering." },
		{ keys: ["relay"],
		  text: "A **relay** is the middleman server your Proxy-mode traffic passes through. The Banner keeps a list of public relays and Auto mode picks the fastest one that answers. If pages stop loading, **⇄ Switch relay** (toolbar) or Settings → **Test all relays** will sort it out. Remember: relay traffic isn't private, so don't sign in to important accounts through Proxy mode." },
		{ keys: ["cloak", "disguise", "tab"],
		  text: "**Tab cloak** (Settings) disguises this tab as Google Classroom, Canvas, IXL, Khan Academy and more — title and icon both change. It only changes how the tab looks, not the address bar or what the network sees." },
		{ keys: ["panic"],
		  text: "**Panic:** press the backtick key (`) or the **Classroom** button to jump straight to the real site. Press your browser's Back button to return — your session is saved, so a Resume card offers your page back. If you're inside a game, the key goes to the game, so use the toolbar button." },
		{ keys: ["youtube", "video"],
		  text: "For YouTube, use **Proxy mode** and tap the YouTube tile (or type youtube.com). Videos stream through the relay — if one buffers a lot, Switch relay and try again. In Embed mode, pasting a YouTube watch link auto-converts it to an embed player." },
		{ keys: ["safe", "private", "privacy", "sign in", "login", "password"],
		  text: "Honest answer: Proxy mode traffic passes through a public relay run by a stranger, so it is **not private**. Don't sign in to email, banking, or school accounts through it. Embed mode loads sites directly (no relay). And never type a password into a page you reached through a proxy." },
		{ keys: ["games page", "all games", "more games"],
		  text: "The **games page** has 25 verified games with Works/Blocked buttons you can mark for your network, plus filters. Tap \"Browse all games\" on the home page — or ask me for a recommendation and I'll pick one." },
		{ keys: ["resume"],
		  text: "The Banner saves where you left off. If you panic-jump away or close the tab, a **Resume** card on the home page offers your page back. Dismiss clears it." },
	];

	const STOPWORDS = new Set(("the a an and or but if then else of at by for with about into through after over " +
		"between out against during without before under around among is are was were be been being have has had " +
		"do does did will would shall should can could may might must i you he she it we they this that these those " +
		"am an as to in on from not no yes so too very just also than then there here what when where who whom how " +
		"all any both each few more most other some such only own same s t don now").split(" "));

	/* ---------------- storage ---------------- */
	function storeGet(key) { try { return localStorage.getItem(key); } catch { return null; } }
	function storeSet(key, value) {
		try {
			if (value === null) localStorage.removeItem(key);
			else localStorage.setItem(key, value);
		} catch { /* storage unavailable */ }
	}

	/* ---------------- state ---------------- */
	let history = [];
	try {
		const saved = JSON.parse(storeGet(HISTORY_STORE) || "[]");
		if (Array.isArray(saved)) {
			history = saved.filter((t) => t && (t.role === "user" || t.role === "model") && typeof t.text === "string");
		}
	} catch { history = []; }
	let userName = storeGet(NAME_STORE) || "";
	let pageContext = null;
	let lastGame = null;
	let jokeIdx = Math.floor(Math.random() * JOKES.length);
	let factIdx = Math.floor(Math.random() * FACTS.length);

	/* ---------------- DOM ---------------- */
	const sparkleSvg =
		'<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">' +
		'<defs><linearGradient id="bannerAiGrad" x1="0" y1="0" x2="1" y2="1">' +
		'<stop offset="0" stop-color="#a5b4fc"/><stop offset="0.55" stop-color="#ffffff"/>' +
		'<stop offset="1" stop-color="#f0abfc"/></linearGradient></defs>' +
		'<path fill="url(#bannerAiGrad)" d="M12 2l1.9 6.1L20 10l-6.1 1.9L12 18l-1.9-6.1L4 10l6.1-1.9L12 2z"/>' +
		'<path fill="url(#bannerAiGrad)" opacity="0.85" d="M19 14l.9 2.6L22.5 17.5l-2.6.9L19 21l-.9-2.6-2.6-.9 2.6-.9L19 14z"/>' +
		"</svg>";

	const chipIcon = (paths) =>
		'<svg class="btn-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + paths + "</svg>";
	const ICON_FILE = chipIcon('<path d="M6 3h8l5 5v13a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1Z"/><path d="M14 3v5h5M9 13h6M9 17h6"/>');
	const ICON_BULB = chipIcon('<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 1 3.5 10.9c-.7.5-1 1.2-1 2.1h-5c0-.9-.3-1.6-1-2.1A6 6 0 0 1 12 3Z"/>');
	const ICON_GAMEPAD = chipIcon('<path d="M6 12h4M8 10v4"/><circle cx="15" cy="13" r="1" fill="currentColor"/><circle cx="18" cy="10" r="1" fill="currentColor"/><path d="M17.3 5H6.7a4.7 4.7 0 0 0-4.6 5.6l.9 4.5A3 3 0 0 0 5.9 17.6c.8 0 1.6-.4 2.1-1L9.4 15h5.2l1.4 1.6c.5.6 1.3 1 2.1 1a3 3 0 0 0 2.9-2.5l.9-4.5A4.7 4.7 0 0 0 17.3 5Z"/>');
	const ICON_HELP = chipIcon('<circle cx="12" cy="12" r="9"/><path d="M9.5 9.3A2.6 2.6 0 1 1 12 12.4V14"/><circle cx="12" cy="17.2" r="0.6" fill="currentColor"/>');

	const fab = document.createElement("button");
	fab.type = "button";
	fab.id = "aiFab";
	fab.className = "ai-fab";
	fab.title = "Ask Banner AI";
	fab.setAttribute("aria-label", "Open Banner AI");
	fab.innerHTML = sparkleSvg + "<span>AI</span>";

	const panel = document.createElement("section");
	panel.id = "aiPanel";
	panel.className = "ai-panel hidden";
	panel.setAttribute("aria-label", "Banner AI assistant");
	panel.innerHTML =
		'<div class="ai-head">' +
		'<div class="ai-title">' + sparkleSvg + "<strong>Banner AI</strong></div>" +
		'<div class="ai-head-actions">' +
		'<button type="button" id="aiClearBtn" class="ai-icon-btn" title="Clear chat">Clear</button>' +
		'<button type="button" id="aiCloseBtn" class="ai-icon-btn" title="Close">✕</button>' +
		"</div></div>" +
		'<div class="ai-chat">' +
		'<div id="aiMessages" class="ai-messages"></div>' +
		'<div id="aiPageChip" class="ai-page-chip hidden"></div>' +
		'<div class="ai-quick">' +
		'<button type="button" class="ai-chip" data-ai-quick="page-summary">' + ICON_FILE + ' Summarize this page</button>' +
		'<button type="button" class="ai-chip" data-ai-quick="page-explain">' + ICON_BULB + ' Explain this page simply</button>' +
		'<button type="button" class="ai-chip" data-ai-quick="games">' + ICON_GAMEPAD + ' What should I play?</button>' +
		'<button type="button" class="ai-chip" data-ai-quick="help">' + ICON_HELP + ' What can you do?</button>' +
		"</div>" +
		'<div class="ai-input-row">' +
		'<button type="button" id="aiAttachBtn" class="ai-attach-btn" title="Attach the page you are viewing">' + ICON_FILE + '</button>' +
		'<textarea id="aiInput" rows="1" placeholder="Ask anything…"></textarea>' +
		'<button type="button" id="aiSendBtn" class="go-btn">Send</button>' +
		"</div>" +
		'<p class="ai-note ai-keyline">Homemade AI — built into the Banner, runs on your device. No key, no outside service.</p>' +
		"</div>";

	document.body.appendChild(fab);
	document.body.appendChild(panel);

	const els = {};
	for (const id of ["aiMessages", "aiPageChip", "aiInput", "aiSendBtn", "aiAttachBtn", "aiClearBtn", "aiCloseBtn"]) {
		els[id] = panel.querySelector("#" + id);
	}

	/* ---------------- rendering ---------------- */
	function escapeHtml(s) {
		return s.replace(/[&<>"']/g, (c) => ({
			"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
		}[c]));
	}
	function renderText(s) {
		// Pull out ``` code fences first so code renders verbatim.
		const fences = [];
		const stripped = s.replace(/```[a-z]*\n([\s\S]*?)```/g, (m, code) => {
			fences.push(code.replace(/\n$/, ""));
			return "\u0001FENCE" + (fences.length - 1) + "\u0001";
		});
		const lines = escapeHtml(stripped).split("\n");
		let html = "";
		let inList = false;
		for (const line of lines) {
			const bullet = line.match(/^\s*[-*]\s+(.*)$/);
			const text = (bullet ? bullet[1] : line)
				.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
				.replace(/`([^`]+)`/g, "<code>$1</code>");
			if (bullet) {
				if (!inList) { html += "<ul>"; inList = true; }
				html += "<li>" + text + "</li>";
			} else {
				if (inList) { html += "</ul>"; inList = false; }
				const fence = text.trim().match(/^\u0001FENCE(\d+)\u0001$/);
				if (fence) {
					html += '<pre class="ai-code">' + escapeHtml(fences[+fence[1]]) + "</pre>";
				} else if (text.trim()) html += "<p>" + text + "</p>";
			}
		}
		if (inList) html += "</ul>";
		return html || "<p></p>";
	}

	function goTo(url) {
		// Same deep-link the games page uses; respects the saved mode.
		location.href = "index.html?go=" + encodeURIComponent(url);
	}

	function addMessage(role, text, opts) {
		const div = document.createElement("div");
		div.className = "ai-msg ai-msg-" + role;
		if (opts && opts.pageChip) {
			const chip = document.createElement("div");
			chip.className = "ai-msg-chip";
			chip.textContent = opts.pageChip;
			div.appendChild(chip);
		}
		const body = document.createElement("div");
		body.innerHTML = renderText(text);
		div.appendChild(body);
		if (opts && opts.actions && opts.actions.length) {
			const row = document.createElement("div");
			row.className = "ai-actions";
			for (const action of opts.actions) {
				const btn = document.createElement("button");
				btn.type = "button";
				btn.className = "ai-chip";
				btn.textContent = action.label;
				btn.addEventListener("click", () => {
					if (action.go) goTo(action.go);
					else if (action.href) location.href = action.href;
					else if (action.ask) send(action.ask);
					else if (action.copy) {
						navigator.clipboard.writeText(action.copy).then(
							() => { btn.textContent = "Copied!"; },
							() => { btn.textContent = "Copy failed — select the code"; },
						);
					} else if (action.installExt) {
						if (window.BannerExtensions && window.BannerExtensions.installCustom) {
							window.BannerExtensions.installCustom(action.installExt.name, action.installExt.code);
							btn.textContent = "Installed!";
						} else {
							btn.textContent = "Extensions unavailable here";
						}
					}
				});
				row.appendChild(btn);
			}
			div.appendChild(row);
		}
		els.aiMessages.appendChild(div);
		els.aiMessages.scrollTop = els.aiMessages.scrollHeight;
		return div;
	}

	function greeting() {
		return "Hi" + (userName ? " " + userName : "") + "! I'm Banner AI — homemade, " +
			"built right into this page. I can chat, pick games, do math, help with " +
			"the Banner, and summarize or explain the page you're viewing (tap the page button). " +
			"Ask \"what can you do?\" for the full list.";
	}

	function renderHistory() {
		els.aiMessages.innerHTML = "";
		if (!history.length) addMessage("model", greeting());
		for (const turn of history) addMessage(turn.role, turn.text);
	}

	function saveHistory() {
		if (history.length > HISTORY_CAP) history = history.slice(-HISTORY_CAP);
		storeSet(HISTORY_STORE, JSON.stringify(history));
	}

	function syncPageChip() {
		if (!pageContext) {
			els.aiPageChip.classList.add("hidden");
			els.aiPageChip.innerHTML = "";
			return;
		}
		els.aiPageChip.classList.remove("hidden");
		els.aiPageChip.innerHTML = "";
		const label = document.createElement("span");
		label.textContent = "Page attached: " + (pageContext.title || pageContext.url) +
			(pageContext.text ? "" : " (address only — page text unreadable in Embed mode)");
		const detach = document.createElement("button");
		detach.type = "button";
		detach.className = "ai-link-btn";
		detach.textContent = "Detach";
		detach.addEventListener("click", () => { pageContext = null; syncPageChip(); });
		els.aiPageChip.appendChild(label);
		els.aiPageChip.appendChild(detach);
	}

	/* ---------------- page reading & analysis ---------------- */
	function currentPage() {
		const browserView = document.getElementById("browserView");
		const embedView = document.getElementById("embedView");
		if (browserView && !browserView.classList.contains("hidden")) {
			const url = (document.getElementById("addressBar") || {}).value || "";
			let title = "", text = null, headings = [], links = [];
			try {
				const doc = document.getElementById("proxyFrame").contentDocument;
				if (doc) {
					title = doc.title || "";
					const raw = (doc.body && doc.body.innerText) || "";
					text = raw.replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n").trim();
					if (text.length > PAGE_TEXT_CAP) text = text.slice(0, PAGE_TEXT_CAP);
					if (!text) text = null;
					headings = [...doc.querySelectorAll("h1, h2, h3")]
						.map((h) => h.textContent.trim()).filter(Boolean).slice(0, 12);
					links = [...doc.querySelectorAll("a[href]")]
						.map((a) => ({ text: a.textContent.trim().slice(0, 60), href: a.href }))
						.filter((l) => l.text && /^https?:/.test(l.href)).slice(0, 15);
				}
			} catch { text = null; }
			return url ? { url, title, text, headings, links } : null;
		}
		if (embedView && !embedView.classList.contains("hidden")) {
			const url = (document.getElementById("embedUrlBar") || {}).value || "";
			return url ? { url, title: "", text: null, headings: [], links: [] } : null;
		}
		return null;
	}

	function attachPage() {
		const page = currentPage();
		if (!page) {
			addMessage("model",
				"You're on the Banner home page, so there's no page to attach. " +
				"Open a site or game first, then tap the page button.");
			return false;
		}
		pageContext = page;
		syncPageChip();
		return true;
	}

	function sentencesOf(text) {
		return text.replace(/\s+/g, " ")
			.split(/(?<=[.!?])\s+(?=[A-Z0-9"“])/)
			.map((s) => s.trim())
			.filter((s) => s.length >= 30 && s.length <= 400);
	}

	function summarize(page, count) {
		const sentences = sentencesOf(page.text || "");
		if (sentences.length < 2) return null;
		const freq = {};
		for (const w of page.text.toLowerCase().match(/[a-z][a-z'-]{2,}/g) || []) {
			if (!STOPWORDS.has(w)) freq[w] = (freq[w] || 0) + 1;
		}
		const scored = sentences.map((s, i) => {
			const words = s.toLowerCase().match(/[a-z][a-z'-]{2,}/g) || [];
			let score = 0;
			for (const w of words) if (!STOPWORDS.has(w)) score += freq[w] || 0;
			score = words.length ? score / Math.sqrt(words.length) : 0;
			if (i < 3) score *= 1.4; // openings usually state the topic
			return { s, i, score };
		});
		return scored.sort((a, b) => b.score - a.score).slice(0, count)
			.sort((a, b) => a.i - b.i).map((x) => x.s);
	}

	function topKeywords(page, count) {
		const freq = {};
		for (const w of (page.text || "").toLowerCase().match(/[a-z][a-z'-]{3,}/g) || []) {
			if (!STOPWORDS.has(w)) freq[w] = (freq[w] || 0) + 1;
		}
		return Object.entries(freq).sort((a, b) => b[1] - a[1]).slice(0, count).map(([w]) => w);
	}

	function pageAnswer(kind, page) {
		const name = page.title || page.url;
		if (!page.text) {
			return { text: "I can see you're on **" + name + "** (" + page.url + "), but I can't read " +
				"the page text in Embed mode. Switch to Proxy mode and ask again — then I can " +
				"summarize and explain it properly." };
		}
		const words = page.text.split(/\s+/).filter(Boolean).length;
		if (kind === "summary") {
			const top = summarize(page, 4);
			if (!top) return { text: "**" + name + "** doesn't have much readable text to summarize (" + words + " words)." };
			return { text: "**Summary of " + name + "**\n" + top.map((s) => "- " + s).join("\n") +
				"\n\nThat's the gist of " + words.toLocaleString() + " words. Ask me to explain it simply, " +
				"list its headings, or find a word on the page." };
		}
		if (kind === "explain") {
			const top = summarize(page, 3) || [];
			const keys = topKeywords(page, 6);
			const hard = [...new Set((page.text.match(/\b[A-Za-z]{11,}\b/g) || [])
				.map((w) => w.toLowerCase()))].slice(0, 6);
			let text = "**" + name + ", simply:**\n" + top.map((s) => "- " + s).join("\n");
			if (keys.length) text += "\n\nMain topics: " + keys.join(", ") + ".";
			if (hard.length) text += "\nLong words to watch: " + hard.join(", ") + ".";
			text += "\n\nWant the full summary instead? Just ask.";
			return { text };
		}
		if (kind === "headings") {
			if (!page.headings.length) return { text: "No headings found on **" + name + "**." };
			return { text: "**Headings on " + name + "**\n" + page.headings.map((h) => "- " + h).join("\n") };
		}
		if (kind === "links") {
			if (!page.links.length) return { text: "No readable links found on **" + name + "**." };
			return {
				text: "**Links on " + name + "** (first " + page.links.length + ")\n" +
					page.links.map((l) => "- " + l.text).join("\n"),
				actions: page.links.slice(0, 4).map((l) => ({ label: "Open: " + l.text.slice(0, 28), go: l.href })),
			};
		}
		if (kind === "reading") {
			const mins = Math.max(1, Math.round(words / 200));
			return { text: "**" + name + "** is about " + words.toLocaleString() +
				" words — roughly a " + mins + "-minute read." };
		}
		return null;
	}

	/* ---------------- math ---------------- */
	function evalMath(expr) {
		// Recursive-descent parser: + - * / % ^, parentheses, sqrt(), pi, e.
		const s = expr.replace(/,/g, "").replace(/×/g, "*").replace(/÷/g, "/").replace(/−/g, "-");
		let pos = 0;
		function peek() { while (s[pos] === " ") pos++; return s[pos]; }
		function parseExpr() {
			let v = parseTerm();
			while (peek() === "+" || peek() === "-") {
				const op = s[pos++];
				const r = parseTerm();
				v = op === "+" ? v + r : v - r;
			}
			return v;
		}
		function parseTerm() {
			let v = parseFactor();
			while (peek() === "*" || peek() === "/" || peek() === "%") {
				const op = s[pos++];
				const r = parseFactor();
				v = op === "*" ? v * r : op === "/" ? v / r : v % r;
			}
			return v;
		}
		function parseFactor() {
			let v = parseAtom();
			if (peek() === "^") { pos++; v = Math.pow(v, parseFactor()); }
			return v;
		}
		function parseAtom() {
			const c = peek();
			if (c === "-") { pos++; return -parseAtom(); }
			if (c === "+") { pos++; return parseAtom(); }
			if (c === "(") {
				pos++;
				const v = parseExpr();
				if (peek() !== ")") throw new Error("missing )");
				pos++;
				return v;
			}
			if (s.startsWith("sqrt", pos)) {
				pos += 4;
				if (peek() !== "(") throw new Error("sqrt needs ( )");
				pos++;
				const v = parseExpr();
				if (peek() !== ")") throw new Error("missing )");
				pos++;
				return Math.sqrt(v);
			}
			if (s.startsWith("pi", pos)) { pos += 2; return Math.PI; }
			const m = s.slice(pos).match(/^\d*\.?\d+/);
			if (!m) throw new Error("not a number");
			pos += m[0].length;
			return parseFloat(m[0]);
		}
		const value = parseExpr();
		if (s.slice(pos).trim()) throw new Error("trailing characters");
		if (!isFinite(value)) throw new Error("not finite");
		return value;
	}

	function fmtNum(v) {
		if (Number.isInteger(v)) return v.toLocaleString();
		return String(Math.round(v * 1e10) / 1e10);
	}

	function mathAnswer(q) {
		let m = q.match(/([\d.]+)\s*%\s*of\s*([\d,.]+)/);
		if (m) {
			const v = parseFloat(m[1]) / 100 * parseFloat(m[2].replace(/,/g, ""));
			return { text: m[1] + "% of " + m[2] + " = **" + fmtNum(v) + "**" };
		}
		m = q.match(/(half|double|triple|square root) of ([\d,.]+)/);
		if (m) {
			const n = parseFloat(m[2].replace(/,/g, ""));
			const v = m[1] === "half" ? n / 2 : m[1] === "double" ? n * 2
				: m[1] === "triple" ? n * 3 : Math.sqrt(n);
			return { text: "The " + m[1] + " of " + m[2] + " is **" + fmtNum(v) + "**" };
		}
		const stripped = q.replace(/^(what(?:'s| is)|calculate|compute|solve|how much is)\s*/i, "")
			.replace(/\?+$/, "").trim();
		const exprMatch = stripped.match(/(?:sqrt\s*\([^)]*\)|\(?[\d][\d\s+\-*/%^().×÷]*[\d)]|pi)(?:\s*[+\-*/%^×÷]\s*(?:sqrt\s*\([^)]*\)|\(?[\d][\d\s+\-*/%^().×÷]*[\d)]|pi))*/);
		if (exprMatch && /[+\-*/%^×÷]/.test(exprMatch[0])) {
			try {
				const expr = exprMatch[0].trim();
				return { text: expr + " = **" + fmtNum(evalMath(expr)) + "**" };
			} catch { /* not math after all */ }
		}
		return null;
	}

	/* ---------------- games ---------------- */
	function findGame(q) {
		const norm = q.toLowerCase().replace(/[^a-z0-9 ]/g, " ");
		let best = null, bestScore = 0;
		for (const g of GAMES) {
			const name = g.name.toLowerCase().replace(/[^a-z0-9 ]/g, " ").trim();
			let score = 0;
			if (norm.includes(name)) score += 10;
			for (const word of name.split(" ")) {
				if (word.length > 2 && norm.includes(word)) score += 2;
			}
			if (score > bestScore) { bestScore = score; best = g; }
		}
		return bestScore >= 4 ? best : null;
	}

	function recommendGames(q) {
		const words = q.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
		const scored = GAMES.map((g) => {
			let score = Math.random() * 0.5; // shuffle ties
			for (const w of words) {
				if (g.tags.split(" ").includes(w)) score += 3;
				if (g.cat.toLowerCase() === w) score += 3;
				if (g.desc.toLowerCase().includes(w)) score += 1;
			}
			return { g, score };
		}).sort((a, b) => b.score - a.score);
		const picks = scored.slice(0, 3).map((x) => x.g);
		lastGame = picks[0];
		return {
			text: "Try these:\n" + picks.map((g) =>
				"- **" + g.name + "** — " + g.desc + " (" + g.cat + ")").join("\n") +
				"\n\nWant a different vibe? Tell me a genre — FPS, puzzle, racing, chill, multiplayer…",
			actions: picks.map((g) => ({ label: "▶ " + g.name, go: g.url }))
				.concat([{ label: "All 25 games", href: "games.html" }]),
		};
	}

	/* ---------------- the brain ---------------- */
	function capabilities() {
		return "Here's what I can do — all homemade, all on your device:\n" +
			"- **Chat** — say hi, tell me your name, ask for a joke or a fun fact\n" +
			"- **Games** — \"what should I play?\", \"recommend an FPS\", \"open Krunker\"\n" +
			"- **This page** — open a site, tap the page button, then \"summarize\", \"explain simply\", " +
			"\"list headings\", \"find <word>\", \"how long to read?\"\n" +
			"- **Math** — \"what's 15% of 80\", \"sqrt(144) + 3^2\", \"half of 46\"\n" +
			"- **Banner help** — proxy vs embed, relays, cloak, panic key, page not loading\n" +
			"- **Coding** — \"make me a stopwatch extension\" (I write it and install it), " +
			"\"code a leaderboard for Google Scripts\", \"make a sheet form script\"\n" +
			"- **Time & date** — just ask\n\n" +
			"I'm a rule-based brain built into the Banner, not a giant cloud AI — " +
			"so random trivia is hit-or-miss, but the stuff above I'm good at.";
	}

	function think(raw) {
		const q = " " + raw.toLowerCase().trim().replace(/\s+/g, " ") + " ";
		const has = (...phrases) => phrases.some((p) => q.includes(p));

		// Name memory
		let m = raw.match(/my name is ([A-Za-z][A-Za-z'-]{0,24})/i);
		if (m) {
			userName = m[1];
			storeSet(NAME_STORE, userName);
			return { text: "Nice to meet you, " + userName + "! I'll remember that on this device. What shall we do — a game, or help with a page?" };
		}
		if (has("what's my name", "whats my name", "what is my name")) {
			return { text: userName ? "You're " + userName + "!" : "You haven't told me yet — say \"my name is …\" and I'll remember." };
		}

		// Page questions (attach automatically if a page is open)
		const pageKind =
			has("summarize", "summarise", "summary", "tldr", "tl;dr", "main points", "what is this page about", "what's this page about") ? "summary" :
			has("explain this page", "explain simply", "explain it simply", "eli5") ? "explain" :
			has("headings", "sections on") ? "headings" :
			has("links on", "list links", "show links") ? "links" :
			has("how long to read", "reading time", "how many words") ? "reading" : null;
		const findMatch = raw.match(/find\s+["“]?([^"”]+?)["”]?\s*(?:on (?:this|the) page)?\s*$/i);
		if (pageKind || (findMatch && has("find")) || has("this page")) {
			if (!pageContext && !attachPageSilent()) {
				return { text: "Open a site or game first (Proxy mode works best), then ask me about the page — or tap the page button to attach it." };
			}
			if (findMatch && has("find") && !pageKind) {
				const term = findMatch[1].trim();
				if (!pageContext.text) {
					return { text: "I can't search the page text in Embed mode. Switch to Proxy mode and ask again." };
				}
				const idx = pageContext.text.toLowerCase().indexOf(term.toLowerCase());
				if (idx < 0) return { text: "\"" + term + "\" doesn't appear on **" + (pageContext.title || pageContext.url) + "**." };
				const count = pageContext.text.toLowerCase().split(term.toLowerCase()).length - 1;
				const snippet = pageContext.text.slice(Math.max(0, idx - 80), idx + term.length + 80).replace(/\s+/g, " ");
				return { text: "\"" + term + "\" appears " + count + (count === 1 ? " time" : " times") +
					" on this page. First spot: \"…" + snippet + "…\"" };
			}
			const ans = pageAnswer(pageKind || "summary", pageContext);
			if (ans) return ans;
		}

		// Open a named game / "open it"
		if (has("open it", "play it", "launch it", "open that") && lastGame) {
			return { text: "Opening **" + lastGame.name + "**…", actions: [{ label: "▶ " + lastGame.name, go: lastGame.url }] };
		}
		if (has("open ", "play ", "launch ", "go to ")) {
			const g = findGame(raw);
			if (g) {
				lastGame = g;
				return { text: "**" + g.name + "** — " + g.desc + ". Tap to open it in your current mode:",
					actions: [{ label: "▶ Open " + g.name, go: g.url }] };
			}
		}


		if (has("virtual pet", "chewie")) {
			return { text: "He's built into the Banner now — no coding needed. Go to **Settings → Extensions**, type the secret code in the code bar, and he unlocks in the dock. 🐾" };
		}

		// Coding: custom extensions + Google Apps Script (homemade coder)
		const wantsCode = has("extension", "apps script", "app script", "google script",
			"code.gs", "code me", "code a", "code an", "write code", "make me a widget",
			"bookmarklet");
		if (wantsCode && window.BannerCoder) {
			if (has("extension", "widget", "bookmarklet") &&
				!has("apps script", "google script", "code.gs")) {
				const ext = window.BannerCoder.makeExtension(raw);
				return {
					text: "I coded you a **" + ext.name + "** extension. " + ext.explain +
						"\n\nTap **Install** and it appears in the dock (bottom-left) right away:\n" +
						"```js\n" + ext.code + "\n```",
					actions: [
						{ label: "Install " + ext.name, installExt: { name: ext.name, code: ext.code } },
						{ label: "Copy code", copy: ext.code },
					],
				};
			}
			const app = window.BannerCoder.makeAppsScript(raw);
			let text = "I coded **" + app.name + "** for Google Apps Script. " + app.explain;
			const actions = [];
			for (const file of app.files) {
				text += "\n\n**" + file.name + "**\n```js\n" + file.code + "\n```";
				actions.push({ label: "Copy " + file.name, copy: file.code });
			}
			text += "\n\n" + app.steps;
			return { text, actions };
		}
		if (has("code a game", "make a game", "build a game", "create a game")) {
			return {
				text: "Games are the **Create** tab's job — my homemade game brain lives there. " +
					"Describe any game and it builds it instantly.",
				actions: [{ label: "Open Create", href: "creator.html" }],
			};
		}

		// Game recommendations
		if (has("what should i play", "recommend", "game", "play something", "bored", "fun")) {
			if (has("another", "different", "more")) return recommendGames("game");
			return recommendGames(raw);
		}

		// Banner help
		for (const topic of HELP) {
			if (topic.keys.some((k) => q.includes(k))) return { text: topic.text };
		}
		if (has("what can you code", "can you code")) {
			return {
				text: "Yes — coding is homemade too. I can write:\n" +
					"- **Custom extensions** I install for you: stopwatch, countdown timer, to-do list, counter, dice roller, password maker, color picker, magic 8-ball, rock-paper-scissors, word counter, notes, break reminder, name picker\n" +
					"- **Google Apps Script projects** with copy buttons + deploy steps: leaderboard, chat backend, sheet form, visit counter, quote API, email form, Drive lister, to-do API, starter web app\n\n" +
					"Try one:",
				actions: [
					{ label: "Make a stopwatch extension", ask: "make me a stopwatch extension" },
					{ label: "Code a leaderboard script", ask: "code a leaderboard for google scripts" },
					{ label: "Make a to-do extension", ask: "make me a to-do list extension" },
				],
			};
		}
		if (has("what can you do", "help", "abilities", "features")) return { text: capabilities() };

		// Math
		const math = mathAnswer(raw.toLowerCase());
		if (math) return math;

		// Time & date
		if (has("what time", "time is it", "current time")) {
			return { text: "It's " + new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }) + "." };
		}
		if (has("what day", "what date", "today's date", "todays date")) {
			return { text: "Today is " + new Date().toLocaleDateString([], {
				weekday: "long", year: "numeric", month: "long", day: "numeric" }) + "." };
		}

		// Small talk
		if (/^\s*(hi|hello|hey|yo|hiya|howdy)\b/.test(q)) {
			return { text: "Hey" + (userName ? " " + userName : "") + "! " +
				"Want a game pick, help with the page you're on, or just to chat?" };
		}
		if (has("how are you")) return { text: "Running at full speed on your device — no servers, no waiting. How about you?" };
		if (has("who are you", "your name", "are you ai", "are you an ai", "real ai")) {
			return { text: "I'm **Banner AI** — a homemade assistant built into The Banner of Students. " +
				"My whole brain is code in this site (no outside AI service, no key). " +
				"That makes me fast and private, and great at games, math, Banner help and page summaries." };
		}
		if (has("thank")) return { text: "Anytime! " + (userName ? userName + ", " : "") + "anything else — a game, a page summary, some math?" };
		if (has("bye", "goodbye", "see you")) return { text: "See you! I'll be here in the corner whenever you need me. 👋" };
		if (has("joke")) return { text: JOKES[jokeIdx++ % JOKES.length] };
		if (has("fun fact", "fact")) return { text: FACTS[factIdx++ % FACTS.length] };
		if (has("coin flip", "flip a coin", "heads or tails")) {
			return { text: "🪙 " + (Math.random() < 0.5 ? "Heads!" : "Tails!") };
		}
		m = q.match(/roll (?:a )?(?:d|die|dice)\s*(\d+)?/);
		if (m || has("roll a die", "roll dice")) {
			const sides = m && m[1] ? parseInt(m[1], 10) : 6;
			return { text: "🎲 You rolled a " + (1 + Math.floor(Math.random() * sides)) + " (d" + sides + ")." };
		}
		m = q.match(/random number(?: between)? (\d+) (?:and|to|-) (\d+)/);
		if (m) {
			const lo = parseInt(m[1], 10), hi = parseInt(m[2], 10);
			return { text: "🎲 " + (lo + Math.floor(Math.random() * (hi - lo + 1))) +
				" (between " + lo + " and " + hi + ")." };
		}

		// Honest fallback
		return {
			text: "That one's outside my homemade brain — I don't want to make something up. " +
				"I'm best at **game picks**, **page summaries/explanations** (tap the page button), **math**, " +
				"and **Banner help**. Try one of these:",
			actions: [
				{ label: "What should I play?", ask: "what should i play" },
				{ label: "Summarize this page", ask: "summarize this page" },
				{ label: "What can you do?", ask: "what can you do" },
			],
		};
	}

	function attachPageSilent() {
		const page = currentPage();
		if (!page) return false;
		pageContext = page;
		syncPageChip();
		return true;
	}

	/* ---------------- actions ---------------- */
	function send(question) {
		question = (question || "").trim();
		if (!question) return;
		addMessage("user", question, pageContext
			? { pageChip: "Page: " + (pageContext.title || pageContext.url) }
			: null);
		const reply = think(question);
		storeSet("banner.aiCount", String((parseInt(storeGet("banner.aiCount") || "0", 10) || 0) + 1));
		// Tiny delay so it feels like thinking, not a lookup table.
		setTimeout(() => {
			addMessage("model", reply.text, { actions: reply.actions });
			history.push({ role: "user", text: question }, { role: "model", text: reply.text });
			saveHistory();
		}, 220);
	}

	fab.addEventListener("click", () => {
		panel.classList.toggle("hidden");
		if (!panel.classList.contains("hidden")) {
			renderHistory();
			syncPageChip();
			els.aiInput.focus();
		}
	});
	els.aiCloseBtn.addEventListener("click", () => panel.classList.add("hidden"));
	els.aiClearBtn.addEventListener("click", () => {
		history = [];
		pageContext = null;
		saveHistory();
		renderHistory();
		syncPageChip();
	});
	els.aiAttachBtn.addEventListener("click", () => {
		if (attachPage()) els.aiInput.focus();
	});
	els.aiSendBtn.addEventListener("click", () => {
		const q = els.aiInput.value;
		els.aiInput.value = "";
		send(q);
	});
	els.aiInput.addEventListener("keydown", (e) => {
		if (e.key === "Enter" && !e.shiftKey) {
			e.preventDefault();
			els.aiSendBtn.click();
		}
	});
	panel.querySelectorAll("[data-ai-quick]").forEach((btn) => {
		btn.addEventListener("click", () => {
			const kind = btn.getAttribute("data-ai-quick");
			if (kind === "games") send("what should i play");
			else if (kind === "help") send("what can you do");
			else if (kind === "code") send("what can you code");
			else if (attachPage()) {
				send(kind === "page-summary" ? "summarize this page" : "explain this page simply");
			}
		});
	});
	document.addEventListener("keydown", (e) => {
		if (e.key === "Escape" && !panel.classList.contains("hidden")) {
			panel.classList.add("hidden");
		}
	});
})();
