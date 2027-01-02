"""Verify an existing LidOn ZIP, promote a draft, or select the public Pages download."""

from datetime import date, datetime, timezone
import hashlib
import json
import os
from pathlib import Path
import plistlib
import re
import stat
import subprocess
import sys
from tempfile import TemporaryDirectory
from zipfile import ZipFile


REPO = "ultimatevegance/lidon"
TEAM = "47CZNZV3E7"
VERSION = r"[0-9]+\.[0-9]+\.[0-9]+"
ZIP_NAME = re.compile(rf"LidOn-({VERSION})-([1-9][0-9]*)-universal\.zip")
LANGUAGES = ("en", "ja", "zh-Hans", "zh-Hant")
WIDGET = "PlugIns/RunloftWidget.appex"
WIDGET_ID = "com.lidon.macos.widget"
MAX_BYTES = 64 * 1024 * 1024
MAX_COUNT = 2**53 - 1
BREW_URL = "https://formulae.brew.sh/api/analytics/cask-install/365d.json"


def require(condition, message):
    if not condition:
        raise SystemExit(message)


def sha256(data):
    return hashlib.sha256(data).hexdigest()


def api(path, *args):
    return json.loads(subprocess.check_output(["gh", "api", f"repos/{REPO}/{path}", *args],
                                              timeout=60))


def runloft_layout(version):
    return int(version.split(".")[0]) >= 2


def bundle_files(version):
    """Exact allowlist per release generation, relative to LidOn.app/Contents."""
    files = {
        "CodeResources", "_CodeSignature/CodeResources", "Info.plist", "PkgInfo",
        "MacOS/LidOn", "MacOS/lidon-cli", "Resources/Assets.car",
    }
    files.update(f"Resources/{lang}.lproj/{table}.strings"
                 for lang in LANGUAGES for table in ("InfoPlist", "Localizable"))
    if not runloft_layout(version):
        return files | {"Resources/AppIcon.icns"}

    files.update({"Resources/Runloft.icns", "Resources/BrandIcons/Lucide/LICENSE.txt"})
    files.update(f"Resources/BrandIcons/{icon}.png" for icon in (
        "aider", "claude-code", "codex", "gemini-cli", "llama-cpp", "ollama",
        "opencode-dark", "opencode-light",
    ))
    files.update(f"Resources/BrandIcons/Lucide/{icon}.svg" for icon in (
        "app-window", "arrow-down-up", "arrow-down", "arrow-up", "battery-full", "cpu",
        "file-text", "globe", "hammer", "hard-drive", "laptop", "layers", "layout-grid",
        "memory-stick", "monitor", "orbit", "package", "panel-top", "scan-line", "settings",
        "shield-check", "sliders-horizontal", "sparkles", "thermometer", "zap",
    ))
    files.update(f"{WIDGET}/Contents/{name}" for name in (
        "Info.plist", "MacOS/RunloftWidget", "_CodeSignature/CodeResources",
    ))
    files.update(f"{WIDGET}/Contents/Resources/{lang}.lproj/Localizable.strings"
                 for lang in LANGUAGES)
    return files


