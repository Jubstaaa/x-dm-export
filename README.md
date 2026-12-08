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

## Features

- **Encrypted chats supported**: works with X's new end-to-end encrypted Chat, plus older DMs
- **Export button inside X**: sits next to the call buttons and looks like part of X. Choose _with media_ or _without media_
- **Bulk export**: search your chats, select any or all, get one zip with a folder per chat
- **Three formats in every export**
    - `chat.html`: a readable chat view with bubbles, dates, reactions, media and links to shared posts, light and dark
    - `chat.json`: every message with sender, timestamp, reactions, media paths and shared links
    - `_chat.txt`: plain text, one line per message as `[date, time] Name: message`
- **Photos, GIFs and videos** your browser has downloaded, saved next to the chat
- **Shared posts and link cards** kept as links, so a post someone sent you opens on X
- **Group chats** with participant names and avatars
- **Zero data collection**: no servers, no accounts, no analytics. The extension sends nothing anywhere; the only requests are profile pictures loaded from X's image CDN

<p align="center">
  <img src="store/screenshot-chat-1280x800.png" alt="Export button next to the call buttons in an X chat, with the With media and Without media menu open" width="900" />
</p>

<p align="center">
  <img src="store/screenshot-popup-1280x800.png" alt="Toolbar popup listing chats with avatars, four selected and an export in progress" width="900" />
</p>

<p align="center">
  <img src="store/screenshot-export-1280x800.png" alt="Exported chat.html open in the browser, showing the conversation as chat bubbles" width="900" />
</p>

## Architecture

```mermaid
flowchart LR
    xapp[X web app] -->|decrypts and stores| opfs[(Origin Private File System)]
    opfs --> db[backups/chat_id.db]
    opfs --> media[decrypted-media-v2/]
    popup[Popup] -->|messages| content[Content script on x.com]
    button[In-chat export button] --> content
    content --> engine[chat-export: sql.js, renderers, fflate]
    db & media --> engine
    engine --> zip[Zip in Downloads]
```

X's encrypted chats are decrypted inside the browser, so anything reading network traffic sees only ciphertext. X's web app keeps a local SQLite database of the decrypted chats and media in the Origin Private File System; the content script opens it with [sql.js](https://github.com/sql-js/sql.js), renders HTML, JSON and text, and builds the zip in the page with [fflate](https://github.com/101arrowz/fflate).

- It reads only the message, user, reaction and attachment tables, never the tables X uses for encryption keys.
- The in-chat button is a clone of X's own call button, so it matches X in light and dark mode.
- An export contains what X has synced to this browser: for a chat's full history, open it on x.com and scroll to the beginning first.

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

## Usage

### Opening your export

The export is a zip file saved wherever your browser saves downloads, usually the Downloads folder (press `Ctrl+J`, or `⌘⇧J` on Mac, to see it), named `x-chat-<name>-<date>.zip` for one chat or `x-chats-<date>.zip` for several. Unzip it first, then open `chat.html` in your browser (in a multi-chat export, each chat has its own folder with its own `chat.html`). Opening `chat.html` straight from inside the zip leaves the media behind.

To save a chat as PDF or paper, open `chat.html` and press `Ctrl+P` (`⌘P` on Mac). Every page of the chat prints, with the same bubbles as on screen.

## Development

The first `docker compose up --watch` also installs the lefthook `pre-push` hook, which runs `bun run verify` (format, lint, typecheck, test, knip, jscpd, depcruise and build) in the container before every push; if the hook is missing, write it with `docker compose run --rm dev bunx lefthook install`. Run the same checks by hand with:

```bash
docker compose run --rm dev bun run verify
```

## Deployment

release-please opens the release pull request; merging it runs `release.yml`, which builds the extension, attaches the zip to the GitHub release and submits it to the Chrome Web Store through the `chrome-web-store` action of deploy-actions.

## Privacy

DM Export for X does not collect, transmit, or store any data. Everything happens in your browser, and the export is saved to your Downloads folder. No analytics. No telemetry. No accounts. See [PRIVACY.md](PRIVACY.md).

## Disclaimer

Not affiliated with or endorsed by X Corp. The extension reads data X stores in your own browser; if X changes that storage, it may need an update. Please [open an issue](https://github.com/Jubstaaa/x-dm-export/issues) if something breaks.

## License

[MIT](LICENSE)
