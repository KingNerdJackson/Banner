// The Banner of Students — service worker.
//
// Loads Scramjet's controller worker bundle (vendored in ./controller/) and lets
// it route proxied requests. Everything else passes through untouched, so this
// worker never interferes with the home page itself.
//
// The importScripts path is RELATIVE on purpose: it resolves against this
// file's own URL, so the proxy works whether the site is hosted at a domain
// root (user.github.io) or under a subpath (user.github.io/banner-static/).
importScripts("controller/controller.sw.js");

self.addEventListener("fetch", (event) => {
	if ($scramjetController.shouldRoute(event)) {
		event.respondWith($scramjetController.route(event));
	}
});

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) =>
	event.waitUntil(self.clients.claim()),
);
