(() => {
  const $ = selector => document.querySelector(selector)
  const root = document.documentElement
  const locale = root.dataset.locale
  const assets = new URL("assets/", document.currentScript.src)
  const shot = mode => new URL(`${locale}-${mode}-${root.dataset.theme}.webp`, assets).href
  const save = (key, value) => {
    try {
      if (value) localStorage.setItem(key, value)
      else localStorage.removeItem(key)
    } catch { /* The controls still work with storage disabled. */ }
  }

  const languages = $(".languages")
  const menu = $(".nav-toggle")
  const nav = $("#navigation")
  const closeMenu = () => menu.setAttribute("aria-expanded", "false")
  menu.hidden = false
  root.classList.add("js")
  menu.addEventListener("click", () => {
    languages.open = false
    menu.setAttribute("aria-expanded", String(menu.getAttribute("aria-expanded") !== "true"))
  })
  languages.addEventListener("toggle", () => { if (languages.open) closeMenu() })
  languages.querySelectorAll("a").forEach(link => {
    link.addEventListener("click", () => {
      save("lidon-locale", link.dataset.language === "auto" ? null : link.dataset.language)
      link.hash = location.hash
      languages.open = false
    })
  })
  document.addEventListener("click", e => {
    if (!languages.contains(e.target)) languages.open = false
    if (!menu.contains(e.target)) closeMenu()
  })
  document.addEventListener("focusin", e => {
    if (!languages.contains(e.target)) languages.open = false
    if (!menu.contains(e.target) && !nav.contains(e.target)) closeMenu()
  })
  document.addEventListener("keydown", e => {
    if (e.key === "Escape" && languages.open) {
      languages.open = false
      $(".languages summary").focus()
    } else if (e.key === "Escape" && menu.getAttribute("aria-expanded") === "true") {
      closeMenu()
      menu.focus()
    } else if (e.key === "Tab" && !e.shiftKey && document.activeElement === menu && menu.getAttribute("aria-expanded") === "true") {
      e.preventDefault()
      nav.querySelector("a").focus()
    }
  })

  const gallery = $("#gallery")
  const enlarged = $("#large-shot")
  const captions = [...gallery.querySelectorAll("[data-mode]")]
  let index = 0
  function showSlide(number) {
    index = (number + captions.length) % captions.length
    const current = captions[index]
    const mode = current.dataset.mode
    enlarged.src = shot(mode)
    enlarged.alt = current.querySelector("h3").textContent
    enlarged.height = mode === "safety" ? 968 : Number($(".shot img").getAttribute("height"))
    captions.forEach(caption => { caption.hidden = caption !== current })
    $(".position").textContent = `${index + 1} / ${captions.length}`
  }
  document.querySelectorAll("[data-gallery]").forEach(link => {
    link.addEventListener("click", e => {
      if (!gallery.showModal || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
      e.preventDefault()
      showSlide(0)
      gallery.showModal()
    })
  })
  $(".exit").addEventListener("click", () => gallery.close())
  $(".prev").addEventListener("click", () => showSlide(index - 1))
  $(".next").addEventListener("click", () => showSlide(index + 1))
  gallery.addEventListener("click", e => {
    if (e.target === gallery || e.target.classList.contains("stage")) gallery.close()
  })
  gallery.addEventListener("keydown", e => {
    if (e.key === "ArrowRight") showSlide(index + 1)
    if (e.key === "ArrowLeft") showSlide(index - 1)
  })
  let start = null
  enlarged.addEventListener("touchstart", e => {
    start = e.touches.length === 1 ? e.touches[0] : null
  }, {passive:true})
  enlarged.addEventListener("touchend", e => {
    if (!start) return
    const dx = e.changedTouches[0].clientX - start.clientX
    const dy = e.changedTouches[0].clientY - start.clientY
    if (Math.abs(dx) > Math.max(48, Math.abs(dy) * 1.5)) showSlide(index + (dx < 0 ? 1 : -1))
    start = null
  }, {passive:true})

  const theme = $(".theme")
  function setTheme(dark) {
    root.dataset.theme = dark ? "dark" : "light"
    theme.setAttribute("aria-pressed", String(dark))
    $('meta[name="theme-color"]').content = dark ? "#0a1b31" : "#a3d4f0"
    $(".shot source").media = dark ? "all" : "not all"
    document.querySelectorAll("[data-gallery]").forEach(link => { link.href = shot("closed") })
    if (gallery.open) showSlide(index)
  }
  theme.hidden = false
  setTheme(root.dataset.theme === "dark")
  theme.addEventListener("click", () => {
    setTheme(root.dataset.theme !== "dark")
    root.dataset.manualTheme = ""
    save("lidon-theme", root.dataset.theme)
  })
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change", e => {
    if (!root.hasAttribute("data-manual-theme")) setTheme(e.matches)
  })

  // Leave installation instructions expanded when scripts are unavailable.
  const install = $("#install")
  const brew = $("#homebrew")
  function revealBrew() {
    install.open = true
    brew.focus({preventScroll:true})
  }
  if (location.hash === "#homebrew") revealBrew()
  else install.open = false
  $('.release-row a').addEventListener("click", e => {
    if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) revealBrew()
  })
  window.addEventListener("hashchange", () => {
    if (location.hash === "#homebrew") revealBrew()
  })

  document.querySelectorAll(".command").forEach(row => {
    const copy = row.querySelector("button")
    const message = row.querySelector(".copy-message")
    let timeout
    copy.hidden = !navigator.clipboard?.writeText
    copy.addEventListener("click", async () => {
      clearTimeout(timeout)
      copy.classList.remove("success")
      try {
        await navigator.clipboard.writeText(row.querySelector("code").textContent)
        copy.classList.add("success")
        message.textContent = copy.dataset.copied
      } catch {
        message.textContent = copy.dataset.failed
      }
      timeout = setTimeout(() => {
        copy.classList.remove("success")
        message.textContent = ""
      }, 2500)
    })
  })

  const scenery = $(".scenery")
  const motion = $(".motion")
  const reduced = matchMedia("(prefers-reduced-motion: reduce)")
  let visible = false
  let paused = false
  try { paused = localStorage.getItem("lidon-motion") === "paused" } catch {}

  function populateScene() {
    const water = $(".water")
    const stars = $(".stars")
    for (let row = 0; row < 24; row++) {
      const band = document.createElement("i")
      band.style.setProperty("--row", row)
      band.style.setProperty("--period", `${1.6 + .4 * Math.sin(row * 2)}s`)
      band.style.setProperty("--delay", `${-row * .31}s`)
      water.append(band)
    }
    // Scatter repeatably, so toggling themes or resizing never reshuffles the sky.
    for (let n = 1; n <= 60; n++) {
      const star = document.createElement("i")
      star.style.left = `${n * 61.803 % 100}%`
      star.style.top = `${(n * n * 13.73 + n * 29.3) % 100}%`
      star.style.setProperty("--size", `${1 + (n % 5) * .4}px`)
      star.style.setProperty("--period", `${3.8 + n % 9 * .48}s`)
      star.style.setProperty("--delay", `${-n * .73}s`)
      stars.append(star)
    }
  }
  function updateMotion() {
    if (!reduced.matches && !$(".water").firstChild) populateScene()
    motion.hidden = reduced.matches
    motion.classList.toggle("paused", paused)
    motion.title = paused ? motion.dataset.resume : motion.dataset.pause
    motion.setAttribute("aria-label", motion.title)
    scenery.classList.toggle("animated", !reduced.matches)
    scenery.classList.toggle("playing", !paused && !reduced.matches && visible && !document.hidden)
  }
  motion.addEventListener("click", () => {
    paused = !paused
    save("lidon-motion", paused ? "paused" : null)
    updateMotion()
  })
  reduced.addEventListener("change", updateMotion)
  document.addEventListener("visibilitychange", updateMotion)
  new IntersectionObserver(entries => {
    visible = entries[entries.length - 1].isIntersecting
    updateMotion()
  }).observe($(".atmosphere"))
  updateMotion()
})()
