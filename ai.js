"use strict";
/*
 * The Banner of Students — AI panel.
 *
 * A chat assistant plus "ask about this page", powered by Google Gemini
 * with the visitor's OWN API key. The key is pasted once and stored only
 * in this browser's localStorage on this device; it is sent only to
 * Google's API. It is NEVER in the site code (this repo is public — a
 * key in code would be stolen). No key, no AI: the panel shows setup.
 *
 * Page help: in Proxy mode the proxied frame is same-origin, so the
 * panel can read the page's title and visible text and attach them to
 * the question. In Embed mode the frame is cross-origin and unreadable,
 * so only the address is attached. Nothing is attached unless the user
 * taps "Ask about this page" or a page quick-prompt.
 */
(function () {
	const API_BASE = "https://generativelanguage.googleapis.com/v1beta";
	const KEY_STORE = "banner.geminiKey";
	const MODEL_STORE = "banner.geminiModel";
	const HISTORY_STORE = "banner.aiHistory";
	const PAGE_TEXT_CAP = 12000;
	const HISTORY_CAP = 24; // turns kept (user+model pairs count as 2)
	// Only used if model discovery fails; discovery is the normal path.
	const FALLBACK_MODELS = ["gemini-3.8-flash", "gemini-2.5-flash", "gemini-2.0-flash"];
	const SYSTEM =
		"You are the friendly AI assistant inside The Banner of Students, a web proxy " +
		"and games hub. Help the user chat, understand pages they are viewing, pick " +
		"games, and answer questions. Keep every answer family-friendly (PG). Be " +
		"concise and clear; use short paragraphs or simple lists. If page content " +
		"is attached, base your answer on it and say when something is not in it.";

	/* ---------------- storage (may throw in odd embeds) ---------------- */
	function storeGet(key) {
		try {
			return localStorage.getItem(key);
		} catch {
			return null;
		}
	}
	function storeSet(key, value) {
		try {
			if (value === null) localStorage.removeItem(key);
			else localStorage.setItem(key, value);
		} catch {
			/* storage unavailable — key/history just won't persist */
		}
	}

	/* ---------------- state ---------------- */
	let apiKey = storeGet(KEY_STORE) || "";
	let model = storeGet(MODEL_STORE) || "";
	let history = []; // [{role:"user"|"model", text}]
	try {
		const saved = JSON.parse(storeGet(HISTORY_STORE) || "[]");
		if (Array.isArray(saved)) {
			history = saved.filter(
				(t) => t && (t.role === "user" || t.role === "model") && typeof t.text === "string",
			);
		}
	} catch {
		history = [];
	}
	let pageContext = null; // {url, title, text|null} attached for this session
	let busy = false;

	/* ---------------- DOM ---------------- */
	const sparkleSvg =
		'<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">' +
		'<defs><linearGradient id="bannerAiGrad" x1="0" y1="0" x2="1" y2="1">' +
		'<stop offset="0" stop-color="#a5b4fc"/><stop offset="0.55" stop-color="#ffffff"/>' +
		'<stop offset="1" stop-color="#f0abfc"/></linearGradient></defs>' +
		'<path fill="url(#bannerAiGrad)" d="M12 2l1.9 6.1L20 10l-6.1 1.9L12 18l-1.9-6.1L4 10l6.1-1.9L12 2z"/>' +
		'<path fill="url(#bannerAiGrad)" opacity="0.85" d="M19 14l.9 2.6L22.5 17.5l-2.6.9L19 21l-.9-2.6-2.6-.9 2.6-.9L19 14z"/>' +
		"</svg>";

	const fab = document.createElement("button");
	fab.type = "button";
	fab.id = "aiFab";
	fab.className = "ai-fab";
	fab.title = "Ask the AI";
	fab.setAttribute("aria-label", "Open the AI assistant");
	fab.innerHTML = sparkleSvg + "<span>AI</span>";

	const panel = document.createElement("section");
	panel.id = "aiPanel";
	panel.className = "ai-panel hidden";
	panel.setAttribute("aria-label", "AI assistant");
	panel.innerHTML =
		'<div class="ai-head">' +
		'<div class="ai-title">' + sparkleSvg + "<strong>Banner AI</strong></div>" +
		'<div class="ai-head-actions">' +
		'<button type="button" id="aiClearBtn" class="ai-icon-btn" title="Clear chat">Clear</button>' +
		'<button type="button" id="aiCloseBtn" class="ai-icon-btn" title="Close">✕</button>' +
		"</div></div>" +
		'<div id="aiSetup" class="ai-setup hidden">' +
		"<p><strong>One-time setup.</strong> The AI runs on your own free Google Gemini key. " +
		"Get one at <a href=\"https://aistudio.google.com/apikey\" target=\"_blank\" rel=\"noopener\">aistudio.google.com/apikey</a>, " +
		"then paste it here.</p>" +
		"<p class=\"ai-note\">Your key is saved only in this browser on this device and sent only to Google. " +
		"It is never in the site's code. Don't paste anyone else's key, and don't share yours.</p>" +
		'<div class="ai-key-row">' +
		'<input id="aiKeyInput" type="password" placeholder="Paste your Gemini API key" autocomplete="off" spellcheck="false">' +
		'<button type="button" id="aiKeySaveBtn" class="go-btn">Save</button>' +
		"</div>" +
		'<p id="aiSetupMsg" class="ai-note"></p>' +
		"</div>" +
		'<div id="aiChat" class="ai-chat hidden">' +
		'<div id="aiMessages" class="ai-messages"></div>' +
		'<div id="aiPageChip" class="ai-page-chip hidden"></div>' +
		'<div class="ai-quick">' +
		'<button type="button" class="ai-chip" data-ai-quick="page-summary">📄 Summarize this page</button>' +
		'<button type="button" class="ai-chip" data-ai-quick="page-explain">💡 Explain this page simply</button>' +
		'<button type="button" class="ai-chip" data-ai-quick="games">🎮 What should I play?</button>' +
		"</div>" +
		'<div class="ai-input-row">' +
		'<button type="button" id="aiAttachBtn" class="ai-attach-btn" title="Attach the page you are viewing">📄</button>' +
		'<textarea id="aiInput" rows="1" placeholder="Ask anything…"></textarea>' +
		'<button type="button" id="aiSendBtn" class="go-btn">Send</button>' +
		"</div>" +
		'<p class="ai-note ai-keyline"><span id="aiKeyState"></span> ' +
		'<button type="button" id="aiKeyRemoveBtn" class="ai-link-btn">Remove key</button></p>' +
		"</div>";

	document.body.appendChild(fab);
	document.body.appendChild(panel);

	const els = {};
	for (const id of [
		"aiSetup", "aiChat", "aiMessages", "aiPageChip", "aiInput", "aiSendBtn",
		"aiAttachBtn", "aiKeyInput", "aiKeySaveBtn", "aiSetupMsg", "aiKeyState",
		"aiKeyRemoveBtn", "aiClearBtn", "aiCloseBtn",
	]) {
		els[id] = panel.querySelector("#" + id);
	}

	/* ---------------- rendering ---------------- */
	function escapeHtml(s) {
		return s.replace(/[&<>"']/g, (c) => ({
			"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
		}[c]));
	}
	// Tiny safe markdown: bold, inline code, bullets, line breaks.
	function renderText(s) {
		const lines = escapeHtml(s).split("\n");
		let html = "";
		let inList = false;
		for (const line of lines) {
			const bullet = line.match(/^\s*[-*]\s+(.*)$/);
			let text = (bullet ? bullet[1] : line)
				.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
				.replace(/`([^`]+)`/g, "<code>$1</code>");
			if (bullet) {
				if (!inList) { html += "<ul>"; inList = true; }
				html += "<li>" + text + "</li>";
			} else {
				if (inList) { html += "</ul>"; inList = false; }
				if (text.trim()) html += "<p>" + text + "</p>";
			}
		}
		if (inList) html += "</ul>";
		return html || "<p></p>";
	}

	function addMessage(role, text, opts) {
		const div = document.createElement("div");
		div.className = "ai-msg ai-msg-" + role + (opts && opts.error ? " ai-msg-error" : "");
		if (opts && opts.pageChip) {
			const chip = document.createElement("div");
			chip.className = "ai-msg-chip";
			chip.textContent = opts.pageChip;
			div.appendChild(chip);
		}
		const body = document.createElement("div");
		body.innerHTML = renderText(text);
		div.appendChild(body);
		els.aiMessages.appendChild(div);
		els.aiMessages.scrollTop = els.aiMessages.scrollHeight;
		return div;
	}

	function renderHistory() {
		els.aiMessages.innerHTML = "";
		if (!history.length) {
			addMessage("model",
				"Hi! Ask me anything, or open a page and tap 📄 (or a quick button below) " +
				"and I'll help with the page you're viewing.");
		}
		for (const turn of history) addMessage(turn.role, turn.text);
	}

	function saveHistory() {
		if (history.length > HISTORY_CAP) history = history.slice(-HISTORY_CAP);
		storeSet(HISTORY_STORE, JSON.stringify(history));
	}

	function syncPanel() {
		const hasKey = !!apiKey;
		els.aiSetup.classList.toggle("hidden", hasKey);
		els.aiChat.classList.toggle("hidden", !hasKey);
		if (hasKey) {
			els.aiKeyState.textContent = "Key saved on this device" +
				(model ? " · " + model.replace(/^models\//, "") : "") + ".";
			renderHistory();
			syncPageChip();
		}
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
		label.textContent = "📄 Page attached: " + (pageContext.title || pageContext.url) +
			(pageContext.text ? "" : " (address only — page text unreadable in Embed mode)");
		const detach = document.createElement("button");
		detach.type = "button";
		detach.className = "ai-link-btn";
		detach.textContent = "Detach";
		detach.addEventListener("click", () => { pageContext = null; syncPageChip(); });
		els.aiPageChip.appendChild(label);
		els.aiPageChip.appendChild(detach);
	}

	/* ---------------- page context ---------------- */
	function currentPage() {
		const browserView = document.getElementById("browserView");
		const embedView = document.getElementById("embedView");
		if (browserView && !browserView.classList.contains("hidden")) {
			const url = (document.getElementById("addressBar") || {}).value || "";
			let title = "";
			let text = null;
			try {
				const doc = document.getElementById("proxyFrame").contentDocument;
				if (doc) {
					title = doc.title || "";
					const raw = (doc.body && doc.body.innerText) || "";
					text = raw.replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n").trim();
					if (text.length > PAGE_TEXT_CAP) {
						text = text.slice(0, PAGE_TEXT_CAP) + "\n…[page text truncated]";
					}
					if (!text) text = null;
				}
			} catch {
				text = null; // frame not readable right now
			}
			return url ? { url, title, text } : null;
		}
		if (embedView && !embedView.classList.contains("hidden")) {
			const url = (document.getElementById("embedUrlBar") || {}).value || "";
			return url ? { url, title: "", text: null } : null;
		}
		return null; // home view — no page open
	}

	function attachPage() {
		const page = currentPage();
		if (!page) {
			addMessage("model",
				"You're on the Banner home page, so there's no page to attach. " +
				"Open a site or game first, then tap 📄.", { error: false });
			return false;
		}
		pageContext = page;
		syncPageChip();
		return true;
	}

	/* ---------------- Gemini API ---------------- */
	async function apiFetch(path, options) {
		const res = await fetch(API_BASE + path, {
			...options,
			headers: {
				"Content-Type": "application/json",
				"x-goog-api-key": apiKey,
				...((options && options.headers) || {}),
			},
		});
		let data = null;
		try { data = await res.json(); } catch { /* non-JSON error body */ }
		if (!res.ok) {
			const msg = (data && data.error && data.error.message) || ("HTTP " + res.status);
			const err = new Error(msg);
			err.status = res.status;
			throw err;
		}
		return data;
	}

	async function discoverModel() {
		const data = await apiFetch("/models?pageSize=100", { method: "GET" });
		const models = (data && data.models) || [];
		const usable = models.filter((m) =>
			Array.isArray(m.supportedGenerationMethods) &&
			m.supportedGenerationMethods.includes("generateContent") &&
			!/embedding|aqa|imagen|veo|tts|image/i.test(m.name || ""));
		const flash = usable.filter((m) => /flash/i.test(m.name || ""));
		const pick = (flash[0] || usable[0] || {}).name || "";
		if (!pick) throw new Error("No chat model available for this key.");
		model = pick.replace(/^models\//, "");
		storeSet(MODEL_STORE, model);
		return model;
	}

	async function ensureModel() {
		if (model) return model;
		try {
			return await discoverModel();
		} catch (err) {
			if (err.status === 400 || err.status === 401 || err.status === 403) throw err;
			model = FALLBACK_MODELS[0];
			return model;
		}
	}

	function buildContents(question) {
		const contents = [];
		if (pageContext) {
			let ctx = "Here is the web page I am currently viewing.\nAddress: " + pageContext.url;
			if (pageContext.title) ctx += "\nTitle: " + pageContext.title;
			ctx += pageContext.text
				? "\n\nPage text:\n\"\"\"\n" + pageContext.text + "\n\"\"\""
				: "\n\n(The page text could not be read, so only the address is available.)";
			contents.push({ role: "user", parts: [{ text: ctx }] });
			contents.push({ role: "model", parts: [{ text: "Got it — I can see that page. What would you like to know?" }] });
		}
		for (const turn of history) {
			contents.push({ role: turn.role, parts: [{ text: turn.text }] });
		}
		contents.push({ role: "user", parts: [{ text: question }] });
		return contents;
	}

	async function askGemini(question) {
		const name = await ensureModel();
		try {
			return await generate(name, question);
		} catch (err) {
			// Cached model may have been retired — rediscover once and retry.
			if (err.status === 404) {
				model = "";
				storeSet(MODEL_STORE, null);
				const fresh = await discoverModel();
				return generate(fresh, question);
			}
			throw err;
		}
	}

	async function generate(name, question) {
		const data = await apiFetch("/models/" + encodeURIComponent(name) + ":generateContent", {
			method: "POST",
			body: JSON.stringify({
				systemInstruction: { parts: [{ text: SYSTEM }] },
				contents: buildContents(question),
				generationConfig: { temperature: 0.7, maxOutputTokens: 2048 },
			}),
		});
		const cand = data && data.candidates && data.candidates[0];
		const parts = (cand && cand.content && cand.content.parts) || [];
		const text = parts.map((p) => p.text || "").join("").trim();
		if (!text) {
			const reason = (cand && cand.finishReason) || (data && data.promptFeedback && data.promptFeedback.blockReason) || "";
			throw new Error(reason === "SAFETY"
				? "The AI blocked that answer for safety. Try rephrasing."
				: "The AI returned an empty answer. Try again.");
		}
		return text;
	}

	function friendlyError(err) {
		if (err.status === 400 && /api key/i.test(err.message)) {
			return "That API key doesn't look valid. Check it in Settings (Remove key, then paste it again).";
		}
		if (err.status === 401 || err.status === 403) {
			return "Google rejected the key (" + err.message + "). It may be wrong, restricted, or out of quota.";
		}
		if (err.status === 429) {
			return "Rate limit hit — the free tier only allows so many questions per minute/day. Wait a bit and try again.";
		}
		if (err instanceof TypeError) {
			return "Couldn't reach Google's AI. Your network may block it (school filters sometimes do) — try again at home.";
		}
		return "AI error: " + err.message;
	}

	/* ---------------- actions ---------------- */
	async function send(question) {
		question = (question || "").trim();
		if (!question || busy) return;
		if (!apiKey) { syncPanel(); return; }
		busy = true;
		els.aiSendBtn.disabled = true;
		addMessage("user", question, pageContext
			? { pageChip: "📄 " + (pageContext.title || pageContext.url) }
			: null);
		const thinking = addMessage("model", "Thinking…");
		try {
			const answer = await askGemini(question);
			thinking.remove();
			addMessage("model", answer);
			history.push({ role: "user", text: question }, { role: "model", text: answer });
			saveHistory();
			syncPanelKeyLine();
		} catch (err) {
			thinking.remove();
			addMessage("model", friendlyError(err), { error: true });
		} finally {
			busy = false;
			els.aiSendBtn.disabled = false;
			els.aiInput.focus();
		}
	}

	function syncPanelKeyLine() {
		if (apiKey) {
			els.aiKeyState.textContent = "Key saved on this device" +
				(model ? " · " + model.replace(/^models\//, "") : "") + ".";
		}
	}

	fab.addEventListener("click", () => {
		panel.classList.toggle("hidden");
		if (!panel.classList.contains("hidden")) {
			syncPanel();
			(apiKey ? els.aiInput : els.aiKeyInput).focus();
		}
	});
	els.aiCloseBtn.addEventListener("click", () => panel.classList.add("hidden"));
	els.aiClearBtn.addEventListener("click", () => {
		history = [];
		pageContext = null;
		saveHistory();
		if (apiKey) renderHistory();
		syncPageChip();
	});

	els.aiKeySaveBtn.addEventListener("click", async () => {
		const key = els.aiKeyInput.value.trim();
		if (!key) {
			els.aiSetupMsg.textContent = "Paste your key first.";
			return;
		}
		els.aiKeySaveBtn.disabled = true;
		els.aiSetupMsg.textContent = "Checking the key…";
		apiKey = key;
		model = "";
		try {
			await discoverModel();
			storeSet(KEY_STORE, apiKey);
			els.aiKeyInput.value = "";
			els.aiSetupMsg.textContent = "";
			syncPanel();
			els.aiInput.focus();
		} catch (err) {
			apiKey = "";
			els.aiSetupMsg.textContent = friendlyError(err);
		} finally {
			els.aiKeySaveBtn.disabled = false;
		}
	});
	els.aiKeyInput.addEventListener("keydown", (e) => {
		if (e.key === "Enter") els.aiKeySaveBtn.click();
	});
	els.aiKeyRemoveBtn.addEventListener("click", () => {
		apiKey = "";
		model = "";
		storeSet(KEY_STORE, null);
		storeSet(MODEL_STORE, null);
		syncPanel();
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
			if (kind === "games") {
				send("What game should I play? Suggest a few fun browser games " +
					"(like Geometry Dash, Repuls, Poki or CrazyGames picks) and why.");
			} else if (attachPage()) {
				send(kind === "page-summary"
					? "Summarize this page in a few short bullet points."
					: "Explain this page simply, like I'm new to the topic.");
			}
		});
	});

	// Escape closes the panel (but never while typing a key).
	document.addEventListener("keydown", (e) => {
		if (e.key === "Escape" && !panel.classList.contains("hidden")) {
			panel.classList.add("hidden");
		}
	});
})();
