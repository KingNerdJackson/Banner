"use strict";
/*
 * Games page logic for games.html.
 *
 * Every game opens through the Banner proxy via the index.html?go=<url>
 * deep link — the same mechanism the home page's "New tab" button uses.
 * The game opens in whatever mode (Proxy / Embed) the user picked on the
 * home page.
 *
 * Works / Blocked toggles: the school check can only happen on the user's
 * school device (nobody here can test the school filter), so each game
 * has a toggle the user taps at school. Choices persist in localStorage,
 * so the page becomes their personal verified list.
 */

// Every URL here was verified to resolve (2026-11-20).
var GAMES = [
	{ id: "youtube", name: "YouTube", emoji: "▶️", desc: "Videos, music & streams", cat: "Video", url: "https://www.youtube.com/" },
	{ id: "poki", name: "Poki", emoji: "🎮", desc: "1,500+ games — may error through some relays; try Switch relay", cat: "Portal", url: "https://poki.com/" },
	{ id: "crazygames", name: "CrazyGames", emoji: "🕹️", desc: "Site loads, games may stay blank — try direct game tiles", cat: "Portal", url: "https://www.crazygames.com/" },
	{ id: "coolmath", name: "Cool Math Games", emoji: "🧮", desc: "Puzzles, classics & more", cat: "Portal", url: "https://www.coolmathgames.com/" },
	{ id: "hooda", name: "Hooda Math", emoji: "➗", desc: "1,000+ math & logic games", cat: "Portal", url: "https://www.hoodamath.com/" },
	{ id: "armor", name: "Armor Games", emoji: "🛡️", desc: "Strategy, RPG & tower defense", cat: "Portal", url: "https://armorgames.com/" },
	{ id: "classroom6x", name: "Classroom 6x", emoji: "🏫", desc: "School-friendly game hub", cat: "Portal", url: "https://sites.google.com/view/classroom6x" },
	{ id: "scratch", name: "Scratch", emoji: "🐱", desc: "Play & make games (MIT)", cat: "Create", url: "https://scratch.mit.edu/" },
	{ id: "doodles", name: "Google Doodles", emoji: "🎨", desc: "Playable Google Doodles", cat: "Classic", url: "https://www.google.com/doodles" },
	{ id: "repuls", name: "Repuls", emoji: "🤖", desc: "Sci-fi FPS battlefield", cat: "Multiplayer", url: "https://repuls.io/" },
	{ id: "shellshock", name: "Shell Shockers", emoji: "🍳", desc: "Egg FPS battles", cat: "Multiplayer", url: "https://shellshock.io/" },
	{ id: "krunker", name: "Krunker", emoji: "🎯", desc: "Fast multiplayer FPS", cat: "Multiplayer", url: "https://krunker.io/" },
	{ id: "smashkarts", name: "Smash Karts", emoji: "🏎️", desc: "Kart racing + battles", cat: "Multiplayer", url: "https://smashkarts.io/" },
	{ id: "1v1lol", name: "1v1.LOL", emoji: "🔫", desc: "Build & battle 1v1", cat: "Multiplayer", url: "https://1v1lol.org/" },
	{ id: "paperio", name: "Paper.io 2", emoji: "🗺️", desc: "Conquer territory", cat: "Multiplayer", url: "https://paper-io.com/" },
	{ id: "slither", name: "Slither.io", emoji: "🐍", desc: "Grow the longest snake", cat: "Multiplayer", url: "https://slither.io/" },
	{ id: "geodash", name: "Geometry Dash", emoji: "🔷", desc: "Lite in your browser — 15 levels", cat: "Action", url: "https://geometrydash.gg/" },
	{ id: "geodash-cg", name: "Geometry Dash on CrazyGames", emoji: "🟦", desc: "The classic Scratch version", cat: "Action", url: "https://www.crazygames.com/game/geometry-dash-online" },
	{ id: "run3", name: "Run 3", emoji: "🚀", desc: "Space tunnel runner", cat: "Action", url: "https://www.coolmathgames.com/0-run-3" },
	{ id: "basket", name: "Basket Random", emoji: "🏀", desc: "Wobbly 2-player basketball", cat: "Action", url: "https://basketrandom.com/" },
	{ id: "minecraft", name: "Minecraft Classic", emoji: "⛏️", desc: "Free old-school Minecraft", cat: "Action", url: "https://classic.minecraft.net/" },
	{ id: "2048", name: "2048", emoji: "🔢", desc: "Slide & merge number tiles", cat: "Puzzle", url: "https://2048game.com/" },
	{ id: "chess", name: "Chess.com", emoji: "♟️", desc: "Play chess vs bots or friends", cat: "Puzzle", url: "https://www.chess.com/" },
	{ id: "infinite", name: "Infinite Craft", emoji: "♾️", desc: "Combine everything", cat: "Puzzle", url: "https://neal.fun/infinite-craft/" },
	{ id: "mathplay", name: "Math Playground", emoji: "🧩", desc: "Math puzzles & logic", cat: "Puzzle", url: "https://www.mathplayground.com/" },
];

var STATUS_KEY = "banner.games.status";
var statuses = {}; // game id -> "works" | "blocked"
var currentFilter = "all";

