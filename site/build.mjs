import assert from "node:assert/strict"
import { mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { classic, locales } from "./copy.mjs"

const base = "https://ultimatevegance.github.io/lidon/"
// The fallback must point at an actual release. CI always supplies verified public metadata.
const release = process.env.LIDON_RELEASE
  ? JSON.parse(process.env.LIDON_RELEASE)
  : { version: "1.0.2", build: 102, bytes: 2270618 }
assert.match(release.version, /^\d+\.\d+\.\d+$/)
if (release.key !== undefined) assert.match(release.key, /^[0-9a-f]{64}$/)
for (const v of [release.build, release.bytes]) assert.ok(Number.isSafeInteger(v) && v > 0)
if (process.env.GITHUB_ACTIONS) assert.ok(process.env.LIDON_RELEASE, "Missing verified release")
const isRunloft = Number(release.version.split(".")[0]) >= 2
const app = isRunloft ? "Runloft" : "LidOn"
const releases = "https://github.com/ultimatevegance/lidon/releases"
const archive = `LidOn-${release.version}-${release.build}-universal.zip`
const downloadUrl = `${releases}/download/v${release.version}/${archive}`
const notesUrl = `${releases}/tag/v${release.version}`
const stats = process.env.LIDON_STATS ? JSON.parse(process.env.LIDON_STATS) : null
if (stats) {
  const count = value => Number.isSafeInteger(value) && value >= 0
  assert.ok(count(stats.total) && count(stats.latest) && stats.latest <= stats.total, "Invalid ZIP counts")
  assert.match(stats.timestamp, /^\d{4}-\d\d-\d\dT\d\d:\d\dZ$/)
  assert.equal(new Date(stats.timestamp).toISOString(), stats.timestamp.replace("Z", ":00.000Z"))
  if (stats.homebrew === null) assert.equal(stats.brewEnd, null)
  else {
    assert.ok(count(stats.homebrew), "Invalid Homebrew count")
    assert.match(stats.brewEnd, /^\d{4}-\d\d-\d\d$/)
    assert.equal(new Date(stats.brewEnd).toISOString().slice(0,10), stats.brewEnd)
    assert.ok(stats.brewEnd <= stats.timestamp.slice(0,10))
  }
}
const out = new URL("../docs/", import.meta.url)
const template = readFileSync(new URL("page.html", import.meta.url), "utf8")
  .replace(/\{\{#(classic|runloft)\}\}([\s\S]*?)\{\{\/\1\}\}/g,
           (_, variant, html) => (variant === "runloft") === isRunloft ? html : "")
const ids = Object.keys(locales)
const modes = ["closed", "open", "safety"]
const featureIcons = ["timer", "connect", "shield"]
const escape = value => value.replaceAll("{app}", app).replaceAll("{version}", release.version)
  .replaceAll("&", "&amp;").replaceAll("<", "&lt;")
  .replaceAll(">", "&gt;").replaceAll('"', "&quot;")
const langs = ids.map(id => `<link rel="alternate" hreflang="${locales[id].lang}" href="${base}${id}/">`)
langs.push(`<link rel="alternate" hreflang="x-default" href="${base}">`)

function page(path) {
  const id = path || "en"
  const t = isRunloft ? locales[id] : { ...locales[id], ...classic[id] }
  for (const languageSet of [locales, classic]) {
    assert.deepEqual(Object.keys(languageSet[id]).sort(), Object.keys(languageSet.en).sort(), `Check ${id} translations`)
  }
  assert.equal(t.shots.length, modes.length)
  assert.equal(t.details.length, featureIcons.length)
  assert.equal(t.output.length, 4)
  const root = path ? "../" : "./"
  const svg = name => `<svg class="icon ${name}" aria-hidden="true" width="24" height="24"><use href="${root}icons.svg#${name}"></use></svg>`
  const strings = Object.fromEntries(Object.entries(t).filter(([,v]) => typeof v === "string").map(([k,v]) => [k, escape(v)]))
  const number = new Intl.NumberFormat(t.lang)
  const metric = value => value == null
    ? `<span class="unreported">${strings.statsMissing}</span>`
    : `<data value="${value}">${number.format(value)}</data>`
  const values = {
    ...strings, root, id, url: base + id + "/",
    downloadUrl, notesUrl, app, build: release.build,
    releaseIcon: isRunloft ? "runloft.png" : "lidon.png",
    edition: isRunloft ? `Runloft ${release.version}` : "Runloft for macOS",
    availability: isRunloft ? strings.platformShort : strings.notice,
    dashboard: id === "en" ? "runloft-dashboard.png" : "runloft-dashboard-" + id + ".png",
    usage: "runloft-usage-" + id + ".png",
    releaseKey: release.key ? ` data-release-key="${release.key}"` : "",
    version: release.version, size: `${(release.bytes / 1e6).toFixed(1)} MB`,
    statsLink: stats ? strings.downloadCount.replace("{count}", number.format(stats.total)) : strings.statsShort,
    allDownloads: metric(stats?.total),
    latestDownloads: metric(stats?.latest),
    brewInstalls: metric(stats?.homebrew),
    statsTime: stats
      ? `<time datetime="${stats.timestamp}">${strings.statsUpdated} ${stats.timestamp.slice(0,16).replace("T"," ")} UTC</time>` : "",
    brewTime: stats?.brewEnd
      ? `<time datetime="${stats.brewEnd}">${strings.statsThrough} ${stats.brewEnd}</time>` : "",
    entry: path ? "" : " data-auto-language",
    imageHeight: id.startsWith("zh") ? "1150" : "1162",
    alternates: langs.join("\n  "),
    languages: ids.map(key => {
      const selected = key === id ? ' aria-current="page"' : ""
      return `<a data-language="${key}" lang="${locales[key].lang}" hreflang="${locales[key].lang}" href="${root}${key}/"${selected}>${escape(locales[key].name)}${key === id ? svg("check") : ""}</a>`
    }).join("\n            "),
    columns: t.details.map(([title,body],i) => `
          <article>
            ${svg(featureIcons[i])}
            <h3>${escape(title)}</h3>
            <p>${escape(i === 0 && !isRunloft ? t.timing : body)}</p>
          </article>`).join(""),
    questions: (isRunloft ? [t.aiQuestion, t.storageQuestion, ...t.questions] : t.questions).map(([q,a]) => `
          <details>
            <summary>${escape(q)}${svg("plus")}</summary>
            <p>${escape(a)}</p>
          </details>`).join(""),
    cliBody: strings.cliBody.replace("lidon status", "<code>lidon status</code>"),
    terminalLines: [...t.output.slice(0,3), `SSH (22): ${t.output[3]}`, `VNC (5900): ${t.output[3]}`].map(escape).join("\n"),
    captions: t.shots.map(([title,desc],i) =>
      `<div data-mode="${modes[i]}"${i ? " hidden" : ""}><h3>${escape(title)}</h3><p>${escape(desc)}</p></div>`
    ).join("\n          "),
  }
  return template.replace(/\{\{([\w-]+)(?::([\w-]+))?\}\}/g, (_,key,param) => {
    if (key === "icon") return svg(param)
    assert.ok(Object.hasOwn(values, key),`Unknown template variable: ${key}`)
    return values[key]
  })
}

for (const id of ["", ...ids]) {
  const dir = new URL(id ? id + "/" : "./", out)
  mkdirSync(dir, {recursive:true})
  const html = page(id)
  assert.equal(html.split(`href="${downloadUrl}"`).length - 1, 3, `Check ${id} download links`)
  assert.ok(html.includes(`href="${downloadUrl}.sha256"`) && html.includes(`href="${notesUrl}"`))
  assert.ok(html.includes(`${app} ${release.version} (${release.build})`))
  assert.ok(!/\{\{|\{app\}|\{version\}/.test(html), `Unresolved template in ${id}`)
  if (isRunloft) assert.ok(html.includes("LidOn.app") && !html.includes("data-gallery"))
  writeFileSync(new URL("index.html", dir), html)
}
const links = ids.map(id => `  <url><loc>${base}${id}/</loc></url>`).join("\n")
writeFileSync(new URL("sitemap.xml", out), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${links}
</urlset>
`)
