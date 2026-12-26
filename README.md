# LidOn for Mac

[English](https://ultimatevegance.github.io/lidon/en/) · [简体中文](https://ultimatevegance.github.io/lidon/zh-hans/) · [繁體中文](https://ultimatevegance.github.io/lidon/zh-hant/) · [日本語](https://ultimatevegance.github.io/lidon/ja/)

LidOn is a macOS menu bar app that keeps your MacBook awake with the lid closed. [Try the browser demo](https://ultimatevegance.github.io/lidon/#demo) to see how it works.

**[Download LidOn 1.0.0 for Mac](https://github.com/ultimatevegance/lidon/releases/download/v1.0.0/LidOn-1.0.0-100-universal.zip)** · [Release notes](https://github.com/ultimatevegance/lidon/releases/tag/v1.0.0) · [SHA-256 checksum](https://github.com/ultimatevegance/lidon/releases/download/v1.0.0/LidOn-1.0.0-100-universal.zip.sha256)

Requires macOS 14 or later on Apple silicon or Intel. Unzip the download, move LidOn to Applications, then open it from there. The app is signed with Developer ID and notarized by Apple.

Turn off Closed-Lid Awake and confirm normal sleep has been restored before putting your MacBook in a bag. The setting can persist after you quit LidOn.

LidOn is closed source. The files in this Git repository and the automatic “Source code” archives contain only the product website. The website uses sample data and never reads your Mac’s power settings or network configuration.

## Feedback

[Send feedback](https://github.com/ultimatevegance/lidon/issues/new) through GitHub Issues. Issues are public. Omit personal information, addresses, hostnames, credentials and unredacted logs.

## Website maintenance

Edit the page template or translations under `site/`, then run `node site/build.mjs`. Serve `docs/` with a local HTTP server to preview the site. GitHub Pages publishes `main` → `/docs`. The build uses only Node.js built-ins.

Publish the notarized ZIP and checksum as GitHub Release assets. Update the release details in `site/build.mjs` and the links above when publishing a new version. Keep application code, build artifacts, private keys and real device data out of Git history.