def inspect_archive(path, digest, *, extract_to=None):
    """Check package integrity and metadata on any platform. CI never extracts the app."""
    match = ZIP_NAME.fullmatch(path.name)
    require(match and not path.is_symlink() and path.is_file(), "Expected a LidOn universal ZIP")
    require(0 < path.stat().st_size <= MAX_BYTES and sha256(path.read_bytes()) == digest,
            "Unexpected ZIP size or SHA-256")
    version, build = match.groups()
    # Review bundle layout changes explicitly. Never extract arbitrary paths or run the app.
    paths = {f"LidOn.app/Contents/{name}" for name in bundle_files(version)}
    dirs = {f"{parent}/" for name in paths for parent in Path(name).parents if parent != Path(".")}
    with ZipFile(path) as archive:
        names = archive.namelist()
        require(set(names) == paths | dirs and len(names) == len(set(names)),
                "Unexpected, missing, or duplicate ZIP entries")
        require(sum(i.file_size for i in archive.infolist()) <= MAX_BYTES, "Oversized archive")
        for member in archive.infolist():
            name = member.filename
            mode = member.external_attr >> 16
            require(name == member.orig_filename and not member.flag_bits & 1, "Invalid ZIP entry")
            if name in dirs:
                require(stat.S_ISDIR(mode) and member.file_size == 0, "Invalid ZIP directory")
                continue
            expected_mode = 0o755 if "/MacOS/" in name else 0o644
            require(stat.S_ISREG(mode) and stat.S_IMODE(mode) == expected_mode, "Invalid file mode")
            require(member.file_size > 0, "Empty file in app bundle")
            data = archive.read(member)  # Also validates each file's CRC on Linux.
            if extract_to is not None:
                target = extract_to / name
                target.parent.mkdir(parents=True, exist_ok=True)
                target.write_bytes(data)
                target.chmod(expected_mode)

        info = plistlib.loads(archive.read("LidOn.app/Contents/Info.plist"))
        expected = {"CFBundleIdentifier": "com.lidon.macos", "CFBundleExecutable": "LidOn",
                    "CFBundleShortVersionString": version, "CFBundleVersion": build,
                    "LSMinimumSystemVersion": "14.0"}
        if runloft_layout(version):
            widget = plistlib.loads(archive.read(f"LidOn.app/Contents/{WIDGET}/Contents/Info.plist"))
            widget_expected = {**expected, "CFBundleIdentifier": WIDGET_ID,
                               "CFBundleExecutable": "RunloftWidget", "CFBundlePackageType": "XPC!"}
            require(all(widget.get(k) == v for k, v in widget_expected.items()) and
                    widget.get("NSExtension", {}).get("NSExtensionPointIdentifier") ==
                    "com.apple.widgetkit-extension", "Incorrect widget metadata")
            expected.update(CFBundleDisplayName="Runloft", CFBundleIconName="Runloft")
        require(all(info.get(k) == v for k, v in expected.items()), "Incorrect app metadata")
    print(f"Verified {path.name}: {digest}")
    return {"version": version, "build": int(build), "bytes": path.stat().st_size}


def verify_archive(path, digest):
    """Mandatory local preflight before the Mac uploads this exact ZIP to a draft."""
    require(sys.platform == "darwin", "Run the pre-upload verification on the signing Mac")
    with TemporaryDirectory() as tmp:
        metadata = inspect_archive(path, digest, extract_to=Path(tmp))
        app = Path(tmp) / "LidOn.app"
        cli = app / "Contents/MacOS/lidon-cli"
        targets = [(app, app / "Contents/MacOS/LidOn", "com.lidon.macos"), (cli, cli, "lidon-cli")]
        if runloft_layout(metadata["version"]):
            widget = app / "Contents" / WIDGET
            targets.append((widget, widget / "Contents/MacOS/RunloftWidget", WIDGET_ID))
        for target, executable, identifier in targets:
            archs = subprocess.check_output(["lipo", "-archs", executable], text=True).split()
            require(set(archs) == {"arm64", "x86_64"}, "Expected a universal executable")
            requirement = (f'anchor apple generic and identifier "{identifier}" and '
                           'certificate 1[field.1.2.840.113635.100.6.2.6] exists and '
                           'certificate leaf[field.1.2.840.113635.100.6.1.13] exists and '
                           f'certificate leaf[subject.OU] = "{TEAM}"')
            subprocess.run(["codesign", "--verify", "--all-architectures", "--deep", "--strict",
                            f"-R={requirement}", target], check=True)
        subprocess.run(["xcrun", "stapler", "validate", app], check=True)
    print("Verified both architectures, Developer ID signatures and stapled Apple ticket.")
    return metadata


def assets(release, expected_hash=None, require_checksum=True):
    """Check the entire asset list, including any checksum from an interrupted run."""
    tag = release["tag_name"]
    require(not release["prerelease"] and re.fullmatch("v" + VERSION, tag),
            "Only stable vX.Y.Z releases are supported")
    items = release["assets"]
    by_name = {a["name"]: a for a in items}
    zips = [name for name in by_name if ZIP_NAME.fullmatch(name)]
    require(len(zips) == 1 and len(by_name) == len(items), "Expected exactly one LidOn ZIP")
    name = zips[0]
    require("v" + ZIP_NAME.fullmatch(name)[1] == tag, "Tag and ZIP version differ")
    require(all(a["state"] == "uploaded" for a in items), "An upload is incomplete")
    package = by_name[name]
    require(0 < package["size"] <= MAX_BYTES, "Invalid package size")
    digest = package["digest"] or ""
    require(re.fullmatch(r"sha256:[0-9a-f]{64}", digest), "Missing GitHub asset digest")
    digest = digest[7:]
    require(expected_hash is None or digest == expected_hash, "ZIP differs from the local build")
    line = f"{digest}  {name}\n".encode()
    checksum = name + ".sha256"
    if checksum in by_name:
        require(by_name[checksum]["digest"] == "sha256:" + sha256(line),
                "Refusing to overwrite an unexpected checksum")
    else:
        require(not require_checksum, "Missing checksum")
    require(set(by_name) <= {name, checksum}, "Unexpected release assets")
    return package, digest, line


