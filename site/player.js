const narrowScreen = matchMedia("(max-width: 640px)");
const clock = (seconds) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;

function setTool(button, label, symbol) {
  button.setAttribute("aria-label", label);
  button.title = label;
  button.querySelector("use").setAttribute("href", `#i-${symbol}`);
}

function fullscreenPlayer(screen, video, button) {
  let viewportMode = false;
  let nativeVideoMode = false;
  let inertSiblings = [];
  const page = screen.ownerDocument;
  const nativeScreen = () => page.fullscreenElement || page.webkitFullscreenElement;
  const expanded = () => nativeScreen() === screen || nativeVideoMode || viewportMode;

  function reflect() {
    setTool(button, expanded() ? "Exit fullscreen" : "Enter fullscreen", expanded() ? "restore" : "full");
  }

  // Embedded browsers can deny the Fullscreen API. Use a keyboard-accessible viewport view there.
  function viewport(on) {
    viewportMode = on;
    screen.classList.toggle("viewport-player", on);
    page.documentElement.classList.toggle("viewport-open", on);
    if (on) {
      screen.setAttribute("role", "dialog");
      screen.setAttribute("aria-modal", "true");
      for (let child = screen; child.parentElement && child !== page.body; child = child.parentElement) {
        for (const sibling of child.parentElement.children) {
          if (sibling !== child && !sibling.inert) { sibling.inert = true; inertSiblings.push(sibling); }
        }
      }
    } else {
      screen.setAttribute("role", "group");
      screen.removeAttribute("aria-modal");
      for (const el of inertSiblings) el.inert = false;
      inertSiblings = [];
    }
    reflect();
  }

  function leave() {
    if (viewportMode) viewport(false);
    else if (nativeVideoMode) video.webkitExitFullscreen?.();
    else if (nativeScreen() === screen) (page.exitFullscreen || page.webkitExitFullscreen)?.call(page);
  }

  button.addEventListener("click", async () => {
    if (expanded()) { leave(); return; }
    const request = screen.requestFullscreen || screen.webkitRequestFullscreen;
    if (request && (page.fullscreenEnabled ?? page.webkitFullscreenEnabled) !== false) {
      try { await request.call(screen); return; } catch { /* Embedded WebViews may reject it. */ }
    }
    if (video.webkitSupportsFullscreen && video.webkitEnterFullscreen) {
      try { video.webkitEnterFullscreen(); return; } catch { /* Use the viewport view below. */ }
    }
    viewport(true);
    button.focus({ preventScroll: true });
  });
  page.addEventListener("fullscreenchange", reflect);
  page.addEventListener("webkitfullscreenchange", reflect);
  video.addEventListener("webkitbeginfullscreen", () => { nativeVideoMode = true; video.controls = true; reflect(); });
  video.addEventListener("webkitendfullscreen", () => { nativeVideoMode = false; video.controls = false; reflect(); });
  return { expanded, leave };
}

