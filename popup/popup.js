const input = document.getElementById('extensionEnabled');

async function load() {
  const settings = await chrome.storage.local.get({ extensionEnabled: true });
  input.checked = settings.extensionEnabled !== false;
  input.addEventListener('change', () => {
    chrome.storage.local.set({ extensionEnabled: input.checked });
  });
}

load();