def publish(tmp, release_id, digest):
    require(re.fullmatch("[1-9][0-9]*", release_id) and re.fullmatch("[0-9a-f]{64}", digest),
            "Supply a numeric draft ID and the SHA-256 of the local ZIP")
    path = "releases/" + release_id
    draft = api(path)
    package, _, line = assets(draft, digest, require_checksum=False)
    tag = draft["tag_name"]
    if not draft["draft"]:
        require(api("releases/latest")["id"] == draft["id"], "Refusing to promote an old release")
        print("Already published. Rechecking the public download.")
        return
    require(draft["target_commitish"] in ("main", os.environ["GITHUB_SHA"]), "Unexpected tag target")
    require(draft["body"] and draft["body"].strip(), "Release notes are required")
    versions = [r for page in api("releases?per_page=100", "--paginate", "--slurp") for r in page]
    require([r["id"] for r in versions if r["tag_name"] == tag] == [draft["id"]],
            "Ambiguous release tag")
    for release in versions:
        other = release["tag_name"]
        if not release["draft"] and not release["prerelease"] and re.fullmatch("v" + VERSION, other):
            require(tuple(map(int, tag[1:].split("."))) > tuple(map(int, other[1:].split("."))),
                    "New releases must increase the version")
    archive = tmp / package["name"]
    with archive.open("xb") as out:
        subprocess.run(["gh", "api", f"repos/{REPO}/releases/assets/{package['id']}",
                        "-H", "Accept: application/octet-stream"], stdout=out, check=True)
    metadata = inspect_archive(archive, digest)
    # Catch a broken template before promoting the draft. Do not pass the write token.
    subprocess.run(["node", "site/build.mjs"], check=True,
                   env={"PATH": os.environ["PATH"], "GITHUB_ACTIONS": "true",
                        "LIDON_RELEASE": json.dumps(metadata)})
    if len(draft["assets"]) == 1:
        checksum = tmp / (package["name"] + ".sha256")
        checksum.write_bytes(line)
        subprocess.run(["gh", "release", "upload", tag, checksum, "--repo", REPO], check=True)
    current = api(path)
    checked, _, _ = assets(current, digest)
    require(current["draft"] and checked["id"] == package["id"] and
            all(current[k] == draft[k] for k in ("tag_name", "target_commitish", "body", "name")),
            "Draft changed during verification")
    require(api("commits/main")["sha"] == os.environ["GITHUB_SHA"], "Main advanced; run again")
    require(not any(ref["ref"] == "refs/tags/" + tag for ref in api("git/matching-refs/tags/" + tag)),
            "Release tag already exists")
    result = api(path, "-X", "PATCH", "-F", "draft=false", "-f", "make_latest=true")
    require(not result["draft"], "GitHub did not publish the release")
    print("Published", result["html_url"])


def homebrew():
    """Homebrew may omit a tap entirely. Never infer installs from a short cask name."""
    try:
        data = json.loads(subprocess.check_output(
            ["curl", "-q", "-fsS", "--max-time", "20", "--max-filesize", str(MAX_BYTES),
             BREW_URL], timeout=25))
        if data["category"] != "cask_install" or not isinstance(data["items"], list):
            return None, None
        end = data["end_date"]
        day = date.fromisoformat(end)
        if day.isoformat() != end or day > datetime.now(timezone.utc).date():
            return None, None
        count, = [row["count"] for row in data["items"] if row["cask"] == "ultimatevegance/tap/lidon"]
        if re.fullmatch(r"0|[1-9][0-9]*|[1-9][0-9]{0,2}(?:,[0-9]{3})+", count):
            value = int(count.replace(",", ""))
            if value <= MAX_COUNT:
                return value, end
    except (OSError, subprocess.SubprocessError, ValueError, KeyError, TypeError, RecursionError):
        pass
    return None, None


