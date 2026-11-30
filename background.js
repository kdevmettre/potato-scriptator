// In Firefox MV3, "userScripts" is an optional-only permission: it must be
// granted before the browser.userScripts namespace becomes usable. Firefox
// only accepts permissions.request() from a top-level extension document,
// so instead of prompting in-page, the user enables it once from the
// extension's page in about:addons; toasts here point them there.
function hasUserScriptsPermission() {
  return browser.permissions.contains({ permissions: ["userScripts"] });
}

function notify(tabId, kind, title, message) {
  browser.tabs.sendMessage(tabId, { type: "toast", kind, title, message })
    .catch((error) => console.error("Failed to show toast", error));
}

function runScript(tabId, code, url) {
  browser.userScripts.execute({
    target: { tabId },
    js: [{ code }],
    injectImmediately: true
  })
    .then(() => notify(tabId, "success", "Script executed", `A script ran on ${url}`))
    .catch((error) => {
      console.error("Failed to execute script", error)
      notify(tabId, "error", "Script failed", String(error.message ?? error))
    })
}

// Runs every stored script matching the event kind (click or page load) and
// the page URL, reporting failures to the user via toasts.
function runMatchingScripts(tabId, scripts, eventKind, pageUrl) {
  for (let script of scripts) {
    let reg
    try {
      reg = new RegExp(script.url)
    } catch (error) {
      console.error("Failed to parse URL", error)
      notify(tabId, "error", "Invalid script URL", `Could not parse ${script.url}`)
      continue
    }
    if (script.event !== eventKind || !reg.test(pageUrl)) {
      continue
    }
    runScript(tabId, script.script, script.url)
  }
}

const CLICK_EVENTS = {
  0: "leftClick",
  1: "middleClick"
}

browser.action.onClicked.addListener((tab, onClickData) => {
  const clickEvent = CLICK_EVENTS[onClickData.button]
  if (!clickEvent) {
    return
  }

  const scriptsStored = browser.storage.sync.get("scripts")
  let url = browser.tabs
    .query({
      active: true,
      lastFocusedWindow: true
    })
    .then(([tab]) => tab.url)

  Promise.all([hasUserScriptsPermission(), scriptsStored, url]).then((values) => {
    const [granted, data, pageUrl] = values
    if (!granted) {
      // Firefox only accepts permissions.request() from a top-level
      // extension document, so the user grants this once from the
      // extension's page in about:addons instead.
      notify(tab.id, "error", "Permission needed", "Enable user scripts in about:addons → Extensions → Potato scriptator → Permissions.")
      return
    }
    runMatchingScripts(tab.id, data.scripts || [], clickEvent, pageUrl)
  }).catch((error) => {
    console.error("Failed to read scripts", error)
    notify(tab.id, "error", "Failed to read scripts", String(error.message ?? error))
  })
})

browser.tabs.onUpdated.addListener((tabId, changeInfo, tabInfo) => {
  if (changeInfo.status !== 'complete') {
    return
  }
  browser.permissions.contains({ permissions: ["userScripts"] })
    .then((granted) => {
      if (!granted) {
        console.error("The userScripts permission is not granted yet; enable it in about:addons → Extensions → Potato scriptator → Permissions.")
        notify(tabId, "error", "Permission needed", "Enable user scripts in about:addons → Extensions → Potato scriptator → Permissions.")
        return
      }
      return browser.storage.sync.get("scripts").then((data) => {
        runMatchingScripts(tabId, data.scripts || [], 'onLoad', tabInfo.url)
      })
    })
    .catch((error) => {
      console.error("Failed to read scripts", error)
      notify(tabId, "error", "Failed to read scripts", String(error.message ?? error))
    })
})
