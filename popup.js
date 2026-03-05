const STYLE_ID = "__furigana_hidden_style__";

const toggle = document.getElementById("hideRubyToggle");
const status = document.getElementById("status");

let activeTabId = null;

function setStatus(text) {
  status.textContent = text;
}

function canInjectIntoUrl(url) {
  if (!url) return false;
  return !(
    url.startsWith("chrome://") ||
    url.startsWith("edge://") ||
    url.startsWith("about:") ||
    url.startsWith("chrome-extension://")
  );
}

async function getActiveTab() {
  const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
  return tabs[0];
}

async function isFuriganaHidden(tabId) {
  const [{ result }] = await chrome.scripting.executeScript({
    target: { tabId },
    func: (styleId) => Boolean(document.getElementById(styleId)),
    args: [STYLE_ID]
  });
  return Boolean(result);
}

async function setFuriganaHidden(tabId, hidden) {
  const [{ result }] = await chrome.scripting.executeScript({
    target: { tabId },
    func: (styleId, hide) => {
      let style = document.getElementById(styleId);
      if (hide) {
        if (!style) {
          style = document.createElement("style");
          style.id = styleId;
          style.textContent = "ruby rt { display: none !important; }";
          document.documentElement.appendChild(style);
        }
      } else if (style) {
        style.remove();
      }
      return Boolean(document.getElementById(styleId));
    },
    args: [STYLE_ID, hidden]
  });
  return Boolean(result);
}

async function init() {
  try {
    const tab = await getActiveTab();
    if (!tab?.id || !canInjectIntoUrl(tab.url)) {
      toggle.disabled = true;
      setStatus("This page does not allow extension scripting.");
      return;
    }

    activeTabId = tab.id;
    const hidden = await isFuriganaHidden(activeTabId);
    toggle.checked = hidden;
    setStatus(hidden ? "Furigana is hidden." : "Furigana is visible.");
  } catch (error) {
    toggle.disabled = true;
    setStatus("Could not access this tab.");
  }
}

toggle.addEventListener("change", async () => {
  if (activeTabId === null) return;

  const targetState = toggle.checked;
  try {
    const appliedState = await setFuriganaHidden(activeTabId, targetState);
    toggle.checked = appliedState;
    setStatus(appliedState ? "Furigana is hidden." : "Furigana is visible.");
  } catch (error) {
    toggle.checked = !targetState;
    setStatus("Toggle failed on this page.");
  }
});

init();
