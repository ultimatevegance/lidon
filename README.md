# LidOn for Mac

[English](https://ultimatevegance.github.io/lidon/en/) · [简体中文](https://ultimatevegance.github.io/lidon/zh-hans/) · [繁體中文](https://ultimatevegance.github.io/lidon/zh-hant/) · [日本語](https://ultimatevegance.github.io/lidon/ja/)

LidOn is a macOS menu bar app that keeps your MacBook awake with the lid closed. [Try the browser demo](https://ultimatevegance.github.io/lidon/#demo) to see how it works.

This repository contains the **product website only**. The LidOn application is closed source. The website uses sample data and never reads your Mac’s power settings or network configuration.

## Feedback

[Send feedback](https://github.com/ultimatevegance/lidon/issues/new) through GitHub Issues. Issues are public. Omit personal information, addresses, hostnames, credentials and unredacted logs.

## Website maintenance

Edit the page template or translations under `site/`, then run `node site/build.mjs`. Serve `docs/` with a local HTTP server to preview the site. GitHub Pages publishes `main` → `/docs`. The build uses only Node.js built-ins.

Keep application code, build artifacts, private keys and real device data out of this repository, including its history.
