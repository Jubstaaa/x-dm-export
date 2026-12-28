# Changelog

## [0.3.1](https://github.com/Jubstaaa/x-dm-export/compare/v0.3.0...v0.3.1) (2026-12-28)


### Bug Fixes

* export every attachment of a message ([#146](https://github.com/Jubstaaa/x-dm-export/issues/146)) ([996a77a](https://github.com/Jubstaaa/x-dm-export/commit/996a77ab8db38a234400dfdcc2d120135a533ca8))

## [0.3.0](https://github.com/Jubstaaa/x-dm-export/compare/v0.2.1...v0.3.0) (2026-12-13)


### Features

* run local development in Docker ([#100](https://github.com/Jubstaaa/x-dm-export/issues/100)) ([d8c833d](https://github.com/Jubstaaa/x-dm-export/commit/d8c833dde631f86e3d865de536da958c44d8b86f))


### Bug Fixes

* export the signed-in account's chats, not the latest database ([#118](https://github.com/Jubstaaa/x-dm-export/issues/118)) ([59472a7](https://github.com/Jubstaaa/x-dm-export/commit/59472a77b6808eb78325b4e0d5f931d9ee7ebae4))
* export what X has saved and show the result next to the button ([#113](https://github.com/Jubstaaa/x-dm-export/issues/113)) ([28449cc](https://github.com/Jubstaaa/x-dm-export/commit/28449ccf53f466dd408db4777db41299727556ed))
* stream the export zip and stop re-reading an unchanged database ([#112](https://github.com/Jubstaaa/x-dm-export/issues/112)) ([42cbfdf](https://github.com/Jubstaaa/x-dm-export/commit/42cbfdfded53f642f256f26dac37b09ae7996d3c))
* write ZIP64 archives so exports over 4 GiB open ([#117](https://github.com/Jubstaaa/x-dm-export/issues/117)) ([526aa3d](https://github.com/Jubstaaa/x-dm-export/commit/526aa3d653cd8765db66f4fa6e4ed2f2ec77ec4c))


### Performance Improvements

* load the export menu only when a chat header appears ([#120](https://github.com/Jubstaaa/x-dm-export/issues/120)) ([464bb00](https://github.com/Jubstaaa/x-dm-export/commit/464bb009f42d30cc79aac018e0c5406b39294090))
* watch the chat header with MutationObserver instead of polling ([#119](https://github.com/Jubstaaa/x-dm-export/issues/119)) ([73f6dfb](https://github.com/Jubstaaa/x-dm-export/commit/73f6dfb443476e7f1f5af33f9039dfe2b40860b4))

## [0.2.1](https://github.com/Jubstaaa/x-dm-export/compare/v0.2.0...v0.2.1) (2026-12-05)


### Bug Fixes

* **deps:** move cross-spawn past GHSA-w3gc-668g-rf8f ([#82](https://github.com/Jubstaaa/x-dm-export/issues/82)) ([3886fdf](https://github.com/Jubstaaa/x-dm-export/commit/3886fdf07b62bd2c974af08df37f02736dbcd7f9))

## [0.2.0](https://github.com/Jubstaaa/x-dm-export/compare/v0.1.8...v0.2.0) (2026-12-03)


### Features

* keep shared posts and link cards as links in the export ([#76](https://github.com/Jubstaaa/x-dm-export/issues/76)) ([527bfa6](https://github.com/Jubstaaa/x-dm-export/commit/527bfa67d423369bec5d105b3d9938f146d4fa91))


### Bug Fixes

* **deps:** update cross-spawn to 7.1 for GHSA-ghv9-86vm-4v8m ([#72](https://github.com/Jubstaaa/x-dm-export/issues/72)) ([cc9a585](https://github.com/Jubstaaa/x-dm-export/commit/cc9a585cf6fa88da6ae1bccc107be6295f608175))

## [0.1.8](https://github.com/Jubstaaa/x-dm-export/compare/v0.1.7...v0.1.8) (2026-11-29)


### Bug Fixes

* fail the export when the backup wait ends without the visible messages ([#67](https://github.com/Jubstaaa/x-dm-export/issues/67)) ([3590496](https://github.com/Jubstaaa/x-dm-export/commit/3590496bab64ede28f1dfc1fc9c7dda8a161333f))

## [0.1.7](https://github.com/Jubstaaa/x-dm-export/compare/v0.1.6...v0.1.7) (2026-11-28)


### Bug Fixes

* **ci:** drop the comments from the workflows ([#47](https://github.com/Jubstaaa/x-dm-export/issues/47)) ([d9bfd96](https://github.com/Jubstaaa/x-dm-export/commit/d9bfd96496a87060964559a35c60b634379c691e))
