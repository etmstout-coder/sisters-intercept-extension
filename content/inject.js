const SITE_SETTINGS = {
  'www.amazon.com': { key: 'amazonEnabled', param: 'k', resultSelectors: ['[data-component-type="s-search-result"]', '.s-main-slot', '#search'] },
  'www.walmart.com': { key: 'walmartEnabled', param: 'q', resultSelectors: ['[data-testid="item-stack"]', '[data-testid="search-result-gridview-items"]', 'main'] },
  'www.target.com': { key: 'targetEnabled', param: 'searchTerm', resultSelectors: ['[data-test="product-grid"]', '[data-test="@web/site-top-of-funnel/ProductCardWrapper"]', 'main'] },
};

const dismissedKey = (hostname) => `dismissed:${hostname}`;
const state = { lastUrl: '', observer: null };

function getSearchContext() {
  const url = new URL(window.location.href);
  const hostname = url.hostname;
  const site = SITE_SETTINGS[hostname];
  if (!site) return null;

  const pathname = url.pathname;
  const isSearchPage =
    (hostname === 'www.amazon.com' && pathname.includes('/s') && url.searchParams.has('k')) ||
    (hostname === 'www.walmart.com' && pathname.startsWith('/search') && url.searchParams.has('q')) ||
    (hostname === 'www.target.com' && pathname.startsWith('/s') && url.searchParams.has('searchTerm'));

  if (!isSearchPage) return null;

  const query = (url.searchParams.get(site.param) || '').trim();
  if (!query) return null;

  return { hostname, site, query };
}

async function isEnabled(context) {
  const settings = await chrome.storage.local.get({ [context.site.key]: true, extensionEnabled: true });
  return settings.extensionEnabled !== false && settings[context.site.key] !== false;
}

function priceLabel(cents) {
  if (typeof cents !== 'number') return '';
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: cents % 100 === 0 ? 0 : 2,
  }).format(cents / 100);
}

function categoryGuess(match, query) {
  const text = `${match.product_name || ''} ${query}`.toLowerCase();
  if (/syrup|jam|egg|bread|tea|maple|food|produce|herb/.test(text)) return 'pantry goods';
  if (/paint|print|art|card/.test(text)) return 'art';
  if (/mug|ceramic|candle|home|garden/.test(text)) return 'home goods';
  if (/jewelry|necklace|earring|wear/.test(text)) return 'wearable goods';
  return 'alternatives';
}

function createElement(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text) element.textContent = text;
  return element;
}

function findInsertionTarget(site) {
  for (const selector of site.resultSelectors) {
    const node = document.querySelector(selector);
    if (node) return node;
  }
  return document.querySelector('main') || document.body;
}

function removeExistingBanner() {
  document.getElementById('sisters-local-intercept')?.remove();
}

function renderBanner(context, matches) {
  removeExistingBanner();
  const topMatch = matches[0];
  if (!topMatch) return;

  const banner = createElement('section', 'sli-banner');
  banner.id = 'sisters-local-intercept';
  banner.setAttribute('aria-label', "Sister's Vermont alternatives");

  const closeButton = createElement('button', 'sli-dismiss', 'x');
  closeButton.type = 'button';
  closeButton.setAttribute('aria-label', "Dismiss Sister's alternatives");
  closeButton.addEventListener('click', async () => {
    await chrome.storage.session.set({ [dismissedKey(context.hostname)]: true });
    banner.remove();
  });

  const logo = document.createElement('img');
  logo.className = 'sli-logo';
  logo.src = chrome.runtime.getURL('content/sisters-logo.svg');
  logo.alt = "Sister's";

  const intro = createElement('div', 'sli-intro');
  const eyebrow = createElement('p', 'sli-eyebrow', "Sister's Local Intercept");
  const headline = createElement('h2', 'sli-headline', `Vermont makers sell ${categoryGuess(topMatch, context.query)}.`);
  const copy = createElement('p', 'sli-copy', 'Made in Vermont, direct from the maker.');
  intro.append(eyebrow, headline, copy);

  const card = createElement('article', 'sli-card');
  if (topMatch.image_url) {
    const image = document.createElement('img');
    image.className = 'sli-product-image';
    image.src = topMatch.image_url;
    image.alt = topMatch.product_name || topMatch.maker_name || 'Vermont-made product';
    card.append(image);
  }

  const details = createElement('div', 'sli-details');
  const productName = createElement('h3', 'sli-product-name', topMatch.product_name || topMatch.maker_name || 'Vermont maker');
  const maker = createElement('p', 'sli-maker', [topMatch.maker_name, topMatch.maker_town].filter(Boolean).join(' / '));
  const price = priceLabel(topMatch.price_cents);
  if (price) maker.append(document.createTextNode(` / ${price}`));
  details.append(productName, maker);

  const actions = createElement('div', 'sli-actions');
  if (topMatch.product_url) {
    const buy = createElement('a', 'sli-button', 'Buy direct');
    buy.href = topMatch.product_url;
    buy.target = '_blank';
    buy.rel = 'noopener noreferrer';
    actions.append(buy);
  }

  if (matches.length > 1) {
    const more = createElement('a', 'sli-more', `See ${matches.length - 1} more on Sister's`);
    more.href = `https://www.sisters.delivery/shop?q=${encodeURIComponent(context.query)}`;
    more.target = '_blank';
    more.rel = 'noopener noreferrer';
    actions.append(more);
  }

  details.append(actions);
  card.append(details);
  banner.append(closeButton, logo, intro, card);

  const target = findInsertionTarget(context.site);
  target.parentNode?.insertBefore(banner, target);
}

async function run() {
  const context = getSearchContext();
  removeExistingBanner();
  if (!context) return;
  if (!(await isEnabled(context))) return;

  const dismissed = await chrome.storage.session.get({ [dismissedKey(context.hostname)]: false });
  if (dismissed[dismissedKey(context.hostname)]) return;

  chrome.runtime.sendMessage({ action: 'search', query: context.query }, (response) => {
    if (chrome.runtime.lastError || !response?.ok) return;
    const matches = response.payload?.matches || [];
    if (matches.length > 0) renderBanner(context, matches);
  });
}

function watchUrlChanges() {
  if (state.observer) state.observer.disconnect();
  state.lastUrl = window.location.href;
  state.observer = new MutationObserver(() => {
    if (state.lastUrl === window.location.href) return;
    state.lastUrl = window.location.href;
    window.setTimeout(run, 250);
  });
  state.observer.observe(document.documentElement, { childList: true, subtree: true });
}

run();
watchUrlChanges();
