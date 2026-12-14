/* ============================================================
   Merwin & Christoy Wedding Invitation — Interactions
   ============================================================ */

(function () {
  const overlay = document.getElementById("loadingOverlay");
  const touchBtn = document.getElementById("touchStart");
  const hero = document.querySelector(".hero");
  const musicBtn = document.getElementById("musicToggle");
  const musicIcon = document.getElementById("musicIcon");

  // Lock scroll until the guest taps "Touch Here"
  document.body.classList.add("locked");

  /* ------------------------------------------------------------
     Wedding Background Music (uses assets/music.mp3 if present,
     with a rich Canon-inspired Web Audio harp/piano fallback)
     ------------------------------------------------------------ */
  let audioCtx = null;
  let masterGain = null;
  let isPlaying = false;
  let melodyTimer = null;
  let mp3Audio = null;
  let useMp3 = false;

  // Canon-in-D inspired romantic arpeggio progression (frequencies in Hz)
  const canonBars = [
    [293.66, 440.0, 587.33, 739.99, 587.33, 440.0], // D major
    [220.0, 329.63, 440.0, 554.37, 440.0, 329.63],  // A major
    [246.94, 369.99, 493.88, 587.33, 493.88, 369.99], // B minor
    [185.0, 277.18, 369.99, 440.0, 369.99, 277.18], // F# minor
    [196.0, 293.66, 392.0, 493.88, 392.0, 293.66],  // G major
    [146.83, 220.0, 293.66, 369.99, 293.66, 220.0], // D major (low)
    [196.0, 293.66, 392.0, 493.88, 392.0, 293.66],  // G major
    [220.0, 329.63, 440.0, 554.37, 440.0, 329.63],  // A major
  ];
  let barIndex = 0;

  function playCanonBar() {
    if (!audioCtx || !masterGain || !isPlaying) return;
    const notes = canonBars[barIndex % canonBars.length];
    barIndex += 1;

    // Warm sustained bass note
    const bassOsc = audioCtx.createOscillator();
    const bassGain = audioCtx.createGain();
    bassOsc.type = "sine";
    bassOsc.frequency.value = notes[0] * 0.5;
    const now = audioCtx.currentTime;
    bassGain.gain.setValueAtTime(0.0001, now);
    bassGain.gain.linearRampToValueAtTime(0.11, now + 0.12);
    bassGain.gain.exponentialRampToValueAtTime(0.0001, now + 2.85);
    bassOsc.connect(bassGain);
    bassGain.connect(masterGain);
    bassOsc.start(now);
    bassOsc.stop(now + 2.9);

    // Gentle harp/piano arpeggio notes
    notes.forEach((freq, idx) => {
      const osc = audioCtx.createOscillator();
      const overtone = audioCtx.createOscillator();
      const gain = audioCtx.createGain();

      osc.type = "triangle";
      osc.frequency.value = freq;
      overtone.type = "sine";
      overtone.frequency.value = freq * 2;

      const overtoneGain = audioCtx.createGain();
      overtoneGain.gain.value = 0.2;

      const t = now + idx * 0.42;
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.12, t + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 1.9);

      osc.connect(gain);
      overtone.connect(overtoneGain);
      overtoneGain.connect(gain);
      gain.connect(masterGain);

      osc.start(t);
      overtone.start(t);
      osc.stop(t + 1.95);
      overtone.stop(t + 1.95);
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
    }
    if (audioCtx.state === "suspended") {
      audioCtx.resume();
    }

    isPlaying = true;
    musicIcon.textContent = "❚❚";
    playCanonBar();
    if (melodyTimer) window.clearInterval(melodyTimer);
    melodyTimer = window.setInterval(playCanonBar, 2650);
  }

  function startMusic() {
    if (isPlaying) return;

    if (!mp3Audio) {
      mp3Audio = new Audio("assets/music.mp3");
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
        })
        .catch(() => startSynthMusic());
    } else {
      mp3Audio
        .play()
        .then(() => {
          useMp3 = true;
          isPlaying = true;
          musicIcon.textContent = "❚❚";
        })
        .catch(() => startSynthMusic());
    }
  }

  function stopMusic() {
    isPlaying = false;
    musicIcon.textContent = "♫";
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
     Pre-Entry Splash Reveal
     ------------------------------------------------------------ */
  function openInvitation() {
    if (!overlay || overlay.classList.contains("hidden")) return;
    overlay.classList.add("hidden");
    document.body.classList.remove("locked");
    hero.classList.add("hero-animated");
    musicBtn.classList.add("visible");
    startMusic();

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
     Scroll Reveal (IntersectionObserver)
     ------------------------------------------------------------ */
  const revealElements = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window) {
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
     Live Countdown to 04 January 2027, 11:00 AM IST (+05:30)
     ------------------------------------------------------------ */
  const targetDate = new Date("2027-01-04T11:00:00+05:30").getTime();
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
  const STORAGE_KEY = "merwin_christoy_rsvp_v1";

  function buildWhatsAppUrl(data) {
    const lines = [
      "*Wedding RSVP — Merwin & Christoy (04 Jan 2027)*",
      `Name: ${data.name}`,
      `Status: ${data.attendance}`,
      `Guests: ${data.guests}`,
    ];
    if (data.message) {
      lines.push(`Wishes: ${data.message}`);
    }
    return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(lines.join("\n"))}`;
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
      window.open(waUrl, "_blank", "noopener,noreferrer");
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
      const offset = (rect.top + rect.height * 0.5 - viewCenter) * 0.04;
      const clamped = Math.max(-18, Math.min(18, offset));
      coupleFrame.style.transform = `translateY(${clamped.toFixed(1)}px) rotate(-8deg)`;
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
     Add to Calendar (.ics download for 04 Jan 2027, 11:00 AM IST)
     ------------------------------------------------------------ */
  const addToCalendarBtn = document.getElementById("addToCalendarBtn");
  if (addToCalendarBtn) {
    addToCalendarBtn.addEventListener("click", () => {
      const icsContent = [
        "BEGIN:VCALENDAR",
        "VERSION:2.0",
        "PRODID:-//Merwin & Christoy//Wedding Invitation//EN",
        "BEGIN:VEVENT",
        "UID:merwin-christoy-20270104@wedding",
        "DTSTAMP:20261214T133000Z",
        "DTSTART:20270104T053000Z",
        "DTEND:20270104T083000Z",
        "SUMMARY:Merwin Thomas & Christoy Rajan Wedding",
        "DESCRIPTION:Join us to celebrate the marriage of Merwin Thomas & Christoy Rajan. Directions: https://maps.app.goo.gl/3DPQafKjc6cyyvpG8",
        "LOCATION:St. Stephen's Orthodox Cathedral, Makkamkunnu, Mannaramala, Pathanamthitta, Kerala 689645",
        "END:VEVENT",
        "END:VCALENDAR",
      ].join("\r\n");

      const blob = new Blob([icsContent], { type: "text/calendar;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "merwin-christoy-wedding.ics";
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
