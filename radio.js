(() => {
  "use strict";

  const DIRECT_STREAM_BASE = "http://46.38.138.69:9000/";
  const STREAM_PROXY_BASE = String(window.NOVA_RADIO_CONFIG?.STREAM_PROXY_BASE || "").trim().replace(/\/+$/, "");
  const streamUrlFor = mount => STREAM_PROXY_BASE
    ? STREAM_PROXY_BASE + "/" + encodeURIComponent(mount)
    : (location.protocol === "https:" ? null : DIRECT_STREAM_BASE + mount);

  const rows = [
    ["8D","8D.mp3","Chill & Mix"],
    ["Dariush","Dariush.mp3","Persian"],
    ["Dep","Dep.mp3","Rap & Hip-Hop"],
    ["English Remix","English-Remix.mp3","World"],
    ["English","English.mp3","World"],
    ["Fama Remix","Fama-Remix.mp3","Chill & Mix"],
    ["GodPoori","GodPoori.mp3","Persian"],
    ["Kermanshah Music","Kermanshah-Music.mp3","Regional"],
    ["Lo-Fi Music","Lo_Fi_Music.mp3","Chill & Mix"],
    ["Mahyar","Mahyar.mp3","Rap & Hip-Hop"],
    ["Pouria Putak","Pouria-Putak.mp3","Rap & Hip-Hop"],
    ["Radio Javan","RadioJavan.mp3","Persian"],
    ["Rap Remix","Rap-Remix.mp3","Rap & Hip-Hop"],
    ["Rap","Rap.mp3","Rap & Hip-Hop"],
    ["Russian","Russian.mp3","World"],
    ["Sogand","Sogand.mp3","Persian"],
    ["Sub Music","SubMusic.mp3","Chill & Mix"],
    ["TmBax","TmBax.mp3","Rap & Hip-Hop"],
    ["Turkish","Turkish.mp3","World"],
    ["Viguen Music","Viguen_Music.mp3","Classics"],
    ["Vinak Music","Vinak_Music.mp3","Persian"],
    ["Welcome","Welcome.mp3","Persian"],
    ["Amir Tataloo","amirtataloo.mp3","Rap & Hip-Hop"],
    ["Arabic","arabi.mp3","World"],
    ["Asle Rap","aslerap.mp3","Rap & Hip-Hop"],
    ["Aura","aura.mp3","Chill & Mix"],
    ["Bandari","bandari.mp3","Regional"],
    ["Big Shaggy","bigshaggy.mp3","Rap & Hip-Hop"],
    ["Catchy Beatz","catchybeatz.mp3","Chill & Mix"],
    ["Fadaei","fadaei.mp3","Rap & Hip-Hop"],
    ["Funk","funk.mp3","Chill & Mix"],
    ["Hamid Sefat","hamidsefat.mp3","Rap & Hip-Hop"],
    ["Hayedeh","hayedeh.mp3","Classics"],
    ["Hesam Tiem","hesamtiem.mp3","Rap & Hip-Hop"],
    ["Hipapologist","hipapologist.mp3","Rap & Hip-Hop"],
    ["Hip Hop","hiphop.mp3","Rap & Hip-Hop"],
    ["Italian","italian.mp3","World"],
    ["Lori","lori.mp3","Regional"],
    ["Mohsen Chavoshi","mohsenchavoshi.mp3","Classics"],
    ["MTX","mtx.mp3","Rap & Hip-Hop"],
    ["Nedx","nedx.mp3","Rap & Hip-Hop"],
    ["Old","old.mp3","Classics"],
    ["Papa Boyz","papaboyz.mp3","Rap & Hip-Hop"],
    ["Pop","pop.mp3","Chill & Mix"],
    ["Reza Pishro","rezapishro.mp3","Rap & Hip-Hop"],
    ["Romantic","romantic.mp3","Classics"],
    ["Saaren","saaren.mp3","Persian"],
    ["Sadegh","sadegh.mp3","Rap & Hip-Hop"],
    ["Sami Lone","samilone.mp3","Rap & Hip-Hop"],
    ["Sepehr Khalse","sepehrkhalse.mp3","Rap & Hip-Hop"],
    ["Shahin Najafi","shahinnajafi.mp3","Rap & Hip-Hop"],
    ["Shayan Yo","shayanyo.mp3","Rap & Hip-Hop"],
    ["Shemroon","shemroon.mp3","Regional"],
    ["Shomali","shomali.mp3","Regional"],
    ["ShootI","shooti.mp3","Chill & Mix"],
    ["Tiem","tiem.mp3","Rap & Hip-Hop"],
    ["Yas","yas.mp3","Rap & Hip-Hop"]
  ];

  const stations = rows.map((row, index) => ({
    id: row[1],
    name: row[0],
    mount: row[1],
    genre: row[2],
    url: streamUrlFor(row[1]),
    directUrl: DIRECT_STREAM_BASE + row[1],
    number: String(index + 1).padStart(2, "0")
  }));

  const quickNames = ["Radio Javan", "Sub Music", "Lo-Fi Music", "Welcome", "Yas", "Old"];
  const quickStations = quickNames.map(name => stations.find(station => station.name === name)).filter(Boolean);
  const genreStyles = {
    "Persian": "tone-persian",
    "Rap & Hip-Hop": "tone-rap",
    "World": "tone-world",
    "Chill & Mix": "tone-chill",
    "Classics": "tone-classics",
    "Regional": "tone-regional"
  };

  const audio = document.getElementById("radio-audio");
  const grid = document.getElementById("stations-grid");
  const quickGrid = document.getElementById("quick-grid");
  const searchInput = document.getElementById("search-input");
  const emptyState = document.getElementById("empty-state");
  const playerBar = document.getElementById("player-bar");
  const streamStatus = document.getElementById("stream-status");
  const favorites = new Set();
  let currentStation = null;
  let activeFilter = "All";
  let activeView = "discover";
  let searchTerm = "";
  let isLoading = false;
  let playAttemptId = 0;

  const escapeHtml = value => String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[char]));
  const initials = name => name.split(/\s+/).slice(0, 2).map(part => part.charAt(0)).join("").toUpperCase();
  const byId = id => stations.find(station => station.id === id);
  const tone = genre => genreStyles[genre] || "tone-mix";

  function readFavorites() {
    try {
      const raw = localStorage.getItem("ar-music-favorites") || localStorage.getItem("nova-radio-favorites") || "[]";
      const stored = JSON.parse(raw);
      if (Array.isArray(stored)) stored.forEach(id => { if (stations.some(station => station.id === id)) favorites.add(id); });
    } catch (_) {}
  }

  function saveFavorites() {
    try { localStorage.setItem("ar-music-favorites", JSON.stringify(Array.from(favorites))); } catch (_) {}
    const count = String(favorites.size);
    document.getElementById("favorite-count").textContent = count;
    document.getElementById("mobile-favorite-count").textContent = count;
  }

  function toast(message, type) {
    const region = document.getElementById("toast-region");
    const item = document.createElement("div");
    item.className = "toast" + (type ? " " + type : "");
    item.textContent = message;
    region.appendChild(item);
    window.setTimeout(() => item.remove(), 4800);
  }

  function safeLink(raw) {
    const value = String(raw || "#advertise").trim();
    return /^(https?:\/\/|mailto:|#)/i.test(value) ? value : "#advertise";
  }

  function renderBannerAd() {
    const slot = document.getElementById("billboard-slot");
    const ad = window.AR_MUSIC_ADS?.billboard || {};
    if (ad.enabled === false) { slot.hidden = true; return; }
    const image = ad.image ? '<img src="' + escapeHtml(ad.image) + '" alt="">' : "";
    const external = /^https?:\/\//i.test(String(ad.href || ""));
    slot.innerHTML =
      '<a class="sponsor-banner' + (image ? ' is-image' : '') + '" href="' + escapeHtml(safeLink(ad.href)) + '"' +
      (external ? ' target="_blank" rel="noopener noreferrer"' : "") + '>' +
      '<div class="sponsor-art">' + (image || '<span>AR+</span>') + '</div>' +
      '<div class="sponsor-copy"><span class="sponsor-label">' + escapeHtml(ad.label || "AD SPACE AVAILABLE") + '</span>' +
      '<h3>' + escapeHtml(ad.title || "Your brand belongs in the mix.") + '</h3>' +
      '<p>' + escapeHtml(ad.description || "A high-visibility placement for a brand with something to say.") + '</p></div>' +
      '<span class="sponsor-cta">' + escapeHtml(ad.button || "Explore placements") + '</span></a>';
  }

  function cardMarkup(station) {
    const playing = currentStation && currentStation.id === station.id;
    const favorite = favorites.has(station.id);
    const status = playing ? (isLoading ? "CONNECTING" : (audio.paused ? "READY TO PLAY" : "ON AIR")) : "LIVE STATION";
    return '<article class="station-card ' + tone(station.genre) + (playing ? ' is-playing' : '') + '" data-id="' + escapeHtml(station.id) + '">' +
      '<div class="station-card-top"><span class="station-number">NO. ' + station.number + '</span>' +
      '<button class="station-favorite' + (favorite ? ' active' : '') + '" type="button" data-action="favorite" data-id="' + escapeHtml(station.id) + '" aria-label="' + (favorite ? 'Remove from saved stations' : 'Save station') + '" title="' + (favorite ? 'Remove saved station' : 'Save station') + '">' + (favorite ? '♥' : '♡') + '</button></div>' +
      '<div class="station-card-main"><div class="station-art"><span>' + escapeHtml(initials(station.name)) + '</span></div>' +
      '<div class="station-info"><span class="station-genre">' + escapeHtml(station.genre) + '</span><h3 title="' + escapeHtml(station.name) + '">' + escapeHtml(station.name) + '</h3>' +
      '<span class="station-status"><i></i>' + status + '</span></div></div>' +
      '<div class="station-card-bottom"><span class="station-number">AR MUSIC / FM</span>' +
      '<button class="station-play" type="button" data-action="play" data-id="' + escapeHtml(station.id) + '" aria-label="Play ' + escapeHtml(station.name) + '" title="Play ' + escapeHtml(station.name) + '">' + (playing && !audio.paused ? "Ⅱ" : "▶") + '</button></div></article>';
  }

  function inFeedAdMarkup() {
    const ad = window.AR_MUSIC_ADS?.inFeed || {};
    if (ad.enabled === false) return "";
    const href = safeLink(ad.href);
    const external = /^https?:\/\//i.test(String(ad.href || ""));
    return '<article class="infeed-ad"><small>' + escapeHtml(ad.label || "PARTNER SPOTLIGHT") + '</small>' +
      '<strong>' + escapeHtml(ad.title || "Make your message part of the mix.") + '</strong>' +
      '<a href="' + escapeHtml(href) + '"' + (external ? ' target="_blank" rel="noopener noreferrer"' : "") + '>' +
      escapeHtml(ad.button || "Explore ad space") + ' ↗</a></article>';
  }

  function renderStations() {
    const query = searchTerm.trim().toLocaleLowerCase();
    const filtered = stations.filter(station => {
      const matchView = activeView !== "favorites" || favorites.has(station.id);
      const matchGenre = activeFilter === "All" || station.genre === activeFilter;
      const matchQuery = !query || station.name.toLocaleLowerCase().includes(query) || station.genre.toLocaleLowerCase().includes(query);
      return matchView && matchGenre && matchQuery;
    });

    let markup = "";
    filtered.forEach((station, index) => {
      markup += cardMarkup(station);
      if (index === 7 && activeView !== "favorites" && activeFilter === "All" && !query) markup += inFeedAdMarkup();
    });
    grid.innerHTML = markup;
    emptyState.hidden = filtered.length !== 0;
    document.getElementById("results-count").textContent = filtered.length + (filtered.length === 1 ? " STATION" : " STATIONS");

    document.querySelectorAll("[data-filter]").forEach(button => button.classList.toggle("active", button.dataset.filter === activeFilter));
    document.querySelectorAll("[data-nav]").forEach(button => {
      const isActive = button.dataset.nav === activeView;
      button.classList.toggle("active", isActive);
      if (button.classList.contains("mobile-nav-link")) button.classList.toggle("active", isActive);
    });
    saveFavorites();
  }

  function renderQuickPicks() {
    quickGrid.innerHTML = quickStations.map(station =>
      '<button class="quick-card ' + tone(station.genre) + '" type="button" data-action="play" data-id="' + escapeHtml(station.id) + '" style="--quick-accent:var(--tone)" aria-label="Play ' + escapeHtml(station.name) + '">' +
      '<span class="quick-art">' + escapeHtml(initials(station.name)) + '</span>' +
      '<span class="quick-details"><strong>' + escapeHtml(station.name) + '</strong><span>' + escapeHtml(station.genre) + '</span></span>' +
      '<span class="quick-play">▶</span></button>'
    ).join("");
  }

  function updatePlayer() {
    if (!currentStation) return;
    document.getElementById("player-title").textContent = currentStation.name;
    document.getElementById("player-subtitle").textContent = currentStation.genre + " · LIVE RADIO";
    const art = document.getElementById("player-art");
    art.className = "player-art " + tone(currentStation.genre);
    art.innerHTML = "<span>" + escapeHtml(initials(currentStation.name)) + "</span>";
    const favorite = favorites.has(currentStation.id);
    const favoriteButton = document.getElementById("current-favorite");
    favoriteButton.textContent = favorite ? "♥" : "♡";
    favoriteButton.classList.toggle("active", favorite);
    favoriteButton.setAttribute("aria-label", favorite ? "Remove current station from saved stations" : "Save current station");
    renderStations();
  }

  function updatePlaybackUI() {
    const playing = !audio.paused && !audio.ended;
    playerBar.classList.toggle("is-playing", playing);
    const button = document.getElementById("play-button");
    button.textContent = playing ? "Ⅱ" : "▶";
    button.title = playing ? "Pause" : "Play";
    button.setAttribute("aria-label", playing ? "Pause" : "Play");
    document.getElementById("player-equalizer").style.opacity = playing ? "1" : ".3";
    renderStations();
  }

  async function playStation(station) {
    if (!station) return;
    if (!station.url) {
      toast("The secure radio bridge is not configured. Refresh the page or check radio-config.js.", "warn");
      streamStatus.textContent = "BRIDGE NOT CONFIGURED";
      return;
    }

    if (currentStation && currentStation.id === station.id && !audio.paused) {
      audio.pause();
      streamStatus.textContent = "PAUSED";
      updatePlaybackUI();
      return;
    }

    const attempt = ++playAttemptId;
    const changed = !currentStation || currentStation.id !== station.id;
    currentStation = station;

    if (changed) {
      audio.pause();
      audio.src = station.url;
      audio.load();
      updatePlayer();
    }

    isLoading = true;
    streamStatus.textContent = "CONNECTING TO " + station.name.toUpperCase();
    updatePlaybackUI();

    try {
      await audio.play();
      if (attempt !== playAttemptId || !currentStation || currentStation.id !== station.id) return;
      isLoading = false;
      streamStatus.textContent = "ON AIR · " + station.name.toUpperCase();
      updatePlaybackUI();
    } catch (error) {
      if (attempt !== playAttemptId || !currentStation || currentStation.id !== station.id || error?.name === "AbortError") return;
      isLoading = false;
      const code = audio.error ? audio.error.code : "n/a";
      streamStatus.textContent = "STREAM UNAVAILABLE";
      updatePlaybackUI();
      toast("Could not start " + station.name + ". The station or stream bridge may be offline. (" + code + ")", "warn");
    }
  }

  function togglePlayback() {
    if (!currentStation) { playStation(byId("Welcome.mp3")); return; }
    if (audio.paused) {
      if (!audio.src) { playStation(currentStation); return; }
      audio.play().then(() => {
        streamStatus.textContent = "ON AIR · " + currentStation.name.toUpperCase();
      }).catch(() => toast("The stream could not be resumed. Try another station.", "warn"));
    } else {
      audio.pause();
      streamStatus.textContent = "PAUSED";
    }
  }

  function stepStation(direction) {
    if (!currentStation) { playStation(stations[0]); return; }
    const index = stations.findIndex(station => station.id === currentStation.id);
    playStation(stations[(index + direction + stations.length) % stations.length]);
  }

  function toggleFavorite(id) {
    if (favorites.has(id)) favorites.delete(id);
    else favorites.add(id);
    saveFavorites();
    renderStations();
    if (currentStation && currentStation.id === id) updatePlayer();
  }

  function setFilter(filter) {
    activeFilter = filter;
    if (filter !== "All") activeView = "all";
    renderStations();
    document.getElementById("stations-section").scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function setView(view) {
    activeView = view;
    activeFilter = "All";
    searchTerm = "";
    searchInput.value = "";
    renderStations();
    closeMobileMenu();
    if (view === "discover") window.scrollTo({ top: 0, behavior: "smooth" });
    else document.getElementById("stations-section").scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function closeMobileMenu() {
    const menu = document.getElementById("mobile-menu");
    const button = document.getElementById("menu-button");
    menu.hidden = true;
    button.setAttribute("aria-expanded", "false");
    button.setAttribute("aria-label", "Open menu");
  }

  function copyText(value) {
    if (navigator.clipboard?.writeText) return navigator.clipboard.writeText(value);
    return Promise.reject(new Error("Clipboard unavailable"));
  }

  document.getElementById("hero-play").addEventListener("click", () => playStation(byId("Welcome.mp3")));
  document.getElementById("next-button").addEventListener("click", () => stepStation(1));
  document.getElementById("previous-button").addEventListener("click", () => stepStation(-1));
  document.getElementById("play-button").addEventListener("click", togglePlayback);
  document.getElementById("current-favorite").addEventListener("click", () => {
    if (currentStation) toggleFavorite(currentStation.id);
  });

  document.getElementById("volume-slider").addEventListener("input", event => {
    audio.volume = Number(event.target.value);
    audio.muted = audio.volume === 0;
    document.getElementById("mute-button").textContent = audio.muted ? "◌" : "◖";
  });
  document.getElementById("mute-button").addEventListener("click", () => {
    audio.muted = !audio.muted;
    document.getElementById("mute-button").textContent = audio.muted ? "◌" : "◖";
  });
  document.getElementById("copy-button").addEventListener("click", async () => {
    if (!currentStation) { toast("Choose a station first."); return; }
    try {
      await copyText(currentStation.url || currentStation.directUrl);
      toast("Stream link copied.");
    } catch (_) { toast("Copy is unavailable in this browser.", "warn"); }
  });

  grid.addEventListener("click", event => {
    const button = event.target.closest("button[data-action]");
    if (!button) return;
    const station = byId(button.dataset.id);
    if (!station) return;
    if (button.dataset.action === "play") playStation(station);
    if (button.dataset.action === "favorite") toggleFavorite(station.id);
  });
  quickGrid.addEventListener("click", event => {
    const button = event.target.closest("button[data-action='play']");
    if (button) playStation(byId(button.dataset.id));
  });

  document.getElementById("filter-chips").addEventListener("click", event => {
    const button = event.target.closest("button[data-filter]");
    if (button) setFilter(button.dataset.filter);
  });
  document.querySelectorAll("[data-nav]").forEach(button => {
    button.addEventListener("click", () => setView(button.dataset.nav));
  });

  searchInput.addEventListener("input", event => {
    searchTerm = event.target.value;
    activeView = "all";
    renderStations();
  });
  document.getElementById("clear-filters").addEventListener("click", () => {
    activeView = "all";
    activeFilter = "All";
    searchTerm = "";
    searchInput.value = "";
    renderStations();
  });

  document.getElementById("menu-button").addEventListener("click", () => {
    const menu = document.getElementById("mobile-menu");
    const button = document.getElementById("menu-button");
    const open = menu.hidden;
    menu.hidden = !open;
    button.setAttribute("aria-expanded", String(open));
    button.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  });
  document.getElementById("mobile-menu").addEventListener("click", event => {
    if (event.target.closest("a")) closeMobileMenu();
  });

  document.getElementById("share-button").addEventListener("click", async () => {
    const shareData = { title: "Ar Music", text: "Find your frequency on Ar Music.", url: location.href };
    try {
      if (navigator.share) await navigator.share(shareData);
      else { await copyText(location.href); toast("Website link copied."); }
    } catch (error) {
      if (error?.name !== "AbortError") toast("Sharing is unavailable in this browser.", "warn");
    }
  });

  document.addEventListener("keydown", event => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
      event.preventDefault();
      searchInput.focus();
    }
    if (event.key === "Escape") {
      closeMobileMenu();
      searchInput.blur();
    }
    if (event.code === "Space" && !["INPUT", "TEXTAREA", "BUTTON"].includes(document.activeElement.tagName)) {
      event.preventDefault();
      togglePlayback();
    }
  });

  audio.addEventListener("playing", () => {
    isLoading = false;
    streamStatus.textContent = currentStation ? "ON AIR · " + currentStation.name.toUpperCase() : "ON AIR";
    updatePlaybackUI();
  });
  audio.addEventListener("pause", updatePlaybackUI);
  audio.addEventListener("waiting", () => {
    isLoading = true;
    streamStatus.textContent = "BUFFERING…";
    updatePlaybackUI();
  });
  audio.addEventListener("error", () => {
    isLoading = false;
    streamStatus.textContent = "STREAM UNAVAILABLE";
    updatePlaybackUI();
  });

  function setupRevealAnimations() {
    const revealItems = document.querySelectorAll(".reveal");
    if (!("IntersectionObserver" in window)) {
      revealItems.forEach(item => item.classList.add("is-visible"));
      return;
    }
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });
    revealItems.forEach(item => observer.observe(item));
  }

  audio.volume = 0.8;
  document.getElementById("year").textContent = String(new Date().getFullYear());
  document.getElementById("total-count").textContent = String(stations.length);
  readFavorites();
  saveFavorites();
  renderBannerAd();
  renderQuickPicks();
  renderStations();
  setupRevealAnimations();

  if (stations.length !== 57) console.error("Expected 57 radio stations, found " + stations.length);
})();