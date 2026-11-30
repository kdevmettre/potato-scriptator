// In-page toast notifications, shown in the top-right corner of the page so
// they stay visible even when the browser is fullscreen. The background
// script relays toasts here with tabs.sendMessage({ type: "toast", ... }).

let container = null;

function getContainer() {
  if (container) {
    return container;
  }
  container = document.createElement("div");
  container.dataset.scriptatorToasts = "";
  Object.assign(container.style, {
    position: "fixed",
    top: "12px",
    right: "12px",
    zIndex: "2147483647",
    display: "flex",
    flexDirection: "column",
    gap: "8px",
    width: "280px"
  });
  const host = document.body ?? document.documentElement;
  host.appendChild(container);
  return container;
}

const ACCENTS = {
  success: "#4caf7d",
  error: "#e5484d"
};

// Follows the theme chosen on the options page (storage.local, defaulting
// to light); storage.onChanged keeps already-open pages in sync.
const PALETTES = {
  light: {
    background: "#ffffff",
    color: "#24292e",
    shadow: "0 4px 16px rgba(0, 0, 0, 0.12)"
  },
  dark: {
    background: "#1f2430",
    color: "#f2f4f8",
    shadow: "0 4px 16px rgba(0, 0, 0, 0.35)"
  }
};

let theme = "light";

browser.storage.local.get("theme").then((result) => {
  theme = result.theme ?? "light";
});

browser.storage.onChanged.addListener((changes, area) => {
  if (area === "local" && changes.theme) {
    theme = changes.theme.newValue;
  }
});

function showToast(title, message, kind = "success") {
  const toast = document.createElement("div");
  const accent = kind === "error" ? ACCENTS.error : ACCENTS.success;
  const palette = PALETTES[theme] ?? PALETTES.light;
  Object.assign(toast.style, {
    background: palette.background,
    color: palette.color,
    borderLeft: `4px solid ${accent}`,
    padding: "10px 12px",
    borderRadius: "8px",
    boxShadow: palette.shadow,
    font: "13px/1.4 system-ui, sans-serif",
    wordBreak: "break-word",
    cursor: "pointer"
  });
  const heading = document.createElement("div");
  heading.style.fontWeight = "bold";
  heading.textContent = `🥔 ${title}`;
  const body = document.createElement("div");
  body.textContent = message;
  toast.append(heading, body);
  toast.addEventListener("click", () => toast.remove());
  getContainer().append(toast);
  setTimeout(() => toast.remove(), 5000);
}

browser.runtime.onMessage.addListener((message) => {
  if (message.type === "toast") {
    showToast(message.title, message.message, message.kind);
  }
});
