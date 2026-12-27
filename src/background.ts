// Minimal background service worker.
//
// Besides being a sensible hook for future lifecycle/omnibox work, its presence
// gives the extension a service worker whose URL Playwright uses to discover
// the extension id during end-to-end tests.
chrome.runtime.onInstalled.addListener(({ reason }) => {
  console.info(`[loglett] installed (${reason})`)
})