function loadStatuses() {
	try {
		statuses = JSON.parse(localStorage.getItem(STATUS_KEY) || "{}") || {};
	} catch (e) {
		statuses = {};
	}
}

function saveStatuses() {
	try {
		localStorage.setItem(STATUS_KEY, JSON.stringify(statuses));
	} catch (e) {
		/* storage blocked — toggles just won't persist */
	}
}

function statusOf(id) {
	return statuses[id] === "works" || statuses[id] === "blocked"
		? statuses[id]
		: "";
}

function hostOf(url) {
	try {
		return new URL(url).hostname.replace(/^www\./, "");
	} catch (e) {
		return url;
	}
}

function playHref(url) {
	return "index.html?go=" + encodeURIComponent(url);
}

function escapeHtml(s) {
	return String(s)
		.replace(/&/g, "&amp;")
		.replace(/</g, "&lt;")
		.replace(/>/g, "&gt;")
		.replace(/"/g, "&quot;");
}

function render() {
	var list = document.getElementById("gamesList");
	var shown = GAMES.filter(function (g) {
		if (currentFilter === "all") return true;
		if (currentFilter === "untested") return !statusOf(g.id);
		return statusOf(g.id) === currentFilter;
	});
	if (!shown.length) {
		list.innerHTML =
			'<p class="games-empty">Nothing here yet — tap Works or Blocked on a game to sort it into a list.</p>';
	} else {
		list.innerHTML = shown
			.map(function (g) {
				var st = statusOf(g.id);
				var badge =
					st === "works"
						? '<span class="game-badge works"><svg class="btn-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m4.5 12.5 5 5 10-11"/></svg> Works at school</span>'
						: st === "blocked"
							? '<span class="game-badge blocked"><svg class="btn-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="m6 6 12 12"/></svg> Blocked at school</span>'
							: "";
				return (
					'<article class="game-row" data-status="' +
					st +
					'">' +
					'<div class="game-row-main">' +
					'<span class="game-emoji">' +
					window.BannerIcons.forName(g.name) +
					"</span>" +
					"<div>" +
					'<div class="game-name">' +
					escapeHtml(g.name) +
					' <span class="game-cat">' +
					escapeHtml(g.cat) +
					"</span></div>" +
					'<div class="game-desc">' +
					escapeHtml(g.desc) +
					"</div>" +
					'<div class="game-host">' +
					escapeHtml(hostOf(g.url)) +
					"</div>" +
					badge +
					"</div>" +
					"</div>" +
					'<div class="game-row-actions">' +
					'<a class="play-btn" href="' +
					playHref(g.url) +
					'">▶ Play</a>' +
					'<div class="verdict">' +
					'<button type="button" class="verdict-btn works' +
					(st === "works" ? " active" : "") +
					'" data-id="' +
					g.id +
					'" data-verdict="works"><svg class="btn-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m4.5 12.5 5 5 10-11"/></svg> Works</button>' +
					'<button type="button" class="verdict-btn blocked' +
					(st === "blocked" ? " active" : "") +
					'" data-id="' +
					g.id +
					'" data-verdict="blocked"><svg class="btn-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="m6 6 12 12"/></svg> Blocked</button>' +
					"</div>" +
					"</div>" +
					"</article>"
				);
			})
			.join("");
	}
	for (var i = 0; i < list.querySelectorAll(".verdict-btn").length; i++) {
		list.querySelectorAll(".verdict-btn")[i].addEventListener(
			"click",
			function () {
				var id = this.dataset.id;
				var verdict = this.dataset.verdict;
				// Tapping the active verdict again clears it.
				if (statuses[id] === verdict) delete statuses[id];
				else statuses[id] = verdict;
				saveStatuses();
				render();
				updateSummary();
			},
		);
	}
}

function updateSummary() {
	var works = 0;
	var blocked = 0;
	for (var i = 0; i < GAMES.length; i++) {
		if (statuses[GAMES[i].id] === "works") works++;
		else if (statuses[GAMES[i].id] === "blocked") blocked++;
	}
	var untested = GAMES.length - works - blocked;
	document.getElementById("gamesSummary").textContent =
		"Works: " +
		works +
		" · Blocked: " +
		blocked +
		" · Untested: " +
		untested +
		" — your taps are saved on this device.";
}

document.addEventListener("DOMContentLoaded", function () {
	loadStatuses();
	render();
	updateSummary();

	var chips = document.querySelectorAll(".filter-chip");
	for (var i = 0; i < chips.length; i++) {
		chips[i].addEventListener("click", function () {
			currentFilter = this.dataset.filter;
			for (var j = 0; j < chips.length; j++) {
				chips[j].classList.toggle(
					"active",
					chips[j] === this,
				);
			}
			render();
		});
	}

	// Panic button (same as the ` key): jump to the real school site.
	var panicBtn = document.getElementById("panicBtn");
	if (panicBtn && window.BannerCloak) {
		panicBtn.textContent = window.BannerCloak.destinationShort();
		panicBtn.addEventListener("click", function () {
			window.BannerCloak.panic();
		});
	}
});
