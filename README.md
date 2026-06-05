# Sister's Local Intercept

Chrome Manifest v3 extension that watches Amazon, Walmart, and Target search pages, then offers Vermont-made alternatives from Sister's above the native search results. It does not block results, reorder results, inject ads, or show modals. The banner is inline and dismissible for the current browser session.

## Load Unpacked In Chrome

1. Open `chrome://extensions`.
2. Turn on Developer mode.
3. Click Load unpacked.
4. Select this folder: `/Users/eloisestout/Projects/sisters-intercept-extension`.
5. Pin the extension if you want quick access to the on/off toggle.

## Test URLs

These should show the banner when Sister's has live matches from the public intercept API:

- `https://www.amazon.com/s?k=maple+syrup`
- `https://www.walmart.com/search?q=oil+painting`
- `https://www.target.com/s?searchTerm=vermont+eggs`

The extension only renders a banner when the API returns one or more matches. Empty results are silent by design.

## Settings

Open the extension options page to disable interception per site:

- Enable on Amazon
- Enable on Walmart
- Enable on Target

Site settings are stored in `chrome.storage.local`. Search response caching and dismissals are stored in `chrome.storage.session`, so they reset with a new browser session.

## Chrome Web Store Draft

### Store Listing Title

Sister's Local Intercept

### Short Description

Find Vermont-made alternatives while searching Amazon, Walmart, and Target.

### Long Description

Sister's Local Intercept helps shoppers discover Vermont-made alternatives while browsing the search pages they already use. When you search Amazon, Walmart, or Target, the extension quietly checks Sister's for relevant local makers and products. If there is a match, it places a small banner above the search results with a direct link to buy from the maker.

The extension is intentionally lightweight. It does not block search results, change result ordering, inject ads, open popups, or collect browsing history for resale. It only reads supported search result URLs, extracts the search query, and asks Sister's for matching Vermont-made alternatives.

Use the options page to disable the extension on Amazon, Walmart, or Target. You can also turn the extension off entirely from the toolbar popup.

### Screenshot Placeholders

1. Amazon search for maple syrup with Sister's banner above results.
2. Walmart search for oil painting with a Vermont maker card.
3. Target search for Vermont eggs with the inline banner visible.
4. Options page showing per-site toggles.

## Development Notes

No build tooling is required for v0.1.0. Edit the files directly and reload the unpacked extension in Chrome.
