# Runloft — Your Mac, at a glance.

[English](https://ultimatevegance.github.io/lidon/en/) · [简体中文](https://ultimatevegance.github.io/lidon/zh-hans/) · [繁體中文](https://ultimatevegance.github.io/lidon/zh-hant/) · [日本語](https://ultimatevegance.github.io/lidon/ja/)

**Runloft 2.0 brings a native Mac dashboard to LidOn.** Check what’s consuming memory, keep a build awake until it finishes, track local AI usage and review files before clearing space.

**[Download for Mac](https://ultimatevegance.github.io/lidon/#download)** · [Release notes, ZIP and SHA-256 checksum](https://github.com/ultimatevegance/lidon/releases/latest) · [Try the interactive demo](https://ultimatevegance.github.io/lidon/#features)

![Runloft dashboard showing example CPU load, memory, storage and network activity](docs/assets/runloft-dashboard.png)

## In Runloft 2

- **System monitor.** Pin readings to the menu bar or desktop. Inspect memory use by app, check available temperature sensors and run a network speed test.
- **Task Guard.** Choose a duration or keep your Mac awake until a process exits. Control the display separately. [Try the closed-lid demo](https://ultimatevegance.github.io/lidon/#demo) for MacBook.
- **[AI usage](docs/assets/runloft-usage-en.png).** Opt in to read Codex and Claude Code usage from local session records. Compare the last 7 or 30 days. The menu bar can show today’s tokens or the last reported Codex quota. Records may be incomplete.
- **Storage.** Locate large and duplicate files, review app and developer caches, and confirm what moves to the Trash.

## Installation and updates

Requires macOS 14 or later on Apple silicon or Intel. Check the version on the [download page](https://ultimatevegance.github.io/lidon/#download). Version 1 is the original LidOn menu bar app. Version 2 adds the Runloft dashboard.

Quit the running app before updating. Unzip the download, drag `LidOn.app` to Applications, then open it from there. Runloft keeps the original application filename, preferences, `lidon` command and Homebrew cask for compatibility. Public builds are signed with Developer ID and notarized by Apple.

If you switch from manual installation to Homebrew, quit the app and move the old copy out of Applications first. The cask may update later than the ZIP.

```sh
brew install --cask ultimatevegance/tap/lidon
```

**Turn off Closed-Lid Awake and confirm normal sleep has been restored before putting your MacBook in a bag.** The setting can persist after you quit the app.

Runloft is closed source. This repository and GitHub’s automatic “Source code” archives contain only the public website and release automation. The web demos use sample data and never read your Mac’s files, power settings or network configuration.

## Download statistics

The [statistics section](https://ultimatevegance.github.io/lidon/#stats) shows GitHub’s download counts for stable Universal ZIPs, including repeats and automated checks. The latest release is part of the total. Homebrew reports installs, upgrades and reinstalls over 365 days for `ultimatevegance/tap/lidon` when available. The two sources overlap and cannot identify unique users.

GitHub Actions refreshes the static pages every six hours using public counts. Scheduled refreshes compare the release and both asset IDs, sizes and digests against the verified site without downloading the ZIP. If they change, a full verification must succeed before the site can update. Visitors’ browsers never need to call analytics services. Offline previews omit counts until the build receives `LIDON_STATS`.

## Feedback

[Send feedback](https://github.com/ultimatevegance/lidon/issues/new) through GitHub Issues. Issues are public. Omit personal information, addresses, hostnames, credentials and unredacted logs.

## Website maintenance

Edit the template and translations under `site/`, then run `node site/build.mjs` and serve `docs/` with a local HTTP server. The default build uses a known public release. Production requires `LIDON_RELEASE` from the verification job. The version selects the correct product name, installer help, screenshots and download links in all four languages. Keep the ZIP and bundle names unchanged.

Store localized screenshots under `docs/assets/` as `runloft-dashboard-<locale>.png` (English uses `runloft-dashboard.png`) and `runloft-usage-<locale>.png`. Capture only simulated device and usage data.

## Release process

1. Build, sign, notarize, staple and package on the private Mac. The local publisher verifies both architectures, the Developer ID signatures and the stapled ticket in the final ZIP. It uploads only `LidOn-X.Y.Z-BUILD-universal.zip` and reviewed notes to a **draft** GitHub Release on `main` tagged `vX.Y.Z`. Keep application source, build archives, private keys and device data out of this repository.
2. The local publisher starts [LidOn release and website](https://github.com/ultimatevegance/lidon/actions/workflows/release.yml) on `main` with the numeric draft ID and the SHA-256 of that same ZIP. Only the repository owner may start or retry publication. All jobs run on Ubuntu. The release job compares the draft with the local digest, checks the archive contents and version, attaches the checksum and publishes the release. It never builds or runs the app or replaces an asset.
3. The website job downloads the public assets without credentials, checks the ZIP and checksum, generates the localized pages and deploys `docs/` to GitHub Pages. It checks the live download and checksum links after deployment.

The workflow trusts the owner to run the Apple checks on the signing Mac. Always start draft publication with the local publisher. A checksum alone cannot establish notarization.

Pushes to `main` and manual runs with both inputs blank redeploy the latest verified release without publishing a draft. If the ZIP is already public and only the site failed, use a blank-input run. If a draft upload was interrupted, inspect the draft and fix missing or incomplete assets before retrying. For a website rollback, revert the website change on `main`; for an app correction, publish a higher version.
