// Choose the locale and appearance before the first paint. Explicit locale URLs win.
(() => {
  const root = document.documentElement
  let language, theme
  try {
    language = localStorage.getItem("lidon-locale")
    theme = localStorage.getItem("lidon-theme")
  } catch { /* Storage is optional. */ }

  if (root.hasAttribute("data-auto-language") || root.hasAttribute("data-missing-page")) {
    const supported = ["en", "zh-hans", "zh-hant", "ja"]
    if (!supported.includes(language)) {
      for (const raw of navigator.languages || [navigator.language]) {
        const tag = raw.toLowerCase()
        const primary = tag.split("-")[0]
        if (primary === "zh") {
          language = /^zh-hant\b/.test(tag) || (!/^zh-hans\b/.test(tag) && /-(tw|mo|hk)\b/.test(tag)) ? "zh-hant" : "zh-hans"
        } else if (primary === "en" || primary === "ja") {
          language = primary
        }
        if (supported.includes(language)) break
      }
    }
    if (root.hasAttribute("data-missing-page")) {
      const id = supported.includes(language) ? language : "en"
      document.addEventListener("DOMContentLoaded", () => {
        document.querySelectorAll("[data-message]").forEach(message => {
          message.hidden = message.dataset.message !== id
          if (!message.hidden) {
            root.lang = message.lang || "en"
            document.title = message.textContent + " · Runloft"
          }
        })
        document.querySelector(".lost a").href = `/lidon/${id}/`
      })
    } else if (supported.includes(language) && language !== "en") {
      const destination = new URL(`./${language}/`, location.href)
      destination.search = location.search
      destination.hash = location.hash
      location.replace(destination.href)
    }
  }
  const dark = matchMedia("(prefers-color-scheme: dark)").matches
  root.dataset.theme = theme === "dark" || theme === "light" ? theme : dark ? "dark" : "light"
  if (theme === "dark" || theme === "light") root.dataset.manualTheme = ""
  document.querySelector('meta[name="theme-color"]').content = root.dataset.theme === "dark" ? "#070b15" : "#f3f8ff"
})()