for (const figure of document.querySelectorAll("figure[data-film]")) {
  const screen = figure.querySelector(".screening");
  const video = figure.querySelector("video");
  const source = video.querySelector("source");
  const captions = video.querySelector("track");
  const entry = figure.querySelector(".film-entry");
  const art = figure.querySelector(".exhibit-art");
  const presets = figure.querySelector(".presets");
  const error = figure.querySelector(".video-error");
  const file = figure.querySelector(".file-link");
  screen.append(document.querySelector("#transport-template").content.cloneNode(true));
  const bar = screen.querySelector(".transport");
  const play = bar.querySelector(".transport-play");
  const sound = bar.querySelector(".sound");
  const cc = bar.querySelector(".cc");
  const seek = bar.querySelector('input[type="range"]');
  const elapsed = bar.querySelector(".elapsed");
  const total = bar.querySelector(".total");
  const expand = fullscreenPlayer(screen, video, bar.querySelector(".expand"));
  let captionsOn = true;
  let dragging = false;
  let durationHint = 0;
  const active = () => figure.dataset.view === "film";
  const duration = () => Number.isFinite(video.duration) && video.duration > 0 ? video.duration : durationHint;
  screen.setAttribute("role", "group");
  screen.setAttribute("aria-label", `${figure.dataset.film === "launch" ? "Launch film" : "Product demo"} player`);
  // Without scripting, the original video and its native controls still work.
  source.remove();

  function syncTime() {
    const length = duration();
    const time = dragging ? Number(seek.value) : video.currentTime || 0;
    elapsed.textContent = clock(time);
    total.textContent = clock(length);
    seek.max = String(length);
    if (!dragging) seek.value = String(time);
    seek.disabled = !Number.isFinite(video.duration) || video.duration <= 0;
    seek.style.setProperty("--progress", `${length ? 100 * time / length : 0}%`);
    seek.setAttribute("aria-valuetext", `${clock(time)} of ${clock(length)}`);
  }
  function syncPlayback() { setTool(play, video.paused ? "Play" : "Pause", video.paused ? "play" : "pause"); }
  function syncSound() { setTool(sound, video.muted ? "Unmute" : "Mute", video.muted ? "muted" : "volume"); }
  function syncCaptions() {
    if (video.webkitDisplayingFullscreen) return;
    // Safari also exposes subtitle tracks embedded in the MP4. Use our authored
    // WebVTT consistently so only one English cue is rendered at a time.
    for (const track of video.textTracks) {
      if (!["captions", "subtitles", "forced"].includes(track.kind)) continue;
      const mode = track === captions.track && captionsOn ? "showing" : "disabled";
      if (track.mode !== mode) track.mode = mode;
    }
    cc.setAttribute("aria-pressed", String(captionsOn));
    cc.title = captionsOn ? "Turn English captions off" : "Turn English captions on";
  }
  function chooseCut() {
    const layout = narrowScreen.matches ? "tall" : "wide";
    if (active() || figure.dataset.layout === layout) return;
    figure.dataset.layout = layout;
    const base = `media/${figure.dataset.film}-${layout}`;
    const previous = source.isConnected;
    source.remove();
    source.src = file.href = `${base}.mp4`;
    captions.src = `${base}.vtt`;
    video.poster = `${base}.webp`;
    durationHint = Number(narrowScreen.matches ? figure.dataset.tallDuration : figure.dataset.wideDuration);
    entry.querySelector(".entry-time").textContent = clock(durationHint);
    if (previous) video.load();
    syncCaptions();
  }
  function closeFilm(restoreFocus) {
    if (expand.expanded()) expand.leave();
    video.pause();
    if (video.readyState > 0) video.currentTime = 0;
    dragging = false;
    figure.dataset.view = "preview";
    video.controls = false;
    video.hidden = true;
    video.tabIndex = -1;
    entry.hidden = art.hidden = false;
    bar.hidden = true;
    if (presets) presets.hidden = false;
    chooseCut();
    if (restoreFocus) entry.focus({ preventScroll: true });
  }
  function showFilm() {
    figure.dataset.view = "film";
    entry.hidden = art.hidden = true;
    if (presets) presets.hidden = true;
    video.controls = false;
    video.hidden = false;
    video.tabIndex = 0;
    bar.hidden = false;
    syncTime(); syncPlayback(); syncSound(); syncCaptions();
  }
  async function requestPlay() {
    try { await video.play(); }
    catch (reason) {
      if (reason.name === "AbortError") return;
      error.hidden = false;
      closeFilm(true);
    }
  }
  function playPause() { if (video.paused) requestPlay(); else video.pause(); }
  entry.addEventListener("click", () => {
    error.hidden = true;
    if (!source.isConnected) { video.insertBefore(source, captions); video.load(); }
    showFilm();
    play.focus({ preventScroll: true });
    requestPlay();
  });
  play.addEventListener("click", playPause);
  video.addEventListener("click", () => { if (active()) playPause(); });
  bar.querySelector(".close-film").addEventListener("click", () => closeFilm(true));
  sound.addEventListener("click", () => { video.muted = !video.muted; });
  cc.addEventListener("click", () => { captionsOn = !captionsOn; syncCaptions(); });
  seek.addEventListener("pointerdown", () => { dragging = true; });
  seek.addEventListener("input", () => { video.currentTime = Number(seek.value); syncTime(); });
  for (const event of ["change", "pointerup", "pointercancel", "blur"]) seek.addEventListener(event, () => { dragging = false; syncTime(); });
  seek.addEventListener("keydown", (event) => {
    if (!["ArrowLeft", "ArrowRight"].includes(event.key)) return;
    event.preventDefault();
    video.currentTime = Math.min(duration(), Math.max(0, video.currentTime + (event.key === "ArrowRight" ? 1 : -1)));
    syncTime();
  });
  screen.addEventListener("keydown", (event) => {
    if (!active() || event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === "Escape") {
      event.preventDefault();
      if (expand.expanded()) expand.leave(); else closeFilm(true);
    } else if (event.target === video && (event.key === " " || event.key === "Enter")) {
      event.preventDefault(); playPause();
    }
  });
  presets?.addEventListener("change", (event) => {
    const choice = event.target.value;
    const images = { paper: "studio.webp", forest: "studio-forest.webp", gold: "studio-gold.webp" };
    if (!Object.hasOwn(images, choice)) return;
    art.src = `media/${images[choice]}`;
    art.alt = `A Mac displays ‘See you tomorrow.’ in the ${choice} color preset on a desk at dusk.`;
  });
  video.addEventListener("play", () => {
    syncPlayback();
    for (const other of document.querySelectorAll("video")) if (other !== video) other.pause();
  });
  video.addEventListener("pause", syncPlayback);
  video.addEventListener("volumechange", syncSound);
  for (const event of ["loadedmetadata", "durationchange", "timeupdate", "seeked"]) video.addEventListener(event, syncTime);
  video.addEventListener("ended", () => closeFilm(screen.contains(document.activeElement)));
  video.addEventListener("error", () => { error.hidden = false; });
  source.addEventListener("error", () => { error.hidden = false; });
  for (const event of ["change", "addtrack"]) video.textTracks.addEventListener(event, syncCaptions);
  video.addEventListener("loadedmetadata", syncCaptions);
  video.addEventListener("webkitendfullscreen", () => {
    captionsOn = [...video.textTracks].some(track => ["captions", "subtitles"].includes(track.kind) && track.mode === "showing");
    syncCaptions();
  });
  narrowScreen.addEventListener("change", chooseCut);
  closeFilm(false);
}
