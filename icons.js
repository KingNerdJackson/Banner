"use strict";
/*
 * BannerIcons — custom hand-drawn SVG icons for game tiles, quick links
 * and the games page. No plain emoji in buttons (standing rule).
 * Each game gets its own little drawing in the accent colour.
 */
(function () {
	function svg(paths) {
		return (
			'<svg class="game-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" ' +
			'stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
			paths + "</svg>"
		);
	}
	const I = {
		play: svg('<rect x="3" y="5" width="18" height="14" rx="4"/><path d="m10.5 9.5 5 2.5-5 2.5v-5Z" fill="currentColor" stroke="none"/>'),
		search: svg('<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>'),
		book: svg('<path d="M5 4a2 2 0 0 1 2-2h13v18H7a2 2 0 0 0-2 2V4Z"/><path d="M5 20a2 2 0 0 1 2-2h13"/>'),
		globe: svg('<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.6 3.8 5.7 3.8 9S14.5 18.4 12 21c-2.5-2.6-3.8-5.7-3.8-9S9.5 5.6 12 3Z"/>'),
		gamepad: svg('<path d="M6 12h4M8 10v4"/><circle cx="15" cy="13" r="1" fill="currentColor"/><circle cx="18" cy="10" r="1" fill="currentColor"/><path d="M17.3 5H6.7a4.7 4.7 0 0 0-4.6 5.6l.9 4.5A3 3 0 0 0 5.9 17.6c.8 0 1.6-.4 2.1-1L9.4 15h5.2l1.4 1.6c.5.6 1.3 1 2.1 1a3 3 0 0 0 2.9-2.5l.9-4.5A4.7 4.7 0 0 0 17.3 5Z"/>'),
		joystick: svg('<path d="M12 12V6"/><circle cx="12" cy="4.5" r="2.5"/><path d="M5 21v-3a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v3H5Z"/><circle cx="9" cy="18" r="0.7" fill="currentColor"/><circle cx="15" cy="18" r="0.7" fill="currentColor"/>'),
		diamond: svg('<path d="M12 3 21 12l-9 9-9-9 9-9Z"/><path d="M12 8.5 15.5 12 12 15.5 8.5 12 12 8.5Z"/>'),
		crosshair: svg('<circle cx="12" cy="12" r="7"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/><circle cx="12" cy="12" r="1.2" fill="currentColor"/>'),
		egg: svg('<path d="M12 3c3.5 0 6.5 5.2 6.5 10.2A6.5 6.5 0 0 1 5.5 13.2C5.5 8.2 8.5 3 12 3Z"/><circle cx="10" cy="12" r="0.8" fill="currentColor"/><circle cx="14.5" cy="15" r="0.8" fill="currentColor"/>'),
		target: svg('<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5.5"/><circle cx="12" cy="12" r="1.6" fill="currentColor"/>'),
		kart: svg('<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2.6"/><path d="M12 3v6.4M4 16.5l5.6-2.2M20 16.5l-5.6-2.2"/>'),
		calc: svg('<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8.5 7h7"/><circle cx="8.5" cy="12" r="0.6" fill="currentColor"/><circle cx="12" cy="12" r="0.6" fill="currentColor"/><circle cx="15.5" cy="12" r="0.6" fill="currentColor"/><circle cx="8.5" cy="16" r="0.6" fill="currentColor"/><circle cx="12" cy="16" r="0.6" fill="currentColor"/><circle cx="15.5" cy="16" r="0.6" fill="currentColor"/>'),
		divide: svg('<path d="M5 12h14"/><circle cx="12" cy="6.5" r="1.3" fill="currentColor"/><circle cx="12" cy="17.5" r="1.3" fill="currentColor"/>'),
		shield: svg('<path d="M12 22s8-3.6 8-10V5l-8-3-8 3v7c0 6.4 8 10 8 10Z"/>'),
		school: svg('<path d="M3 21h18M5 21V10l7-6 7 6v11"/><path d="M10 21v-5h4v5M12 7.5h.01"/>'),
		blocks: svg('<rect x="3.5" y="12" width="8" height="8" rx="1.5"/><rect x="12.5" y="12" width="8" height="8" rx="1.5"/><rect x="8" y="3.5" width="8" height="8" rx="1.5"/>'),
		palette: svg('<circle cx="12" cy="12" r="9"/><circle cx="8.5" cy="9.5" r="1" fill="currentColor"/><circle cx="12" cy="7" r="1" fill="currentColor"/><circle cx="15.5" cy="9.5" r="1" fill="currentColor"/><path d="M12 21a2.5 2.5 0 0 1 0-5h2a5 5 0 1 0-2 5Z"/>'),
		territory: svg('<path d="M4 20V8l6-3 4 3 6-2v12l-6 2-4-3-6 3Z"/><path d="M10 5v12M14 8v12"/>'),
		snake: svg('<path d="M4 18c5 0 5-6 10-6h4"/><circle cx="19.5" cy="12" r="1.8"/><path d="M4 18c-1 0-1.5-1-1.5-2"/>'),
		rocket: svg('<path d="M12 2.5c3 2.2 4.5 6 4.5 10L12 17l-4.5-4.5C7.5 8.5 9 4.7 12 2.5Z"/><circle cx="12" cy="9" r="1.8"/><path d="M7.5 13 4.5 17l3.5-.5M16.5 13l3 4-3.5-.5M10 19.5c.6 1.2 3.4 1.2 4 0"/>'),
		basketball: svg('<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3.2 3 14.8 0 18M12 3c-3 3.2-3 14.8 0 18"/>'),
		pickaxe: svg('<path d="M4 20 14.5 9.5"/><path d="M13 4c3.5.8 6.2 3.5 7 7l-2.5.5C16.8 8.6 15.4 7.2 12.5 6.5L13 4Z"/>'),
		grid2048: svg('<rect x="3.5" y="3.5" width="17" height="17" rx="3"/><path d="M9.2 3.5v17M14.8 3.5v17M3.5 9.2h17M3.5 14.8h17"/>'),
		chess: svg('<path d="M8 21h8M9.5 21c0-3 1-4.5 1-7H9l2.5-6.5c.4-1 1.6-1.6 2.7-1.3 1.5.4 2.3 1.9 1.9 3.3L15 12h-1.5c0 2.5 1 6 1 9"/><circle cx="13.2" cy="8.6" r="0.6" fill="currentColor"/>'),
		infinity: svg('<path d="M7 15.5c-2.5 0-4-1.6-4-3.5S4.5 8.5 7 8.5c4.5 0 5.5 7 10 7 2.5 0 4-1.6 4-3.5s-1.5-3.5-4-3.5c-4.5 0-5.5 7-10 7Z"/>'),
		puzzle: svg('<path d="M10 3a2 2 0 0 1 4 0v2h3a2 2 0 0 1 2 2v3h2a2 2 0 0 1 0 4h-2v3a2 2 0 0 1-2 2h-3v-2a2 2 0 0 0-4 0v2H7a2 2 0 0 1-2-2v-3H3a2 2 0 0 1 0-4h2V7a2 2 0 0 1 2-2h3V3Z" transform="translate(-1 0)"/>'),
	};

	const BY_NAME = {
		"YouTube": I.play, "Google": I.search, "Wikipedia": I.book, "DuckDuckGo": I.globe,
		"Poki": I.gamepad, "CrazyGames": I.joystick, "Geometry Dash": I.diamond,
		"Geometry Dash on CrazyGames": I.diamond, "Repuls": I.crosshair,
		"Shell Shockers": I.egg, "Krunker": I.target, "Smash Karts": I.kart,
		"Cool Math Games": I.calc, "Hooda Math": I.divide, "Armor Games": I.shield,
		"Classroom 6x": I.school, "Scratch": I.blocks, "Google Doodles": I.palette,
		"1v1.LOL": I.crosshair, "Paper.io 2": I.territory, "Slither.io": I.snake,
		"Run 3": I.rocket, "Basket Random": I.basketball, "Minecraft Classic": I.pickaxe,
		"2048": I.grid2048, "Chess.com": I.chess, "Infinite Craft": I.infinity,
		"Math Playground": I.puzzle,
	};

	const UI = {
		home: svg('<path d="m4 11 8-7 8 7"/><path d="M6 9.5V20a1 1 0 0 0 1 1h3v-6h4v6h3a1 1 0 0 0 1-1V9.5"/>'),
		back: svg('<path d="M19 12H5"/><path d="m11 6-6 6 6 6"/>'),
		forward: svg('<path d="M5 12h14"/><path d="m13 6 6 6-6 6"/>'),
		reload: svg('<path d="M20 12a8 8 0 1 1-2.3-5.6"/><path d="M20 3v4h-4"/>'),
		swap: svg('<path d="M4 7h13"/><path d="m14 4 3 3-3 3"/><path d="M20 17H7"/><path d="m10 14-3 3 3 3"/>'),
		expand: svg('<path d="M9 4H4v5M15 4h5v5M9 20H4v-5M15 20h5v-5"/>'),
		external: svg('<path d="M14 4h6v6"/><path d="M20 4 11 13"/><path d="M20 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h5"/>'),
		plus: svg('<path d="M12 5v14M5 12h14"/>'),
		x: svg('<path d="M6 6l12 12M18 6L6 18"/>'),
		clock: svg('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>'),
	};
	window.BannerIcons = {
		forName(name) {
			return BY_NAME[name] || I.gamepad;
		},
		icon(name) {
			return UI[name] || I.gamepad;
		},
	};
})();
