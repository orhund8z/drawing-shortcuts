# Drawing Shortcuts for Google Docs™

Single-key shortcuts and ready-made system design shapes for the drawing window in Google Docs™.

**[Install from the Chrome Web Store](https://chromewebstore.google.com/detail/bbfiobpdhjfbfmpaeeepngjjaglilpho)** · [Watch the 43-second demo](https://www.youtube.com/watch?v=8nqj6Wk2N4Q)

![A system design diagram drawn with the shortcuts](docs/store/screenshot-1-system-design.png)

It works in **Insert > Drawing > New** inside a document, and in standalone drawings at `docs.google.com/drawings`.

## Shortcuts

| Key | Tool | Key | Tool |
|---|---|---|---|
| `V` | Select | `L` | Line |
| `R` | Rectangle | `P` | Scribble |
| `D` | Diamond | `T` | Text box |
| `O` | Oval | `N` | Note |
| `A` | Arrow | `E` | Eraser |
| `C` | Connector | `X` | Show or hide system design components |
| `?` | Help, and turn shortcuts on or off | `Esc` | Cancel |

Arrow and Connector end with an arrowhead in the direction you draw. Line is always plain. You can still change the ends of any line from Google's toolbar afterwards.

### System design components

Press `X` to show the components. Press a number, then click the canvas. Press the number twice to place several, and `Esc` to stop.

| Key | Component | Key | Component |
|---|---|---|---|
| `1` | User | `6` | Service |
| `2` | DNS | `7` | Cache |
| `3` | CDN | `8` | Database |
| `4` | Load Balancer | `9` | Queue |
| `5` | API Gateway | `0` | Object Storage |

Shortcuts pause while you type in a shape. If a shape is selected but you are not typing yet, start with a capital letter to type into it.

## Install

Install it from the [Chrome Web Store](https://chromewebstore.google.com/detail/bbfiobpdhjfbfmpaeeepngjjaglilpho), then reload any open Google Docs tabs.

### From source

1. Download or clone this repository.
2. Open `chrome://extensions`.
3. Turn on **Developer mode**.
4. Click **Load unpacked** and select the repository folder.
5. Reload any open Google Docs tabs.

## Privacy

The extension requests no special permissions, makes no network requests and collects no data. It runs only on Google Docs and Google Drawings pages. Two settings (components shown, shortcuts on or off) are kept in the browser's local storage. See the [privacy policy](PRIVACY.md).

## Development

There is no build step: `content.js` is the whole extension. To change keys, labels or colours, edit `TOOLS` and `COMPONENTS` at the top of that file.

```sh
npm install
npm test          # needs Google Chrome installed
npm run package   # writes dist/drawing-shortcuts-<version>.zip
```

The tests use a small imitation of Google's drawing window, so they catch logic errors but **not** changes made by Google. Before each release, check on a real drawing:

1. Press each tool key and draw one item.
2. Place all ten components.
3. Erase a shape.
4. Make the window narrow and confirm that the top panel stays centred.
5. Repeat step 1 at `docs.google.com/drawings`.

## Known limits

Google has no public API for this window, so the extension operates the visible toolbar. If Google changes it, some shortcuts can stop working until an update. A message appears when that happens. Please [open an issue](https://github.com/orhund8z/drawing-shortcuts/issues) with its text.

## Author and license

Made by Orhun Dalabasmaz. Released under the [MIT License](LICENSE).

Google Docs is a trademark of Google LLC. Use of this trademark is subject to Google Permissions. This project is not affiliated with or endorsed by Google.
