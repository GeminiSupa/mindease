// Shows new-request notifications for admins. It does not cache or change any page.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

const adminTabs = async () => (await self.clients.matchAll({ type: "window", includeUncontrolled: true })).filter((tab) => new URL(tab.url).pathname === "/admin");

self.addEventListener("push", (event) => {
  let alert = {};
  try { alert = event.data.json(); } catch { /* use the defaults */ }
  event.waitUntil((async () => {
    await self.registration.showNotification(alert.title || "New request on MindEase", {
      body: alert.body || "Open MindEase to see it.", icon: "/icon-192.png", badge: "/icon-192.png", tag: "mindease-request", renotify: true,
    });
    for (const tab of await adminTabs()) tab.postMessage({ type: "mindease-new-request" });
  })());
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil((async () => {
    const [tab] = await adminTabs();
    if (!tab) return self.clients.openWindow("/admin#messages");
    tab.postMessage({ type: "mindease-open-inquiries" });
    return tab.focus();
  })());
});
