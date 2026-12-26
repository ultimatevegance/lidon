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
  let reflections
  function setTheme(dark) {
    const previous = root.dataset.theme
    root.dataset.theme = dark ? "dark" : "light"
    theme.setAttribute("aria-pressed", String(dark))
    $('meta[name="theme-color"]').content = dark ? "#0a1b31" : "#a3d4f0"
    // The picture already follows system appearance. Override it only for a manual choice.
    if (root.hasAttribute("data-manual-theme")) $(".shot source").media = dark ? "all" : "not all"
    document.querySelectorAll("[data-gallery]").forEach(link => { link.href = shot("closed") })
    if (gallery.open) showSlide(index)
    reflections?.resize()
    if (previous !== root.dataset.theme) moveSky(previous)
  }
  theme.hidden = false
  theme.addEventListener("click", () => {
    root.dataset.manualTheme = ""
    setTheme(root.dataset.theme !== "dark")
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

  // The resting sun and moon belong to the artwork. Only overlay them in motion.
  function moveSky(previous) {
    const current = $(".horizon")
    const setting = current?.querySelector(".setting")
    const reversing = setting?.getAnimations().some(a => a.playState === "running")
    const moving = reversing ? setting : current?.lastElementChild
    const start = moving && !current.hidden && getComputedStyle(moving).transform
    current?.remove()
    if (paused || reduced.matches || (previous && !scenery.classList.contains("playing"))) return

    const horizon = document.createElement("div")
    horizon.className = "horizon"
    function orb(mode) {
      const disk = document.createElement("span")
      disk.className = mode === "dark" ? "orb crescent" : "orb"
      horizon.append(disk)
      return disk
    }
    // A second switch can reverse either leg of the journey.
    if (reversing) {
      horizon.classList.add("returning")
      horizon.style.setProperty("--rise-from", start)
    } else if (previous) {
      horizon.classList.add("switching")
      const outgoing = orb(previous)
      if (start) outgoing.style.transform = start
      outgoing.classList.add("setting")
    }
    orb(root.dataset.theme)
    horizon.addEventListener("animationend", event => {
      if (event.target === horizon) horizon.remove()
    })

    // Start on the first frame with mountains, even on a slow connection.
    // The reflection uses the same responsive image as the backdrop.
    const background = getComputedStyle($(".water i")).backgroundImage.match(/^url\("(.+)"\)$/)
    if (background) {
      const image = new Image()
      horizon.hidden = true
      image.onload = () => { horizon.hidden = false }
      image.onerror = () => horizon.remove()
      image.src = background[1]
      if (image.complete && image.naturalWidth) horizon.hidden = false
    }
    $(".sunlight").after(horizon)
  }

  // Cache a single crest with a bright rim, a halo and a darker trough below it.
  function crest(dark) {
    const image = document.createElement("canvas")
    image.width = 96
    image.height = 32
    const ctx = image.getContext("2d")
    if (!ctx) return
    ctx.translate(48, 16)
    ctx.scale(3, 1)
    const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, 16)
    glow.addColorStop(0, dark ? "#caeeff" : "#fffad6")
    glow.addColorStop(.4, dark ? "#91ccff69" : "#ffcd7770")
    glow.addColorStop(1, "transparent")
    ctx.fillStyle = glow
    ctx.fillRect(-16, -16, 32, 32)
    for (const [y, color] of [[3, dark ? "#153861a8" : "#974b267a"], [0, "#fff"]]) {
      ctx.fillStyle = color
      ctx.beginPath()
      ctx.ellipse(0, y, 12, 1.8, 0, 0, 2 * Math.PI)
      ctx.fill()
    }
    return image
  }

  function animateLake() {
    const glints = document.createElement("canvas")
    const flock = document.createElement("canvas")
    const lake = glints.getContext("2d")
    const sky = flock.getContext("2d")
    const sunlight = crest(false), moonlight = crest(true)
    if (!lake || !sky || !sunlight || !moonlight) return
    glints.className = "glints"
    flock.className = "flock"
    $(".water").append(glints)
    $(".art").append(flock)
    $(".art").classList.add("has-flock")

    const waves = Array.from({length: 216}, (_, n) => {
      // A tapered column, dense near the light source, fans out toward shore.
      const depth = (n * .618034) % 1
      const spread = (n * .414214) % 1 * 2 - 1
      return {
        x: .5 + spread * Math.abs(spread) * (.12 + depth * .35),
        depth, phase: n * 13.7, speed: 2.4 + n % 11 * .31,
        length: (.48 + depth) * (8 + n % 17)
      }
    })
    let width, height, left, right, skyHeight
    let time = 0, last = 0, frame = 0

    function drawWater(light) {
      lake.clearRect(0, 0, width, height)
      for (const {x, depth, phase, speed, length} of waves) {
        const angle = phase + time * speed
        const gleam = (.5 + .5 * Math.sin(angle)) ** 4
        const size = length * (.65 + .8 * gleam)
        const cx = x * width + Math.sin(angle * .48) * (2 + depth * 5)
        const cy = depth * height + Math.cos(angle * .36) * (1 + depth)
        const h = (4 + 6 * depth) * (1 + gleam * .6)
        lake.globalAlpha = gleam * (1 - Math.abs(x - .5) * .85)
        lake.drawImage(light, cx - size/2, cy - h/2, size, h)
      }
    }

    // The flock banks over the valley, each bird alternating short flaps and glides.
    function drawBirds() {
      sky.clearRect(0, 0, flock.width, skyHeight)
      if (right <= left || !skyHeight) return
      sky.fillStyle = "#19364c"
      const span = right - left
      const size = Math.min(1.25, span / 115, skyHeight / 58)
      for (let i = 0; i < 6; i++) {
        const turn = time * .47 - i * .285
        const x = left + span * (.5 + .39 * Math.sin(turn))
        const y = skyHeight * (.47 + .18 * Math.cos(turn) + .15 * Math.sin(i * 2.4 + time * .72))
        const scale = size * (1 - i * .086)
        const flap = Math.max(0, Math.sin(time * 2.6 + i)) * Math.sin(time * 15 + i * 2)
        const tip = -3.8 + flap * 8
        const bend = -4.2 + flap * 2
        sky.save()
        sky.translate(x, y)
        sky.rotate(.3 * Math.sin(turn))
        sky.scale(scale, scale)
        sky.globalAlpha = .94 - i * .071
        sky.beginPath()
        sky.moveTo(-10, tip)
        sky.quadraticCurveTo(-4, bend, 0, 0)
        sky.quadraticCurveTo(4, bend, 10, tip)
        sky.quadraticCurveTo(4, bend + 2, 0, 2.2)
        sky.quadraticCurveTo(-4, bend + 2, -10, tip)
        sky.fill()
        sky.restore()
      }
    }

    function draw() {
      if (!width || !height) return
      const dark = root.dataset.theme === "dark"
      drawWater(dark ? moonlight : sunlight)
      if (!dark) drawBirds()
    }

    function resize() {
      if (reduced.matches) return
      const ratio = Math.min(2, Math.max(1, window.devicePixelRatio || 1))
      for (const ctx of [lake, sky]) {
        const canvas = ctx.canvas
        canvas.width = Math.round(canvas.clientWidth * ratio)
        canvas.height = Math.round(canvas.clientHeight * ratio)
        ctx.scale(ratio, ratio)
      }
      width = glints.clientWidth
      height = glints.clientHeight
      skyHeight = flock.clientHeight
      const rect = flock.getBoundingClientRect()
      const description = $(".description").getBoundingClientRect()
      const betweenColumns = rect.bottom > description.top && rect.top < description.bottom
      left = betweenColumns ? description.right - rect.left : 0
      right = betweenColumns ? $(".shot").getBoundingClientRect().left - rect.left : rect.width
      draw()
    }
    function tick(now) {
      if (now - last >= 1000 / 30 - 1) {
        time += Math.min(now - last, 80) / 1000
        last = now
        draw()
      }
      frame = requestAnimationFrame(tick)
    }
    const observer = new ResizeObserver(resize)
    for (const element of [glints, flock, $(".description"), $(".shot")]) observer.observe(element)
    return {
      resize,
      play(active) {
        if (active && !frame) {
          last = performance.now()
          frame = requestAnimationFrame(tick)
        } else if (!active) {
          cancelAnimationFrame(frame)
          frame = 0
        }
      }
    }
  }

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
    reflections = animateLake()
  }
  function updateMotion() {
    if (reduced.matches) $(".horizon")?.remove()
    if (!reduced.matches && !$(".water").firstChild) populateScene()
    motion.hidden = reduced.matches
    motion.classList.toggle("paused", paused)
    motion.title = paused ? motion.dataset.resume : motion.dataset.pause
    motion.setAttribute("aria-label", motion.title)
    scenery.classList.toggle("animated", !reduced.matches)
    scenery.classList.toggle("playing", !paused && !reduced.matches && visible && !document.hidden)
    reflections?.play(scenery.classList.contains("playing"))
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
  setTheme(root.dataset.theme === "dark")
  updateMotion()
  moveSky()
})()
