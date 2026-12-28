# Chrome Web Store listing

**Name:** Drawing Shortcuts for Google Docs™

**Summary:** Single-key shortcuts and ready-made system design shapes for the drawing window in Google Docs™.

**Description:**

Draw faster in Google Docs™. Press one key to pick a tool instead of opening menus.

- V select, R rectangle, D diamond, O oval
- A arrow, C connector, L line, P scribble
- T text box, N note, E eraser
- Press X for system design components: user, DNS, CDN, load balancer, API gateway, service, cache, database, queue and object storage. Press a number and click the canvas to place a shape with its colour and label.
- Press ? for help, or to turn the shortcuts off.

Works in Insert > Drawing > New and in standalone Google Drawings™.

No special permissions, no network requests, no data collection. Open source: https://github.com/orhund8z/drawing-shortcuts

Made by Orhun Dalabasmaz.

Google Docs and Google Drawings are trademarks of Google LLC. Use of these trademarks is subject to Google Permissions. This extension is not affiliated with or endorsed by Google.

**Single purpose:** Adds keyboard shortcuts and ready-made shapes to the Google Docs drawing window.

**Host access justification:** The content script runs only on docs.google.com/document and docs.google.com/drawings, because the Google drawing window opens there. It needs access to these pages to find the drawing toolbar and canvas, respond to shortcut keys while the drawing window is open, select the matching drawing tool, and place shapes. All of this happens locally. No page content, key presses or other user data is saved or transmitted, and the extension makes no network requests.

**Data use:** No user data is collected or transmitted.

**Privacy policy:** https://github.com/orhund8z/drawing-shortcuts/blob/main/PRIVACY.md

**Category:** Workflow & Planning

**Support:** https://github.com/orhund8z/drawing-shortcuts/issues

**Images** (in `docs/store/`): `screenshot-1-system-design.png`, `screenshot-2-flowchart.png`, `screenshot-3-help.png` (1280x800, in this order) and `promo-440x280.png` (small promo tile).

**Store page:** https://chromewebstore.google.com/detail/bbfiobpdhjfbfmpaeeepngjjaglilpho

**Video:** https://www.youtube.com/watch?v=8nqj6Wk2N4Q
