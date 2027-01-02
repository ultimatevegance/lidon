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

  // Only the 1.x release page has a gallery of LidOn menu bar screenshots.
  const gallery = $("#gallery")
  let updateGalleryTheme
  if (gallery) {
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
    swipeSlides(enlarged, delta => showSlide(index + delta))
    updateGalleryTheme = dark => {
      if (root.hasAttribute("data-manual-theme")) $(".shot source").media = dark ? "all" : "not all"
      document.querySelectorAll("[data-gallery]").forEach(link => { link.href = shot("closed") })
      if (gallery.open) showSlide(index)
    }
  }
  // Pinch-to-zoom and panning take precedence over switching screenshots.
  function swipeSlides(image, move, enabled = () => true) {
    let start = null
    image.addEventListener("touchstart", event => {
      start = event.touches.length === 1 && enabled() ? event.touches[0] : null
    }, { passive: true })
    image.addEventListener("touchcancel", () => { start = null }, { passive: true })
    image.addEventListener("touchend", event => {
      if (!start) return
      const dx = event.changedTouches[0].clientX - start.clientX
      const dy = event.changedTouches[0].clientY - start.clientY
      if (Math.abs(dx) > Math.max(48, Math.abs(dy) * 1.5)) move(dx < 0 ? 1 : -1)
      start = null
    }, { passive: true })
  }

  const theme = $(".theme")
  function setTheme(dark) {
    root.dataset.theme = dark ? "dark" : "light"
    theme.setAttribute("aria-pressed", String(dark))
    $('meta[name="theme-color"]').content = dark ? "#070b15" : "#f3f8ff"
    updateGalleryTheme?.(dark)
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
  else install.open = location.hash === "#install"
  $('a[href="#install"]')?.addEventListener("click", e => {
    if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) install.open = true
  })
  $('a[href="#homebrew"]').addEventListener("click", e => {
    if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) revealBrew()
  })
  window.addEventListener("hashchange", () => {
    if (location.hash === "#install") install.open = true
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

  const viewer = $("#dashboard-viewer")
  const dashboardImage = viewer.querySelector("img")
  const zoomButton = $(".preview-zoom")
  zoomButton.addEventListener("click", () => dashboardImage.click())
  // The small stage and full-screen viewer share the same two localized images.
  // Store immutable sources so switching the visible link never changes the slide order.
  const sources = [...document.querySelectorAll("[data-preview]")].map(link => ({
    label: link.dataset.preview, alt: link.dataset.alt, href: link.href
  }))
  const stage = $(".dashboard")
  const stageImage = stage.querySelector("img")
  const switcher = [...document.querySelectorAll(".screen-switch button")]
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)")
  let selectedPreview = 0
  let stageIndex = 0

  function selectScreen(index) {
    if (index === stageIndex) return
    stageIndex = index
    const { label, alt, href } = sources[index]
    switcher.forEach((button, i) => button.setAttribute("aria-pressed", String(index === i)))
    stage.href = href
    stage.setAttribute("aria-label", $(".enlarge").textContent + " · " + label)
    stageImage.alt = alt
    stageImage.src = href
    if (!reducedMotion.matches) {
      stageImage.animate([{opacity:.52, transform:"translateY(4px)"}, {opacity:1, transform:"translateY(0)"}],
                         {duration:240, easing:"cubic-bezier(.22,.8,.28,1)"})
    }
  }
  switcher.forEach((button, i) => button.addEventListener("click", () => selectScreen(i)))
  $(".screen-tools").hidden = false
  $(".enlarge").addEventListener("click", () => stage.click())
  swipeSlides(stageImage, direction => selectScreen((stageIndex + direction + sources.length) % sources.length))

  function resetZoom() {
    viewer.classList.remove("zoomed")
    dashboardImage.setAttribute("aria-pressed", "false")
    zoomButton.setAttribute("aria-pressed", "false")
    viewer.scrollTo(0, 0)
  }
  function previewSlide(number) {
    selectedPreview = (number + sources.length) % sources.length
    const { href, alt, label } = sources[selectedPreview]
    resetZoom()
    dashboardImage.src = href
    dashboardImage.alt = alt
    $(".preview-switch strong").textContent = label
    $(".preview-switch small span").textContent = (selectedPreview + 1) + " / " + sources.length
    $("#preview-description").textContent = alt
  }
  document.querySelectorAll("[data-preview], [data-view-usage]").forEach(link => {
    link.addEventListener("click", event => {
      if (!viewer.showModal || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
      event.preventDefault()
      previewSlide(link === stage ? stageIndex : 1)
      viewer.showModal()
    })
  })
  viewer.querySelectorAll("[data-step]").forEach(button => {
    button.addEventListener("click", () => previewSlide(selectedPreview + Number(button.dataset.step)))
  })
  $(".preview-exit").addEventListener("click", () => viewer.close())
  viewer.addEventListener("keydown", event => {
    if (viewer.classList.contains("zoomed")) return
    if (event.key === "ArrowLeft") previewSlide(selectedPreview - 1)
    if (event.key === "ArrowRight") previewSlide(selectedPreview + 1)
  })
  swipeSlides(dashboardImage, delta => previewSlide(selectedPreview + delta),
              () => !viewer.classList.contains("zoomed"))
  dashboardImage.addEventListener("keydown", event => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault()
      dashboardImage.click()
    }
  })
  viewer.addEventListener("close", resetZoom)
  viewer.addEventListener("click", event => {
    if (event.target === viewer) viewer.close()
    if (event.target.tagName !== "IMG") return
    const before = event.target.getBoundingClientRect()
    const fractionX = event.detail ? (event.clientX - before.x) / before.width : .5
    const fractionY = event.detail ? (event.clientY - before.y) / before.height : .5
    const zoomed = viewer.classList.toggle("zoomed")
    dashboardImage.setAttribute("aria-pressed", String(zoomed))
    zoomButton.setAttribute("aria-pressed", String(zoomed))
    if (zoomed) {
      viewer.scrollTo(event.target.offsetWidth * fractionX - viewer.clientWidth / 2,
                      event.target.offsetHeight * fractionY - viewer.clientHeight / 2)
    }
  })

  // The four illustrations are independent local examples, never live device readings.
  const choices = [...document.querySelectorAll(".feature-list details")]
  const panels = [...document.querySelectorAll(".instrument")]
  choices.forEach((choice, index) => {
    choice.addEventListener("toggle", () => {
      if (!choice.open) return
      choices.forEach(other => { if (other !== choice) other.open = false })
      panels.forEach((panel, i) => { panel.hidden = i !== index })
    })
  })
  // Synthetic CPU (%), RAM (GiB) and download (MB/s) samples, five seconds apart.
  const samples = [
    [24.3,18.1,0.4], [43.1,18.6,0.6], [31.3,18.7,2.9], [62.2,18.8,1.3],
    [39.1,18.5,5.5], [16.5,18.3,4.1], [20.3,18.6,2.5], [42.5,18.2,1.8],
    [81.2,19.3,3.6], [56.3,19.6,2.1], [34.9,19.8,2.6], [27.2,19.5,6.6],
    [38.2,19.7,4.7]
  ]
  const chart = $(".trace")
  const slider = chart.querySelector("input")
  const marker = $("#marker")
  const [cpuDot, netDot] = marker.querySelectorAll("circle")
  const axisTime = $(".axis span")
  const x = index => 480 * index / (samples.length - 1)
  const y = (sample, column) => 86 - sample[column] * (column === 0 ? .86 : 10)
  function line(column) {
    const ys = samples.map(sample => y(sample, column))
    return ys.reduce((path, value, i) => i === 0 ? "M0 " + value :
      path + ` C${x(i - .5)} ${ys[i-1]} ${x(i - .5)} ${value} ${x(i)} ${value}`, "")
  }
  const cpu = line(0)
  $(".cpu-line").setAttribute("d", cpu)
  $(".area").setAttribute("d", cpu + " V86 H0 Z")
  $(".net-line").setAttribute("d", line(2))
  slider.max = samples.length - 1
  function readSample() {
    const i = slider.valueAsNumber
    const sample = samples[i]
    const [load, memory, speed] = sample
    const ago = (samples.length - i - 1) * 5
    const when = ago ? slider.dataset.ago.replace("{n}", ago) : slider.dataset.now
    axisTime.textContent = when
    slider.setAttribute("aria-valuetext", when + " · " + load + "%")
    $(".monitor .meter").style.setProperty("--fill", load + "%")
    $("#load").textContent = load.toFixed(1)
    $("#memory").textContent = memory.toFixed(1)
    $("#speed").textContent = speed.toFixed(1)
    marker.setAttribute("transform", "translate(" + x(i) + " 0)")
    cpuDot.setAttribute("cy", y(sample, 0))
    netDot.setAttribute("cy", y(sample, 2))
  }
  slider.addEventListener("input", readSample)
  slider.addEventListener("pointermove", event => {
    if (event.pointerType !== "mouse" || event.buttons) return
    const i = Math.round((samples.length - 1) * event.offsetX / slider.clientWidth)
    if (slider.valueAsNumber !== i) {
      slider.valueAsNumber = i
      readSample()
    }
  })
  chart.hidden = false
  readSample()

  const files = [...document.querySelectorAll(".files input")]
  const selected = $(".clean output")
  function updateStorage() {
    const tenths = files.reduce((sum, file) => file.checked ? sum + Number(file.value) : sum, 0)
    selected.value = (tenths / 10).toFixed(1)
    $(".clean .meter").style.setProperty("--fill", (100 * tenths / 60) + "%")
  }
  files.forEach(file => file.addEventListener("change", updateStorage))
  updateStorage()
  setTheme(root.dataset.theme === "dark")
})()
