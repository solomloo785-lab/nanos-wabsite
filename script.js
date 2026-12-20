(() => {
  "use strict";

  const welcome = document.querySelector("#welcome");
  const experience = document.querySelector("#experience");
  const openGift = document.querySelector("#open-gift");
  const surpriseButton = document.querySelector("#reveal-surprise");
  const surpriseMessage = document.querySelector("#surprise-message");
  const audioFile = document.querySelector("#audio-file");
  const audio = document.querySelector("#audio-player");
  const playPause = document.querySelector("#play-pause");
  const volume = document.querySelector("#volume");
  const audioStatus = document.querySelector("#audio-status");
  const spotifyStatus = document.querySelector("#spotify-status");
  const heartLayer = document.querySelector("#heart-layer");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let spotifyController = null;
  let welcomeOpened = false;
  let spotifyPlaybackTimer = 0;

  openGift.addEventListener("click", () => {
    welcomeOpened = true;
    experience.hidden = false;
    requestSpotifyPlayback();
    welcome.classList.add("is-leaving");
    window.setTimeout(() => {
      welcome.hidden = true;
      document.querySelector("#home").focus({ preventScroll: true });
    }, 650);
  });

  function requestSpotifyPlayback() {
    if (!spotifyController) return;
    window.clearTimeout(spotifyPlaybackTimer);
    spotifyStatus.textContent = "بنحاول نشغّل الأغنية…";
    try {
      spotifyController.resume();
      spotifyPlaybackTimer = window.setTimeout(() => {
        spotifyStatus.textContent = "لو لم يبدأ التشغيل، اضغطي زر التشغيل داخل Spotify؛ بعض المتصفحات تمنع التشغيل التلقائي.";
      }, 5000);
    } catch (error) {
      spotifyStatus.textContent = "اضغطي زر التشغيل داخل Spotify لبدء الأغنية.";
      console.error("Spotify playback request failed:", error);
    }
  }

  // Create Spotify's official embed controller so playback can be requested
  // directly from the welcome-button gesture.
  window.onSpotifyIframeApiReady = (iframeApi) => {
    const embed = document.querySelector("#spotify-embed");
    if (!embed) return;

    iframeApi.createController(embed, {
      width: "100%",
      height: 152,
      uri: "spotify:track:6yrZoKcoa7EIx7e7uCCmPW"
    }, (controller) => {
      spotifyController = controller;
      spotifyStatus.textContent = "مشغل Spotify جاهز";
      controller.addListener("ready", () => {
        if (welcomeOpened) {
          requestSpotifyPlayback();
        } else {
          spotifyStatus.textContent = "اضغطي «افتحي مفاجأتك» لمحاولة تشغيل الأغنية.";
        }
      });
      controller.addListener("playback_started", () => {
        window.clearTimeout(spotifyPlaybackTimer);
        spotifyStatus.textContent = "الأغنية تعمل الآن على Spotify";
        if (!audio.paused) audio.pause();
      });
      controller.addListener("playback_update", (event) => {
        if (event.data.isPaused && welcomeOpened && audio.paused) {
          window.clearTimeout(spotifyPlaybackTimer);
          spotifyStatus.textContent = "اضغطي زر التشغيل داخل Spotify لبدء الأغنية.";
        }
      });
      if (welcomeOpened) requestSpotifyPlayback();
    });
  };

  const spotifyApiScript = document.createElement("script");
  spotifyApiScript.src = "https://open.spotify.com/embed/iframe-api/v1";
  spotifyApiScript.async = true;
  spotifyApiScript.onerror = () => {
    spotifyStatus.textContent = "تعذّر تحميل مشغل Spotify. افتحي الأغنية من أيقونة النغمة.";
  };
  document.head.append(spotifyApiScript);

  surpriseButton.addEventListener("click", () => {
    const isOpen = surpriseButton.getAttribute("aria-expanded") === "true";
    surpriseButton.setAttribute("aria-expanded", String(!isOpen));
    surpriseMessage.hidden = isOpen;
    surpriseButton.innerHTML = isOpen
      ? 'افتحي رسالتك <span aria-hidden="true">♡</span>'
      : 'اقفلي رسالتك <span aria-hidden="true">↑</span>';
  });

  audioFile.addEventListener("change", () => {
    const file = audioFile.files && audioFile.files[0];
    if (!file) return;
    if (!file.type.startsWith("audio/")) {
      audioStatus.textContent = "الملف المحدد ليس ملفًا صوتيًا";
      audioFile.value = "";
      return;
    }

    if (audio.src) URL.revokeObjectURL(audio.src);
    audio.src = URL.createObjectURL(file);
    audio.load();
    playPause.disabled = false;
    audioStatus.textContent = `جاهزة للتشغيل: ${file.name}`;
    setPlayButton(false);
  });

  playPause.addEventListener("click", async () => {
    if (!audio.src) return;
    if (audio.paused) {
      try {
        await audio.play();
        if (spotifyController) spotifyController.pause();
      } catch (error) {
        audioStatus.textContent = "تعذّر تشغيل الملف. اختاري ملفًا صوتيًا آخر.";
        console.error("Audio playback failed:", error);
      }
    } else {
      audio.pause();
    }
  });

  volume.addEventListener("input", () => {
    audio.volume = Number(volume.value);
  });
  audio.volume = Number(volume.value);
  audio.addEventListener("play", () => {
    setPlayButton(true);
    audioStatus.textContent = "يتم التشغيل الآن";
  });
  audio.addEventListener("pause", () => {
    if (!audio.ended) {
      setPlayButton(false);
      audioStatus.textContent = "متوقفة مؤقتًا";
    }
  });
  audio.addEventListener("ended", () => {
    setPlayButton(false);
    audioStatus.textContent = "انتهى الملف الصوتي";
  });
  audio.addEventListener("error", () => {
    setPlayButton(false);
    audioStatus.textContent = "تعذّر تحميل الملف الصوتي. جرّبي اختيار ملف آخر.";
  });

  function setPlayButton(isPlaying) {
    playPause.setAttribute("aria-label", isPlaying ? "إيقاف مؤقت" : "تشغيل");
    playPause.innerHTML = isPlaying
      ? '<span aria-hidden="true">Ⅱ</span>'
      : '<span aria-hidden="true">▶</span>';
  }

  // Keep the decorative motion bounded so it stays light on mobile devices.
  if (!reducedMotion.matches) {
    const hearts = document.querySelector("#floating-hearts");
    const heartGlyphs = ["♥", "♡", "❤"];
    let activeHearts = 0;
    const heartTimer = window.setInterval(() => {
      if (document.hidden || activeHearts >= 12) return;
      const heart = document.createElement("span");
      heart.className = "floating-heart";
      heart.textContent = heartGlyphs[Math.floor(Math.random() * heartGlyphs.length)];
      heart.style.left = `${Math.random() * 100}%`;
      heart.style.fontSize = `${10 + Math.random() * 16}px`;
      heart.style.animationDuration = `${12 + Math.random() * 9}s`;
      heart.style.setProperty("--drift", `${Math.round(Math.random() * 100 - 50)}px`);
      activeHearts += 1;
      heart.addEventListener("animationend", () => {
        heart.remove();
        activeHearts -= 1;
      }, { once: true });
      hearts.append(heart);
    }, 1350);
    window.addEventListener("pagehide", () => window.clearInterval(heartTimer), { once: true });

    const canvas = document.querySelector("#sparkles");
    const context = canvas.getContext("2d");
    if (context) {
      let width = 0;
      let height = 0;
      let particles = [];
      let frameId;
      const resizeCanvas = () => {
        const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
        width = window.innerWidth;
        height = window.innerHeight;
        canvas.width = Math.floor(width * ratio);
        canvas.height = Math.floor(height * ratio);
        context.setTransform(ratio, 0, 0, ratio, 0, 0);
        const count = Math.min(42, Math.floor(width * height / 24000));
        particles = Array.from({ length: count }, () => ({
          x: Math.random() * width,
          y: Math.random() * height,
          radius: Math.random() * 1.5 + .35,
          phase: Math.random() * Math.PI * 2,
          speed: Math.random() * .012 + .004
        }));
      };
      const draw = () => {
        context.clearRect(0, 0, width, height);
        for (const particle of particles) {
          particle.phase += particle.speed;
          const opacity = .16 + (Math.sin(particle.phase) + 1) * .27;
          context.beginPath();
          context.arc(particle.x, particle.y, particle.radius, 0, Math.PI * 2);
          context.fillStyle = `rgba(255, 211, 231, ${opacity})`;
          context.fill();
        }
        frameId = window.requestAnimationFrame(draw);
      };
      resizeCanvas();
      draw();
      window.addEventListener("resize", resizeCanvas, { passive: true });
      window.addEventListener("pagehide", () => {
        window.cancelAnimationFrame(frameId);
        window.removeEventListener("resize", resizeCanvas);
      }, { once: true });
    }
  }

  // A small heart burst follows pointer/touch clicks, but not control interactions.
  document.addEventListener("click", (event) => {
    if (event.target.closest("button, a, input, label") || reducedMotion.matches) return;
    const heart = document.createElement("span");
    heart.className = "click-heart";
    heart.textContent = Math.random() > .5 ? "♥" : "♡";
    heart.style.left = `${event.clientX}px`;
    heart.style.top = `${event.clientY}px`;
    heart.style.setProperty("--x", `${Math.round(Math.random() * 70 - 35)}px`);
    heart.style.setProperty("--y", `${Math.round(-45 - Math.random() * 45)}px`);
    heart.style.setProperty("--rotate", `${Math.round(Math.random() * 45 - 22)}deg`);
    heartLayer.append(heart);
    heart.addEventListener("animationend", () => heart.remove(), { once: true });
  });
})();
