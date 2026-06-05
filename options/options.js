const defaults = {
  amazonEnabled: true,
  walmartEnabled: true,
  targetEnabled: true,
};

const status = document.getElementById('status');

async function load() {
  const settings = await chrome.storage.local.get(defaults);
  for (const key of Object.keys(defaults)) {
    const input = document.getElementById(key);
    input.checked = settings[key] !== false;
    input.addEventListener('change', async () => {
      await chrome.storage.local.set({ [key]: input.checked });
      status.textContent = 'Saved';
      window.setTimeout(() => { status.textContent = ''; }, 1200);
    });
  }
}

load();
