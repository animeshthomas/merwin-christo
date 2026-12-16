/* ============================================================
   Merwin & Christoy Wedding Invitation — Interactions & Motion
   ============================================================ */

(async function () {
  let motion = null;
  try {
    motion = await import("https://cdn.jsdelivr.net/npm/motion@11/+esm");
  } catch {
    motion = null;
  }

  const overlay = document.getElementById("loadingOverlay");
  const touchBtn = document.getElementById("touchStart");
  const hero = document.querySelector(".hero");
  const musicBtn = document.getElementById("musicToggle");
  const musicIcon = document.getElementById("musicIcon");
  const floatingNav = document.getElementById("floatingNav");

  const isChristoyFirst = document.body.dataset.coupleOrder === "christoy-first";
  const COUPLE_SHORT = isChristoyFirst ? "Christoy & Merwin" : "Merwin & Christoy";
  const COUPLE_FULL = isChristoyFirst
    ? "Christoy Rajan & Merwin Thomas"
    : "Merwin Thomas & Christoy Rajan";
  const COUPLE_SLUG = isChristoyFirst ? "christoy-merwin" : "merwin-christoy";
  const STORAGE_KEY = isChristoyFirst ? "christoy_merwin_rsvp_v1" : "merwin_christoy_rsvp_v1";

  // Lock scroll until the guest taps "Touch Here"
  document.body.classList.add("locked");

  /* ------------------------------------------------------------
     Wedding Background Music (uses assets/music.mp3 if present,
     with a classical Pachelbel's Canon in D piano/harp fallback)
     ------------------------------------------------------------ */
  let audioCtx = null;
  let masterGain = null;
  let reverbGain = null;
  let isPlaying = false;
  let melodyTimer = null;
  let mp3Audio = null;
  let useMp3 = false;

  // Pachelbel's Canon in D — 8-bar classical progression with melody, harmony & bass
  const canonSequence = [
    { bass: 146.83, arp: [220.0, 293.66, 369.99], melody: [739.99, 587.33] }, // D: F#5, D5
    { bass: 110.0,  arp: [220.0, 277.18, 329.63], melody: [659.25, 554.37] }, // A: E5, C#5
    { bass: 123.47, arp: [246.94, 293.66, 369.99], melody: [587.33, 493.88] }, // Bm: D5, B4
    { bass: 92.5,   arp: [185.0, 220.0, 277.18],  melody: [554.37, 440.0] },  // F#m: C#5, A4
    { bass: 98.0,   arp: [196.0, 246.94, 293.66], melody: [493.88, 392.0] },  // G: B4, G4
    { bass: 73.42,  arp: [146.83, 220.0, 293.66], melody: [440.0, 369.99] },  // D: A4, F#4
    { bass: 98.0,   arp: [196.0, 246.94, 293.66], melody: [493.88, 587.33] }, // G: B4, D5
    { bass: 110.0,  arp: [220.0, 277.18, 329.63], melody: [554.37, 659.25] }, // A: C#5, E5
    // Second 8-bar variation with flowing classical eighth-note melody
    { bass: 146.83, arp: [220.0, 293.66, 369.99], melody: [587.33, 739.99, 880.0, 739.99] },
    { bass: 110.0,  arp: [220.0, 277.18, 329.63], melody: [659.25, 554.37, 659.25, 880.0] },
    { bass: 123.47, arp: [246.94, 293.66, 369.99], melody: [739.99, 587.33, 493.88, 587.33] },
    { bass: 92.5,   arp: [185.0, 220.0, 277.18],  melody: [554.37, 440.0, 554.37, 659.25] },
    { bass: 98.0,   arp: [196.0, 246.94, 293.66], melody: [587.33, 493.88, 392.0, 493.88] },
    { bass: 73.42,  arp: [146.83, 220.0, 293.66], melody: [440.0, 369.99, 440.0, 587.33] },
    { bass: 98.0,   arp: [196.0, 246.94, 293.66], melody: [493.88, 587.33, 659.25, 739.99] },
    { bass: 110.0,  arp: [220.0, 277.18, 329.63], melody: [659.25, 554.37, 440.0, 554.37] },
  ];
  let barIndex = 0;

  function playPianoNote(freq, startTime, duration, volume) {
    if (!audioCtx || !masterGain) return;
    const fundamental = audioCtx.createOscillator();
    const harmonic = audioCtx.createOscillator();
    const filter = audioCtx.createBiquadFilter();
    const gain = audioCtx.createGain();

    fundamental.type = "triangle";
    fundamental.frequency.value = freq;
    harmonic.type = "sine";
    harmonic.frequency.value = freq * 2;

    const harmonicGain = audioCtx.createGain();
    harmonicGain.gain.value = 0.18;

    filter.type = "lowpass";
    filter.frequency.setValueAtTime(2200, startTime);
    filter.frequency.exponentialRampToValueAtTime(900, startTime + duration);

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(volume, startTime + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    fundamental.connect(filter);
    harmonic.connect(harmonicGain);
    harmonicGain.connect(filter);
    filter.connect(gain);

    gain.connect(masterGain);
    if (reverbGain) gain.connect(reverbGain);

    fundamental.start(startTime);
    harmonic.start(startTime);
    fundamental.stop(startTime + duration + 0.05);
    harmonic.stop(startTime + duration + 0.05);
  }

  function playCanonBar() {
    if (!audioCtx || !masterGain || !isPlaying) return;
    const bar = canonSequence[barIndex % canonSequence.length];
    barIndex += 1;

    const now = audioCtx.currentTime;
    const barDuration = 2.4;

    // Warm classical bass note
    playPianoNote(bar.bass, now, barDuration, 0.14);

    // Gentle broken-chord accompaniment
    bar.arp.forEach((freq, idx) => {
      playPianoNote(freq, now + idx * 0.55, 1.5, 0.075);
    });

    // Expressive upper melody notes
    const step = barDuration / bar.melody.length;
    bar.melody.forEach((freq, idx) => {
      playPianoNote(freq, now + idx * step, step * 1.15, 0.13);
    });
  }

  function startSynthMusic() {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;

    if (!audioCtx) {
      audioCtx = new AudioContextClass();
      masterGain = audioCtx.createGain();
      masterGain.gain.value = 0.65;
      masterGain.connect(audioCtx.destination);

      // Subtle warm hall delay/reverb
      const delay = audioCtx.createDelay();
      delay.delayTime.value = 0.28;
      reverbGain = audioCtx.createGain();
      reverbGain.gain.value = 0.22;
      reverbGain.connect(delay);
      delay.connect(masterGain);
    }
    if (audioCtx.state === "suspended") {
      audioCtx.resume();
    }

    isPlaying = true;
    musicIcon.textContent = "❚❚";
    if (musicBtn) musicBtn.classList.add("playing");
    playCanonBar();
    if (melodyTimer) window.clearInterval(melodyTimer);
    melodyTimer = window.setInterval(playCanonBar, 2400);
  }

  function startMusic() {
    if (isPlaying) return;

    if (!mp3Audio) {
      let musicUrl = "assets/music.mp3";
      try {
        musicUrl = new URL("assets/music.mp3", import.meta.url).href;
      } catch {
        musicUrl = "assets/music.mp3";
      }
      mp3Audio = new Audio(musicUrl);
      mp3Audio.loop = true;
      mp3Audio.volume = 0.55;
      mp3Audio.addEventListener("canplaythrough", () => {
        useMp3 = true;
      });
    }

    if (useMp3) {
      mp3Audio
        .play()
        .then(() => {
          isPlaying = true;
          musicIcon.textContent = "❚❚";
          if (musicBtn) musicBtn.classList.add("playing");
        })
        .catch(() => startSynthMusic());
    } else {
      mp3Audio
        .play()
        .then(() => {
          useMp3 = true;
          isPlaying = true;
          musicIcon.textContent = "❚❚";
          if (musicBtn) musicBtn.classList.add("playing");
        })
        .catch(() => startSynthMusic());
    }
  }

  function stopMusic() {
    isPlaying = false;
    musicIcon.textContent = "♫";
    if (musicBtn) musicBtn.classList.remove("playing");
    if (mp3Audio && !mp3Audio.paused) {
      mp3Audio.pause();
    }
    if (melodyTimer) {
      window.clearInterval(melodyTimer);
      melodyTimer = null;
    }
  }

  if (musicBtn) {
    musicBtn.addEventListener("click", () => {
      if (isPlaying) {
        stopMusic();
      } else {
        startMusic();
      }
    });
  }

  /* ------------------------------------------------------------
     Pre-Entry Splash Reveal (with Framer Motion spring stagger)
     ------------------------------------------------------------ */
  function openInvitation() {
    if (!overlay || overlay.classList.contains("hidden")) return;
    overlay.classList.add("hidden");
    document.body.classList.remove("locked");
    hero.classList.add("hero-animated");
    musicBtn.classList.add("visible");
    if (floatingNav) floatingNav.classList.add("visible");
    startMusic();

    if (motion && motion.animate && motion.stagger) {
      const heroItems = document.querySelectorAll(".hero-names .fade-in-up");
      motion.animate(
        heroItems,
        { opacity: [0, 1], y: [26, 0], scale: [0.95, 1] },
        {
          duration: 0.9,
          delay: motion.stagger(0.14),
          easing: [0.22, 1, 0.36, 1],
        }
      );
    }

    window.setTimeout(() => {
      if (overlay.parentNode) {
        overlay.parentNode.removeChild(overlay);
      }
    }, 380);
  }

  if (touchBtn) {
    touchBtn.addEventListener("click", openInvitation);
  }

  /* ------------------------------------------------------------
     Scroll Reveal (Framer Motion inView + IntersectionObserver fallback)
     ------------------------------------------------------------ */
  const revealElements = document.querySelectorAll(".reveal");
  if (motion && motion.inView && motion.animate) {
    revealElements.forEach((el) => {
      motion.inView(
        el,
        () => {
          el.classList.add("active");
          motion.animate(
            el,
            { opacity: [0, 1], y: [36, 0] },
            { duration: 0.85, easing: [0.22, 1, 0.36, 1] }
          );
        },
        { amount: 0.15 }
      );
    });

    // Spring stagger on Event oval cards & Countdown cards when visible
    const eventGrid = document.querySelector(".event-cards-grid");
    if (eventGrid) {
      motion.inView(
        eventGrid,
        () => {
          motion.animate(
            eventGrid.querySelectorAll(".event-oval-card"),
            { opacity: [0, 1], y: [32, 0], scale: [0.96, 1] },
            { duration: 0.8, delay: motion.stagger(0.16), easing: [0.22, 1, 0.36, 1] }
          );
        },
        { amount: 0.2 }
      );
    }

    const cdDisplay = document.querySelector(".countdown-display");
    if (cdDisplay) {
      motion.inView(
        cdDisplay,
        () => {
          motion.animate(
            cdDisplay.querySelectorAll(".cd-unit"),
            { opacity: [0, 1], y: [20, 0], scale: [0.92, 1] },
            { duration: 0.65, delay: motion.stagger(0.09), easing: [0.22, 1, 0.36, 1] }
          );
        },
        { amount: 0.25 }
      );
    }
  } else if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("active");
            observer.unobserve(entry.target);
          }
        });
      },
      {
        threshold: 0.15,
        rootMargin: "0px 0px -50px 0px",
      }
    );

    revealElements.forEach((el) => observer.observe(el));
  } else {
    revealElements.forEach((el) => el.classList.add("active"));
  }

  /* ------------------------------------------------------------
     Live Countdown to 04 January 2027, 11:30 AM IST (+05:30)
     ------------------------------------------------------------ */
  const targetDate = new Date("2027-01-04T11:30:00+05:30").getTime();
  const daysEl = document.getElementById("days");
  const hoursEl = document.getElementById("hours");
  const minutesEl = document.getElementById("minutes");
  const secondsEl = document.getElementById("seconds");

  function pad(num) {
    return String(num).padStart(2, "0");
  }

  function updateCountdown() {
    const now = Date.now();
    const diff = Math.max(0, targetDate - now);

    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
    const minutes = Math.floor((diff / (1000 * 60)) % 60);
    const seconds = Math.floor((diff / 1000) % 60);

    if (daysEl) daysEl.textContent = pad(days);
    if (hoursEl) hoursEl.textContent = pad(hours);
    if (minutesEl) minutesEl.textContent = pad(minutes);
    if (secondsEl) secondsEl.textContent = pad(seconds);
  }

  updateCountdown();
  window.setInterval(updateCountdown, 1000);

  /* ------------------------------------------------------------
     Map Preview Toggle
     ------------------------------------------------------------ */
  const toggleMapBtn = document.getElementById("toggleMapBtn");
  const mapPreviewWrap = document.getElementById("mapPreviewWrap");

  if (toggleMapBtn && mapPreviewWrap) {
    toggleMapBtn.addEventListener("click", () => {
      const isHidden = mapPreviewWrap.hasAttribute("hidden");
      if (isHidden) {
        mapPreviewWrap.removeAttribute("hidden");
        toggleMapBtn.textContent = "HIDE MAP PREVIEW";
      } else {
        mapPreviewWrap.setAttribute("hidden", "");
        toggleMapBtn.textContent = "VIEW MAP PREVIEW";
      }
    });
  }

  /* ------------------------------------------------------------
     RSVP & Wishes Handling (with localStorage persistence)
     ------------------------------------------------------------ */
  const rsvpForm = document.getElementById("rsvpForm");
  const rsvpConfirmation = document.getElementById("rsvpConfirmation");
  const rsvpConfHeading = document.getElementById("rsvpConfHeading");
  const rsvpConfSummary = document.getElementById("rsvpConfSummary");
  const editRsvpBtn = document.getElementById("editRsvpBtn");
  const whatsappRetryLink = document.getElementById("whatsappRetryLink");
  const WHATSAPP_NUMBER = "917558956223";

  function buildWhatsAppUrl(data) {
    const lines = [
      `Wedding RSVP - ${COUPLE_SHORT} (04 Jan 2027)`,
      `Name: ${data.name}`,
      `Status: ${data.attendance}`,
      `Guests: ${data.guests}`,
    ];
    if (data.message) {
      lines.push(`Wishes: ${data.message}`);
    }
    return `https://api.whatsapp.com/send?phone=${WHATSAPP_NUMBER}&text=${encodeURIComponent(
      lines.join("\n")
    )}`;
  }

  function showConfirmation(data) {
    if (!rsvpForm || !rsvpConfirmation) return;
    rsvpForm.hidden = true;
    rsvpConfirmation.hidden = false;

    rsvpConfHeading.textContent = `Thank you, ${data.name}!`;
    const statusText =
      data.attendance === "Attending"
        ? `We look forward to seeing you (${data.guests} ${
            data.guests === "1" ? "Guest" : "Guests"
          }) on 04 January 2027.`
        : `We will miss you on 04 January 2027, and thank you for your wishes.`;

    const noteText = data.message ? ` “${data.message}”` : "";
    rsvpConfSummary.textContent = `${statusText}${noteText}`;

    if (whatsappRetryLink) {
      whatsappRetryLink.href = buildWhatsAppUrl(data);
    }
  }

  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (parsed && parsed.name) {
        showConfirmation(parsed);
      }
    }
  } catch {
    // Ignore storage access errors
  }

  if (rsvpForm) {
    rsvpForm.addEventListener("submit", (event) => {
      event.preventDefault();
      const name = document.getElementById("rsvpName").value.trim();
      const guests = document.getElementById("rsvpGuests").value;
      const attendanceInput = rsvpForm.querySelector('input[name="attendance"]:checked');
      const message = document.getElementById("rsvpMessage").value.trim();

      if (!name) {
        alert("Please enter your name.");
        document.getElementById("rsvpName").focus();
        return;
      }

      const payload = {
        name,
        guests,
        attendance: attendanceInput ? attendanceInput.value : "Attending",
        message,
        submittedAt: new Date().toISOString(),
      };

      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
      } catch {
        // Ignore storage quota errors
      }

      const waUrl = buildWhatsAppUrl(payload);
      showConfirmation(payload);
      launchSparkleBurst(rsvpConfirmation, 26);
      window.open(waUrl, "_blank", "noopener,noreferrer");
    });
  }

  /* ------------------------------------------------------------
     Golden Sparkle Burst, Send Blessing & Share Invite
     ------------------------------------------------------------ */
  function launchSparkleBurst(targetEl, count = 18) {
    const rect = targetEl
      ? targetEl.getBoundingClientRect()
      : { left: window.innerWidth / 2, top: window.innerHeight / 2, width: 0, height: 0 };
    const originX = rect.left + rect.width / 2;
    const originY = rect.top + Math.min(rect.height / 2, 120);
    const colors = ["#f8d898", "#e5a961", "#d2912d", "#5276a8", "#fffaf1"];

    for (let i = 0; i < count; i += 1) {
      const dot = document.createElement("span");
      dot.className = "sparkle-burst";
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const dist = 55 + Math.random() * 110;
      dot.style.left = `${originX}px`;
      dot.style.top = `${originY}px`;
      dot.style.background = colors[i % colors.length];
      dot.style.setProperty("--tx", `${(Math.cos(angle) * dist).toFixed(1)}px`);
      dot.style.setProperty("--ty", `${(Math.sin(angle) * dist - 30).toFixed(1)}px`);
      document.body.appendChild(dot);
      window.setTimeout(() => {
        if (dot.parentNode) dot.parentNode.removeChild(dot);
      }, 1350);
    }
  }

  const blessingBtn = document.getElementById("blessingHeartBtn");
  if (blessingBtn) {
    blessingBtn.addEventListener("click", () => {
      blessingBtn.classList.add("blessed");
      blessingBtn.textContent = "♥ BLESSINGS SENT";
      launchSparkleBurst(blessingBtn, 18);
    });
  }

  const shareBtn = document.getElementById("shareInviteBtn");
  if (shareBtn) {
    shareBtn.addEventListener("click", async () => {
      const shareData = {
        title: `${COUPLE_SHORT} | Wedding Invitation`,
        text: `You are warmly invited to celebrate the wedding of ${COUPLE_FULL} on 04 January 2027 at 11:30 AM.`,
        url: window.location.href,
      };
      if (navigator.share) {
        try {
          await navigator.share(shareData);
          return;
        } catch {
          // Fallback to clipboard
        }
      }
      try {
        await navigator.clipboard.writeText(window.location.href);
        const prev = shareBtn.textContent;
        shareBtn.textContent = "✓ LINK COPIED";
        window.setTimeout(() => {
          shareBtn.textContent = prev;
        }, 2400);
      } catch {
        window.prompt("Copy invitation link:", window.location.href);
      }
    });
  }

  if (editRsvpBtn && rsvpForm && rsvpConfirmation) {
    editRsvpBtn.addEventListener("click", () => {
      rsvpConfirmation.hidden = true;
      rsvpForm.hidden = false;
    });
  }

  /* ------------------------------------------------------------
     Floating Golden Bokeh & Cream Petals
     ------------------------------------------------------------ */
  const particlesWrap = document.getElementById("ambientParticles");
  if (particlesWrap) {
    const count = 18;
    for (let i = 0; i < count; i += 1) {
      const p = document.createElement("span");
      const isPetal = i % 3 === 0;
      p.className = `particle ${isPetal ? "particle--petal" : "particle--bokeh"}`;
      const size = isPetal ? 8 + (i % 5) * 2 : 6 + (i % 6) * 3;
      p.style.width = `${size}px`;
      p.style.height = `${isPetal ? size * 0.7 : size}px`;
      p.style.left = `${(i * 5.7 + (i % 3) * 4) % 98}%`;
      p.style.animationDuration = `${12 + (i % 7) * 2.5}s`;
      p.style.animationDelay = `${-(i * 1.4)}s`;
      p.style.setProperty("--p-opacity", isPetal ? "0.42" : "0.5");
      p.style.setProperty("--p-sway", `${(i % 2 === 0 ? 1 : -1) * (18 + (i % 4) * 8)}px`);
      particlesWrap.appendChild(p);
    }
  }

  /* ------------------------------------------------------------
     Scroll Progress Bar & Subtle Polaroid Parallax
     ------------------------------------------------------------ */
  const scrollProgress = document.getElementById("scrollProgress");
  const coupleFrame = document.querySelector(".couple-frame");
  let ticking = false;

  function updateScrollEffects() {
    ticking = false;
    const scrollTop = window.scrollY || document.documentElement.scrollTop;
    const docHeight =
      document.documentElement.scrollHeight - document.documentElement.clientHeight;

    if (scrollProgress && docHeight > 0) {
      const pct = Math.min(100, Math.max(0, (scrollTop / docHeight) * 100));
      scrollProgress.style.width = `${pct}%`;
    }

    if (coupleFrame) {
      const rect = coupleFrame.getBoundingClientRect();
      const viewCenter = window.innerHeight * 0.5;
      const offset = (rect.top + rect.height * 0.5 - viewCenter) * 0.03;
      const clamped = Math.max(-12, Math.min(12, offset));
      coupleFrame.style.transform = `translateY(${clamped.toFixed(1)}px)`;
    }

    // Active highlight in floating navigation bar
    const navLinks = document.querySelectorAll(".fnav-link");
    if (navLinks.length) {
      let currentId = "homeSection";
      document.querySelectorAll("[data-nav-section]").forEach((sec) => {
        if (sec.getBoundingClientRect().top <= 180) {
          currentId = sec.id;
        }
      });
      navLinks.forEach((link) => {
        link.classList.toggle("active", link.getAttribute("href") === `#${currentId}`);
      });
    }
  }

  window.addEventListener(
    "scroll",
    () => {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(updateScrollEffects);
      }
    },
    { passive: true }
  );

  /* ------------------------------------------------------------
     Add to Calendar (.ics download for 04 Jan 2027, 11:30 AM IST)
     ------------------------------------------------------------ */
  const addToCalendarBtn = document.getElementById("addToCalendarBtn");
  if (addToCalendarBtn) {
    addToCalendarBtn.addEventListener("click", () => {
      const icsContent = [
        "BEGIN:VCALENDAR",
        "VERSION:2.0",
        `PRODID:-//${COUPLE_SHORT}//Wedding Invitation//EN`,
        "BEGIN:VEVENT",
        `UID:${COUPLE_SLUG}-20270104@wedding`,
        "DTSTAMP:20261214T133000Z",
        "DTSTART:20270104T060000Z",
        "DTEND:20270104T090000Z",
        `SUMMARY:${COUPLE_FULL} Wedding`,
        `DESCRIPTION:Join us to celebrate the marriage of ${COUPLE_FULL}. Directions: https://maps.app.goo.gl/3DPQafKjc6cyyvpG8`,
        "LOCATION:St. Stephen's Orthodox Cathedral, Makkamkunnu, Mannaramala, Pathanamthitta, Kerala 689645",
        "END:VEVENT",
        "END:VCALENDAR",
      ].join("\r\n");

      const blob = new Blob([icsContent], { type: "text/calendar;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `${COUPLE_SLUG}-wedding.ics`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      addToCalendarBtn.textContent = "✓ CALENDAR SAVED";
      window.setTimeout(() => {
        addToCalendarBtn.textContent = "+ ADD TO CALENDAR";
      }, 2500);
    });
  }
})();
