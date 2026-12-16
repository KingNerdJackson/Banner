/* BannerTheme — theme + appearance, applied before first paint.
 * Loaded synchronously in <head> on every page (like cloak.js).
 *   banner.theme      : "lavender" | "forest" | "indigo" | "crimson"
 *   banner.appearance : "dark" | "light" | "system" (default dark, like Bull-33)
 * Sets data-theme / data-appearance on <html>; styles.css does the rest.
 */
(function () {
	"use strict";
	var THEMES = ["lavender", "forest", "indigo", "crimson"];
	var MODES = ["dark", "light", "system"];

	function read(key, allowed, fallback) {
		try {
			var v = localStorage.getItem(key);
			return allowed.indexOf(v) >= 0 ? v : fallback;
		} catch (e) {
			return fallback;
		}
	}
	function write(key, value) {
		try {
			localStorage.setItem(key, value);
		} catch (e) {
			/* storage blocked — choice just won't persist */
		}
	}

	function resolvedAppearance(mode) {
		if (mode === "dark" || mode === "light") return mode;
		try {
			return window.matchMedia("(prefers-color-scheme: dark)").matches
				? "dark"
				: "light";
		} catch (e) {
			return "light";
		}
	}

	function apply() {
		var theme = read("banner.theme", THEMES, "lavender");
		var mode = read("banner.appearance", MODES, "dark");
		var root = document.documentElement;
		root.setAttribute("data-theme", theme);
		root.setAttribute("data-appearance", resolvedAppearance(mode));
		root.setAttribute("data-appearance-mode", mode);
	}

	apply();

	try {
		window
			.matchMedia("(prefers-color-scheme: dark)")
			.addEventListener("change", apply);
	} catch (e) {
		/* older browser — system mode just won't live-update */
	}

	window.BannerTheme = {
		themes: THEMES,
		modes: MODES,
		getTheme: function () {
			return read("banner.theme", THEMES, "lavender");
		},
		getMode: function () {
			return read("banner.appearance", MODES, "dark");
		},
		setTheme: function (theme) {
			if (THEMES.indexOf(theme) < 0) theme = "lavender";
			write("banner.theme", theme);
			apply();
		},
		setMode: function (mode) {
			if (MODES.indexOf(mode) < 0) mode = "dark";
			write("banner.appearance", mode);
			apply();
		},
		apply: apply,
	};
})();
