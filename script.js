/* ==========================================================================
   Melody — Vanilla JavaScript Music Player Engine
   ========================================================================== */

(() => {
  "use strict";

  // --------------------------------------------------------------------------
  // Artwork & Offline Audio Synthesis Helpers
  // --------------------------------------------------------------------------

  /**
   * Generates crisp, custom SVG album artwork as a data URI so cover images
   * load reliably offline and online with zero external dependencies.
   */
  function createCoverArtwork({ primary, secondary, accent, title, motif }) {
    const svg = `
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400" width="400" height="400">
        <defs>
          <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="${primary}" />
            <stop offset="100%" stop-color="${secondary}" />
          </linearGradient>
          <radialGradient id="orb" cx="65%" cy="35%" r="55%">
            <stop offset="0%" stop-color="${accent}" stop-opacity="0.9" />
            <stop offset="100%" stop-color="${accent}" stop-opacity="0" />
          </radialGradient>
        </defs>
        <rect width="400" height="400" fill="url(#bg)" />
        <circle cx="260" cy="140" r="180" fill="url(#orb)" />
        ${motif}
        <rect x="24" y="24" width="352" height="352" rx="20" fill="none" stroke="rgba(255,255,255,0.16)" stroke-width="2" />
        <text x="36" y="356" fill="rgba(255,255,255,0.75)" font-family="system-ui, sans-serif" font-size="16" font-weight="700" letter-spacing="3">${title.toUpperCase()}</text>
      </svg>
    `.trim();

    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  }

  /**
   * Synthesizes a pleasant polyphonic WAV track in memory and returns an
   * object URL compatible with the HTML5 Audio API.
   */
  function createSynthesizedTrackUrl({ bpm, durationSeconds, chords, arpPattern, bassGain = 0.24 }) {
    const sampleRate = 22050;
    const totalSamples = Math.floor(sampleRate * durationSeconds);
    const buffer = new ArrayBuffer(44 + totalSamples * 2);
    const view = new DataView(buffer);

    function writeAscii(offset, text) {
      for (let i = 0; i < text.length; i += 1) {
        view.setUint8(offset + i, text.charCodeAt(i));
      }
    }

    // Standard 44-byte RIFF/WAVE PCM header (mono, 16-bit)
    writeAscii(0, "RIFF");
    view.setUint32(4, 36 + totalSamples * 2, true);
    writeAscii(8, "WAVE");
    writeAscii(12, "fmt ");
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);
    view.setUint16(22, 1, true);
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, sampleRate * 2, true);
    view.setUint16(32, 2, true);
    view.setUint16(34, 16, true);
    writeAscii(36, "data");
    view.setUint32(40, totalSamples * 2, true);

    const beatDuration = 60 / bpm;
    const barDuration = beatDuration * 4;
    const stepDuration = beatDuration / 2; // eighth-note arpeggio
    const fadeInSamples = Math.floor(sampleRate * 0.08);
    const fadeOutSamples = Math.floor(sampleRate * 0.45);

    for (let i = 0; i < totalSamples; i += 1) {
      const t = i / sampleRate;
      const barIndex = Math.floor(t / barDuration) % chords.length;
      const chord = chords[barIndex];
      const beatTime = t % beatDuration;
      const stepIndex = Math.floor(t / stepDuration);
      const stepTime = t % stepDuration;

      // Warm sustained chord pad
      let pad = 0;
      for (let c = 0; c < chord.length; c += 1) {
        const freq = chord[c];
        pad += Math.sin(2 * Math.PI * freq * t) * 0.14;
      }
      pad /= chord.length;

      // Deep bass root note pulsing per beat
      const bassFreq = chord[0] * 0.5;
      const bassEnv = Math.exp(-beatTime * 3.2);
      const bass = Math.sin(2 * Math.PI * bassFreq * t) * bassGain * bassEnv;

      // Melodic arpeggio note
      const arpNote = chord[arpPattern[stepIndex % arpPattern.length] % chord.length] * 2;
      const arpEnv = Math.exp(-stepTime * 7.5);
      const arp =
        (Math.sin(2 * Math.PI * arpNote * t) * 0.7 +
          Math.sin(2 * Math.PI * arpNote * 2 * t) * 0.15) *
        0.22 *
        arpEnv;

      // Soft kick pulse on beats
      const kickFreq = 50 + 95 * Math.exp(-beatTime * 32);
      const kickEnv = Math.exp(-beatTime * 14);
      const kick = Math.sin(2 * Math.PI * kickFreq * beatTime) * 0.2 * kickEnv;

      let sample = pad + bass + arp + kick;

      // Smooth fade-in and fade-out to avoid clicks
      if (i < fadeInSamples) {
        sample *= i / fadeInSamples;
      } else if (i > totalSamples - fadeOutSamples) {
        sample *= (totalSamples - i) / fadeOutSamples;
      }

      const clamped = Math.max(-0.95, Math.min(0.95, sample));
      view.setInt16(44 + i * 2, Math.floor(clamped * 32767), true);
    }

    const blob = new Blob([buffer], { type: "audio/wav" });
    return URL.createObjectURL(blob);
  }

  // --------------------------------------------------------------------------
  // Song Collection (Predefined Array with id, title, artist, audioSrc, coverImg)
  // --------------------------------------------------------------------------
  const songs = [
    {
      id: 1,
      title: "Midnight Neon",
      artist: "Luna Vance",
      audioSrc: createSynthesizedTrackUrl({
        bpm: 110,
        durationSeconds: 18,
        chords: [
          [220.0, 261.63, 329.63], // Am
          [174.61, 220.0, 261.63], // F
          [130.81, 164.81, 196.0], // C
          [196.0, 246.94, 293.66], // G
        ],
        arpPattern: [0, 1, 2, 1, 0, 2, 1, 2],
      }),
      coverImg: createCoverArtwork({
        primary: "#1e1035",
        secondary: "#0d1b3e",
        accent: "#a855f7",
        title: "Midnight Neon",
        motif: `
          <circle cx="200" cy="185" r="95" fill="none" stroke="rgba(255,255,255,0.28)" stroke-width="2" />
          <circle cx="200" cy="185" r="62" fill="none" stroke="#c084fc" stroke-width="3" />
          <path d="M90 250 Q200 175 310 250" fill="none" stroke="#60a5fa" stroke-width="3" opacity="0.8" />
        `,
      }),
    },
    {
      id: 2,
      title: "Velvet Horizon",
      artist: "Kaito Waves",
      audioSrc: createSynthesizedTrackUrl({
        bpm: 94,
        durationSeconds: 20,
        chords: [
          [174.61, 220.0, 261.63, 329.63], // Fmaj7
          [196.0, 246.94, 293.66, 349.23], // G6
          [164.81, 196.0, 246.94, 293.66], // Em7
          [220.0, 261.63, 329.63, 392.0], // Am7
        ],
        arpPattern: [0, 2, 1, 3, 2, 1, 0, 2],
        bassGain: 0.2,
      }),
      coverImg: createCoverArtwork({
        primary: "#0f172a",
        secondary: "#311042",
        accent: "#3b82f6",
        title: "Velvet Horizon",
        motif: `
          <path d="M0 240 Q100 185 200 225 T400 210 L400 400 L0 400 Z" fill="rgba(59,130,246,0.22)" />
          <path d="M0 275 Q140 230 260 270 T400 250 L400 400 L0 400 Z" fill="rgba(168,85,247,0.25)" />
          <circle cx="135" cy="135" r="46" fill="rgba(255,255,255,0.14)" />
        `,
      }),
    },
    {
      id: 3,
      title: "Starlight Drift",
      artist: "Aether Echo",
      audioSrc: createSynthesizedTrackUrl({
        bpm: 102,
        durationSeconds: 16,
        chords: [
          [146.83, 174.61, 220.0], // Dm
          [233.08, 293.66, 349.23], // Bb
          [174.61, 220.0, 261.63], // F
          [130.81, 164.81, 196.0], // C
        ],
        arpPattern: [2, 1, 0, 1, 2, 0, 1, 2],
      }),
      coverImg: createCoverArtwork({
        primary: "#190e36",
        secondary: "#09243d",
        accent: "#8b5cf6",
        title: "Starlight Drift",
        motif: `
          <polygon points="200,85 290,245 110,245" fill="none" stroke="rgba(196,181,253,0.6)" stroke-width="2.5" />
          <polygon points="200,115 265,230 135,230" fill="rgba(139,92,246,0.22)" />
          <circle cx="290" cy="110" r="5" fill="#ffffff" />
          <circle cx="105" cy="145" r="3" fill="#c4b5fd" />
          <circle cx="315" cy="210" r="4" fill="#93c5fd" />
        `,
      }),
    },
    {
      id: 4,
      title: "Electric Pulse",
      artist: "Nova Circuit",
      audioSrc: createSynthesizedTrackUrl({
        bpm: 120,
        durationSeconds: 17,
        chords: [
          [130.81, 155.56, 196.0], // Cm
          [207.65, 261.63, 311.13], // Ab
          [155.56, 196.0, 233.08], // Eb
          [196.0, 233.08, 293.66], // Gm
        ],
        arpPattern: [0, 0, 1, 2, 1, 2, 0, 2],
        bassGain: 0.28,
      }),
      coverImg: createCoverArtwork({
        primary: "#0c1438",
        secondary: "#270f3b",
        accent: "#6366f1",
        title: "Electric Pulse",
        motif: `
          <polyline points="55,205 115,205 145,135 180,260 220,115 255,235 285,180 345,180" fill="none" stroke="#a855f7" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" />
          <polyline points="55,205 115,205 145,135 180,260 220,115 255,235 285,180 345,180" fill="none" stroke="#60a5fa" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" opacity="0.8" />
        `,
      }),
    },
    {
      id: 5,
      title: "Obsidian Rain",
      artist: "Soren Cole",
      audioSrc: createSynthesizedTrackUrl({
        bpm: 86,
        durationSeconds: 19,
        chords: [
          [164.81, 196.0, 246.94], // Em
          [130.81, 164.81, 196.0], // C
          [196.0, 246.94, 293.66], // G
          [146.83, 185.0, 220.0], // D
        ],
        arpPattern: [0, 1, 2, 0, 2, 1, 0, 1],
        bassGain: 0.18,
      }),
      coverImg: createCoverArtwork({
        primary: "#12121f",
        secondary: "#1f1538",
        accent: "#7c3aed",
        title: "Obsidian Rain",
        motif: `
          <line x1="120" y1="90" x2="95" y2="210" stroke="rgba(196,181,253,0.45)" stroke-width="2" stroke-linecap="round" />
          <line x1="190" y1="75" x2="160" y2="235" stroke="rgba(96,165,250,0.55)" stroke-width="2.5" stroke-linecap="round" />
          <line x1="255" y1="100" x2="230" y2="220" stroke="rgba(168,85,247,0.55)" stroke-width="2" stroke-linecap="round" />
          <line x1="305" y1="120" x2="285" y2="205" stroke="rgba(255,255,255,0.3)" stroke-width="1.5" stroke-linecap="round" />
        `,
      }),
    },
    {
      id: 6,
      title: "Solaris Bloom",
      artist: "Mira Sol",
      audioSrc: createSynthesizedTrackUrl({
        bpm: 106,
        durationSeconds: 15,
        chords: [
          [196.0, 246.94, 293.66], // G
          [146.83, 185.0, 220.0], // D
          [164.81, 196.0, 246.94], // Em
          [130.81, 164.81, 196.0], // C
        ],
        arpPattern: [0, 1, 2, 1, 2, 1, 0, 2],
      }),
      coverImg: createCoverArtwork({
        primary: "#1d103b",
        secondary: "#0e293d",
        accent: "#38bdf8",
        title: "Solaris Bloom",
        motif: `
          <circle cx="200" cy="180" r="72" fill="rgba(56,189,248,0.22)" stroke="rgba(168,85,247,0.75)" stroke-width="3" />
          <circle cx="200" cy="180" r="40" fill="rgba(168,85,247,0.35)" />
          <circle cx="200" cy="180" r="14" fill="#ffffff" opacity="0.85" />
        `,
      }),
    },
  ];

  // --------------------------------------------------------------------------
  // Single Reusable Audio Instance & Player State
  // --------------------------------------------------------------------------
  const audio = new Audio();
  audio.preload = "metadata";

  let currentTrackIndex = 0;
  let isPlaying = false;
  let isSeeking = false;
  let previousVolume = 0.8;

  // --------------------------------------------------------------------------
  // DOM Element References
  // --------------------------------------------------------------------------
  const playerCard = document.querySelector(".player-card");
  const coverArt = document.getElementById("cover-art");
  const playerStatus = document.getElementById("player-status");
  const trackTitle = document.getElementById("track-title");
  const trackArtist = document.getElementById("track-artist");
  const errorBanner = document.getElementById("error-banner");
  const errorMessage = document.getElementById("error-message");

  const progressSlider = document.getElementById("progress-slider");
  const currentTimeEl = document.getElementById("current-time");
  const totalDurationEl = document.getElementById("total-duration");

  const prevBtn = document.getElementById("prev-btn");
  const playPauseBtn = document.getElementById("play-pause-btn");
  const playIcon = document.getElementById("play-icon");
  const pauseIcon = document.getElementById("pause-icon");
  const nextBtn = document.getElementById("next-btn");

  const muteBtn = document.getElementById("mute-btn");
  const volumeHighIcon = document.getElementById("volume-high-icon");
  const volumeMutedIcon = document.getElementById("volume-muted-icon");
  const volumeSlider = document.getElementById("volume-slider");
  const volumeValue = document.getElementById("volume-value");

  const playlistCount = document.getElementById("playlist-count");
  const playlistList = document.getElementById("playlist-list");

  // --------------------------------------------------------------------------
  // Utility Functions
  // --------------------------------------------------------------------------

  /**
   * Formats a duration in seconds into MM:SS.
   */
  function formatTime(seconds) {
    if (!Number.isFinite(seconds) || seconds < 0) {
      return "00:00";
    }
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }

  /**
   * Updates the visual fill percentage of a range slider using CSS custom properties.
   */
  function setSliderFill(sliderElement, percentage) {
    const safePct = Math.max(0, Math.min(100, percentage));
    sliderElement.style.setProperty("--progress", `${safePct}%`);
  }

  function setElementVisible(element, isVisible) {
    element.toggleAttribute("hidden", !isVisible);
  }

  function showError(message) {
    errorMessage.textContent = message;
    setElementVisible(errorBanner, true);
  }

  function clearError() {
    setElementVisible(errorBanner, false);
    errorMessage.textContent = "";
  }

  // --------------------------------------------------------------------------
  // UI Update Functions
  // --------------------------------------------------------------------------

  function updatePlaybackStateUI() {
    playerCard.classList.toggle("is-playing", isPlaying);
    setElementVisible(playIcon, !isPlaying);
    setElementVisible(pauseIcon, isPlaying);

    const label = isPlaying ? "Pause" : "Play";
    playPauseBtn.setAttribute("aria-label", label);
    playPauseBtn.setAttribute("title", label);

    if (errorBanner.hasAttribute("hidden")) {
      playerStatus.textContent = isPlaying ? "Now Playing" : "Paused";
    }

    updatePlaylistHighlight();
  }

  function updateVolumeUI() {
    const effectivePercent = audio.muted ? 0 : Math.round(audio.volume * 100);
    volumeSlider.value = String(effectivePercent);
    volumeValue.textContent = `${effectivePercent}%`;
    setSliderFill(volumeSlider, effectivePercent);

    const isMutedState = audio.muted || audio.volume === 0;
    setElementVisible(volumeHighIcon, !isMutedState);
    setElementVisible(volumeMutedIcon, isMutedState);

    const muteLabel = isMutedState ? "Unmute" : "Mute";
    muteBtn.setAttribute("aria-label", muteLabel);
    muteBtn.setAttribute("title", muteLabel);
  }

  function updateProgressUI(currentTime, duration) {
    currentTimeEl.textContent = formatTime(currentTime);

    if (Number.isFinite(duration) && duration > 0) {
      const ratio = Math.max(0, Math.min(1, currentTime / duration));
      progressSlider.value = String(Math.round(ratio * 1000));
      setSliderFill(progressSlider, ratio * 100);
    } else {
      progressSlider.value = "0";
      setSliderFill(progressSlider, 0);
    }
  }

  function updatePlaylistHighlight() {
    const items = playlistList.querySelectorAll(".playlist-item");
    items.forEach((item, index) => {
      const isActive = index === currentTrackIndex;
      const itemIsPlaying = isActive && isPlaying;

      item.classList.toggle("is-active", isActive);
      item.classList.toggle("is-playing", itemIsPlaying);
      item.setAttribute("aria-current", isActive ? "true" : "false");

      const rowBtn = item.querySelector(".playlist-play-btn");
      const rowPlaySvg = item.querySelector(".row-play-icon");
      const rowPauseSvg = item.querySelector(".row-pause-icon");

      if (rowBtn && rowPlaySvg && rowPauseSvg) {
        setElementVisible(rowPlaySvg, !itemIsPlaying);
        setElementVisible(rowPauseSvg, itemIsPlaying);
        const song = songs[index];
        rowBtn.setAttribute(
          "aria-label",
          itemIsPlaying ? `Pause ${song.title}` : `Play ${song.title}`
        );
      }
    });
  }

  // --------------------------------------------------------------------------
  // Playlist Rendering
  // --------------------------------------------------------------------------

  function renderPlaylist() {
    playlistList.innerHTML = "";
    playlistCount.textContent = `${songs.length} ${songs.length === 1 ? "song" : "songs"}`;

    songs.forEach((song, index) => {
      const li = document.createElement("li");
      li.className = "playlist-item";
      li.dataset.index = String(index);

      // Track number + playing equalizer indicator
      const indexCell = document.createElement("div");
      indexCell.className = "playlist-index-cell";

      const trackNumber = document.createElement("span");
      trackNumber.className = "playlist-number";
      trackNumber.textContent = String(index + 1).padStart(2, "0");

      const eqBars = document.createElement("span");
      eqBars.className = "eq-bars";
      eqBars.setAttribute("aria-hidden", "true");
      eqBars.innerHTML = '<span class="eq-bar"></span><span class="eq-bar"></span><span class="eq-bar"></span>';

      indexCell.append(trackNumber, eqBars);

      // Thumbnail
      const thumb = document.createElement("img");
      thumb.className = "playlist-thumb";
      thumb.src = song.coverImg;
      thumb.alt = `${song.title} cover`;

      // Song title & artist
      const info = document.createElement("div");
      info.className = "playlist-info";

      const titleSpan = document.createElement("span");
      titleSpan.className = "playlist-title";
      titleSpan.textContent = song.title;

      const artistSpan = document.createElement("span");
      artistSpan.className = "playlist-artist";
      artistSpan.textContent = song.artist;

      info.append(titleSpan, artistSpan);

      // Row play/pause button
      const rowPlayBtn = document.createElement("button");
      rowPlayBtn.type = "button";
      rowPlayBtn.className = "control-btn playlist-play-btn";
      rowPlayBtn.setAttribute("aria-label", `Play ${song.title}`);
      rowPlayBtn.innerHTML = `
        <svg class="row-play-icon" viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true">
          <path d="M8 5.14v13.72a1 1 0 0 0 1.52.85l10.8-6.86a1 1 0 0 0 0-1.7L9.52 4.3A1 1 0 0 0 8 5.14z" />
        </svg>
        <svg class="row-pause-icon" viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true" hidden>
          <rect x="6.5" y="5" width="4" height="14" rx="1.2" />
          <rect x="13.5" y="5" width="4" height="14" rx="1.2" />
        </svg>
      `;

      rowPlayBtn.addEventListener("click", (event) => {
        event.stopPropagation();
        selectOrToggleTrack(index);
      });

      li.addEventListener("click", () => {
        selectOrToggleTrack(index);
      });

      li.append(indexCell, thumb, info, rowPlayBtn);
      playlistList.appendChild(li);
    });
  }

  // --------------------------------------------------------------------------
  // Track Loading & Transport Controls
  // --------------------------------------------------------------------------

  function loadTrack(index, shouldAutoPlay = false) {
    if (songs.length === 0) return;

    currentTrackIndex = ((index % songs.length) + songs.length) % songs.length;
    const song = songs[currentTrackIndex];

    clearError();
    isSeeking = false;

    // Reset progress bar and time displays immediately on track change
    updateProgressUI(0, 0);
    totalDurationEl.textContent = "00:00";

    // Update active track metadata
    coverArt.src = song.coverImg;
    coverArt.alt = `${song.title} by ${song.artist} album artwork`;
    trackTitle.textContent = song.title;
    trackArtist.textContent = song.artist;
    playerStatus.textContent = shouldAutoPlay ? "Loading..." : "Ready to Play";

    if (!song.audioSrc) {
      isPlaying = false;
      audio.removeAttribute("src");
      audio.load();
      showError(`Unable to load audio for "${song.title}". Audio source is missing.`);
      playerStatus.textContent = "Audio Unavailable";
      updatePlaybackStateUI();
      return;
    }

    audio.src = song.audioSrc;
    audio.load();
    updatePlaylistHighlight();

    if (shouldAutoPlay) {
      playCurrentTrack();
    } else {
      isPlaying = false;
      updatePlaybackStateUI();
      playerStatus.textContent = "Ready to Play";
    }
  }

  function playCurrentTrack() {
    const song = songs[currentTrackIndex];
    if (!song || !audio.src) {
      showError("No playable audio source is available for this track.");
      return;
    }

    const playPromise = audio.play();
    if (playPromise !== undefined) {
      playPromise.catch((err) => {
        // Ignore AbortError caused by rapid track switching
        if (err && err.name === "AbortError") {
          return;
        }
        isPlaying = false;
        updatePlaybackStateUI();
        showError(`Playback failed for "${song.title}". Check that the audio file is accessible.`);
      });
    }
  }

  function pauseCurrentTrack() {
    audio.pause();
  }

  function togglePlayPause() {
    if (isPlaying) {
      pauseCurrentTrack();
    } else {
      playCurrentTrack();
    }
  }

  function playNextTrack() {
    loadTrack(currentTrackIndex + 1, true);
  }

  function playPreviousTrack() {
    loadTrack(currentTrackIndex - 1, true);
  }

  function selectOrToggleTrack(index) {
    if (index === currentTrackIndex) {
      togglePlayPause();
    } else {
      loadTrack(index, true);
    }
  }

  // --------------------------------------------------------------------------
  // HTML5 Audio Event Listeners
  // --------------------------------------------------------------------------

  audio.addEventListener("loadedmetadata", () => {
    totalDurationEl.textContent = formatTime(audio.duration);
    if (!isSeeking) {
      updateProgressUI(audio.currentTime, audio.duration);
    }
  });

  audio.addEventListener("timeupdate", () => {
    if (isSeeking) return;
    updateProgressUI(audio.currentTime, audio.duration);
  });

  audio.addEventListener("ended", () => {
    // Automatically advance to the next song when the current track finishes
    playNextTrack();
  });

  audio.addEventListener("play", () => {
    isPlaying = true;
    clearError();
    updatePlaybackStateUI();
  });

  audio.addEventListener("pause", () => {
    isPlaying = false;
    updatePlaybackStateUI();
  });

  audio.addEventListener("error", () => {
    const song = songs[currentTrackIndex];
    const title = song ? song.title : "current track";
    isPlaying = false;
    updateProgressUI(0, 0);
    totalDurationEl.textContent = "00:00";
    showError(`Unable to play "${title}". The audio file could not be loaded.`);
    updatePlaybackStateUI();
    playerStatus.textContent = "Audio Unavailable";
  });

  // --------------------------------------------------------------------------
  // Control & Slider Event Listeners
  // --------------------------------------------------------------------------

  playPauseBtn.addEventListener("click", togglePlayPause);
  nextBtn.addEventListener("click", playNextTrack);
  prevBtn.addEventListener("click", playPreviousTrack);

  // Progress bar seek (click and drag)
  progressSlider.addEventListener("pointerdown", () => {
    isSeeking = true;
  });

  progressSlider.addEventListener("input", () => {
    isSeeking = true;
    const ratio = Number(progressSlider.value) / 1000;
    setSliderFill(progressSlider, ratio * 100);

    if (Number.isFinite(audio.duration) && audio.duration > 0) {
      currentTimeEl.textContent = formatTime(ratio * audio.duration);
    }
  });

  progressSlider.addEventListener("change", () => {
    if (Number.isFinite(audio.duration) && audio.duration > 0) {
      const ratio = Number(progressSlider.value) / 1000;
      audio.currentTime = ratio * audio.duration;
      updateProgressUI(audio.currentTime, audio.duration);
    }
    isSeeking = false;
  });

  window.addEventListener("pointerup", () => {
    if (isSeeking) {
      isSeeking = false;
    }
  });

  // Volume slider (0 to 100%)
  volumeSlider.addEventListener("input", () => {
    const normalized = Number(volumeSlider.value) / 100;
    audio.volume = Math.max(0, Math.min(1, normalized));

    if (audio.volume > 0) {
      previousVolume = audio.volume;
      if (audio.muted) {
        audio.muted = false;
      }
    }

    updateVolumeUI();
  });

  // Mute / unmute toggle preserving previous volume
  muteBtn.addEventListener("click", () => {
    if (audio.muted || audio.volume === 0) {
      audio.muted = false;
      audio.volume = previousVolume > 0 ? previousVolume : 0.8;
    } else {
      previousVolume = audio.volume;
      audio.muted = true;
    }

    updateVolumeUI();
  });

  // --------------------------------------------------------------------------
  // Initialization
  // --------------------------------------------------------------------------

  function initPlayer() {
    audio.volume = previousVolume;
    renderPlaylist();
    updateVolumeUI();
    loadTrack(0, false);
  }

  initPlayer();
})();
