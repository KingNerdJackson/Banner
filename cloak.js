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


	// Hand-drawn logo-style favicons (recognizable at tab size).
	function logoIcon(inner) {
		var svg = "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'>" + inner + "</svg>";
		return "data:image/svg+xml," + encodeURIComponent(svg);
	}
	var LOGOS = {
		classroom: logoIcon("<rect width='64' height='64' rx='12' fill='#0F9D58'/><rect x='10' y='12' width='44' height='32' rx='3' fill='#F9AB00'/><rect x='14' y='16' width='36' height='24' fill='#fff'/><circle cx='32' cy='26' r='5' fill='#0F9D58'/><path d='M22 40c2-6 6-8 10-8s8 2 10 8Z' fill='#0F9D58'/><path d='M20 44l-4 8M44 44l4 8' stroke='#F9AB00' stroke-width='4' stroke-linecap='round'/>"),
		canvas: logoIcon("<rect width='64' height='64' rx='12' fill='#fff'/><circle cx='15.7' cy='22.2' r='4.2' fill='#E72429'/><circle cx='22.7' cy='15.4' r='4.2' fill='#E72429'/><circle cx='32.2' cy='13.0' r='4.2' fill='#E72429'/><circle cx='41.6' cy='15.6' r='4.2' fill='#E72429'/><circle cx='48.5' cy='22.6' r='4.2' fill='#E72429'/><circle cx='51.0' cy='32.0' r='4.2' fill='#E72429'/><circle cx='48.5' cy='41.4' r='4.2' fill='#E72429'/><circle cx='41.6' cy='48.4' r='4.2' fill='#E72429'/><circle cx='32.2' cy='51.0' r='4.2' fill='#E72429'/><circle cx='22.7' cy='48.6' r='4.2' fill='#E72429'/>"),
		ixl: logoIcon("<rect width='64' height='64' rx='12' fill='#1F4E79'/><text x='32' y='38' font-family='Arial' font-size='24' font-weight='900' font-style='italic' fill='#fff' text-anchor='middle'>IXL</text><path d='M12 46q20 8 40 0' stroke='#8DC63F' stroke-width='4' fill='none' stroke-linecap='round'/>"),
		khan: logoIcon("<rect width='64' height='64' rx='12' fill='#1865F2'/><path d='M32 50V30' stroke='#fff' stroke-width='4' stroke-linecap='round'/><path d='M32 32C32 20 24 14 13 14c0 12 7 18 19 18Z' fill='#7ED3A5'/><path d='M32 28c0-10 7-15 17-15 0 10-6 15-17 15Z' fill='#fff'/>"),
		spc: logoIcon("<rect width='64' height='64' rx='12' fill='#1F4E79'/><path d='M32 16 58 27 32 38 6 27Z' fill='#F9AB00'/><path d='M18 33v10c0 5 28 5 28 0V33l-14 6Z' fill='#fff'/><path d='M54 29v13' stroke='#F9AB00' stroke-width='4' stroke-linecap='round'/>"),
		drive: logoIcon("<rect width='64' height='64' rx='12' fill='#fff'/><path d='M24 12h16l14 24H38Z' fill='#FFCF63'/><path d='M24 12 10 36l8 14 14-24Z' fill='#11A861'/><path d='M18 50h28l8-14H24Z' fill='#3777E3'/>"),
		docs: logoIcon("<rect width='64' height='64' rx='12' fill='#fff'/><path d='M18 6h20l10 10v42H18Z' fill='#4285F4'/><path d='M38 6v10h10Z' fill='#A8C7FA'/><path d='M24 28h18M24 36h18M24 44h12' stroke='#fff' stroke-width='4' stroke-linecap='round'/>"),
		gmail: logoIcon("<rect width='64' height='64' rx='12' fill='#fff'/><path d='M10 18l22 16L54 18v28H42V28L32 36 22 28v18H10Z' fill='#EA4335'/><path d='M10 18l12 10v18H10Z' fill='#4285F4'/><path d='M54 18 42 28v18h12Z' fill='#34A853'/><path d='M10 18h12l10 8 10-8h12L32 34Z' fill='#FBBC04'/>"),
		aeries: logoIcon("<rect width='64' height='64' rx='12' fill='#005EB8'/><path d='M32 10 54 52h-11L32 28 21 52H10Z' fill='#fff'/><path d='M8 44q24-10 48 0' stroke='#7ED3A5' stroke-width='5' fill='none' stroke-linecap='round'/>"),
		schoology: logoIcon("<rect width='64' height='64' rx='12' fill='#0677B8'/><path d='M44 20c-3-5-8-7-13-7-8 0-13 5-13 11 0 14 26 8 26 20 0 6-5 9-12 9-6 0-11-3-14-8' stroke='#fff' stroke-width='7' fill='none' stroke-linecap='round'/>"),
		powerschool: logoIcon("<rect width='64' height='64' rx='12' fill='#00427A'/><path d='M20 52V12h14a13 13 0 0 1 0 26H28' stroke='#fff' stroke-width='8' fill='none' stroke-linecap='round'/><circle cx='46' cy='44' r='6' fill='#F26522'/>"),
		clever: logoIcon("<rect width='64' height='64' rx='12' fill='#1464FF'/><path d='M46 20a16 16 0 1 0 0 24' stroke='#fff' stroke-width='9' fill='none' stroke-linecap='round'/><circle cx='47' cy='32' r='5' fill='#FFC93C'/>"),
	};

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
			favicon: LOGOS.classroom,
			url: "https://classroom.google.com",
		},
		canvas: {
			name: "Canvas",
			short: "Canvas",
			title: "Dashboard",
			favicon: LOGOS.canvas,
			url: "https://canvas.instructure.com",
		},
		ixl: {
			name: "IXL",
			short: "IXL",
			title: "IXL | Math, Language Arts, Science, Social Studies, and Spanish",
			favicon: LOGOS.ixl,
			url: "https://www.ixl.com",
		},
		khan: {
			name: "Khan Academy",
			short: "Khan",
			title: "Khan Academy",
			favicon: LOGOS.khan,
			url: "https://www.khanacademy.org",
		},
		spc: {
			name: "Student Practice Center",
			short: "Practice",
			title: "Student Practice Center | Math, Language Arts, Science, Social Studies, and Spanish",
			favicon: LOGOS.spc,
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
			favicon: LOGOS.drive,
			url: "https://drive.google.com",
		},
		aeries: {
			name: "Aeries",
			short: "Aeries",
			title: "Aeries Student Portal",
			favicon: LOGOS.aeries,
			url: "https://www.aeries.com",
		},
		docs: {
			name: "Google Docs",
			short: "Docs",
			title: "Google Docs",
			favicon: LOGOS.docs,
			url: "https://docs.google.com",
		},
		gmail: {
			name: "Gmail",
			short: "Gmail",
			title: "Inbox - Gmail",
			favicon: LOGOS.gmail,
			url: "https://mail.google.com",
		},
		schoology: {
			name: "Schoology",
			short: "Schoology",
			title: "Home | Schoology",
			favicon: LOGOS.schoology,
			url: "https://www.schoology.com",
		},
		powerschool: {
			name: "PowerSchool",
			short: "PowerSchool",
			title: "PowerSchool Student Portal",
			favicon: LOGOS.powerschool,
			url: "https://www.powerschool.com",
		},
		clever: {
			name: "Clever",
			short: "Clever",
			title: "Clever | Portal",
			favicon: LOGOS.clever,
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


	// Open the Banner inside an about:blank / blob: tab carrying the
	// chosen cloak title+icon — a teacher's tab list (e.g. Securly)
	// sees that title ("New Tab", "Classes", custom…) on a blank/blob
	// address, like tungtung-style proxies. Returns false if blocked.
	function openCloaked(mode) {
		mode = mode || autoCloakMode();
		if (mode !== "about" && mode !== "blob") return false;
		var preset = presetFor(get());
		var title = preset.title || "New Tab";
		var target = new URL("index.html", location.href).href;
		var html =
			"<!doctype html><title>" + title.replace(/</g, "&lt;") + "</title>" +
			(preset.favicon ? '<link rel="icon" href="' + preset.favicon + '">' : "") +
			"<style>html,body{margin:0;height:100%}iframe{border:0;width:100%;height:100%}</style>" +
			'<iframe src="' + target + '"></iframe>';
		if (mode === "about") {
			var win = window.open("about:blank", "_blank");
			if (!win) return false;
			win.document.write(html);
			win.document.close();
		} else {
			var url = URL.createObjectURL(new Blob([html], { type: "text/html" }));
			if (!window.open(url, "_blank")) return false;
		}
		return true;
	}
	function autoCloakMode() {
		try {
			var v = localStorage.getItem("banner.autoCloak");
			return v === "about" || v === "blob" ? v : "off";
		} catch (e) {
			return "off";
		}
	}

	// If auto cloak is on and this is the top-level Banner tab (not the
	// cloaked iframe), offer a one-tap launch pill; after opening, this
	// tab leaves for the cloak's real site so only the disguised tab
	// remains.
	document.addEventListener("DOMContentLoaded", function () {
		if (window.top !== window.self) return;
		if (autoCloakMode() === "off") return;
		if (/settings\.html/.test(location.pathname)) return;
		var preset = presetFor(get());
		var btn = document.createElement("button");
		btn.type = "button";
		btn.textContent = "Open cloaked tab (" + (preset.title || "New Tab") + ")";
		btn.setAttribute("style",
			"position:fixed;left:50%;bottom:18px;transform:translateX(-50%);z-index:9999;" +
			"padding:12px 22px;border-radius:999px;border:1px solid rgba(255,255,255,.25);" +
			"background:#4f46e5;color:#fff;font:700 15px system-ui;cursor:pointer;" +
			"box-shadow:0 14px 34px rgba(0,0,0,.35)");
		btn.addEventListener("click", function () {
			if (openCloaked()) {
				btn.textContent = "Cloaked tab opened";
				setTimeout(function () { window.location.href = destination(); }, 350);
			} else {
				btn.textContent = "Pop-up blocked — allow pop-ups, then tap again";
			}
		});
		document.body.appendChild(btn);
	});


	// Screen disguise: when the tab loses focus / is hidden (teacher
	// screen view, tab switch, clicking away), cover the Banner with a
	// fake Chrome New Tab page so a screen thumbnail shows "New Tab".
	// It lifts when you come back and click. banner.screenCloak: on/off.
	function screenCloakOn() {
		try {
			return localStorage.getItem("banner.screenCloak") !== "off";
		} catch (e) {
			return true;
		}
	}
	var disguiseEl = null;
	var DISGUISES = {
		newtab: { name: "New Tab", color: "#4285f4" },
		classroom: { name: "Google Classroom", color: "#188038", head: "Classes", rows: ["Period 1", "Period 2", "Period 3", "Homeroom"] },
		aeries: { name: "Aeries", color: "#0057a8", head: "Aeries Student Portal", rows: ["Grades", "Attendance", "Schedule", "Assignments"] },
		canvas: { name: "Canvas", color: "#e72429", head: "Dashboard", rows: ["English", "Math", "Science", "History"] },
		docs: { name: "Google Docs", color: "#4285f4", head: "Untitled document", rows: [""] },
		drive: { name: "Google Drive", color: "#f9ab00", head: "My Drive", rows: ["Classwork", "Essays", "Projects", "Photos"] },
		gmail: { name: "Gmail", color: "#ea4335", head: "Inbox", rows: ["Teacher", "School Office", "Classroom", "Library"] },
		ixl: { name: "IXL", color: "#00a651", head: "IXL Learning", rows: ["Math", "Language Arts", "Science", "Social Studies"] },
		khan: { name: "Khan Academy", color: "#14bf96", head: "Khan Academy", rows: ["Math", "Science", "Computing", "Arts"] },
		schoology: { name: "Schoology", color: "#0677ba", head: "Schoology", rows: ["Courses", "Groups", "Calendar", "Grades"] },
		powerschool: { name: "PowerSchool", color: "#00539b", head: "PowerSchool", rows: ["Grades and Attendance", "Grade History", "Attendance History", "Schedule"] },
		clever: { name: "Clever", color: "#1464ff", head: "Clever Portal", rows: ["Classroom", "Drive", "IXL", "Khan Academy"] },
	};
	function disguiseChoice() {
		try {
			var v = localStorage.getItem("banner.screenChoice");
			return v || "newtab";
		} catch (e) { return "newtab"; }
	}
	function showDisguise() {
		if (!screenCloakOn() || disguiseEl || !document.body) return;
		var choice = disguiseChoice();
		disguiseEl = document.createElement("div");
		disguiseEl.setAttribute("style",
			"position:fixed;inset:0;z-index:2147483647;background:#fff;color:#202124;overflow:hidden;" +
			"font-family:Roboto,Arial,sans-serif");
		if (choice === "screenshot") {
			var shot = "";
			try { shot = localStorage.getItem("banner.screenShot") || ""; } catch (e) {}
			disguiseEl.innerHTML = shot
				? '<img src="' + shot + '" style="width:100%;height:100%;object-fit:cover;display:block">'
				: '<div style="padding:40px;font-size:18px">No screenshot saved yet — add one in Settings.</div>';
		} else if (choice === "customlink") {
			var link = "";
			try { link = localStorage.getItem("banner.screenLink") || ""; } catch (e) {}
			disguiseEl.innerHTML = link
				? '<iframe src="' + link.replace(/"/g, "&quot;") + '" style="border:0;width:100%;height:100%"></iframe>'
				: '<div style="padding:40px;font-size:18px">No custom link saved yet — add one in Settings.</div>';
		} else if (choice === "newtab" || !DISGUISES[choice]) {
			disguiseEl.innerHTML =
				'<div style="display:flex;flex-direction:column;align-items:center;padding-top:16vh">' +
				'<div style="font-size:64px;letter-spacing:-2px">' +
				'<span style="color:#4285f4">G</span><span style="color:#ea4335">o</span>' +
				'<span style="color:#fbbc05">o</span><span style="color:#4285f4">g</span>' +
				'<span style="color:#34a853">l</span><span style="color:#ea4335">e</span></div>' +
				'<div style="margin-top:34px;width:min(560px,86vw);height:46px;border:1px solid #dfe1e5;border-radius:999px;display:flex;align-items:center;padding:0 20px;color:#80868b;font-size:16px;box-shadow:0 1px 6px rgba(32,33,36,.12)">Search Google or type a URL</div>' +
				'<div style="margin-top:38px;display:flex;gap:28px;text-align:center;font-size:13px">' +
				["YouTube", "Classroom", "Drive", "Docs", "Gmail"].map(function (n) {
					return '<div><div style="width:48px;height:48px;border-radius:50%;background:#f1f3f4;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:18px;color:#5f6368">' + n.charAt(0) + '</div><div style="margin-top:8px">' + n + "</div></div>";
				}).join("") + "</div></div>";
		} else {
			var d = DISGUISES[choice];
			disguiseEl.innerHTML =
				'<div style="height:56px;background:' + d.color + ';color:#fff;display:flex;align-items:center;gap:14px;padding:0 22px;font-size:20px;font-weight:500">' +
				'<span style="width:34px;height:34px;border-radius:8px;background:rgba(255,255,255,.22);display:flex;align-items:center;justify-content:center;font-weight:800">' + d.name.charAt(0) + "</span>" + d.head + "</div>" +
				'<div style="max-width:900px;margin:34px auto;padding:0 22px">' +
				d.rows.map(function (r) {
					return '<div style="border:1px solid #e0e0e0;border-radius:12px;padding:22px;margin-bottom:16px;font-size:17px;background:#fff;box-shadow:0 1px 3px rgba(0,0,0,.06)">' + (r || "&nbsp;") + "</div>";
				}).join("") + "</div>";
		}
		disguiseEl.addEventListener("click", hideDisguise);
		document.body.appendChild(disguiseEl);
	}
	function hideDisguise() {
		if (disguiseEl) { disguiseEl.remove(); disguiseEl = null; }
	}
	document.addEventListener("visibilitychange", function () {
		if (document.hidden) showDisguise();
	});
	window.addEventListener("blur", function () {
		// Clicking into the proxy iframe also blurs the window — ignore that.
		setTimeout(function () {
			var a = document.activeElement;
			if (a && a.tagName === "IFRAME") return;
			if (!document.hasFocus()) showDisguise();
		}, 60);
	});
	window.addEventListener("focus", function () {
		// Stay disguised until a click, so a screen grab on return still
		// shows New Tab; clicking anywhere lifts it.
	});
	document.addEventListener("mouseleave", function () { showDisguise(); });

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
		openCloaked: openCloaked,
		autoCloakMode: autoCloakMode,
		screenCloakOn: screenCloakOn,
		showDisguise: showDisguise,
		hideDisguise: hideDisguise,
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
