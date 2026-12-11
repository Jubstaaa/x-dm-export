# DM Export for X

Chrome extension that exports your X (Twitter) DMs, including the new end-to-end encrypted chats, in one click.

X moved DMs to encrypted Chat and left no way to save them. DM Export for X reads the chats your browser already decrypted and turns them into files you keep: a readable HTML page, JSON and plain text, with photos and videos.

<img src="public/icon-128.png" width="96" height="96" alt="DM Export for X" />

[**Add to Chrome, it's free**](https://chromewebstore.google.com/detail/nlchikgekgmcjmhoikpbcgajohddddfa) · [MIT license](LICENSE)

<p align="center">
  <img src="store/screenshot-hero-1280x800.png" alt="DM Export for X" />
</p>

DM Export for X is a Chrome extension that saves your X chats to your computer. Open a conversation and click the download button next to the call buttons, or select any number of chats from the toolbar and export them all at once.

Built for anyone who doesn't want years of conversations to live only inside X: keeping memories, backing up work threads, or leaving the platform.

## Getting started

### From the Chrome Web Store

[**Install DM Export for X from the Chrome Web Store →**](https://chromewebstore.google.com/detail/nlchikgekgmcjmhoikpbcgajohddddfa)

One click, no setup. Works on any Chromium-based browser (Chrome, Edge, Brave, Arc).

### From GitHub releases

1. Download the latest `x-dm-export-vX.Y.Z.zip` from [Releases](https://github.com/Jubstaaa/x-dm-export/releases/latest) and unzip it
2. Open `chrome://extensions` and enable **Developer mode** (top-right toggle)
3. Click **Load unpacked** and select the unzipped folder

Works on any Chromium-based browser (Chrome, Edge, Brave, Arc).

### From source

Requires Docker only.

```bash
git clone git@github.com:Jubstaaa/x-dm-export.git
cd x-dm-export
docker compose up --watch
```

This installs the dependencies inside the container and runs `vite build --watch`, which writes the extension to `dist/` on the host and rebuilds it on every save. Load the `dist/` folder as an unpacked extension, and press the reload button on its card after a rebuild. Loading the extension is the one step that stays on the host, because the browser runs there.

The first `docker compose up --watch` also installs the lefthook hooks, which run ESLint and Prettier on the staged files before each commit and `typecheck` before each push, in the container; if the hooks are missing, write them with `docker compose run --rm dev bunx lefthook install`. Run the full checks by hand with:

```bash
docker compose run --rm dev bun run verify
```

## Usage

Open a conversation on x.com and click the download button next to the call buttons, then choose _with media_ or _without media_. To export several chats, open the extension from the toolbar on any x.com page, search and select the chats, and export them into one zip with a folder per chat.

<p align="center">
  <img src="store/screenshot-chat-1280x800.png" alt="Export button next to the call buttons in an X chat, with the With media and Without media menu open" width="900" />
</p>

<p align="center">
  <img src="store/screenshot-popup-1280x800.png" alt="Toolbar popup listing chats with avatars, four selected and an export in progress" width="900" />
</p>

Every export contains:

- `chat.html`: a readable chat view with bubbles, dates, reactions, media and links to shared posts, light and dark
- `chat.json`: every message with sender, timestamp, reactions, media paths and shared links
- `_chat.txt`: plain text, one line per message as `[date, time] Name: message`
- `media/`: the photos, GIFs and videos your browser has downloaded, when you export with media

It works with X's end-to-end encrypted Chat and older DMs, including group chats. An export contains what X has synced to this browser: for a chat's full history, open it on x.com and scroll to the beginning first.

<p align="center">
  <img src="store/screenshot-export-1280x800.png" alt="Exported chat.html open in the browser, showing the conversation as chat bubbles" width="900" />
</p>

### Opening your export

The export is a zip file saved wherever your browser saves downloads, usually the Downloads folder (press `Ctrl+J`, or `⌘⇧J` on Mac, to see it), named `x-chat-<name>-<date>.zip` for one chat or `x-chats-<date>.zip` for several. Unzip it first, then open `chat.html` in your browser (in a multi-chat export, each chat has its own folder with its own `chat.html`). Opening `chat.html` straight from inside the zip leaves the media behind.

To save a chat as PDF or paper, open `chat.html` and press `Ctrl+P` (`⌘P` on Mac). Every page of the chat prints, with the same bubbles as on screen.

## Deployment

release-please opens the release pull request; merging it runs `release.yml`, which builds the extension, attaches the zip to the GitHub release and submits it to the Chrome Web Store through the `chrome-web-store` action of deploy-actions.

## Privacy

DM Export for X does not collect, transmit, or store any data. Everything happens in your browser, and the export is saved to your Downloads folder. No analytics. No telemetry. No accounts. See [PRIVACY.md](PRIVACY.md).

X decrypts your chats inside the browser and keeps a local SQLite copy of them, with the decrypted media, in the Origin Private File System. The content script opens that copy with [sql.js](https://github.com/sql-js/sql.js) and builds the zip in the page; it reads only the message, user, reaction and attachment tables, never the tables X uses for encryption keys. The only network requests are profile pictures loaded from X's image CDN (`pbs.twimg.com`).

Not affiliated with or endorsed by X Corp. If X changes how it stores chats, the extension may need an update: please [open an issue](https://github.com/Jubstaaa/x-dm-export/issues) if something breaks.

## License

[MIT](LICENSE)
