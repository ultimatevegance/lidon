# LidOn for Mac

[English](https://ultimatevegance.github.io/lidon/en/) · [简体中文](https://ultimatevegance.github.io/lidon/zh-hans/) · [繁體中文](https://ultimatevegance.github.io/lidon/zh-hant/) · [日本語](https://ultimatevegance.github.io/lidon/ja/)

LidOn is a macOS menu bar app that keeps your MacBook awake with the lid closed. [Try the browser demo](https://ultimatevegance.github.io/lidon/#demo) to see how it works.

**[Download LidOn for Mac](https://ultimatevegance.github.io/lidon/)** · [Latest release, ZIP and SHA-256 checksum](https://github.com/ultimatevegance/lidon/releases/latest)

Requires macOS 14 or later on Apple silicon or Intel. Unzip the download, move LidOn to Applications, then open it from there. The app is signed with Developer ID and notarized by Apple.

**Install with Homebrew:** If you installed LidOn manually, quit it and move the old copy out of Applications first. Then run this command in Terminal:

```sh
brew install --cask ultimatevegance/tap/lidon
```

Turn off Closed-Lid Awake and confirm normal sleep has been restored before putting your MacBook in a bag. The setting can persist after you quit LidOn.

LidOn is closed source. This Git repository and GitHub’s automatic “Source code” archives contain only the website and release automation. The demo uses sample data and never reads your Mac’s power settings or network configuration.

## Download statistics

The [statistics section](https://ultimatevegance.github.io/lidon/#stats) shows GitHub’s download counts for stable Universal ZIPs, including repeats and automated checks. The latest release is part of the total. Homebrew reports installs, upgrades and reinstalls over 365 days for `ultimatevegance/tap/lidon` when available. The two sources overlap and cannot identify unique users.

GitHub Actions refreshes the static pages every six hours using public counts. Scheduled refreshes compare the release and both asset IDs, sizes and digests against the verified site without downloading the ZIP. If they change, a full verification must succeed before the site can update. Visitors’ browsers never need to call analytics services. Offline previews omit counts until the build receives `LIDON_STATS`.

## Feedback

[Send feedback](https://github.com/ultimatevegance/lidon/issues/new) through GitHub Issues. Issues are public. Omit personal information, addresses, hostnames, credentials and unredacted logs.

## Website maintenance

Edit the page template or translations under `site/`, then run `node site/build.mjs`. Serve `docs/` with a local HTTP server to preview the site. The checked-in HTML uses sample release metadata for offline previews. Production pages use the latest verified GitHub Release.

## Release process

1. Build, sign, notarize, staple and package on the private Mac. The local publisher verifies both architectures, the Developer ID signatures and the stapled ticket in the final ZIP. It uploads only `LidOn-X.Y.Z-BUILD-universal.zip` and reviewed notes to a **draft** GitHub Release on `main` tagged `vX.Y.Z`. Keep application source, build archives, private keys and device data out of this repository.
2. The local publisher starts [LidOn release and website](https://github.com/ultimatevegance/lidon/actions/workflows/release.yml) on `main` with the numeric draft ID and the SHA-256 of that same ZIP. Only the repository owner may start or retry publication. All jobs run on Ubuntu. The release job compares the draft with the local digest, checks the archive contents and version, attaches the checksum and publishes the release. It never builds or runs the app or replaces an asset.
3. The website job downloads the public assets without credentials, checks the ZIP and checksum, generates the localized pages and deploys `docs/` to GitHub Pages. It checks the live download and checksum links after deployment.

The workflow trusts the owner to run the Apple checks on the signing Mac. Always start draft publication with the local publisher. A checksum alone cannot establish notarization.

Pushes to `main` and manual runs with both inputs blank redeploy the latest verified release without publishing a draft. If the ZIP is already public and only the site failed, use a blank-input run. If a draft upload was interrupted, inspect the draft and fix missing or incomplete assets before retrying. For a website rollback, revert the website change on `main`; for an app correction, publish a higher version.
