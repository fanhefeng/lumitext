const portrait = matchMedia("(max-width: 640px)");
const figures = document.querySelectorAll("figure[data-film]");

for (const figure of figures) {
  const video = figure.querySelector("video");
  const source = video.querySelector("source");
  const captions = video.querySelector("track");
  const toggle = figure.querySelector(".captions");
  const start = figure.querySelector(".play");
  const runtime = figure.querySelector(".runtime");
  const art = figure.querySelector(".exhibit-art");
  const presets = figure.querySelector(".presets");
  const back = figure.querySelector(".back");
  const error = figure.querySelector(".video-error");
  const fileLink = figure.querySelector(".file-link");
  let captionsEnabled = true;
  // The markup plays without scripting. With the poster control active, no movie is needed yet.
  source.remove();

  function reflectCaptions() {
    captionsEnabled = captions.track.mode === "showing";
    toggle.setAttribute("aria-pressed", String(captionsEnabled));
    toggle.textContent = captionsEnabled ? "Captions on" : "Captions off";
  }

  function showPreview() {
    video.pause();
    if (video.readyState > 0) video.currentTime = 0;
    video.controls = false;
    video.tabIndex = -1;
    figure.dataset.view = "preview";
    art.hidden = false;
    if (presets) presets.hidden = false;
    back.hidden = true;
    start.hidden = false;
  }

  function showFilm() {
    figure.dataset.view = "film";
    art.hidden = true;
    if (presets) presets.hidden = true;
    back.hidden = false;
    start.hidden = true;
    video.controls = true;
    video.tabIndex = 0;
  }

  function chooseCut() {
    const layout = portrait.matches ? "tall" : "wide";
    if (figure.dataset.layout === layout) return;
    // A rotation can happen mid-film. Keep the current edit and its caption timings together.
    if (!video.paused || (video.currentTime > 0 && !video.ended)) return;
    const base = `media/${figure.dataset.film}-${layout}`;
    figure.dataset.layout = layout;
    video.poster = `${base}.webp`;
    const hadSource = source.isConnected;
    source.remove();
    source.src = fileLink.href = `${base}.mp4`;
    captions.src = `${base}.vtt`;
    runtime.textContent = `${portrait.matches ? figure.dataset.tallDuration : figure.dataset.wideDuration} sec`;
    video.controls = false;
    video.tabIndex = -1;
    error.hidden = true;
    start.hidden = false;
    if (hadSource) video.load();
    captions.track.mode = captionsEnabled ? "showing" : "disabled";
    reflectCaptions();
  }

  start.addEventListener("click", () => {
    if (!source.isConnected) {
      video.insertBefore(source, captions);
      video.load();
    }
    showFilm();
    video.focus({ preventScroll: true });
    video.play().catch((reason) => {
      if (reason.name === "AbortError") return;
      showPreview();
      error.hidden = false;
      start.focus({ preventScroll: true });
    });
  });
  video.addEventListener("play", () => {
    showFilm();
    for (const other of document.querySelectorAll("video")) {
      if (other !== video) other.pause();
    }
  });
  video.addEventListener("ended", () => {
    const restoreFocus = document.activeElement === video;
    showPreview();
    chooseCut();
    if (restoreFocus) start.focus({ preventScroll: true });
  });
  back.addEventListener("click", () => {
    showPreview();
    chooseCut();
    start.focus({ preventScroll: true });
  });
  presets?.addEventListener("change", (event) => {
    const choice = event.target.value;
    const images = { paper: "studio.webp", forest: "studio-forest.webp", gold: "studio-gold.webp" };
    if (!Object.hasOwn(images, choice)) return;
    art.src = `media/${images[choice]}`;
    art.alt = `A Mac displays ‘See you tomorrow.’ in the ${choice} color preset on a desk at dusk.`;
  });
  video.addEventListener("error", () => { error.hidden = false; });
  source.addEventListener("error", () => { error.hidden = false; });
  toggle.addEventListener("click", () => {
    captions.track.mode = captions.track.mode === "showing" ? "disabled" : "showing";
    reflectCaptions();
  });
  video.textTracks.addEventListener("change", reflectCaptions);
  portrait.addEventListener("change", chooseCut);
  toggle.hidden = false;
  chooseCut();
  showPreview();
}
