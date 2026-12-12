# DM Export for X Privacy Policy

**Last updated:** 2026-12-12

DM Export for X is a Chrome extension that exports your X (Twitter) direct messages to files on your computer. This policy describes what data it handles.

## Summary

DM Export for X does not collect, transmit, sell or share any data. Everything happens inside your browser. The extension makes no network requests of its own.

## What the extension reads

When you click an export button, the extension reads, on `x.com` only:

- The chat database that X's web app stores in your browser's Origin Private File System: conversations, messages, senders, reactions and attachment records
- The media files X's web app has already decrypted and stored next to that database
- The account id in X's `twid` cookie, so that it opens the chat database of the account you are signed in to and not another account's

It does not read the tables X uses to store encryption keys.

## What the extension stores

Nothing. It keeps no settings, history or copies of your messages. The exported zip is saved to your Downloads folder like any other download, and it is yours.

## Network access

The extension sends nothing anywhere. Two things load images from X's own image CDN (`pbs.twimg.com`), the same images x.com shows you:

- The popup shows profile pictures of your chats.
- An exported `chat.html` links to the other person's profile picture, so opening that file while online loads that one image from X. The messages, photos and videos in the export are local files.

## Permissions

- Host access to `https://x.com/*`: to run the content script that adds the export button and reads your local chat data, and to let the popup talk to the x.com tab you are on

The extension asks for no other permissions.

## Open source

The full source code is at [github.com/Jubstaaa/x-dm-export](https://github.com/Jubstaaa/x-dm-export). You can check every claim above by reading it.

## Contact

Open an issue at [github.com/Jubstaaa/x-dm-export/issues](https://github.com/Jubstaaa/x-dm-export/issues).
