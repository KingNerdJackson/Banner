# The Banner of Students — static proxy

A web proxy that runs entirely as **static files** — no server of its own.
Open the address bar, type any site, and browse it. It plays YouTube and
browser games, which the old Apps Script version couldn't do, because this
one registers a real service worker.

## Two modes

Pick one with the big switch on the home page. Your choice is remembered.

**🛡️ Proxy mode (default)** — pages load through a service worker
(Scramjet) and a public Wisp relay. This is the mode that works on most
sites, including ones that block embedding. The first load takes a few
seconds while the proxy engine starts up.

**🖼️ Embed mode** — pages load directly in a fullscreen iframe, with no
proxy and no relay. Nothing needs to start, so it's instant — and it keeps
working even when every relay is down. YouTube `watch?v=…` and `youtu.be/…`
links are automatically converted to `youtube.com/embed/…` links, because
watch pages refuse to load in a frame and embed pages don't.

> **Some sites refuse to be embedded** and will show a blank page in Embed
> mode. If that happens, switch back to Proxy mode — or use the
> “Open in Proxy mode” button in the embed bar.

## Games page

“Browse all games” on the home page opens `games.html`: 25 verified
game sites and portals (Poki, CrazyGames, Repuls, Geometry Dash, Hooda
Math, Scratch, Chess.com, and more). Every game opens through the
Banner proxy, in the mode you picked on the home page.

Each game has ✅ Works / 🚫 Blocked buttons. Whether a game loads at
school depends on your school's filter, and nobody can test that from
outside the school network — so tap the buttons while you're on your
school device, and the page saves your taps and becomes your own
verified list. Filter chips show just the games that work, just the
blocked ones, or the ones you haven't tried yet.

## Settings page & themes

The pill nav bar (Search / Games / Settings) sits on every page. The
**Settings** page is a stack of cards, Bull-33 style — no dropdowns,
everything applies instantly:

