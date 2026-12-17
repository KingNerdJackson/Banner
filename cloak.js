/* BannerCloak — tab cloaking + panic jump. Shared by index.html and
 * games.html. Loaded synchronously in <head> so the saved cloak applies
 * before first paint.
 *
 * A "cloak" is a school-looking disguise for the browser tab: a title and
 * a favicon. The panic key (`) or a panic button navigates the tab to the
 * REAL site of the chosen cloak (same tab, replacing the page) — Google
 * Classroom by default. Pressing the browser Back button returns to the
 * Banner.
 *
 * Favicons are inline SVG data URIs (letter icons in each site's brand
 * color) so they always work with no external fetch.
 *
 * Before a panic jump, cloak.js calls window.BannerBeforePanic if the
 * page defined it (index.html uses it to save the session first).
 */
(function () {
	"use strict";

	var CLASSROOM_URL = "https://classroom.google.com";
	var STORE_KEY = "banner.cloak";
	var CUSTOM_KEY = "banner.cloakCustom"; // {title, favicon}
	var PANIC_KEY_STORE = "banner.panicKey"; // default "`"
	var PANIC_URL_STORE = "banner.panicUrl"; // overrides preset destination

	// The page's own title, captured before any cloak is applied, so
	// switching back to "No cloak" restores it. (This script runs after
	// the <title> element, so document.title is already set.)
	var originalTitle = document.title || "";

	function svgIcon(bg, letter, size) {
		var svg =
			"<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'>" +
			"<rect width='64' height='64' rx='14' fill='" +
			bg +
			"'/>" +
			"<text x='32' y='44' font-family='Arial, sans-serif' font-size='" +
			(size || 34) +
			"' font-weight='bold' fill='white' text-anchor='middle'>" +
			letter +
			"</text></svg>";
		return "data:image/svg+xml," + encodeURIComponent(svg);
	}

	var BLANK_FAVICON =
		"data:image/svg+xml," +
		encodeURIComponent(
			"<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'></svg>",
		);

	// id -> { name, short, title, favicon, url }
	// url is null when the preset has no real site — panic falls back to
	// Google Classroom for those.
	var CLOAKS = {
		none: {
			name: "No cloak",
			short: "Classroom",
			title: null,
			favicon: null,
			url: null,
		},
		classroom: {
			name: "Google Classroom",
			short: "Classroom",
			title: "Classes",
			favicon: svgIcon("#0F9D58", "C"),
			url: "https://classroom.google.com",
		},
		canvas: {
			name: "Canvas",
			short: "Canvas",
			title: "Dashboard",
			favicon: svgIcon("#E72429", "C"),
			url: "https://canvas.instructure.com",
		},
		ixl: {
			name: "IXL",
			short: "IXL",
			title: "IXL | Math, Language Arts, Science, Social Studies, and Spanish",
			favicon: svgIcon("#1F4E79", "IXL", 22),
			url: "https://www.ixl.com",
		},
		khan: {
			name: "Khan Academy",
			short: "Khan",
			title: "Khan Academy",
			favicon: svgIcon("#1865F2", "K"),
			url: "https://www.khanacademy.org",
		},
		spc: {
			name: "Student Practice Center",
			short: "Practice",
			title: "Student Practice Center | Math, Language Arts, Science, Social Studies, and Spanish",
			favicon: svgIcon("#1F4E79", "S"),
			url: null,
		},
		newtab: {
			name: "New Tab",
			short: "Classroom",
			title: "New Tab",
			favicon: BLANK_FAVICON,
			url: null,
		},
		drive: {
			name: "Google Drive",
			short: "Drive",
			title: "My Drive - Google Drive",
			favicon: svgIcon("#0F9D58", "D"),
			url: "https://drive.google.com",
		},
		aeries: {
			name: "Aeries",
			short: "Aeries",
			title: "Aeries Student Portal",
			favicon: svgIcon("#005EB8", "A"),
			url: "https://www.aeries.com",
		},
		docs: {
			name: "Google Docs",
			short: "Docs",
			title: "Google Docs",
			favicon: svgIcon("#4285F4", "D"),
			url: "https://docs.google.com",
		},
		gmail: {
			name: "Gmail",
			short: "Gmail",
			title: "Inbox - Gmail",
			favicon: svgIcon("#EA4335", "M"),
			url: "https://mail.google.com",
		},
		schoology: {
			name: "Schoology",
			short: "Schoology",
			title: "Home | Schoology",
			favicon: svgIcon("#0677B8", "S"),
			url: "https://www.schoology.com",
		},
		powerschool: {
			name: "PowerSchool",
			short: "PowerSchool",
			title: "PowerSchool Student Portal",
			favicon: svgIcon("#00427A", "P"),
			url: "https://www.powerschool.com",
		},
		clever: {
			name: "Clever",
			short: "Clever",
			title: "Clever | Portal",
			favicon: svgIcon("#1464FF", "C"),
			url: "https://clever.com",
		},
		custom: {
			name: "Custom",
			short: "Classroom",
			title: null, // from banner.cloakCustom
			favicon: null,
			url: null,
		},
	};

	function customCloak() {
		try {
			var v = JSON.parse(localStorage.getItem(CUSTOM_KEY) || "null");
			if (v && typeof v === "object") return v;
		} catch (e) {
			/* fall through */
		}
		return { title: "", favicon: "" };
	}

	function presetFor(id) {
		var preset = CLOAKS[id] || CLOAKS.none;
		if (id === "custom") {
			var c = customCloak();
			return {
				name: preset.name,
				short: preset.short,
				title: c.title || null,
				favicon: c.favicon || null,
				url: null,
			};
		}
		return preset;
	}

	var faviconEl = null;

	function get() {
		try {
			var v = localStorage.getItem(STORE_KEY);
			return v && CLOAKS[v] ? v : "none";
		} catch (e) {
			return "none";
		}
	}

	function apply(id) {
		var preset = presetFor(id);
		if (preset.title) {
			document.title = preset.title;
		} else if (originalTitle) {
			document.title = originalTitle;
		}
		if (preset.favicon) {
			if (!faviconEl) {
				faviconEl = document.querySelector("link[rel='icon']");
				if (!faviconEl) {
					faviconEl = document.createElement("link");
					faviconEl.rel = "icon";
					document.head.appendChild(faviconEl);
				}
			}
			faviconEl.href = preset.favicon;
		} else if (faviconEl) {
			faviconEl.remove();
			faviconEl = null;
		}
	}

	function set(id) {
		if (!CLOAKS[id]) id = "none";
		try {
			localStorage.setItem(STORE_KEY, id);
		} catch (e) {
			/* storage blocked — cloak just won't persist */
		}
		apply(id);
	}

	// Where the panic jump goes: the chosen cloak's real site, or Google
	// Classroom when the cloak has no real site (or no cloak is chosen).
	function panicUrl() {
		try {
			var v = localStorage.getItem(PANIC_URL_STORE);
			if (v && /^https?:\/\//i.test(v)) return v;
		} catch (e) {
			/* fall through */
		}
		return "";
	}

	function destination() {
		var custom = panicUrl();
		if (custom) return custom;
		var preset = CLOAKS[get()] || CLOAKS.none;
		return preset.url || CLASSROOM_URL;
	}

	function panicKey() {
		try {
			var v = localStorage.getItem(PANIC_KEY_STORE);
			if (v) return v;
		} catch (e) {
			/* fall through */
		}
		return "`";
	}

	// Short label for the panic button: the name of the site it jumps to.
	function destinationShort() {
		if (panicUrl()) return "Leave";
		var preset = CLOAKS[get()] || CLOAKS.none;
		if (preset.url) return preset.short;
		return "Classroom";
	}

	function panic() {
		try {
			if (typeof window.BannerBeforePanic === "function") {
				window.BannerBeforePanic();
			}
		} catch (e) {
			/* never let the save block the jump */
		}
		window.location.href = destination();
	}

	// Panic key: backtick. Ignored while typing in a field, and ignored
	// with Ctrl/Cmd/Alt held. Note: when the keyboard focus is inside the
	// proxy/embed iframe (e.g. while playing a game), the keypress goes to
	// the framed page, not to this document — use the panic button in the
	// toolbar instead, which always works.
	document.addEventListener("keydown", function (e) {
		if (e.key !== panicKey()) return;
		if (e.metaKey || e.ctrlKey || e.altKey) return;
		var t = e.target;
		if (
			t &&
			(t.tagName === "INPUT" ||
				t.tagName === "TEXTAREA" ||
				t.tagName === "SELECT" ||
				t.isContentEditable)
		) {
			return;
		}
		e.preventDefault();
		panic();
	});

	// Apply the saved cloak immediately, before first paint.
	apply(get());

	window.BannerCloak = {
		presets: CLOAKS,
		get: get,
		set: set,
		apply: apply,
		panic: panic,
		destination: destination,
		destinationShort: destinationShort,
		customCloak: customCloak,
		setCustomCloak: function (title, favicon) {
			try {
				localStorage.setItem(
					CUSTOM_KEY,
					JSON.stringify({ title: title || "", favicon: favicon || "" }),
				);
			} catch (e) {
				/* storage blocked */
			}
			if (get() === "custom") apply("custom");
		},
		panicKey: panicKey,
		setPanicKey: function (key) {
			try {
				if (key) localStorage.setItem(PANIC_KEY_STORE, key);
				else localStorage.removeItem(PANIC_KEY_STORE);
			} catch (e) {
				/* storage blocked */
			}
		},
		panicUrl: panicUrl,
		setPanicUrl: function (url) {
			try {
				if (url) localStorage.setItem(PANIC_URL_STORE, url);
				else localStorage.removeItem(PANIC_URL_STORE);
			} catch (e) {
				/* storage blocked */
			}
		},
	};
})();
