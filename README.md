# LidOn for Mac

[English](https://ultimatevegance.github.io/lidon/en/) · [简体中文](https://ultimatevegance.github.io/lidon/zh-hans/) · [繁體中文](https://ultimatevegance.github.io/lidon/zh-hant/) · [日本語](https://ultimatevegance.github.io/lidon/ja/)

LidOn is a macOS menu bar app that keeps your MacBook awake with the lid closed. [Try the browser demo](https://ultimatevegance.github.io/lidon/#demo) to see how it works.

**[Download LidOn for Mac](https://ultimatevegance.github.io/lidon/)** · [Latest release, ZIP and SHA-256 checksum](https://github.com/ultimatevegance/lidon/releases/latest)

Requires macOS 14 or later on Apple silicon or Intel. Unzip the download, move LidOn to Applications, then open it from there. The app is signed with Developer ID and notarized by Apple.

Turn off Closed-Lid Awake and confirm normal sleep has been restored before putting your MacBook in a bag. The setting can persist after you quit LidOn.

LidOn is closed source. This Git repository and GitHub’s automatic “Source code” archives contain only the website and release automation. The website uses sample data and never reads your Mac’s power settings or network configuration.

## Feedback

[Send feedback](https://github.com/ultimatevegance/lidon/issues/new) through GitHub Issues. Issues are public. Omit personal information, addresses, hostnames, credentials and unredacted logs.

## Website maintenance

Edit the page template or translations under `site/`, then run `node site/build.mjs`. Serve `docs/` with a local HTTP server to preview the site. The checked-in HTML uses sample release metadata for offline previews. Production pages use the latest verified GitHub Release.

## Release process

1. Build, sign, notarize and staple on the private Mac. Upload just `LidOn-X.Y.Z-BUILD-universal.zip` to a **draft** GitHub Release targeting `main` with tag `vX.Y.Z` and reviewed notes. Keep application source, archives, private keys and device data out of this repository.
2. The local publisher starts [LidOn release and website](https://github.com/ultimatevegance/lidon/actions/workflows/release.yml) on `main` with the numeric draft ID and the locally computed ZIP SHA-256. To resume, run it with those same inputs. The workflow checks the archive contents, version, architectures, Developer ID signatures and stapled notarization ticket before adding the checksum and publishing. It never launches the app or replaces an asset.
3. The website job downloads the public assets without credentials, repeats verification, generates the localized pages and deploys `docs/` to GitHub Pages. It checks the live download and checksum links after deployment.

Pushes to `main` and manual runs with both inputs blank redeploy the latest verified release without publishing a draft. If the ZIP is already public and only the site failed, use a blank-input run. If a draft upload was interrupted, inspect the draft and fix missing or incomplete assets before retrying. For a website rollback, revert the website change on `main`; for an app correction, publish a higher version.
