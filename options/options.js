const table = document.querySelector("#scripts")

const events = [
  {
    name: "Left click",
    action: "leftClick",
  },
  {
    name: "Middle click",
    action: "middleClick",
  },
  {
    name: "On load",
    action: "onLoad",
  }
]

function buildRow(script = {}) {
  const tr = document.createElement("tr");
  tr.className = "script";

  const urlInput = document.createElement("input");
  urlInput.className = "url";
  urlInput.value = script.url ?? "";

  const scriptArea = document.createElement("textarea");
  scriptArea.className = "script";
  scriptArea.value = script.script ?? "";

  const eventSelect = document.createElement("select");
  eventSelect.className = "event";
  eventSelect.append(new Option("", ""));
  for (const event of events) {
    eventSelect.append(new Option(event.name, event.action));
  }
  eventSelect.value = script.event ?? "";

  const deleteBtn = document.createElement("button");
  deleteBtn.type = "button";
  deleteBtn.className = "delete";
  deleteBtn.textContent = "X";
  deleteBtn.addEventListener("click", deleteRow);

  for (const cell of [urlInput, scriptArea, eventSelect, deleteBtn]) {
    const td = document.createElement("td");
    td.append(cell);
    tr.append(td);
  }

  return tr;
}

function saveOptions(e) {
  const rows = table.querySelectorAll("tbody tr.script")
  const scripts = []
  for (let i = 0; i < rows.length; i++) {
    scripts.push({
      event: rows[i].querySelector(`select.event`).value,
      script: rows[i].querySelector(`textarea.script`).value,
      url: rows[i].querySelector(`input.url`).value
    })
  }

  e.preventDefault();
  const saveButton = document.querySelector("#scripts-form button[type='submit']")
  browser.storage.sync.set({
    scripts: scripts
  }).then(() => {
    saveButton.textContent = "Saved ✓";
    setTimeout(() => {
      saveButton.textContent = "Save";
    }, 2000);
  }).catch((error) => {
    saveButton.textContent = "Save failed";
    console.error("Failed to save scripts", error);
    setTimeout(() => {
      saveButton.textContent = "Save";
    }, 2000);
  });
}

function restoreOptions() {
  function displayTable(result) {
    const scripts = result.scripts || []
    for (const script of scripts) {
      table.querySelector("tbody").append(buildRow(script))
    }
  }

  function onError(error) {
    console.log(`Error: ${error}`);
  }

  let getting = browser.storage.sync.get("scripts");
  getting.then(displayTable, onError);
}

document.addEventListener("DOMContentLoaded", restoreOptions);
document.querySelector("form#scripts-form").addEventListener("submit", saveOptions);

document.querySelector("#add-row").addEventListener("click", function () {
  table.querySelector("tbody").append(buildRow())
})

function deleteRow(e) {
  e.target.closest('tr').remove()
}

document.querySelector('#export').addEventListener("click", function() {
  function sendJson(result) {
    const blob = new Blob([JSON.stringify(result.scripts)], {type: "text/plain;charset=utf-8"})

    let href = window.URL.createObjectURL(blob)

    let a = document.createElement('a')
    a.download = 'prefs.json'
    a.href = href

    document.body.appendChild(a)
    a.click()

    // revoke after a tick: revoking synchronously right after click()
    // can cancel the download in some browsers
    setTimeout(() => URL.revokeObjectURL(href), 1000)

    document.body.removeChild(a)
  }

  function onError(error) {
    console.log(`Error: ${error}`);
  }

  let getting = browser.storage.sync.get("scripts");
  getting.then(sendJson, onError);
})

document.querySelector('#import-file').addEventListener('change', function(e) {
  const reader = new FileReader();
  reader.onload = () => {
    let parsed
    try {
      parsed = JSON.parse(reader.result)
    } catch (e) {
      console.error("Failed to parse the JSON file", e)
      alert("Failed to parse the JSON file")
      return
    }

    for (let i = 0; i < parsed.length; i++) {
      if (
        !parsed[i].event
        || !parsed[i].script
        || !parsed[i].url
      ) {
        alert("Invalid row found")
        console.error("Invalid row found", parsed[i])
        return
      }
    }

    browser.storage.sync.set({
      scripts: parsed
    });
    window.location.reload()
  }

  reader.onerror = () => {
    console.log("Unable to read.")
  }
  reader.readAsText(e.target.files[0])
})

// Theme choice is stored per device (storage.local), and applied immediately
// on change so no save click is needed.
const themeSelect = document.querySelector("#theme")

function applyTheme(theme) {
  document.documentElement.dataset.theme = theme
}

browser.storage.local.get("theme").then((result) => {
  const theme = result.theme ?? "light"
  applyTheme(theme)
  themeSelect.value = theme
})

themeSelect.addEventListener("change", () => {
  browser.storage.local.set({ theme: themeSelect.value })
  applyTheme(themeSelect.value)
})
