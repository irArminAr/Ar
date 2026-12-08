(() => {
  "use strict";

  const configuredStreamBases = Array.isArray(window.NOVA_RADIO_CONFIG?.STREAM_PROXY_BASES)
    ? window.NOVA_RADIO_CONFIG.STREAM_PROXY_BASES
    : [window.NOVA_RADIO_CONFIG?.STREAM_PROXY_BASE || ""];
  const streamProxyBases = [...new Set(configuredStreamBases
    .map(value => String(value || "").trim().replace(/\/+$/, ""))
    .filter(Boolean))];
  const streamUrlsFor = mount => streamProxyBases.map(base => base + "/" + encodeURIComponent(mount));
  const activeStreamUrl = station => station.urls?.[station.streamUrlIndex || 0] || station.url;

  const rows = [
    ["8D","8D.mp3","Chill & Ambient"],
    ["Dariush","Dariush.mp3","Classics"],
    ["Dep","Dep.mp3","Rap & Hip-Hop"],
    ["English Remix","English-Remix.mp3","Electronic & Dance"],
    ["English","English.mp3","International"],
    ["Fama Remix","Fama-Remix.mp3","Rap & Hip-Hop"],
    ["GodPoori","GodPoori.mp3","Rap & Hip-Hop"],
    ["Kermanshah Music","Kermanshah-Music.mp3","Regional"],
    ["Lo-Fi Music","Lo_Fi_Music.mp3","Chill & Ambient"],
    ["Mahyar","Mahyar.mp3","Rap & Hip-Hop"],
    ["Pouria Putak","Pouria-Putak.mp3","Rap & Hip-Hop"],
    ["Radio Javan","RadioJavan.mp3","Persian Pop"],
    ["Rap Remix","Rap-Remix.mp3","Rap & Hip-Hop"],
    ["Rap","Rap.mp3","Rap & Hip-Hop"],
    ["Russian","Russian.mp3","International"],
    ["Sogand","Sogand.mp3","Persian Pop"],
    ["Sub Music","SubMusic.mp3","Chill & Ambient"],
    ["TmBax","TmBax.mp3","Rap & Hip-Hop"],
    ["Turkish","Turkish.mp3","International"],
    ["Viguen Music","Viguen_Music.mp3","Classics"],
    ["Vinak Music","Vinak_Music.mp3","Rap & Hip-Hop"],
    ["Amir Tataloo","amirtataloo.mp3","Rap & Hip-Hop"],
    ["Arabic","arabi.mp3","International"],
    ["Asle Rap","aslerap.mp3","Rap & Hip-Hop"],
    ["Aura","aura.mp3","Chill & Ambient"],
    ["Bandari","bandari.mp3","Regional"],
    ["Big Shaggy","bigshaggy.mp3","Rap & Hip-Hop"],
    ["Catchy Beatz","catchybeatz.mp3","Rap & Hip-Hop"],
    ["Fadaei","fadaei.mp3","Rap & Hip-Hop"],
    ["Funk","funk.mp3","Electronic & Dance"],
    ["Hamid Sefat","hamidsefat.mp3","Rap & Hip-Hop"],
    ["Hayedeh","hayedeh.mp3","Classics"],
    ["Hesam Tiem","hesamtiem.mp3","Rap & Hip-Hop"],
    ["Hipapologist","hipapologist.mp3","Rap & Hip-Hop"],
    ["Hip Hop","hiphop.mp3","Rap & Hip-Hop"],
    ["Italian","italian.mp3","International"],
    ["Lori","lori.mp3","Regional"],
    ["Mohsen Chavoshi","mohsenchavoshi.mp3","Persian Pop"],
    ["MTX","mtx.mp3","Rap & Hip-Hop"],
    ["Nedx","nedx.mp3","Rap & Hip-Hop"],
    ["Old","old.mp3","Classics"],
    ["Papa Boyz","papaboyz.mp3","Rap & Hip-Hop"],
    ["Pop","pop.mp3","Persian Pop"],
    ["Reza Pishro","rezapishro.mp3","Rap & Hip-Hop"],
    ["Romantic","romantic.mp3","Persian Pop"],
    ["Saaren","saaren.mp3","Rap & Hip-Hop"],
    ["Sadegh","sadegh.mp3","Rap & Hip-Hop"],
    ["Sami Lone","samilone.mp3","Rap & Hip-Hop"],
    ["Sepehr Khalse","sepehrkhalse.mp3","Rap & Hip-Hop"],
    ["Shahin Najafi","shahinnajafi.mp3","Rap & Hip-Hop"],
    ["Shayan Yo","shayanyo.mp3","Rap & Hip-Hop"],
    ["Shemroon","shemroon.mp3","Chill & Ambient"],
    ["Shomali","shomali.mp3","Regional"],
    ["ShootI","shooti.mp3","Electronic & Dance"],
    ["Tiem","tiem.mp3","Rap & Hip-Hop"],
    ["Yas","yas.mp3","Rap & Hip-Hop"]
  ];

  const stations = rows.map((row, index) => {
    const urls = streamUrlsFor(row[1]);
    return {
      id: row[1], name: row[0], mount: row[1], genre: row[2],
      urls, url: urls[0] || null, streamUrlIndex: 0,
      number: String(index + 1).padStart(2, "0")
    };
  });

  const genreStyles = {
    "Rap & Hip-Hop": "tone-rap",
    "Persian Pop": "tone-persian",
    "Classics": "tone-classics",
    "International": "tone-world",
    "Chill & Ambient": "tone-chill",
    "Electronic & Dance": "tone-electronic",
    "Regional": "tone-regional"
  };
  const genreLabels = {
    "Rap & Hip-Hop": "Rap & Hip-Hop",
    "Persian Pop": "Persian Pop",
    "Classics": "Classics",
    "International": "World Music",
    "Chill & Ambient": "Chill & Lo-fi",
    "Electronic & Dance": "Electronic & Dance",
    "Regional": "Regional Music"
  };

  // Artist images are preferred when available; every station still has a bundled local fallback.
  const persianPopLegendsArt = "https://commons.wikimedia.org/wiki/Special:FilePath/%D9%87%D9%86%D8%B1%D9%85%D9%86%D8%AF%D8%A7%D9%86_%D9%85%D8%AD%D8%A8%D9%88%D8%A8_%D9%82%D8%A8%D9%84_%D8%A7%D8%B2_%D8%A7%D9%86%D9%82%D9%84%D8%A7%D8%A8.jpg?width=1280";
  const stationArtUrls = {
    "RadioJavan.mp3": persianPopLegendsArt,
    "pop.mp3": persianPopLegendsArt,
    "romantic.mp3": persianPopLegendsArt,
    "old.mp3": persianPopLegendsArt,
    "GodPoori.mp3": "https://axpert.ir/wp-content/uploads/2025/09/Rapper-10-1024x1024.webp",
    "Dariush.mp3": "https://is1-ssl.mzstatic.com/image/thumb/Music115/v4/28/99/c7/2899c7a8-f929-bded-8cf3-6d416988d939/pr_source.png/776x776bb.jpg",
    "TmBax.mp3": "https://assets.rjassets.com/static/artists/photos/tm-bax-3dd0896a002e134-photo.jpg",
    "Vinak_Music.mp3": "https://i1.sndcdn.com/artworks-8iz782TLRtPLOtyO-q4iJoQ-t1080x1080.jpg",
    "amirtataloo.mp3": "https://www.navahang.com/images/2023/11/Amir-Tataloo.jpg",
    "Mahyar.mp3": "https://assets.rjassets.com/static/artists/photos/mahyar-13a589fad546986-photo.jpg",
    "Sogand.mp3": "https://play.radiojavan.com/api/image-proxy/image/static/artists/photos/sogand-7f46941fa83ffca-photo.jpg",
    "catchybeatz.mp3": "https://assets.rjassets.com/static/artists/photos/catchybeatz-b06194697678e2e-photo.jpg",
    "fadaei.mp3": "https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/04/8a/ad/048aad85-f619-5590-ad77-cc52deedcfac/198595752616.jpg/800x800cc.jpg",
    "rezapishro.mp3": "https://www.topnaz.com/wp-content/uploads/2023/10/%D8%A8%DB%8C%D9%88%DA%AF%D8%B1%D8%A7%D9%81%DB%8C-%D8%B1%D8%B6%D8%A7-%D9%BE%DB%8C%D8%B4%D8%B1%D9%88.jpg",
    "saaren.mp3": "https://www.navahang.com/images/2024/10/Saaren.jpg",
    "yas.mp3": "https://www.navahang.com/images/2023/11/Yas.jpg"
  };
  const coverPools = {
    "Rap & Hip-Hop": ["urban-mc.webp","rap-hooded.webp","vinyl-dj.webp","dj-stage.webp"],
    "Persian Pop": ["classic-vocalist.webp","urban-mc.webp"],
    "Classics": ["classic-vocalist.webp","vinyl-dj.webp"],
    "International": ["global-city.webp","dj-stage.webp"],
    "Chill & Ambient": ["chill-headphones.webp","vinyl-dj.webp"],
    "Electronic & Dance": ["dj-stage.webp","vinyl-dj.webp"],
    "Regional": ["regional-instruments.webp","global-city.webp"]
  };
  function localCoverForStation(station) {
    const pool = coverPools[station.genre] || coverPools["Rap & Hip-Hop"];
    const sameGenreIndex = stations.filter(item => item.genre === station.genre).findIndex(item => item.id === station.id);
    return "./assets/station-covers/" + pool[Math.max(0, sameGenreIndex) % pool.length];
  }
  function handleArtworkError(event) {
    const image = event.target;
    if (!(image instanceof HTMLImageElement) || !image.dataset.fallback) return;
    if (image.dataset.fallbackTried !== "1") {
      image.dataset.fallbackTried = "1";
      image.src = image.dataset.fallback;
    } else {
      image.remove();
    }
  }

  const audio = document.getElementById("radio-audio");
  const grid = document.getElementById("stations-grid");
  grid.addEventListener("error", handleArtworkError, true);
  document.getElementById("player-art").addEventListener("error", handleArtworkError, true);
  const loadMoreButton = document.getElementById("load-more-stations");
  const searchInput = document.getElementById("search-input");
  const emptyState = document.getElementById("empty-state");
  const playerBar = document.getElementById("player-bar");
  const streamStatus = document.getElementById("stream-status");
  const volumeSlider = document.getElementById("volume-slider");
  const volumeValue = document.getElementById("volume-value");
  const muteButton = document.getElementById("mute-button");
  const favorites = new Set();
  let currentStation = null;
  const categoryBySlug = {
    "rap-hip-hop": "Rap & Hip-Hop", "persian-pop": "Persian Pop",
    "classics": "Classics", "international": "International",
    "chill-ambient": "Chill & Ambient", "electronic-dance": "Electronic & Dance",
    "regional": "Regional"
  };
  const requestedGenre = new URLSearchParams(window.location.search).get("genre");
  let activeFilter = categoryBySlug[requestedGenre] || "All";
  let activeView = "all";
  let searchTerm = "";
  let isLoading = false;
  let playAttemptId = 0;
  let connectionTimer = null;
  let retryTimer = null;
  let stallTimer = null;
  let stablePlaybackTimer = null;
  let playbackRetryCount = 0;
  let hasStartedPlaying = false;
  let failedStationId = null;
  let visibleStationCount = 18;
  let lastAudibleVolume = 0.5;

  const formatNumber = value => new Intl.NumberFormat("en-US").format(value);
  const escapeHtml = value => String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[char]));
  const initials = name => name.split(/\s+/).slice(0, 2).map(part => part.charAt(0)).join("").toUpperCase();
  const byId = id => stations.find(station => station.id === id);
  const tone = genre => genreStyles[genre] || "tone-chill";

  function readFavorites() {
    try {
      const raw = localStorage.getItem("ar-music-favorites") || localStorage.getItem("nova-radio-favorites") || "[]";
      const stored = JSON.parse(raw);
      if (Array.isArray(stored)) {
        stored.forEach(id => {
          if (stations.some(station => station.id === id)) favorites.add(id);
        });
      }
    } catch (_) {}
  }

  function saveFavorites() {
    try { localStorage.setItem("ar-music-favorites", JSON.stringify(Array.from(favorites))); } catch (_) {}
    const count = formatNumber(favorites.size);
    document.getElementById("favorite-count").textContent = count;
    document.getElementById("mobile-favorite-count").textContent = count;
  }

  function toast(message, type) {
    const region = document.getElementById("toast-region");
    const item = document.createElement("div");
    item.className = "toast" + (type ? " " + type : "");
    item.textContent = message;
    region.appendChild(item);
    window.setTimeout(() => item.remove(), 4200);
  }

  function renderGenreCounts() {
    const counts = { All: stations.length };
    stations.forEach(station => { counts[station.genre] = (counts[station.genre] || 0) + 1; });
    document.querySelectorAll("[data-count-for]").forEach(node => {
      node.textContent = formatNumber(counts[node.dataset.countFor] || 0);
    });
  }

  function cardMarkup(station, index) {
    const playing = currentStation && currentStation.id === station.id;
    const favorite = favorites.has(station.id);
    const failed = failedStationId === station.id;
    const title = escapeHtml(station.name);
    const fallbackArt = localCoverForStation(station);
    const artPath = stationArtUrls[station.mount] || fallbackArt;
    return '<article class="station-card ' + tone(station.genre) + (playing ? ' is-playing' : '') + (failed ? ' is-error' : '') + '" data-id="' + escapeHtml(station.id) + '" style="animation-delay:' + (Math.min(index, 10) * 18) + 'ms">' +
      '<span class="station-art ' + (stationArtUrls[station.mount] ? 'station-art-portrait' : 'station-art-wide') + '" aria-hidden="true"><img src="' + escapeHtml(artPath) + '" data-fallback="' + escapeHtml(fallbackArt) + '" alt="" width="840" height="210" loading="lazy" decoding="async" fetchpriority="low" referrerpolicy="no-referrer"></span>' +
      '<div class="station-identity">' +
        '<span class="station-avatar">' + escapeHtml(initials(station.name)) + '</span>' +
        '<div class="station-details">' +
          '<h3 title="' + title + '">' + title + '</h3>' +
        '</div>' +
      '</div>' +
      '<div class="station-actions">' +
        '<button class="station-favorite' + (favorite ? ' active' : '') + '" type="button" data-action="favorite" data-id="' + escapeHtml(station.id) + '" aria-label="' + (favorite ? 'Remove from favorites' : 'Add to favorites') + '" title="' + (favorite ? 'Remove from favorites' : 'Add to favorites') + '">' + (favorite ? '♥' : '♡') + '</button>' +
        '<button class="station-play" type="button" data-action="play" data-id="' + escapeHtml(station.id) + '" aria-label="Play ' + title + '" title="Play ' + title + '">' + (playing && !audio.paused ? 'Ⅱ PAUSE' : '▶ PLAY') + '</button>' +
      '</div>' +
    '</article>';
  }

  function renderStations() {
    const query = searchTerm.trim().toLocaleLowerCase();
    const filtered = stations.filter(station => {
      const matchView = activeView !== "favorites" || favorites.has(station.id);
      const matchGenre = activeFilter === "All" || station.genre === activeFilter;
      const matchQuery = !query || station.name.toLocaleLowerCase().includes(query) ||
        station.genre.toLocaleLowerCase().includes(query) ||
        (genreLabels[station.genre] || "").includes(query);
      return matchView && matchGenre && matchQuery;
    });

    const visibleStations = filtered.slice(0, visibleStationCount);
    grid.innerHTML = visibleStations.map((station, index) => cardMarkup(station, index)).join("");
    loadMoreButton.hidden = filtered.length <= visibleStations.length;
    if (!loadMoreButton.hidden) {
      loadMoreButton.textContent = "SHOW " + formatNumber(Math.min(18, filtered.length - visibleStations.length)) + " MORE STATIONS";
    }
    emptyState.hidden = filtered.length !== 0;
    document.getElementById("results-count").textContent = formatNumber(filtered.length) + " STATIONS";
    document.getElementById("list-title").textContent = activeView === "favorites"
      ? "My Favorites"
      : (activeFilter === "All" ? "All Stations" : (genreLabels[activeFilter] || activeFilter));

    document.querySelectorAll("[data-filter]").forEach(button => {
      button.classList.toggle("active", button.dataset.filter === activeFilter);
    });
    document.querySelectorAll("[data-nav]").forEach(button => {
      button.classList.toggle("active", button.dataset.nav === activeView);
    });
    saveFavorites();
  }

  function updatePlayer() {
    if (!currentStation) return;
    playerBar.classList.add("has-station");
    document.body.classList.add("has-active-player");
    document.getElementById("player-title").textContent = currentStation.name;
    document.getElementById("player-subtitle").textContent = (genreLabels[currentStation.genre] || currentStation.genre) + " · LIVE";
    const art = document.getElementById("player-art");
    art.className = "player-art " + tone(currentStation.genre);
    const fallbackArt = localCoverForStation(currentStation);
    const playerArtUrl = stationArtUrls[currentStation.mount] || fallbackArt;
    art.innerHTML = '<img src="' + escapeHtml(playerArtUrl) + '" data-fallback="' + escapeHtml(fallbackArt) + '" alt="" decoding="async" fetchpriority="high" referrerpolicy="no-referrer"><span>' + escapeHtml(initials(currentStation.name)) + '</span>';
    const favorite = favorites.has(currentStation.id);
    const favoriteButton = document.getElementById("current-favorite");
    favoriteButton.textContent = favorite ? "♥" : "♡";
    favoriteButton.classList.toggle("active", favorite);
    favoriteButton.setAttribute("aria-label", favorite ? "Remove from favorites" : "Add to favorites");
    renderStations();
  }

  function updatePlaybackUI() {
    const playing = !audio.paused && !audio.ended;
    playerBar.classList.toggle("is-playing", playing);
    const button = document.getElementById("play-button");
    button.textContent = playing ? "Ⅱ" : "▶";
    button.title = playing ? "Pause" : "Play";
    button.setAttribute("aria-label", playing ? "Pause" : "Play");
    renderStations();
  }

  function clearConnectionTimer() {
    if (connectionTimer !== null) {
      window.clearTimeout(connectionTimer);
      connectionTimer = null;
    }
  }

  function clearRetryTimer() {
    if (retryTimer !== null) {
      window.clearTimeout(retryTimer);
      retryTimer = null;
    }
  }

  function clearStallTimer() {
    if (stallTimer !== null) {
      window.clearTimeout(stallTimer);
      stallTimer = null;
    }
  }

  function watchStall(station, attempt) {
    // Keep one stall timer: repeated events must not postpone recovery forever.
    if (stallTimer !== null) return;
    stallTimer = window.setTimeout(() => {
      stallTimer = null;
      if (attempt !== playAttemptId || !currentStation || currentStation.id !== station.id) return;
      if (audio.paused) return;
      // Before the first "playing" event, retry even if the browser reports buffered data.
      if (hasStartedPlaying && audio.readyState >= 3) return;
      failPlayback(station, attempt, "stall");
    }, 12000);
  }

  function failPlayback(station, attempt, reason) {
    if (attempt !== playAttemptId || !currentStation || currentStation.id !== station.id) return;
    clearConnectionTimer();
    clearStallTimer();
    if (retryTimer !== null) return;

    const availableUrls = station.urls || [station.url].filter(Boolean);
    const currentUrlIndex = station.streamUrlIndex || 0;
    if (availableUrls.length > currentUrlIndex + 1) {
      station.streamUrlIndex = currentUrlIndex + 1;
      playbackRetryCount = 0;
      isLoading = true;
      streamStatus.textContent = "Switching to backup stream…";
      updatePlaybackUI();
      retryTimer = window.setTimeout(() => {
        retryTimer = null;
        if (attempt !== playAttemptId || !currentStation || currentStation.id !== station.id) return;
        hasStartedPlaying = false;
        audio.pause();
        audio.src = activeStreamUrl(station);
        audio.load();
        isLoading = true;
        watchConnection(station, attempt);
        Promise.resolve(audio.play()).catch(error => {
          if (attempt !== playAttemptId || !currentStation || currentStation.id !== station.id) return;
          if (error?.name === "AbortError") return;
          failPlayback(station, attempt, "error");
        });
      }, 350);
      return;
    }
    const retryDelays = [1200, 3000, 6000];
    if (playbackRetryCount < retryDelays.length) {
      const retryNumber = ++playbackRetryCount;
      isLoading = true;
      streamStatus.textContent = "Unstable connection. Retry " + formatNumber(retryNumber) + " of 3…";
      updatePlaybackUI();

      retryTimer = window.setTimeout(() => {
        retryTimer = null;
        if (attempt !== playAttemptId || !currentStation || currentStation.id !== station.id) return;

        hasStartedPlaying = false;
        clearStallTimer();
        audio.pause();
        audio.src = activeStreamUrl(station);
        audio.load();
        isLoading = true;
        streamStatus.textContent = "Reconnecting to " + station.name + "…";
        watchConnection(station, attempt);

        let retryPromise;
        try {
          retryPromise = audio.play();
        } catch (_) {
          failPlayback(station, attempt, "error");
          return;
        }

        Promise.resolve(retryPromise).catch(error => {
          if (attempt !== playAttemptId || !currentStation || currentStation.id !== station.id) return;
          if (error?.name === "AbortError") return;
          failPlayback(station, attempt, "error");
        });
      }, retryDelays[retryNumber - 1]);
      return;
    }

    clearRetryTimer();
    if (stablePlaybackTimer !== null) {
      window.clearTimeout(stablePlaybackTimer);
      stablePlaybackTimer = null;
    }
    isLoading = false;
    hasStartedPlaying = false;
    failedStationId = station.id;
    audio.pause();
    audio.removeAttribute("src");
    audio.load();
    streamStatus.textContent = reason === "timeout" ? "The radio server did not respond" : "This station could not be played";
    updatePlaybackUI();
    toast(
      "Could not connect to " + station.name + " after three retries. The station source may be temporarily offline.",
      "warn"
    );
  }

  function watchConnection(station, attempt) {
    clearConnectionTimer();
    connectionTimer = window.setTimeout(() => {
      if (attempt !== playAttemptId || !currentStation || currentStation.id !== station.id) return;
      if (!audio.paused && audio.readyState >= 2) return;
      failPlayback(station, attempt, "timeout");
    }, 45000);
  }

  function playStation(station) {
    if (!station) return;
    if (!station.url) {
      failedStationId = station.id;
      streamStatus.textContent = "Stream bridge is not configured";
      renderStations();
      toast("The secure stream bridge is missing from radio-config.js.", "warn");
      return;
    }

    if (currentStation && currentStation.id === station.id && !audio.paused) {
      clearConnectionTimer();
      clearRetryTimer();
      clearStallTimer();
      hasStartedPlaying = false;
      playbackRetryCount = 0;
      if (stablePlaybackTimer !== null) {
        window.clearTimeout(stablePlaybackTimer);
        stablePlaybackTimer = null;
      }
      playAttemptId++;
      isLoading = false;
      audio.pause();
      streamStatus.textContent = "Playback paused";
      updatePlaybackUI();
      return;
    }

    clearRetryTimer();
    clearStallTimer();
    hasStartedPlaying = false;
    playbackRetryCount = 0;
    if (stablePlaybackTimer !== null) {
      window.clearTimeout(stablePlaybackTimer);
      stablePlaybackTimer = null;
    }
    const attempt = ++playAttemptId;
    const changed = !currentStation || currentStation.id !== station.id;
    if (changed || audio.paused) station.streamUrlIndex = 0;
    currentStation = station;
    failedStationId = null;
    clearConnectionTimer();

    const selectedUrl = activeStreamUrl(station);
    if (changed || audio.src !== selectedUrl) {
      audio.pause();
      audio.src = selectedUrl;
      audio.load();
      updatePlayer();
    } else {
      updatePlayer();
    }

    isLoading = true;
    streamStatus.textContent = "Connecting to " + station.name;
    updatePlaybackUI();
    watchConnection(station, attempt);

    let playPromise;
    try {
      playPromise = audio.play();
    } catch (_) {
      failPlayback(station, attempt, "error");
      return;
    }

    Promise.resolve(playPromise).then(() => {
      if (attempt !== playAttemptId || !currentStation || currentStation.id !== station.id) return;
      if (!audio.paused) {
        clearConnectionTimer();
        isLoading = false;
        streamStatus.textContent = "Playing · " + station.name;
        updatePlaybackUI();
      }
    }).catch(error => {
      if (attempt !== playAttemptId || !currentStation || currentStation.id !== station.id) return;
      if (error?.name === "AbortError") return;
      failPlayback(station, attempt, "error");
    });
  }

  function togglePlayback() {
    if (!currentStation) {
      playStation(stations[0]);
      return;
    }
    if (audio.paused) {
      playStation(currentStation);
      return;
    }
    clearConnectionTimer();
    clearRetryTimer();
    clearStallTimer();
    hasStartedPlaying = false;
    playbackRetryCount = 0;
    if (stablePlaybackTimer !== null) {
      window.clearTimeout(stablePlaybackTimer);
      stablePlaybackTimer = null;
    }
    playAttemptId++;
    isLoading = false;
    audio.pause();
    streamStatus.textContent = "Playback paused";
    updatePlaybackUI();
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
    visibleStationCount = 18;
    activeFilter = filter;
    activeView = "all";
    renderStations();
  }

  function setView(view) {
    visibleStationCount = 18;
    activeView = view;
    activeFilter = "All";
    searchTerm = "";
    searchInput.value = "";
    renderStations();
    closeMobileMenu();
    if (view === "favorites") document.getElementById("stations-section").scrollIntoView({ behavior: "smooth", block: "start" });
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

  document.getElementById("next-button").addEventListener("click", () => stepStation(1));
  document.getElementById("previous-button").addEventListener("click", () => stepStation(-1));
  document.getElementById("play-button").addEventListener("click", togglePlayback);
  document.getElementById("current-favorite").addEventListener("click", () => {
    if (currentStation) toggleFavorite(currentStation.id);
  });

  function syncVolumeUI() {
    const currentVolume = audio.muted ? 0 : audio.volume;
    volumeSlider.value = String(currentVolume);
    volumeValue.textContent = Math.round(currentVolume * 100) + "%";
    muteButton.textContent = currentVolume === 0 ? "🔇" : (currentVolume < 0.5 ? "🔉" : "🔊");
    muteButton.title = currentVolume === 0 ? "Unmute" : "Mute";
    muteButton.setAttribute("aria-label", muteButton.title);
    volumeSlider.setAttribute("aria-valuetext", Math.round(currentVolume * 100) + "%");
  }

  volumeSlider.addEventListener("input", event => {
    const nextVolume = Math.max(0, Math.min(1, Number(event.target.value)));
    audio.volume = nextVolume;
    audio.muted = nextVolume === 0;
    if (nextVolume > 0) lastAudibleVolume = nextVolume;
    syncVolumeUI();
  });
  muteButton.addEventListener("click", () => {
    if (audio.muted || audio.volume === 0) {
      audio.muted = false;
      audio.volume = lastAudibleVolume || 0.5;
    } else {
      lastAudibleVolume = audio.volume;
      audio.muted = true;
    }
    syncVolumeUI();
  });
  loadMoreButton.addEventListener("click", () => {
    visibleStationCount += 18;
    renderStations();
  });

  grid.addEventListener("click", event => {
    const button = event.target.closest("button[data-action]");
    if (!button) return;
    const station = byId(button.dataset.id);
    if (!station) return;
    if (button.dataset.action === "play") playStation(station);
    if (button.dataset.action === "favorite") toggleFavorite(station.id);
  });

  document.getElementById("filter-chips").addEventListener("click", event => {
    const button = event.target.closest("button[data-filter]");
    if (button) setFilter(button.dataset.filter);
  });
  document.querySelectorAll("[data-nav]").forEach(button => {
    button.addEventListener("click", () => setView(button.dataset.nav));
  });

  searchInput.addEventListener("input", event => {
    visibleStationCount = 18;
    searchTerm = event.target.value;
    activeView = "all";
    renderStations();
  });
  document.getElementById("clear-filters").addEventListener("click", () => {
    visibleStationCount = 18;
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
    const shareData = { title: "Ar Music", text: "Listen live with Ar Music", url: location.href };
    try {
      if (navigator.share) await navigator.share(shareData);
      else { await copyText(location.href); toast("Website link copied."); }
    } catch (error) {
      if (error?.name !== "AbortError") toast("Sharing is not available in this browser.", "warn");
    }
  });

  document.addEventListener("keydown", event => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
      event.preventDefault();
      searchInput.focus();
    }
    if (event.key === "/" && !["INPUT", "TEXTAREA"].includes(document.activeElement.tagName)) {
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
    clearConnectionTimer();
    clearRetryTimer();
    clearStallTimer();
    hasStartedPlaying = true;
    isLoading = false;
    failedStationId = null;
    if (stablePlaybackTimer !== null) window.clearTimeout(stablePlaybackTimer);
    stablePlaybackTimer = window.setTimeout(() => {
      if (!audio.paused) playbackRetryCount = 0;
      stablePlaybackTimer = null;
    }, 30000);
    streamStatus.textContent = currentStation ? "Playing · " + currentStation.name : "Playing";
    updatePlaybackUI();
  });
  audio.addEventListener("pause", () => {
    clearStallTimer();
    updatePlaybackUI();
  });
  audio.addEventListener("waiting", () => {
    if (!currentStation || audio.paused) return;
    isLoading = true;
    streamStatus.textContent = hasStartedPlaying
      ? "Buffering live audio…"
      : "Waiting for the audio stream…";
    updatePlaybackUI();
    watchStall(currentStation, playAttemptId);
  });
  audio.addEventListener("stalled", () => {
    if (!currentStation || audio.paused) return;
    streamStatus.textContent = hasStartedPlaying
      ? "Unstable source connection. Checking…"
      : "The source has not sent audio yet. Checking…";
    watchStall(currentStation, playAttemptId);
  });
  audio.addEventListener("error", () => {
    if (!currentStation || (!isLoading && audio.paused)) return;
    failPlayback(currentStation, playAttemptId, "error");
  });

  audio.volume = 0.5;
  audio.muted = false;
  syncVolumeUI();
  document.getElementById("year").textContent = String(new Date().getFullYear());
  document.getElementById("total-count").textContent = formatNumber(stations.length);
  readFavorites();
  saveFavorites();
  renderGenreCounts();
  renderStations();

  if (stations.length !== 56) console.error("Expected 56 radio stations, found " + stations.length);
})();