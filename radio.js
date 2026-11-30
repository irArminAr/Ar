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

  const quickNames = ["Welcome", "Radio Javan", "Lo-Fi Music", "Rap", "Old", "English"];
  const quickStations = quickNames.map(name => stations.find(station => station.name === name)).filter(Boolean);
  const audio = document.getElementById("radio-audio");
  const grid = document.getElementById("stations-grid");
  const quickGrid = document.getElementById("quick-grid");
  const searchInput = document.getElementById("search-input");
  const emptyState = document.getElementById("empty-state");
  const playerBar = document.getElementById("player-bar");
  const streamStatus = document.getElementById("stream-status");
  let currentStation = null;
  let activeFilter = "All";
  let activeView = "discover";
  let searchTerm = "";
  let isLoading = false;
  let warningShown = false;
  let playAttemptId = 0;
  let favorites = new Set();

  try {
    // Migrate saved favorites from the previous NOVA RADIO name without losing them.
    const savedValue = localStorage.getItem("ar-music-favorites")
      ?? localStorage.getItem("nova-radio-favorites")
      ?? "[]";
    const saved = JSON.parse(savedValue);
    if (Array.isArray(saved)) favorites = new Set(saved.filter(id => stations.some(station => station.id === id)));
  } catch (_) {}

  const tone = genre => ({
    "Persian":"tone-persian",
    "Rap & Hip-Hop":"tone-rap",
    "World":"tone-world",
    "Chill & Mix":"tone-chill",
    "Classics":"tone-classics",
    "Regional":"tone-regional"
  }[genre] || "tone-mix");

  const initials = name => name.split(/\s+/).slice(0,2).map(part => part.charAt(0)).join("").toUpperCase();
  const byId = id => stations.find(station => station.id === id);

  function toast(message, type) {
    const region = document.getElementById("toast-region");
    const item = document.createElement("div");
    item.className = "toast" + (type ? " " + type : "");
    item.textContent = message;
    region.appendChild(item);
    window.setTimeout(() => item.remove(), 6500);
  }

  function saveFavorites() {
    try { localStorage.setItem("ar-music-favorites", JSON.stringify(Array.from(favorites))); } catch (_) {}
    document.getElementById("favorite-count").textContent = String(favorites.size);
  }

  function cardMarkup(station) {
    const playing = currentStation && currentStation.id === station.id;
    const favorite = favorites.has(station.id);
    return '<article class="station-card' + (playing ? ' is-playing' : '') + '" data-id="' + station.id + '">' +
      '<div class="station-art ' + tone(station.genre) + '"><span>' + initials(station.name) + '</span><small>' + station.number + '</small></div>' +
      '<div class="station-info"><strong title="' + station.name + '">' + station.name + '</strong>' +
      '<div class="station-meta"><span class="genre-tag">' + station.genre + '</span><span class="kbps-tag">128 KBPS</span></div>' +
      '<div class="station-state"><i></i><span>' + (playing ? (isLoading ? 'CONNECTING…' : (audio.paused ? 'READY TO PLAY' : 'NOW PLAYING')) : 'LIVE RADIO') + '</span></div></div>' +
      '<div class="station-actions"><button class="station-play" data-action="play" data-id="' + station.id + '" title="Play ' + station.name + '" aria-label="Play ' + station.name + '">' + (playing && !audio.paused ? 'Ⅱ' : '▶') + '</button>' +
      '<button class="station-favorite' + (favorite ? ' active' : '') + '" data-action="favorite" data-id="' + station.id + '" title="' + (favorite ? 'Remove favorite' : 'Add favorite') + '" aria-label="' + (favorite ? 'Remove from favorites' : 'Add to favorites') + '">' + (favorite ? '♥' : '♡') + '</button></div></article>';
  }

  function renderStations() {
    const query = searchTerm.trim().toLocaleLowerCase();
    const filtered = stations.filter(station => {
      const matchView = activeView !== "favorites" || favorites.has(station.id);
      const matchGenre = activeFilter === "All" || station.genre === activeFilter;
      const matchQuery = !query || station.name.toLocaleLowerCase().includes(query) || station.genre.toLocaleLowerCase().includes(query);
      return matchView && matchGenre && matchQuery;
    });
    grid.innerHTML = filtered.map(cardMarkup).join("");
    emptyState.hidden = filtered.length !== 0;
    document.getElementById("results-count").textContent = filtered.length + (filtered.length === 1 ? " STATION" : " STATIONS");
    document.querySelectorAll(".filter-chip").forEach(button => button.classList.toggle("active", button.dataset.filter === activeFilter));
    document.querySelectorAll(".genre-link").forEach(button => button.classList.toggle("active", button.dataset.filter === activeFilter));
    document.querySelectorAll(".nav-link").forEach(button => button.classList.toggle("active", button.dataset.nav === activeView));
    saveFavorites();
  }

  function renderQuickPicks() {
    quickGrid.innerHTML = quickStations.map(station =>
      '<button class="quick-card ' + tone(station.genre) + '" data-action="play" data-id="' + station.id + '" style="--card-accent:var(--' + ({
        "Persian":"violet","Rap & Hip-Hop":"pink","World":"blue","Chill & Mix":"mint","Classics":"gold","Regional":"orange"
      }[station.genre] || "violet") + ')" aria-label="Play ' + station.name + '">' +
      '<span class="quick-icon">' + initials(station.name) + '</span><span class="quick-text"><strong>' + station.name + '</strong><span>' + station.genre + '</span></span><span class="quick-play">▶</span></button>'
    ).join("");
  }

  function updatePlayer() {
    const title = document.getElementById("player-title");
    const subtitle = document.getElementById("player-subtitle");
    const art = document.getElementById("player-art");
    const favButton = document.getElementById("current-favorite");
    if (!currentStation) return;
    title.textContent = currentStation.name;
    subtitle.textContent = currentStation.genre + " · 128 kbps";
    art.className = "player-art " + tone(currentStation.genre);
    art.innerHTML = "<span>" + initials(currentStation.name) + "</span>";
    favButton.textContent = favorites.has(currentStation.id) ? "♥" : "♡";
    favButton.classList.toggle("active", favorites.has(currentStation.id));
    favButton.setAttribute("aria-label", favorites.has(currentStation.id) ? "Remove current station from favorites" : "Add current station to favorites");
    renderStations();
  }

  function updatePlaybackUI() {
    const playing = !audio.paused && !audio.ended;
    playerBar.classList.toggle("is-playing", playing);
    document.getElementById("play-button").textContent = playing ? "Ⅱ" : "▶";
    document.getElementById("play-button").title = playing ? "Pause" : "Play";
    document.getElementById("play-button").setAttribute("aria-label", playing ? "Pause" : "Play");
    document.getElementById("player-equalizer").style.opacity = playing ? "1" : ".55";
    renderStations();
  }

  async function playStation(station) {
    if (!station) return;
    const attemptId = ++playAttemptId;

    if (!station.url) {
      toast("The secure radio bridge URL was not loaded. Refresh the page with Ctrl + F5 and try again.", "warn");
      streamStatus.textContent = "HTTPS BRIDGE NOT LOADED";
      return;
    }
    if (currentStation && currentStation.id === station.id && !audio.paused) {
      audio.pause();
      streamStatus.textContent = "PAUSED";
      updatePlaybackUI();
      return;
    }

    const changed = !currentStation || currentStation.id !== station.id;
    currentStation = station;
    if (changed) {
      audio.pause();
      audio.src = station.url;
      audio.load();
      updatePlayer();
    }

    isLoading = true;
    streamStatus.textContent = "CONNECTING…";
    updatePlaybackUI();

    try {
      await audio.play();

      // A newer station selection may have cancelled this attempt.
      if (attemptId !== playAttemptId || !currentStation || currentStation.id !== station.id) return;

      isLoading = false;
      streamStatus.textContent = "ON AIR · " + station.name.toUpperCase();
      updatePlaybackUI();
    } catch (error) {
      // Chrome rejects the previous play() promise with AbortError when a
      // listener quickly chooses another station. That is not a real failure.
      if (attemptId !== playAttemptId || !currentStation || currentStation.id !== station.id || error?.name === "AbortError") return;

      isLoading = false;
      const mediaCode = audio.error ? audio.error.code : "n/a";
      streamStatus.textContent = "STREAM ERROR · " + mediaCode;
      updatePlaybackUI();

      const reason = error?.name || "PlaybackError";
      toast("Could not start " + station.name + " (" + reason + ", media code " + mediaCode + "). Try another station.", "warn");
    }
  }

  function stepStation(direction) {
    if (!currentStation) {
      playStation(stations[0]);
      return;
    }
    const index = stations.findIndex(station => station.id === currentStation.id);
    const nextIndex = (index + direction + stations.length) % stations.length;
    playStation(stations[nextIndex]);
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
    document.getElementById("stations-section").scrollIntoView({behavior:"smooth",block:"start"});
  }

  function closeSidebar() {
    document.getElementById("sidebar").classList.remove("open");
    document.getElementById("mobile-scrim").classList.remove("show");
  }

  document.getElementById("hero-play").addEventListener("click", () => playStation(byId("Welcome.mp3")));
  document.getElementById("explore-button").addEventListener("click", () => document.getElementById("stations-section").scrollIntoView({behavior:"smooth"}));
  document.getElementById("next-button").addEventListener("click", () => stepStation(1));
  document.getElementById("previous-button").addEventListener("click", () => stepStation(-1));
  document.getElementById("play-button").addEventListener("click", () => {
    if (!currentStation) playStation(byId("Welcome.mp3"));
    else if (audio.paused) {
      audio.play().then(() => { streamStatus.textContent = "ON AIR · " + currentStation.name.toUpperCase(); }).catch(() => toast("The stream could not be resumed. Please try another station.", "warn"));
    } else audio.pause();
  });
  document.getElementById("current-favorite").addEventListener("click", () => { if (currentStation) toggleFavorite(currentStation.id); });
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
    try { await navigator.clipboard.writeText(currentStation.url || currentStation.directUrl); toast("Direct stream link copied."); }
    catch (_) { toast("Copy is unavailable in this browser. Stream: " + currentStation.url, "warn"); }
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
  document.getElementById("genre-nav").addEventListener("click", event => {
    const button = event.target.closest("button[data-filter]");
    if (button) { setFilter(button.dataset.filter); closeSidebar(); }
  });

  document.querySelectorAll(".nav-link").forEach(button => button.addEventListener("click", () => {
    activeView = button.dataset.nav;
    activeFilter = "All";
    searchTerm = "";
    searchInput.value = "";
    renderStations();
    closeSidebar();
    if (activeView !== "discover") document.getElementById("stations-section").scrollIntoView({behavior:"smooth"});
    else window.scrollTo({top:0,behavior:"smooth"});
  }));

  searchInput.addEventListener("input", event => {
    searchTerm = event.target.value;
    activeView = "all";
    renderStations();
  });
  document.getElementById("clear-filters").addEventListener("click", () => {
    activeView = "all"; activeFilter = "All"; searchTerm = ""; searchInput.value = ""; renderStations();
  });
  document.getElementById("menu-button").addEventListener("click", () => {
    document.getElementById("sidebar").classList.add("open");
    document.getElementById("mobile-scrim").classList.add("show");
  });
  document.getElementById("mobile-scrim").addEventListener("click", closeSidebar);
  document.getElementById("share-button").addEventListener("click", async () => {
    const data = {title:"Ar Music",text:"Listen to 57 radio stations on Ar Music.",url:location.href};
    try {
      if (navigator.share) await navigator.share(data);
      else { await navigator.clipboard.writeText(location.href); toast("Radio website link copied."); }
    } catch (error) { if (error.name !== "AbortError") toast("Sharing is not available in this browser.", "warn"); }
  });
  document.addEventListener("keydown", event => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") { event.preventDefault(); searchInput.focus(); }
    if (event.key === "Escape") { closeSidebar(); searchInput.blur(); }
    if (event.code === "Space" && !["INPUT","TEXTAREA","BUTTON"].includes(document.activeElement.tagName)) {
      event.preventDefault();
      document.getElementById("play-button").click();
    }
  });

  audio.addEventListener("playing", () => {
    isLoading = false;
    streamStatus.textContent = currentStation ? "ON AIR · " + currentStation.name.toUpperCase() : "ON AIR";
    updatePlaybackUI();
  });
  audio.addEventListener("pause", updatePlaybackUI);
  audio.addEventListener("waiting", () => { isLoading = true; streamStatus.textContent = "BUFFERING…"; updatePlaybackUI(); });
  audio.addEventListener("error", () => {
    isLoading = false;
    streamStatus.textContent = "STREAM UNAVAILABLE";
    updatePlaybackUI();
  });

  audio.volume = 0.8;
  document.getElementById("year").textContent = String(new Date().getFullYear());
  document.getElementById("favorite-count").textContent = String(favorites.size);
  renderQuickPicks();
  renderStations();
  if (stations.length !== 57) console.error("Expected 57 radio stations, found " + stations.length);
})();