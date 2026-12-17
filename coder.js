"use strict";
/*
 * BannerCoder — the homemade coding brain behind Banner AI.
 * No outside service: it reads what you asked for and writes real code
 * from its own templates: custom Banner extensions (installable in one
 * tap) and Google Apps Script projects (Code.gs / Index.html with
 * deploy steps). Everything runs on your device.
 */
(function () {
	function titleCase(s) {
		return String(s || "").replace(/\b\w/g, (c) => c.toUpperCase()).trim();
	}
	function slug(s) {
		return String(s || "ext").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "ext";
	}
	function cleanName(raw, fallback) {
		let name = String(raw || "")
			.replace(/^(please\s+)?(make|build|create|code|write|give me|i want|i need)\s+(me\s+)?(a|an|the)?\s*/i, "")
			.replace(/\b(custom\s+)?extension\b/i, "")
			.replace(/\b(google\s+)?(apps?\s+script|script)\b/i, "")
			.replace(/\b(that|which|to|for me)\b.*$/i, "")
			.replace(/[.?!]+$/g, "")
			.trim();
		if (!name || name.length > 42) name = fallback;
		return titleCase(name);
	}

	/* ---------------- custom extensions ---------------- */
	// Each maker returns {name, code, explain}. Code runs via BannerExt.
	const EXT_MAKERS = [
		[/stopwatch|stop watch/, (q) => ({
			name: "Stopwatch",
			explain: "Start/stop/reset stopwatch with lap times, saved between visits.",
			code: [
				'const body = BannerExt.addWidget("Stopwatch",',
				'  "<div style=\\"font-size:30px;font-weight:800;text-align:center\\" id=\\"sw-time\\">0.0s</div>" +',
				'  "<div style=\\"display:flex;gap:6px;justify-content:center;margin-top:8px\\">" +',
				'  "<button id=\\"sw-go\\">Start</button><button id=\\"sw-lap\\">Lap</button><button id=\\"sw-reset\\">Reset</button></div>" +',
				'  "<div id=\\"sw-laps\\" style=\\"margin-top:8px;font-size:13px\\"></div>");',
				'let start = 0, elapsed = Number(BannerExt.store.get("sw") || 0), timer = null;',
				'const timeEl = body.querySelector("#sw-time");',
				'function draw() { timeEl.textContent = (elapsed / 1000).toFixed(1) + "s"; }',
				'body.querySelector("#sw-go").onclick = (e) => {',
				'  if (timer) { clearInterval(timer); timer = null; elapsed += Date.now() - start; e.target.textContent = "Start"; BannerExt.store.set("sw", String(elapsed)); }',
				'  else { start = Date.now(); e.target.textContent = "Stop"; timer = setInterval(() => { timeEl.textContent = ((elapsed + Date.now() - start) / 1000).toFixed(1) + "s"; }, 100); }',
				'};',
				'body.querySelector("#sw-lap").onclick = () => {',
				'  const now = elapsed + (timer ? Date.now() - start : 0);',
				'  body.querySelector("#sw-laps").innerHTML += "<div>Lap: " + (now / 1000).toFixed(1) + "s</div>";',
				'};',
				'body.querySelector("#sw-reset").onclick = () => { elapsed = 0; BannerExt.store.set("sw", "0"); body.querySelector("#sw-laps").innerHTML = ""; draw(); };',
				'draw();',
			].join("\n"),
		})],
		[/countdown|timer/, (q) => {
			const m = q.match(/(\d+)\s*(min|minute|sec|second)/);
			const secs = m ? parseInt(m[1], 10) * (m[2].startsWith("min") ? 60 : 1) : 300;
			return {
				name: "Countdown " + Math.round(secs / 60) + " min",
				explain: "A " + secs + "-second countdown that beeps and pops a toast when time is up.",
				code: [
					'const body = BannerExt.addWidget("Countdown",',
					'  "<div style=\\"font-size:32px;font-weight:800;text-align:center\\" id=\\"cd-time\\"></div>" +',
					'  "<div style=\\"display:flex;gap:6px;justify-content:center;margin-top:8px\\">" +',
					'  "<button id=\\"cd-go\\">Start</button><button id=\\"cd-reset\\">Reset</button></div>");',
					'let left = ' + secs + ', timer = null;',
					'const el = body.querySelector("#cd-time");',
					'function draw() { el.textContent = Math.floor(left / 60) + ":" + String(left % 60).padStart(2, "0"); }',
					'body.querySelector("#cd-go").onclick = (e) => {',
					'  if (timer) { clearInterval(timer); timer = null; e.target.textContent = "Start"; return; }',
					'  e.target.textContent = "Pause";',
					'  timer = setInterval(() => { left--; draw();',
					'    if (left <= 0) { clearInterval(timer); timer = null; BannerExt.toast("Time is up!"); e.target.textContent = "Start"; left = ' + secs + '; draw(); }',
					'  }, 1000);',
					'};',
					'body.querySelector("#cd-reset").onclick = () => { left = ' + secs + '; draw(); };',
					'draw();',
				].join("\n"),
			};
		}],
		[/to.?do|task list|checklist/, () => ({
			name: "To-do list",
			explain: "Add tasks, tick them off, delete them — saved on this device.",
			code: [
				'const body = BannerExt.addWidget("To-do list",',
				'  "<div style=\\"display:flex;gap:6px\\"><input id=\\"td-in\\" placeholder=\\"New task\\" style=\\"flex:1\\">" +',
				'  "<button id=\\"td-add\\">Add</button></div><div id=\\"td-list\\" style=\\"margin-top:8px\\"></div>");',
				'let tasks = JSON.parse(BannerExt.store.get("todos") || "[]");',
				'function save() { BannerExt.store.set("todos", JSON.stringify(tasks)); }',
				'function draw() {',
				'  body.querySelector("#td-list").innerHTML = tasks.map((t, i) =>',
				'    "<label style=\\"display:flex;gap:8px;align-items:center;padding:3px 0\\">" +',
				'    "<input type=\\"checkbox\\" data-i=\\"" + i + "\\"" + (t.done ? " checked" : "") + ">" +',
				'    "<span style=\\"flex:1;" + (t.done ? "text-decoration:line-through;opacity:.6" : "") + "\\">" + t.text + "</span>" +',
				'    "<button data-del=\\"" + i + "\\">x</button></label>").join("") || "<i>No tasks yet</i>";',
				'  body.querySelectorAll("input[type=checkbox]").forEach((c) => c.onchange = () => { tasks[+c.dataset.i].done = c.checked; save(); draw(); });',
				'  body.querySelectorAll("[data-del]").forEach((b) => b.onclick = () => { tasks.splice(+b.dataset.del, 1); save(); draw(); });',
				'}',
				'body.querySelector("#td-add").onclick = () => {',
				'  const v = body.querySelector("#td-in").value.trim(); if (!v) return;',
				'  tasks.push({ text: v.replace(/</g, ""), done: false });',
				'  body.querySelector("#td-in").value = ""; save(); draw();',
				'};',
				'draw();',
			].join("\n"),
		})],
		[/counter|count clicks|click counter|tally/, () => ({
			name: "Counter",
			explain: "Big + / − counter that remembers its number.",
			code: [
				'const body = BannerExt.addWidget("Counter",',
				'  "<div style=\\"font-size:40px;font-weight:800;text-align:center\\" id=\\"ct-n\\">0</div>" +',
				'  "<div style=\\"display:flex;gap:6px;justify-content:center\\">" +',
				'  "<button id=\\"ct-minus\\">-1</button><button id=\\"ct-plus\\">+1</button>" +',
				'  "<button id=\\"ct-plus10\\">+10</button><button id=\\"ct-zero\\">Reset</button></div>");',
				'let n = Number(BannerExt.store.get("counter") || 0);',
				'const el = body.querySelector("#ct-n");',
				'function draw() { el.textContent = n; BannerExt.store.set("counter", String(n)); }',
				'body.querySelector("#ct-plus").onclick = () => { n++; draw(); };',
				'body.querySelector("#ct-plus10").onclick = () => { n += 10; draw(); };',
				'body.querySelector("#ct-minus").onclick = () => { n--; draw(); };',
				'body.querySelector("#ct-zero").onclick = () => { n = 0; draw(); };',
				'draw();',
			].join("\n"),
		})],
		[/dice|die roller|roll/, (q) => {
			const m = q.match(/d(\d+)/);
			const sides = m ? Math.max(2, Math.min(1000, parseInt(m[1], 10))) : 20;
			return {
				name: "Dice roller d" + sides,
				explain: "Rolls a d" + sides + " with a little history of your last rolls.",
				code: [
					'const body = BannerExt.addWidget("Dice d' + sides + '",',
					'  "<div style=\\"font-size:44px;font-weight:800;text-align:center\\" id=\\"dc-n\\">?</div>" +',
					'  "<div style=\\"text-align:center\\"><button id=\\"dc-roll\\">Roll d' + sides + '</button></div>" +',
					'  "<div id=\\"dc-hist\\" style=\\"margin-top:8px;font-size:13px;text-align:center\\"></div>");',
					'const hist = [];',
					'body.querySelector("#dc-roll").onclick = () => {',
					'  const v = 1 + Math.floor(Math.random() * ' + sides + ');',
					'  body.querySelector("#dc-n").textContent = v;',
					'  hist.unshift(v);',
					'  body.querySelector("#dc-hist").textContent = "Last rolls: " + hist.slice(0, 10).join(", ");',
					'  if (v === ' + sides + ') BannerExt.toast("Natural ' + sides + '!");',
					'};',
				].join("\n"),
			};
		}],
		[/password/, () => ({
			name: "Password maker",
			explain: "Makes strong random passwords with one tap, ready to copy.",
			code: [
				'const body = BannerExt.addWidget("Password maker",',
				'  "<div id=\\"pw-out\\" style=\\"font-family:monospace;font-size:16px;word-break:break-all;text-align:center;padding:8px\\">Tap Generate</div>" +',
				'  "<div style=\\"display:flex;gap:6px;justify-content:center\\">" +',
				'  "<button id=\\"pw-gen\\">Generate</button><button id=\\"pw-copy\\">Copy</button></div>");',
				'body.querySelector("#pw-gen").onclick = () => {',
				'  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#$%";',
				'  const bytes = new Uint8Array(16); crypto.getRandomValues(bytes);',
				'  body.querySelector("#pw-out").textContent = [...bytes].map((b) => chars[b % chars.length]).join("");',
				'};',
				'body.querySelector("#pw-copy").onclick = () => {',
				'  navigator.clipboard.writeText(body.querySelector("#pw-out").textContent);',
				'  BannerExt.toast("Password copied");',
				'};',
			].join("\n"),
		})],
		[/color|colour/, () => ({
			name: "Color picker",
			explain: "Pick any color and copy its hex code.",
			code: [
				'const body = BannerExt.addWidget("Color picker",',
				'  "<input type=\\"color\\" id=\\"cp-in\\" value=\\"#6366f1\\" style=\\"width:100%;height:56px;border:0;background:none\\">" +',
				'  "<div id=\\"cp-hex\\" style=\\"text-align:center;font-family:monospace;font-size:18px\\">#6366f1</div>" +',
				'  "<div style=\\"text-align:center;margin-top:6px\\"><button id=\\"cp-copy\\">Copy hex</button></div>");',
				'const input = body.querySelector("#cp-in");',
				'input.oninput = () => { body.querySelector("#cp-hex").textContent = input.value; };',
				'body.querySelector("#cp-copy").onclick = () => {',
				'  navigator.clipboard.writeText(input.value); BannerExt.toast("Copied " + input.value);',
				'};',
			].join("\n"),
		})],
		[/8.?ball|magic ball|fortune|quote/, () => ({
			name: "Magic 8-ball",
			explain: "Ask a yes/no question, shake, get your answer.",
			code: [
				'const body = BannerExt.addWidget("Magic 8-ball",',
				'  "<input id=\\"mb-q\\" placeholder=\\"Ask a yes/no question\\" style=\\"width:100%\\">" +',
				'  "<div id=\\"mb-a\\" style=\\"text-align:center;font-size:19px;font-weight:700;padding:12px 4px\\">…</div>" +',
				'  "<div style=\\"text-align:center\\"><button id=\\"mb-go\\">Shake</button></div>");',
				'const answers = ["Yes, definitely","Most likely","Signs point to yes","Ask again later","Cannot predict now","Don\'t count on it","My reply is no","Outlook not so good","It is certain","Without a doubt"];',
				'body.querySelector("#mb-go").onclick = () => {',
				'  body.querySelector("#mb-a").textContent = answers[Math.floor(Math.random() * answers.length)];',
				'};',
			].join("\n"),
		})],
		[/rock paper|rock-paper|rps/, () => ({
			name: "Rock Paper Scissors",
			explain: "Play rock-paper-scissors against the computer, score kept.",
			code: [
				'const body = BannerExt.addWidget("Rock Paper Scissors",',
				'  "<div id=\\"rps-out\\" style=\\"text-align:center;font-size:17px;padding:8px\\">Pick one!</div>" +',
				'  "<div style=\\"display:flex;gap:6px;justify-content:center\\">" +',
				'  "<button data-p=\\"rock\\">Rock</button><button data-p=\\"paper\\">Paper</button>" +',
				'  "<button data-p=\\"scissors\\">Scissors</button></div>" +',
				'  "<div id=\\"rps-score\\" style=\\"text-align:center;margin-top:8px\\"></div>");',
				'let wins = 0, losses = 0, draws = 0;',
				'const beats = { rock: "scissors", paper: "rock", scissors: "paper" };',
				'body.querySelectorAll("[data-p]").forEach((b) => b.onclick = () => {',
				'  const you = b.dataset.p;',
				'  const cpu = ["rock", "paper", "scissors"][Math.floor(Math.random() * 3)];',
				'  let result;',
				'  if (you === cpu) { draws++; result = "Draw!"; }',
				'  else if (beats[you] === cpu) { wins++; result = "You win!"; }',
				'  else { losses++; result = "CPU wins"; }',
				'  body.querySelector("#rps-out").textContent = "You: " + you + " · CPU: " + cpu + " — " + result;',
				'  body.querySelector("#rps-score").textContent = "Wins " + wins + " · Losses " + losses + " · Draws " + draws;',
				'});',
			].join("\n"),
		})],
		[/word count|count words|character count/, () => ({
			name: "Word counter",
			explain: "Counts words, characters and reading time as you type.",
			code: [
				'const body = BannerExt.addWidget("Word counter",',
				'  "<textarea id=\\"wc-in\\" rows=\\"5\\" placeholder=\\"Type or paste text\\" style=\\"width:100%\\"></textarea>" +',
				'  "<div id=\\"wc-out\\" style=\\"margin-top:6px;font-size:14px\\">0 words</div>");',
				'body.querySelector("#wc-in").oninput = (e) => {',
				'  const t = e.target.value;',
				'  const words = t.trim() ? t.trim().split(/\\s+/).length : 0;',
				'  body.querySelector("#wc-out").textContent =',
				'    words + " words · " + t.length + " characters · ~" + Math.max(1, Math.round(words / 200)) + " min read";',
				'};',
			].join("\n"),
		})],
		[/note|notepad|sticky/, () => ({
			name: "Quick notes",
			explain: "A notepad that saves itself as you type.",
			code: [
				'const body = BannerExt.addWidget("Quick notes",',
				'  "<textarea id=\\"qn-in\\" rows=\\"7\\" placeholder=\\"Type here — it saves itself\\" style=\\"width:100%\\"></textarea>");',
				'const area = body.querySelector("#qn-in");',
				'area.value = BannerExt.store.get("quicknotes") || "";',
				'area.oninput = () => BannerExt.store.set("quicknotes", area.value);',
			].join("\n"),
		})],
		[/break|reminder|stretch|water/, (q) => {
			const m = q.match(/(\d+)\s*(min|minute)/);
			const mins = m ? parseInt(m[1], 10) : 20;
			return {
				name: "Break reminder",
				explain: "Pops a friendly toast every " + mins + " minutes while it's on.",
				code: [
					'BannerExt.toast("Break reminder on — every ' + mins + ' minutes");',
					'setInterval(() => BannerExt.toast("Time for a quick break — stretch and sip some water!"), ' + mins + ' * 60 * 1000);',
				].join("\n"),
			};
		}],
		[/name picker|random name|pick a name|wheel/, () => ({
			name: "Name picker",
			explain: "Paste names (one per line), tap Pick, get a random winner.",
			code: [
				'const body = BannerExt.addWidget("Name picker",',
				'  "<textarea id=\\"np-in\\" rows=\\"5\\" placeholder=\\"One name per line\\" style=\\"width:100%\\"></textarea>" +',
				'  "<div id=\\"np-out\\" style=\\"text-align:center;font-size:22px;font-weight:800;padding:8px\\"></div>" +',
				'  "<div style=\\"text-align:center\\"><button id=\\"np-go\\">Pick one</button></div>");',
				'body.querySelector("#np-go").onclick = () => {',
				'  const names = body.querySelector("#np-in").value.split("\\n").map((s) => s.trim()).filter(Boolean);',
				'  body.querySelector("#np-out").textContent = names.length',
				'    ? names[Math.floor(Math.random() * names.length)] : "Add some names first";',
				'};',
			].join("\n"),
		})],

	];

	function makeExtension(request) {
		const q = String(request || "").toLowerCase();
		for (const [re, maker] of EXT_MAKERS) {
			if (re.test(q)) return maker(q);
		}
		const name = cleanName(request, "My widget");
		const id = slug(name);
		return {
			name,
			explain: "A custom widget with a button and a saved counter — tell me more detail (timer, to-do, dice…) and I'll build that exact thing.",
			code: [
				'const body = BannerExt.addWidget("' + name.replace(/"/g, "") + '",',
				'  "<p style=\\"margin:4px 0\\">Your custom widget is alive.</p>" +',
				'  "<div style=\\"font-size:30px;font-weight:800;text-align:center\\" id=\\"' + id + '-n\\">0</div>" +',
				'  "<div style=\\"text-align:center\\"><button id=\\"' + id + '-btn\\">Tap me</button></div>");',
				'let n = Number(BannerExt.store.get("' + id + '") || 0);',
				'const el = body.querySelector("#' + id + '-n");',
				'el.textContent = n;',
				'body.querySelector("#' + id + '-btn").onclick = () => {',
				'  n++; el.textContent = n; BannerExt.store.set("' + id + '", String(n));',
				'  BannerExt.toast("' + name.replace(/"/g, "") + ': " + n);',
				'};',
			].join("\n"),
		};
	}

	/* ---------------- Google Apps Script ---------------- */
	const DEPLOY_STEPS =
		"To use it:\n" +
		"- Go to script.google.com → New project\n" +
		"- Delete what's in Code.gs, paste my code" +
		"\n- Deploy → New deployment → Web app → Execute as: Me, Who has access: Anyone\n" +
		"- Copy the /exec link — that's your app. Redeploy a new version after every code change.";

	const GAS_MAKERS = [
		[/leaderboard|high ?score|scores?/, () => ({
			name: "Leaderboard API",
			explain: "A tiny leaderboard server: games POST a name+score, GET returns the top 10 as JSON. Scores live in Script Properties, no spreadsheet needed.",
			files: [{ name: "Code.gs", code: [
				'/** Leaderboard API — made by Banner AI (homemade).',
				' *  GET  ?action=top            -> {scores:[{name,score},...]}',
				' *  POST {name, score}          -> saves if it makes the board',
				' */',
				'var KEY = "leaderboardV1";',
				'var MAX_ROWS = 25;',
				'',
				'function doGet(e) {',
				'  return json_({ scores: load_().slice(0, 10) });',
				'}',
				'',
				'function doPost(e) {',
				'  var data = JSON.parse(e.postData.contents || "{}");',
				'  var name = String(data.name || "Player").slice(0, 24);',
				'  var score = Number(data.score) || 0;',
				'  var lock = LockService.getScriptLock();',
				'  lock.waitLock(5000);',
				'  try {',
				'    var rows = load_();',
				'    rows.push({ name: name, score: score, at: Date.now() });',
				'    rows.sort(function (a, b) { return b.score - a.score; });',
				'    rows = rows.slice(0, MAX_ROWS);',
				'    PropertiesService.getScriptProperties().setProperty(KEY, JSON.stringify(rows));',
				'    return json_({ ok: true, scores: rows.slice(0, 10) });',
				'  } finally { lock.releaseLock(); }',
				'}',
				'',
				'function load_() {',
				'  try { return JSON.parse(PropertiesService.getScriptProperties().getProperty(KEY) || "[]"); }',
				'  catch (err) { return []; }',
				'}',
				'function json_(obj) {',
				'  return ContentService.createTextOutput(JSON.stringify(obj))',
				'    .setMimeType(ContentService.MimeType.JSON);',
				'}',
			].join("\n") }],
		})],
		[/chat|messages?|guestbook/, () => ({
			name: "Chat backend",
			explain: "A simple chat server: POST {name, text} to send, GET returns the last 50 messages. Any web page can talk to it with fetch.",
			files: [{ name: "Code.gs", code: [
				'/** Chat backend — made by Banner AI (homemade).',
				' *  GET              -> {messages:[{name,text,at},...]} (last 50)',
				' *  POST {name,text} -> adds a message',
				' */',
				'var KEY = "chatV1";',
				'var MAX_MESSAGES = 200;',
				'',
				'function doGet() {',
				'  return json_({ messages: load_().slice(-50) });',
				'}',
				'',
				'function doPost(e) {',
				'  var data = JSON.parse(e.postData.contents || "{}");',
				'  var name = String(data.name || "Guest").slice(0, 24);',
				'  var text = String(data.text || "").slice(0, 300).trim();',
				'  if (!text) return json_({ ok: false, error: "empty message" });',
				'  var lock = LockService.getScriptLock();',
				'  lock.waitLock(5000);',
				'  try {',
				'    var rows = load_();',
				'    rows.push({ name: name, text: text, at: Date.now() });',
				'    rows = rows.slice(-MAX_MESSAGES);',
				'    PropertiesService.getScriptProperties().setProperty(KEY, JSON.stringify(rows));',
				'    return json_({ ok: true, messages: rows.slice(-50) });',
				'  } finally { lock.releaseLock(); }',
				'}',
				'',
				'function load_() {',
				'  try { return JSON.parse(PropertiesService.getScriptProperties().getProperty(KEY) || "[]"); }',
				'  catch (err) { return []; }',
				'}',
				'function json_(obj) {',
				'  return ContentService.createTextOutput(JSON.stringify(obj))',
				'    .setMimeType(ContentService.MimeType.JSON);',
				'}',
			].join("\n") }],
		})],
		[/sheet|spreadsheet|form|log|save.*(data|answers|responses)/, () => ({
			name: "Sheet form logger",
			explain: "A web form that saves every submission as a row in a Google Sheet (it creates the sheet for you on first run).",
			files: [
				{ name: "Code.gs", code: [
					'/** Sheet form logger — made by Banner AI (homemade).',
					' *  Open the /exec link, fill the form, rows land in a Sheet',
					' *  named "Form Responses" in your Drive.',
					' */',
					'function doGet() {',
					'  return HtmlService.createHtmlOutputFromFile("Index")',
					'    .setTitle("Form")',
					'    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);',
					'}',
					'',
					'function submitForm(name, message) {',
					'  var sheet = getSheet_();',
					'  sheet.appendRow([new Date(), String(name).slice(0, 80), String(message).slice(0, 500)]);',
					'  return "Saved! Row " + sheet.getLastRow();',
					'}',
					'',
					'function getSheet_() {',
					'  var files = DriveApp.getFilesByName("Form Responses");',
					'  var book = files.hasNext() ? SpreadsheetApp.open(files.next())',
					'    : SpreadsheetApp.create("Form Responses");',
					'  var sheet = book.getSheets()[0];',
					'  if (sheet.getLastRow() === 0) sheet.appendRow(["When", "Name", "Message"]);',
					'  return sheet;',
					'}',
				].join("\n") },
				{ name: "Index.html", code: [
					'<!doctype html>',
					'<html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">',
					'<title>Form</title>',
					'<style>body{font-family:system-ui;max-width:480px;margin:40px auto;padding:0 16px}',
					'input,textarea{width:100%;padding:10px;margin:6px 0 14px;box-sizing:border-box}',
					'button{background:#4f46e5;color:#fff;border:0;border-radius:8px;padding:10px 22px;font-weight:700;cursor:pointer}</style>',
					'</head><body>',
					'<h1>Send a message</h1>',
					'<label>Your name<input id="name"></label>',
					'<label>Message<textarea id="message" rows="4"></textarea></label>',
					'<button onclick="send()">Send</button>',
					'<p id="out"></p>',
					'<script>',
					'function send() {',
					'  document.getElementById("out").textContent = "Sending…";',
					'  google.script.run',
					'    .withSuccessHandler(function (r) { document.getElementById("out").textContent = r; })',
					'    .withFailureHandler(function (e) { document.getElementById("out").textContent = "Error: " + e.message; })',
					'    .submitForm(document.getElementById("name").value, document.getElementById("message").value);',
					'}',
					'</' + 'script>',
					'</body></html>',
				].join("\n") },
			],
		})],
		[/counter|visit|hits|count/, () => ({
			name: "Visit counter API",
			explain: "Counts visits: every GET bumps the number and returns it as JSON. Great for a hit counter on any page.",
			files: [{ name: "Code.gs", code: [
				'/** Visit counter — made by Banner AI (homemade).',
				' *  GET -> {visits: 123} (increments each call)',
				' *  GET ?peek=1 -> reads without counting',
				' */',
				'function doGet(e) {',
				'  var props = PropertiesService.getScriptProperties();',
				'  var lock = LockService.getScriptLock();',
				'  lock.waitLock(5000);',
				'  try {',
				'    var n = Number(props.getProperty("visits") || 0);',
				'    if (!e.parameter.peek) { n++; props.setProperty("visits", String(n)); }',
				'    return ContentService.createTextOutput(JSON.stringify({ visits: n }))',
				'      .setMimeType(ContentService.MimeType.JSON);',
				'  } finally { lock.releaseLock(); }',
				'}',
			].join("\n") }],
		})],
		[/quote|joke|random|fortune/, () => ({
			name: "Random quote API",
			explain: "Returns a random quote as JSON on every GET. Edit the QUOTES list to make it yours.",
			files: [{ name: "Code.gs", code: [
				'/** Random quote API — made by Banner AI (homemade). */',
				'var QUOTES = [',
				'  "The best way to predict the future is to invent it.",',
				'  "Small steps every day beat big steps someday.",',
				'  "Curiosity is the engine of achievement.",',
				'  "Make it work, make it right, make it fast.",',
				'  "Done is better than perfect.",',
				'];',
				'',
				'function doGet() {',
				'  var quote = QUOTES[Math.floor(Math.random() * QUOTES.length)];',
				'  return ContentService.createTextOutput(JSON.stringify({ quote: quote }))',
				'    .setMimeType(ContentService.MimeType.JSON);',
				'}',
			].join("\n") }],
		})],
		[/email|mail/, () => ({
			name: "Email form",
			explain: "A contact form that emails submissions to you. Change OWNER_EMAIL to your address before deploying.",
			files: [
				{ name: "Code.gs", code: [
					'/** Email form — made by Banner AI (homemade). */',
					'var OWNER_EMAIL = "you@example.com"; // <-- change this',
					'',
					'function doGet() {',
					'  return HtmlService.createHtmlOutputFromFile("Index")',
					'    .setTitle("Contact")',
					'    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);',
					'}',
					'',
					'function sendMessage(name, message) {',
					'  MailApp.sendEmail(OWNER_EMAIL,',
					'    "Message from " + String(name).slice(0, 60),',
					'    String(message).slice(0, 2000));',
					'  return "Sent!";',
					'}',
				].join("\n") },
				{ name: "Index.html", code: [
					'<!doctype html>',
					'<html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">',
					'<title>Contact</title>',
					'<style>body{font-family:system-ui;max-width:480px;margin:40px auto;padding:0 16px}',
					'input,textarea{width:100%;padding:10px;margin:6px 0 14px;box-sizing:border-box}',
					'button{background:#4f46e5;color:#fff;border:0;border-radius:8px;padding:10px 22px;font-weight:700;cursor:pointer}</style>',
					'</head><body>',
					'<h1>Contact me</h1>',
					'<label>Your name<input id="name"></label>',
					'<label>Message<textarea id="message" rows="5"></textarea></label>',
					'<button onclick="send()">Send</button>',
					'<p id="out"></p>',
					'<script>',
					'function send() {',
					'  document.getElementById("out").textContent = "Sending…";',
					'  google.script.run',
					'    .withSuccessHandler(function (r) { document.getElementById("out").textContent = r; })',
					'    .withFailureHandler(function (e) { document.getElementById("out").textContent = "Error: " + e.message; })',
					'    .sendMessage(document.getElementById("name").value, document.getElementById("message").value);',
					'}',
					'</' + 'script>',
					'</body></html>',
				].join("\n") },
			],
		})],
		[/drive|files?|list/, () => ({
			name: "Drive file lister",
			explain: "Lists your Drive files as JSON (name, type, link). Keep access set to only yourself for this one — it reads your Drive.",
			files: [{ name: "Code.gs", code: [
				'/** Drive file lister — made by Banner AI (homemade).',
				' *  Deploy with access: Only myself. GET -> {files:[...]}',
				' */',
				'function doGet() {',
				'  var out = [];',
				'  var files = DriveApp.getFiles();',
				'  while (files.hasNext() && out.length < 100) {',
				'    var f = files.next();',
				'    out.push({ name: f.getName(), type: f.getMimeType(), url: f.getUrl() });',
				'  }',
				'  return ContentService.createTextOutput(JSON.stringify({ files: out }))',
				'    .setMimeType(ContentService.MimeType.JSON);',
				'}',
			].join("\n") }],
		})],
		[/to.?do|task/, () => ({
			name: "To-do API",
			explain: "A shared to-do list API: GET lists tasks, POST {text} adds, POST {done: index} ticks one off.",
			files: [{ name: "Code.gs", code: [
				'/** To-do API — made by Banner AI (homemade). */',
				'var KEY = "todosV1";',
				'',
				'function doGet() { return json_({ tasks: load_() }); }',
				'',
				'function doPost(e) {',
				'  var data = JSON.parse(e.postData.contents || "{}");',
				'  var lock = LockService.getScriptLock();',
				'  lock.waitLock(5000);',
				'  try {',
				'    var tasks = load_();',
				'    if (data.text) tasks.push({ text: String(data.text).slice(0, 200), done: false });',
				'    if (typeof data.done === "number" && tasks[data.done]) tasks[data.done].done = true;',
				'    if (data.clear) tasks = tasks.filter(function (t) { return !t.done; });',
				'    PropertiesService.getScriptProperties().setProperty(KEY, JSON.stringify(tasks));',
				'    return json_({ ok: true, tasks: tasks });',
				'  } finally { lock.releaseLock(); }',
				'}',
				'',
				'function load_() {',
				'  try { return JSON.parse(PropertiesService.getScriptProperties().getProperty(KEY) || "[]"); }',
				'  catch (err) { return []; }',
				'}',
				'function json_(obj) {',
				'  return ContentService.createTextOutput(JSON.stringify(obj))',
				'    .setMimeType(ContentService.MimeType.JSON);',
				'}',
			].join("\n") }],
		})],
	];

	function makeAppsScript(request) {
		const q = String(request || "").toLowerCase();
		for (const [re, maker] of GAS_MAKERS) {
			if (re.test(q)) {
				const made = maker(q);
				return { ...made, steps: DEPLOY_STEPS };
			}
		}
		const name = cleanName(request, "My Web App");
		return {
			name,
			explain: "A starter web app: Code.gs serves Index.html, and the page can call server functions with google.script.run. Tell me a kind (leaderboard, chat, sheet form, counter, email form…) for a ready-made one.",
			steps: DEPLOY_STEPS,
			files: [
				{ name: "Code.gs", code: [
					'/** ' + name + ' — made by Banner AI (homemade). */',
					'function doGet() {',
					'  return HtmlService.createHtmlOutputFromFile("Index")',
					'    .setTitle("' + name.replace(/"/g, "") + '")',
					'    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);',
					'}',
					'',
					'// Example server function the page can call:',
					'function getMessage() {',
					'  return "Hello from the server at " + new Date().toLocaleTimeString();',
					'}',
				].join("\n") },
				{ name: "Index.html", code: [
					'<!doctype html>',
					'<html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">',
					'<title>' + name + '</title>',
					'<style>body{font-family:system-ui;max-width:560px;margin:40px auto;padding:0 16px;text-align:center}',
					'button{background:#4f46e5;color:#fff;border:0;border-radius:8px;padding:10px 22px;font-weight:700;cursor:pointer}</style>',
					'</head><body>',
					'<h1>' + name + '</h1>',
					'<p id="out">Tap the button — it asks the server.</p>',
					'<button onclick="ask()">Ask server</button>',
					'<script>',
					'function ask() {',
					'  google.script.run.withSuccessHandler(function (r) {',
					'    document.getElementById("out").textContent = r;',
					'  }).getMessage();',
					'}',
					'</' + 'script>',
					'</body></html>',
				].join("\n") },
			],
		};
	}

	window.BannerCoder = { makeExtension, makeAppsScript, cleanName };
})();