def stable(release):
    return (release["draft"] is False and release["prerelease"] is False
            and release["published_at"] and re.fullmatch("v" + VERSION, release["tag_name"]))


def stats(releases, latest, package):
    # The latest endpoint can be newer than the paginated list just after publication.
    seen = set()
    total = 0
    for release in [latest, *releases]:
        if not stable(release):
            continue
        for asset in release["assets"]:
            match = ZIP_NAME.fullmatch(asset["name"])
            if not match or "v" + match[1] != release["tag_name"] or asset["state"] != "uploaded":
                continue
            asset_id = asset["id"]
            require(type(asset_id) is int and asset_id > 0, "Invalid GitHub asset ID")
            if asset_id in seen:
                continue
            seen.add(asset_id)
            count = asset["download_count"]
            require(type(count) is int and 0 <= count <= MAX_COUNT - total, "Invalid ZIP download count")
            total += count
    installs, end = homebrew()
    return {"total": total, "latest": package["download_count"], "homebrew": installs,
            "timestamp": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%MZ"), "brewEnd": end}


def verify_download(tmp, base, name, digest, line):
    for filename in (name, name + ".sha256"):
        # Exercise the visitor-facing links without an API token or cookies.
        subprocess.run(["curl", "-q", "-fsSL", "--proto", "=https", "--max-time", "45",
                        "--max-filesize", str(MAX_BYTES), "--retry", "5", "--retry-all-errors",
                        "--retry-delay", "3", "-o", tmp / filename, base + filename], check=True)
    require((tmp / (name + ".sha256")).read_bytes() == line, "Public checksum mismatch")
    return inspect_archive(tmp / name, digest)


def release_key(release):
    """Bind the deployed page to the exact ZIP and checksum that passed verification."""
    files = sorted((a["name"], a["id"], a["size"], a["digest"]) for a in release["assets"])
    return sha256(json.dumps([release["id"], release["tag_name"], files]).encode())


def already_deployed(key):
    page = subprocess.check_output(
        ["curl", "-q", "-fsS", "--max-time", "20", "--max-filesize", "1048576",
         "https://ultimatevegance.github.io/lidon/"], timeout=25)
    return f'data-release-key="{key}"'.encode() in page


def site(tmp, release_id, digest):
    releases = [r for page in api("releases?per_page=100", "--paginate", "--slurp") for r in page]
    if not release_id and not any(stable(r) for r in releases):
        print("Waiting for the first public release. The existing website stays online.")
        return
    latest = api("releases/latest")
    require(stable(latest) and (not release_id or str(latest["id"]) == release_id),
            "The requested release is not public and latest")
    package, verified_digest, line = assets(latest, digest or None)
    name = package["name"]
    base = f"https://github.com/{REPO}/releases/download/{latest['tag_name']}/"
    key = release_key(latest)
    if os.getenv("GITHUB_EVENT_NAME") == "schedule" and not release_id and not digest:
        if not already_deployed(key):
            print("::warning::The current release does not match the verified site. Skipping refresh.")
            return
        version, build = ZIP_NAME.fullmatch(name).groups()
        metadata = {"version": version, "build": int(build), "bytes": package["size"]}
    else:
        metadata = verify_download(tmp, base, name, verified_digest, line)
    metadata["key"] = key
    snapshot = stats(releases, latest, package)
    require(api("commits/main")["sha"] == os.environ["GITHUB_SHA"], "Stale workflow revision")
    with open(os.environ["GITHUB_OUTPUT"], "a") as output:
        print("metadata=" + json.dumps(metadata), file=output)
        print("stats=" + json.dumps(snapshot, separators=(",", ":")), file=output)
        print("download=" + base + name, file=output)


if __name__ == "__main__":
    if len(sys.argv) == 4 and sys.argv[1] == "verify":
        verify_archive(Path(sys.argv[2]), sys.argv[3])
    else:
        require(os.getenv("GITHUB_REPOSITORY") == REPO and os.getenv("GITHUB_REF") == "refs/heads/main",
                "Run on the official main branch, or use: release.py verify ZIP SHA256")
        action = {"publish": publish, "site": site}[sys.argv[1]]
        with TemporaryDirectory() as work:
            action(Path(work), os.getenv("RELEASE_ID", ""), os.getenv("ZIP_SHA256", ""))