- **Theme** — Lavender, Forest, Indigo, Crimson, each with Dark / Light /
  System mode (the Banner's own light Indigo is the default).
- **Tab cloak** — preset cards plus a Custom title & favicon.
- **Auto cloak** — open the Banner inside an `about:blank` or `blob:` tab.
- **Panic key** — pick any key and any redirect site.
- **Search engine** — DuckDuckGo Lite/DuckDuckGo/Google/Bing/Brave/Custom (`%s`).
- **Proxy** — browse mode, relay cards, transport, Test all relays.
- **Extensions** — simple add-ons (clock, sticky notes, focus timer,
  calculator, FPS counter, playtime tracker, dice & coin, shortcut
  helper) toggled into a bottom-left dock, plus custom extensions you
  write yourself (name + JavaScript, stored only in your browser;
  `BannerExt.addWidget/toast/store` API).
- **Banner AI** stats + clear chat; **Activity data** — export/import
  backup, clear saved data, reset settings.

## Tab cloak & panic

Settings → **Tab cloak** disguises the browser tab as a school site
(Google Classroom, Canvas, IXL, Khan Academy, Student Practice Center,
New Tab, or Google Drive) — title and icon both change, and the choice
is remembered. The cloak applies on the home page, the games page, and
the proxy/embed views.

**Panic:** press the backtick key (`` ` ``) or the small button labelled
with the cloak's site (e.g. “Classroom”, in the header and in the
proxy/embed toolbars) to jump the tab to that site for real — Google
Classroom by default. Press the browser Back button to return to the
Banner. Your session is saved before the jump, so a “Resume where you
left off” card offers your page back when you return.

One caveat: while the keyboard focus is inside the proxied page itself
(e.g. while playing a game), the backtick key goes to the game, not to
the Banner — use the panic button in the toolbar instead, which always
works.

## AI assistant

The gradient **AI** button (bottom-right) opens **Banner AI**, a homemade
assistant whose whole brain is code in `ai.js` — no outside AI service,
no API key, no network calls. It runs entirely on your device, so it
works even where outside AI sites are blocked.

- **Chat** — greetings, jokes, fun facts, coin flips, dice, time/date;
  tell it your name and it remembers on the device. History is kept
  locally (Clear wipes it).
- **Games** — "what should I play?", "recommend an FPS", "open Krunker"
  (picks come from the verified games list, with tap-to-open buttons).
- **Ask about this page** — open a site in Proxy mode, tap 📄, then
  "summarize", "explain simply", "list headings/links", "find <word>",
  or "how long to read?". It reads the page's visible text locally.
  In Embed mode only the address is readable.
- **Math** — arithmetic with parentheses/powers/roots, percentages,
  "half of 46", and more.
- **Banner help** — proxy vs embed, relays, cloak, panic key, and what
  to do when a page won't load.

It's a rule-based brain, not a giant cloud model — honest when a
question is outside what it knows, and answers stay family-friendly.

## How to put it online (GitHub Pages — free, no server)

You need a **real https:// address**. Service workers don't work from a
file on your computer, so opening `index.html` directly will not work
(Proxy mode will tell you so; Embed mode still works from a file).

1. Create a free GitHub account if you don't have one.
2. Create a new repository (any name, e.g. `banner`). It can be public or private.
3. Upload **everything in this folder** to the repository — `index.html`,
   `app.js`, `games.html`, `games.js`, `cloak.js`, `styles.css`, `sw.js`,
   `404.html`, `.nojekyll`, and the `scram/`, `controller/`, `utils/`,
   `libcurl/`, `epoxy/` folders.
   (Web upload: *Add file → Upload files*, then drag the whole folder in.)
4. Go to the repository's **Settings → Pages**. Under *Build and deployment*,
   set *Source* to **Deploy from a branch**, pick your branch (`main`) and
   folder (`/ (root)`), then Save.
5. Wait a minute, then open the Pages address GitHub shows you
   (something like `https://YOURNAME.github.io/banner/`).

That's it. The site works at a subpath like that one, and also at a domain
root or a custom domain — the code figures out where it lives by itself.

### Other free static hosts

- **Netlify Drop** — drag this whole folder onto <https://app.netlify.com/drop>.
  You get an address instantly, no account setup beyond signing in.
- **Vercel** — import the folder/repo at <https://vercel.com/new>. No build
  settings needed (framework preset: *Other*).
- **Cloudflare Pages** — *Workers & Pages → Create → Pages → Upload assets*,
  then drag the folder in.

Any plain static host works, as long as it serves the files over HTTPS.

## How it works

```
Your browser ── service worker (Scramjet, in sw.js)
                    │  rewrites pages so every link/script/cookie
                    │  points back through the proxy
                    ▼
              transport (libcurl or epoxy, WebAssembly in your browser)
                    │  speaks the Wisp protocol over a WebSocket
                    ▼
              public Wisp relay ──► the real website
```

The relay is just a tunnel: it forwards raw bytes between the transport in
your browser and the website. The transport does its own TLS, so the relay
operator can't read HTTPS page content — but they can see which sites you
visit, and the connection is only as trustworthy as the relay. **Don't sign
in to important accounts through it.**

Everything the proxy needs is vendored in this folder (no CDN at runtime):

| File | What it is | Version (npm) |
| --- | --- | --- |
| `scram/scramjet.js` + `scramjet.wasm` | Scramjet rewriter engine | `@mercuryworkshop/scramjet` 2.0.67-alpha.2 |
| `controller/` | Scramjet controller (page API, worker, inject) | `@mercuryworkshop/scramjet-controller` 0.0.14 |
| `utils/scramjet-utils.js` | Scramjet utils (HTTP cache plugin) | `@mercuryworkshop/scramjet-utils` 0.0.3 |
| `libcurl/index.mjs` | libcurl Wisp transport (default) | `@mercuryworkshop/libcurl-transport` 2.0.6 |
| `epoxy/index.mjs` | epoxy Wisp transport (alternative) | `@mercuryworkshop/epoxy-transport` 3.0.2 |

These are the exact pinned versions from the ProxDocs version matrix
(Scramjet 2.x row). Ultraviolet was not used: its last release was October
2024 and Titanium Network calls it superseded by Scramjet.

## Relays

Eight public Wisp relays are built in (see the list in `app.js`). On the
first visit the page probes all of them from your browser and uses the
first one that answers. If pages stop loading, use **⇄ Switch relay** in
the toolbar, or pick one in **Settings → Wisp relay** — or press
**Test all relays** to see which ones answer from your network right now.

Relays are run by strangers and die without warning; that is why there are
eight and why the page probes them live. If you run your own Wisp server,
add its `wss://` address to the `WISP_RELAYS` list in `app.js` and to the
relay dropdown in `index.html`.

## Honest limits

- **Public relays can die or get blocked.** If no relay answers, Proxy mode
  can't load anything — use Embed mode, or try again later.
- **Traffic through a relay is not private.** Don't enter passwords or use
  important accounts in Proxy mode.
- **Some sites still fail.** Sites with heavy bot protection (some Google
  services, some logins, CAPTCHAs) may refuse to load through a shared relay
  IP. Try the other transport (Settings → Transport) or another relay.
- **It needs a real static host.** It will NOT work from Apps Script, and
  Proxy mode will NOT work from a file opened directly — service workers
  need an `http(s)` origin.
- **First load is slowish.** The proxy engine + transport is about 1.1 MB
  gzipped; after that it's cached by the browser.
- **Refreshing a proxied page** usually works (the service worker is still
  there). If you ever land on a 404, `404.html` sends you back through the
  home page and re-opens the page you were on.
- **The games list is not school-tested.** Every site was checked to make
  sure it exists and loads — but whether it loads on a school network is
  something only the school device can tell you. Use the Works/Blocked
  toggles on the games page to build your own verified list.

## Files

| File | Purpose |
| --- | --- |
| `index.html` | Home page: search bar, mode switch, quick links, games, settings |
| `app.js` | All the logic: boot, relay probing, transport switching, navigation, embed mode, session save/resume |
| `games.html` + `games.js` | Games page: 25 verified games with Works/Blocked toggles |
| `cloak.js` | Tab cloak presets + panic key/button (shared by both pages) |
| `ai.js` | Banner AI: homemade on-device assistant (chat, games, math, page summaries) |
| `settings.html` + `settings.js` | Settings page: theme, cloak, auto cloak, panic key, search, proxy, data |
| `theme.js` | Theme + dark/light/system, applied before first paint |
| `extensions.js` | Simple extensions: built-in dock widgets + custom user extensions |
| `styles.css` | All styling (no external fonts/assets) |
| `sw.js` | Service worker — hands proxied requests to Scramjet's controller |
| `404.html` | GitHub Pages fallback — recovers a refreshed proxied page |
| `.nojekyll` | Tells GitHub Pages not to run Jekyll on these files |
| `scram/`, `controller/`, `utils/`, `libcurl/`, `epoxy/` | Vendored Scramjet + transport bundles |

## Troubleshooting

- **"Opened as a file" error** — you opened `index.html` from your computer.
  Deploy the folder to GitHub Pages (above) and open the Pages link.
- **Pages never load in Proxy mode** — open Settings and press *Test all
  relays*. If none answer, your network may block WebSockets, or every relay
  is down; try Embed mode or try again later.
- **A page loads but looks broken** — try the other transport (libcurl ↔
  epoxy) in Settings, or another relay.
- **Blank page in Embed mode** — the site refuses embedding. Use the
  “Open in Proxy mode” button.
- **YouTube video won't play in Proxy mode** — try another relay; some
  relays are blocked by YouTube. Or paste the video link in Embed mode,
  which converts it to an embed automatically.
- **Something changed after an update but the old version still shows** —
  unregister the service worker once: in Chrome, DevTools → Application →
  Service Workers → Unregister, then reload.
