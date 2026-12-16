"use strict";
/*
 * Game Creator — a real AI (Google Gemini) builds games from a description.
 *
 * The user's own free Gemini API key is stored in this browser only
 * (banner.geminiKey) and sent only to Google. Generated games run in a
 * sandboxed iframe (allow-scripts, no same-origin), so game code can
 * never read the key or Banner data. Saved games live in
 * banner.createdGames on this device.
 */
(function () {
	const $ = (id) => document.getElementById(id);
	const KEY_STORE = "banner.geminiKey";
	const GAMES_STORE = "banner.createdGames";
	const MODELS = ["gemini-4-hydrogen", "gemini-3.8-flash"];
	const MAX_GAMES = 20;

	const IDEAS = [
		"Neon space shooter with a boss every 5 levels",
		"Geometry Dash-style cube runner with spikes and portals",
		"Snake that gets faster and spawns golden apples",
		"Tower defense with 3 towers and waves of robots",
		"Flappy bird in space with gravity flips",
		"2-player pong with power-ups (W/S vs arrows)",
		"Clicker game: build a cookie empire",
		"Maze escape with a timer and keys to collect",
	];

	let current = null; // { title, prompt, html }

	function getKey() {
		try { return localStorage.getItem(KEY_STORE) || ""; } catch { return ""; }
	}
	function loadGames() {
		try { return JSON.parse(localStorage.getItem(GAMES_STORE) || "[]"); }
		catch { return []; }
	}
	function storeGames(games) {
		try {
			localStorage.setItem(GAMES_STORE, JSON.stringify(games));
			return true;
		} catch {
			return false;
		}
	}

	/* ---------------- AI call ---------------- */
	async function callGemini(promptText) {
		const key = getKey();
		if (!key) throw new Error("Add your Gemini key first (top of this page).");
		let lastErr = null;
		for (const model of MODELS) {
			try {
				const res = await fetch(
					"https://generativelanguage.googleapis.com/v1beta/models/" +
						model + ":generateContent?key=" + encodeURIComponent(key),
					{
						method: "POST",
						headers: { "Content-Type": "application/json" },
						body: JSON.stringify({
							contents: [{ parts: [{ text: promptText }] }],
							generationConfig: {
								temperature: 0.8,
								maxOutputTokens: 16384,
							},
						}),
					},
				);
				const data = await res.json().catch(() => ({}));
				if (!res.ok) {
					const msg = (data.error && data.error.message) || ("HTTP " + res.status);
					throw new Error(msg);
				}
				const parts =
					(data.candidates && data.candidates[0] &&
						data.candidates[0].content &&
						data.candidates[0].content.parts) || [];
				const text = parts.map((p) => p.text || "").join("");
				if (!text) throw new Error("The AI sent back an empty reply. Try again.");
				return text;
			} catch (err) {
				lastErr = err;
			}
		}
		throw lastErr || new Error("Could not reach the AI.");
	}

	function buildPrompt(description, existingHtml, tweak) {
		const rules = [
			"You are an expert game developer. Reply with ONE complete, playable game as a single HTML file.",
			"Rules:",
			"- Output ONLY the HTML code. No explanations, no markdown fences.",
			"- Everything inline: <style> and <script> in the same file. No external files, fonts, images or libraries — draw with canvas/CSS.",
			"- Family-friendly (PG). No ads, no links, no network calls.",
			"- Works with keyboard AND mouse/touch. Show controls on screen.",
			"- Include a title, score or progress, game over and restart.",
			"- Fill the window, handle resize, keep it smooth with requestAnimationFrame.",
			"- Make it polished: nice colours, clear feedback, sound effects with WebAudio are welcome (start audio only after first input).",
			"- The game must start immediately when the file opens (a start button is fine).",
		].join("\n");
		if (existingHtml && tweak) {
			return (
				rules +
				"\n\nHere is the current game code:\n" + existingHtml +
				"\n\nApply this change and reply with the full updated HTML file only: " + tweak
			);
		}
		return rules + "\n\nBuild this game: " + description;
	}

	function extractHtml(text) {
		let t = String(text || "").trim();
		t = t.replace(/^```(?:html)?\s*/i, "").replace(/\s*```$/, "");
		const start = t.search(/<!doctype html|<html[\s>]/i);
		if (start > 0) t = t.slice(start);
		const end = t.toLowerCase().lastIndexOf("</html>");
		if (end !== -1) t = t.slice(0, end + 7);
		if (!/<html[\s>]/i.test(t) || !/<script/i.test(t)) {
			throw new Error("The AI reply wasn't a complete game. Build again.");
		}
		return t;
	}

	function titleFrom(html, fallback) {
		const m = html.match(/<title>([^<]{1,60})<\/title>/i);
		return (m && m[1].trim()) || fallback || "My game";
	}

	/* ---------------- UI ---------------- */
	function refreshKeyUI() {
		const has = !!getKey();
		$("keySetup").classList.toggle("hidden", has);
		$("keyReady").classList.toggle("hidden", !has);
		$("keyStatus").textContent = has
			? "Your Gemini key is saved in this browser. Builds go straight from you to Google."
			: "One-time setup: paste your free Gemini key so the AI can build for you.";
	}

	function setStatus(msg, isError) {
		const el = $("buildStatus");
		el.textContent = msg || "";
		el.style.color = isError ? "var(--danger, #c62828)" : "";
	}

	function showGame(game) {
		current = game;
		$("playCard").classList.remove("hidden");
		$("playTitle").textContent = game.title;
		$("playFrame").srcdoc = game.html;
		$("playCard").scrollIntoView({ behavior: "smooth", block: "start" });
	}

	async function build(description, existingHtml, tweak) {
		const btn = $("buildBtn");
		btn.disabled = true;
		setStatus("The AI is building your game… this can take 20–60 seconds.");
		try {
			const text = await callGemini(buildPrompt(description, existingHtml, tweak));
			const html = extractHtml(text);
			const game = {
				title: titleFrom(html, description.slice(0, 40)),
				prompt: description,
				html,
				ts: Date.now(),
			};
			showGame(game);
			setStatus("Done — play it below. Tap Save game to keep it.");
		} catch (err) {
			setStatus("Couldn't build: " + err.message, true);
		} finally {
			btn.disabled = false;
		}
	}

	function renderMyGames() {
		const games = loadGames();
		const wrap = $("myGames");
		wrap.innerHTML = "";
		$("myGamesEmpty").classList.toggle("hidden", games.length > 0);
		games.forEach((g, i) => {
			const card = document.createElement("div");
			card.className = "creator-game-card";
			const name = document.createElement("strong");
			name.textContent = g.title;
			const desc = document.createElement("span");
			desc.className = "creator-note";
			desc.textContent = g.prompt;
			const row = document.createElement("div");
			row.className = "creator-row";
			const play = document.createElement("button");
			play.className = "tool-btn";
			play.textContent = "Play";
			play.addEventListener("click", () => showGame(g));
			const dl = document.createElement("button");
			dl.className = "tool-btn";
			dl.textContent = "Download";
			dl.addEventListener("click", () => download(g));
			const del = document.createElement("button");
			del.className = "tool-btn";
			del.textContent = "Delete";
			del.addEventListener("click", () => {
				const all = loadGames();
				all.splice(i, 1);
				storeGames(all);
				renderMyGames();
			});
			row.append(play, dl, del);
			card.append(name, desc, row);
			wrap.append(card);
		});
	}

	function download(game) {
		const blob = new Blob([game.html], { type: "text/html" });
		const a = document.createElement("a");
		a.href = URL.createObjectURL(blob);
		a.download = game.title.replace(/[^\w\- ]+/g, "").trim().replace(/\s+/g, "-").toLowerCase() + ".html";
		a.click();
		setTimeout(() => URL.revokeObjectURL(a.href), 4000);
	}

	function init() {
		refreshKeyUI();
		renderMyGames();

		const chips = $("ideaChips");
		IDEAS.forEach((idea) => {
			const b = document.createElement("button");
			b.type = "button";
			b.className = "creator-chip";
			b.textContent = idea;
			b.addEventListener("click", () => { $("promptInput").value = idea; });
			chips.append(b);
		});

		$("keySaveBtn").addEventListener("click", () => {
			const v = $("keyInput").value.trim();
			if (v.length < 20) {
				$("keyStatus").textContent = "That key looks too short — copy the whole key from AI Studio.";
				return;
			}
			try { localStorage.setItem(KEY_STORE, v); } catch {}
			$("keyInput").value = "";
			refreshKeyUI();
		});
		$("keyRemoveBtn").addEventListener("click", () => {
			try { localStorage.removeItem(KEY_STORE); } catch {}
			refreshKeyUI();
		});
		$("keyTestBtn").addEventListener("click", async () => {
			const out = $("keyTestResult");
			out.textContent = "Testing…";
			try {
				await callGemini("Reply with exactly: OK");
				out.textContent = "Key works.";
			} catch (err) {
				out.textContent = "Key problem: " + err.message;
			}
		});

		$("buildBtn").addEventListener("click", () => {
			const desc = $("promptInput").value.trim();
			if (!desc) {
				setStatus("Describe your game first — or tap an idea chip.", true);
				return;
			}
			build(desc, null, null);
		});
		$("tweakBtn").addEventListener("click", () => {
			const tweak = $("tweakInput").value.trim();
			if (!current || !tweak) return;
			build(current.prompt, current.html, tweak);
		});
		$("saveBtn").addEventListener("click", () => {
			if (!current) return;
			const games = loadGames();
			games.unshift(current);
			while (games.length > MAX_GAMES) games.pop();
			if (storeGames(games)) {
				renderMyGames();
				setStatus("Saved to My games on this device.");
			} else {
				setStatus("Couldn't save — browser storage is full. Download it instead.", true);
			}
		});
		$("downloadBtn").addEventListener("click", () => current && download(current));
		$("fullscreenBtn").addEventListener("click", () => {
			const f = $("playFrame");
			if (f.requestFullscreen) f.requestFullscreen();
		});
	}

	// Exposed for logic tests.
	window.BannerCreator = { extractHtml, buildPrompt, titleFrom };

	if (document.readyState === "loading") {
		document.addEventListener("DOMContentLoaded", init);
	} else {
		init();
	}
})();
