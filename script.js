/* =====================================================================
   ★ EASY EDIT AREA — change everything about YOUR wedding right here ★
   =====================================================================

   RSVP BACKEND: the RSVP form and the wishes list talk to a Google Apps
   Script Web App. Paste the Web app URL into CONFIG.rsvp.endpoint below.
   Guests need no link parameters: anyone can open the invitation and RSVP
   by typing their own name.

   - The wishes list is read with JSONP (a <script> tag), because Apps Script
     responses cannot be read cross-origin with fetch().
   - The form posts in "no-cors" mode (required for Apps Script), so the page
     cannot read the reply and treats the RSVP as sent when the network request
     succeeds. Always double-check your Sheet.
   ===================================================================== */
const CONFIG = {
  /* --- Names (name = big title, full = couple section) --- */
  bride: { name: "Putri", full: "Putri Nabella" },
  groom: { name: "Yoga", full: "Muhammad Yoga Adha Pratama" },
  brideParents: "Putri Sulung dari Bapak Samsi dan Ibu Rusinah",
  groomParents: "Putra Bungsu dari Bapak Priyo Gunawan dan Ibu Nani Elliawati",

  /* --- Date & time ---
  weddingDate: ISO format WITH the timezone offset (+08:00 = WITA, Central Indonesia).
  timeZone: the IANA zone of the venue, so every guest sees the same calendar date. */
  weddingDate: "2027-01-17T07:00:00+08:00", // Akad Nikah start: the countdown ends here
  eventEnd: "2027-01-17T12:00:00+08:00", // end time used for "Save to Calendar"
  timeZone: "Asia/Makassar",
  ceremonyTime: "07.00 WITA",
  receptionTime: "08.00 WITA",

  /* --- Venue --- */
  venue: {
    name: "Kediaman Keluarga Mempelai Wanita",
    address: "Jl. A. Yani KM.14.400, Gang 99",
    note: "(Samping DHL Express)",
    mapsLink: "https://maps.app.goo.gl/ThpTaCDKbWuzcJEy5",
    embedMap: true, // true = show a live Google Map next to the venue
  },

  /* --- Love story --- */
  story: [
    {
      title: "We Met",
      date: "December 27, 2020",
      text: "New to college and completely lost, I called out to him to ask for directions as he walked past. He walked away as I approached. Two years later, we returned to that spot in the same outfits and took a photo to remember it.",
      shortText:
        "Lost in my first year of college, I called to him for directions. He walked away as I approached. Two years later, we returned to that spot in the same outfits and took a photo to remember it.",
      caption: "Our first encounter",
      photo: "gallery/our-first-meet.webp",
    },
    {
      title: "Our First Date",
      date: "February 20, 2022",
      text: "It was my birthday, 15 days after we started dating. We had a quick meal at the mall, but time was running out and there were still plenty of fries left, so I kept feeding them to him until we could finally head home.",
      shortText:
        "On my birthday, 15 days after we started dating, we had a quick meal at the mall. Time was running out and the fries weren't finished, so I fed them to him as fast as I could.",
      caption: "Rushing through fries",
      photo: "gallery/our-date.webp",
    },
    {
      title: "We Graduated",
      date: "July 3, 2024",
      text: "After a lot of ups and downs along the way, we both graduated on the same day, just as we had always hoped. It was a day we had been working toward for years, and we finally got to celebrate it together.",
      shortText:
        "After many ups and downs, we both graduated on the same day, just as we had hoped. We had worked toward it for years, and finally got to celebrate it together.",
      caption: "Graduating together",
      photo: "gallery/our-graduation.webp",
    },
    {
      title: "Our Wedding Day",
      date: "January 17, 2027",
      text: "We were serious about each other from the start, and since 2022 we have been building our future step by step. Now we are ready for the next one: starting married life together. We can't wait to celebrate it with our families and loved ones.",
      shortText:
        "We were serious from the start, and since 2022 we have built our future step by step. Now we begin married life together, and we can't wait to celebrate it with our families and loved ones.",
      caption: "The next chapter",
      photo: "gallery/blue-bg.webp",
    },
  ],

  /* --- Music: use YOUR OWN licensed/royalty-free audio file. --- */
  audio: { src: "music/best-part.mp3", title: "[SONG TITLE]" },

  /* --- RSVP --- */
  rsvp: {
    endpoint:
      "https://script.google.com/macros/s/AKfycbzDIgOmtC486aFMch3oB_vDOTeET141J9Es5UucN4tdfifpOl8F19kgEhceGhulw69D/exec",
    maxGuests: 10,
    listTimeoutMs: 12000, // JSONP timeout for loading the wishes list
    postTimeoutMs: 20000, // network timeout for sending an RSVP
  },
};

/* =====================================================================
Code below: you normally don't need to edit it.
===================================================================== */
(function () {
  "use strict";

  /* ---------- tiny helpers ---------- */
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const rand = (a, b) => a + Math.random() * (b - a);
  const esc = (s) =>
    String(s).replace(
      /[&<>"']/g,
      (c) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[c],
    );
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const isSmall = window.matchMedia("(max-width: 640px)").matches;
  const GOLDEN = Math.PI * (3 - Math.sqrt(5)); // 137.5°, how real sunflowers pack seeds

  /* ---------- 1. Procedural sunflower ----------
     Seeds follow the golden-angle spiral; petals come in Fibonacci counts
     (21 front, 34 back). Returns an SVG string. */
  let sfId = 0;
  function sunflower(opts) {
    const o = Object.assign(
      { seeds: 220, sepals: true, spin: false, label: "" },
      opts,
    );
    const id = "sf" + ++sfId;
    const R = 34; // disc radius in a -100..100 box
    const petal =
      "M0 -29C11 -42 13 -66 0 -86C-13 -66 -11 -42 0 -29Z";
    const petalBack =
      "M0 -29C12 -44 15 -70 0 -92C-15 -70 -12 -44 0 -29Z";
    const sepal = "M0 -26C7 -36 7 -46 0 -56C-7 -46 -7 -36 0 -26Z";
    let s = `<svg class="sf" viewBox="-100 -100 200 200" aria-hidden="true">
      <defs>
        <linearGradient id="${id}pf" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stop-color="#E08A1E"/><stop offset=".35" stop-color="#FFB627"/><stop offset="1" stop-color="#FFD45C"/>
        </linearGradient>
        <linearGradient id="${id}pb" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stop-color="#B8581B"/><stop offset="1" stop-color="#F0A21E"/>
        </linearGradient>
        <radialGradient id="${id}dc">
          <stop offset="0" stop-color="#6B5A1E"/><stop offset=".45" stop-color="#4A2E1C"/><stop offset="1" stop-color="#2E1C12"/>
        </radialGradient>
      </defs><g class="${o.spin ? "sf-rot" : ""}">`;
    if (o.sepals) {
      s += `<g fill="#5F7A3A">`;
      for (let i = 0; i < 13; i++)
        s += `<path d="${sepal}" transform="rotate(${(i * 360) / 13 + 7})"/>`;
      s += `</g>`;
    }
    s += `<g fill="url(#${id}pb)">`;
    for (let i = 0; i < 34; i++)
      s += `<g class="pt" transform="rotate(${(i * 360) / 34 + 5})"><path d="${petalBack}" style="--d:${(0.55 + i * 0.018).toFixed(3)}s"/></g>`;
    s += `</g><g fill="url(#${id}pf)">`;
    for (let i = 0; i < 21; i++)
      s += `<g class="pt" transform="rotate(${(i * 360) / 21})"><path d="${petal}" style="--d:${(0.8 + i * 0.025).toFixed(3)}s"/></g>`;
    s += `</g><circle r="${R + 1.5}" fill="url(#${id}dc)"/><g>`;
    const N = o.seeds;
    for (let i = 1; i <= N; i++) {
      const t = i / N;
      const r = R * 0.94 * Math.sqrt(t);
      const a = i * GOLDEN;
      const sz = (0.55 + 1.25 * Math.sqrt(t)) * (220 / Math.max(N, 60)) ** 0.5;
      const col =
        t < 0.12 ? "#9C8A35" : t < 0.3 ? "#7A5A22" : i % 3 ? "#3A2414" : "#5A3A1E";
      s += `<circle class="sd" cx="${(r * Math.cos(a)).toFixed(2)}" cy="${(r * Math.sin(a)).toFixed(2)}" r="${sz.toFixed(2)}" fill="${col}" style="--d:${(t * 0.9).toFixed(3)}s"/>`;
    }
    s += `</g></g></svg>`;
    return s;
  }
  function plant(slot, opts) {
    const el = typeof slot === "string" ? $(slot) : slot;
    if (!el) return null;
    el.innerHTML = sunflower(opts);
    return $("svg.sf", el);
  }
  const bloom = (svg) => svg && svg.classList.add("bloom");

  /* Small static sunflower used as an icon everywhere (<use href="#mini">) */
  function buildMini() {
    const sym = $("#mini");
    if (!sym) return;
    let s = `<g fill="#E08A1E">`;
    for (let i = 0; i < 13; i++)
      s += `<path d="M0 -18C7 -26 8 -38 0 -48C-8 -38 -7 -26 0 -18Z" transform="rotate(${(i * 360) / 13 + 14})"/>`;
    s += `</g><g fill="#FFC93C">`;
    for (let i = 0; i < 13; i++)
      s += `<path d="M0 -18C6 -25 7 -36 0 -45C-7 -36 -6 -25 0 -18Z" transform="rotate(${(i * 360) / 13})"/>`;
    s += `</g><circle r="19" fill="#4A2E1C"/>`;
    for (let i = 1; i <= 34; i++) {
      const t = i / 34,
        r = 17 * Math.sqrt(t),
        a = i * GOLDEN;
      s += `<circle cx="${(r * Math.cos(a)).toFixed(2)}" cy="${(r * Math.sin(a)).toFixed(2)}" r="${(0.9 + t).toFixed(2)}" fill="${t < 0.25 ? "#9C8A35" : "#2E1C12"}"/>`;
    }
    sym.innerHTML = s;
  }

  /* ---------- 2. Fill text from CONFIG ---------- */
  function dateParts(iso) {
    const d = new Date(iso);
    const f = (opts) =>
      new Intl.DateTimeFormat(
        "en-GB",
        Object.assign({ timeZone: CONFIG.timeZone }, opts),
      ).format(d);
    return {
      valid: !isNaN(d),
      dow: f({ weekday: "long" }),
      day: f({ day: "numeric" }),
      dd: f({ day: "2-digit" }),
      mm: f({ month: "2-digit" }),
      month: f({ month: "long" }),
      year: f({ year: "numeric" }),
    };
  }
  function bindText() {
    $$("[data-bind]").forEach((el) => {
      const val = el.dataset.bind
        .split(".")
        .reduce((o, k) => (o ? o[k] : undefined), CONFIG);
      if (typeof val === "string") el.textContent = val;
    });

    const p = dateParts(CONFIG.weddingDate);
    if (p.valid) {
      const set = (sel, v) => {
        const el = $(sel);
        if (el) el.textContent = v;
      };
      set("#dDow", p.dow);
      set("#dDay", p.day);
      set("#dMonYear", `${p.month} ${p.year}`);
      set("#heroDate", `${p.dd} · ${p.mm} · ${p.year}`);
      set("#endDate", `${p.day} ${p.month} ${p.year}`);
    }

    // Maps
    const q = encodeURIComponent(
      `${CONFIG.venue.name} ${CONFIG.venue.address}`,
    );
    const mapBtn = $("#mapBtn");
    if (mapBtn)
      mapBtn.href =
        CONFIG.venue.mapsLink ||
        `https://www.google.com/maps/search/?api=1&query=${q}`;
    const venueMap = $("#venueMap");
    if (venueMap) {
      if (CONFIG.venue.embedMap) {
        venueMap.innerHTML = `<iframe title="Map to the venue" loading="lazy" referrerpolicy="no-referrer-when-downgrade" src="https://www.google.com/maps?q=${q}&output=embed"></iframe>`;
      } else {
        venueMap.hidden = true;
      }
    }

    // Save to Calendar (Google Calendar template link)
    const calBtn = $("#calBtn");
    if (calBtn) {
      const start = new Date(CONFIG.weddingDate);
      const end = new Date(CONFIG.eventEnd || CONFIG.weddingDate);
      if (isNaN(start)) {
        calBtn.hidden = true;
      } else {
        if (isNaN(end) || end <= start)
          end.setTime(start.getTime() + 5 * 3600000);
        const utc = (d) =>
          d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
        const cal = new URLSearchParams({
          action: "TEMPLATE",
          text: `The Wedding of ${CONFIG.bride.full} & ${CONFIG.groom.full}`,
          dates: `${utc(start)}/${utc(end)}`,
          ctz: CONFIG.timeZone,
          details: `Akad Nikah: ${CONFIG.ceremonyTime}\nResepsi: ${CONFIG.receptionTime}${CONFIG.venue.mapsLink ? "\nMap: " + CONFIG.venue.mapsLink : ""}`,
          location: `${CONFIG.venue.name}, ${CONFIG.venue.address}`,
        });
        calBtn.href = `https://calendar.google.com/calendar/render?${cal.toString()}`;
      }
    }
  }

  /* ---------- 3. Love story along a growing stem ---------- */
  const LEAF = `<svg viewBox="0 0 60 30"><path d="M0 15C14 -2 42 -4 60 12C42 30 14 30 0 15Z" fill="currentColor"/><path d="M2 15C20 11 38 11 56 12" stroke="#FFF8EA" stroke-width="1.4" fill="none" opacity=".45"/></svg>`;
  function renderStory() {
    const list = $("#chapters");
    if (!list) return;
    list.innerHTML = CONFIG.story
      .map(
        (s, i) => `
      <li class="chapter${i % 2 ? " flip" : ""}">
        <span class="ch-node" aria-hidden="true"><svg viewBox="-50 -50 100 100"><use href="#mini" x="-50" y="-50" width="100" height="100"/></svg><span class="num">${i + 1}</span></span>
        <span class="ch-leaf" aria-hidden="true">${LEAF}</span>
        <figure class="ch-photo">
          <img src="${esc(s.photo)}" alt="${esc(s.caption)}" loading="lazy" width="800" height="1000">
          <figcaption>${esc(s.caption)}</figcaption>
        </figure>
        <div class="ch-text">
          <span class="date">${esc(s.date)}</span>
          <h3>${esc(s.title)}</h3>
          <p><span class="text-mobile">${esc(s.shortText)}</span><span class="text-desktop">${esc(s.text)}</span></p>
        </div>
      </li>`,
      )
      .join("");
  }

  let stemLen = 0;
  function layoutStem() {
    const wrap = $("#stemWrap"),
      svg = $("#stem"),
      bg = $("#stemBg"),
      fg = $("#stemFg");
    if (!wrap || !svg || !bg || !fg) return;
    const box = wrap.getBoundingClientRect();
    const pts = $$(".ch-node", wrap).map((n) => {
      const r = n.getBoundingClientRect();
      return [r.left - box.left + r.width / 2, r.top - box.top + r.height / 2];
    });
    if (!pts.length) return;
    svg.setAttribute("viewBox", `0 0 ${box.width} ${box.height}`);
    const amp = box.width > 860 ? 46 : 10;
    const [x0, y0] = pts[0];
    let d = `M${x0} ${Math.max(0, y0 - 60)} L${x0} ${y0}`;
    for (let i = 1; i < pts.length; i++) {
      const [xa, ya] = pts[i - 1],
        [xb, yb] = pts[i],
        dy = yb - ya,
        k = i % 2 ? 1 : -1;
      d += ` C${xa + amp * k} ${ya + dy * 0.35} ${xb - amp * k} ${ya + dy * 0.65} ${xb} ${yb}`;
    }
    const last = pts[pts.length - 1];
    d += ` L${last[0]} ${Math.min(box.height, last[1] + 40)}`;
    bg.setAttribute("d", d);
    fg.setAttribute("d", d);
    stemLen = fg.getTotalLength();
    fg.style.strokeDasharray = `${stemLen}`;
    growStem();
  }
  function growStem() {
    const wrap = $("#stemWrap"),
      fg = $("#stemFg");
    if (!wrap || !fg || !stemLen) return;
    if (reduced) {
      fg.style.strokeDashoffset = "0";
      return;
    }
    const r = wrap.getBoundingClientRect();
    const p = Math.min(
      1,
      Math.max(0, (innerHeight * 0.65 - r.top) / Math.max(1, r.height)),
    );
    fg.style.strokeDashoffset = `${stemLen * (1 - p)}`;
  }

  /* ---------- 4. Scroll reveals ---------- */
  function setupReveals() {
    const targets = $$(".rv, .chapter");
    if (!("IntersectionObserver" in window)) {
      targets.forEach((t) => t.classList.add("in"));
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((en) => {
          if (en.isIntersecting) {
            en.target.classList.add("in");
            io.unobserve(en.target);
          }
        });
      },
      { threshold: 0.15, rootMargin: "0px 0px -8% 0px" },
    );
    targets.forEach((t) => {
      // hero text is revealed when the cover opens
      if (!t.closest("#home")) io.observe(t);
    });
  }

  /* ---------- 5. Ambient: stars, pollen, sunflower field ---------- */
  function spawnStars() {
    const box = $("#stars");
    if (!box) return;
    const n = isSmall ? 45 : 80;
    let html = "";
    for (let i = 0; i < n; i++) {
      const s = rand(1, 2.6).toFixed(1);
      html += `<i style="left:${rand(0, 100).toFixed(1)}%;top:${rand(0, 70).toFixed(1)}%;width:${s}px;height:${s}px;--t:${rand(2.5, 6).toFixed(1)}s;--d:${-rand(0, 6).toFixed(1)}s"></i>`;
    }
    box.innerHTML = html;
  }
  function spawnPollen() {
    const box = $("#pollen");
    if (!box || reduced) return;
    const n = isSmall ? 9 : 16;
    let html = "";
    for (let i = 0; i < n; i++)
      html += `<i style="left:${rand(0, 100).toFixed(1)}%;--s:${rand(3, 7).toFixed(1)}px;--dur:${rand(16, 30).toFixed(1)}s;--delay:${-rand(0, 30).toFixed(1)}s;--dx:${rand(-60, 60).toFixed(0)}px"></i>`;
    box.innerHTML = html;
  }
  function plantField() {
    const field = $("#field");
    if (!field) return;
    const rows = [
      { n: isSmall ? 7 : 13, size: [34, 52], stem: [60, 120], dim: 0.55, z: 1 },
      { n: isSmall ? 6 : 10, size: [52, 80], stem: [50, 110], dim: 1, z: 2 },
    ];
    let html = "";
    rows.forEach((row) => {
      for (let i = 0; i < row.n; i++) {
        const x = ((i + rand(0.15, 0.85)) / row.n) * 100;
        const w = rand(row.size[0], row.size[1]);
        const stem = rand(row.stem[0], row.stem[1]);
        const H = 100 + stem;
        const tilt = ((50 - x) * 0.35).toFixed(1); // every flower faces the setting sun
        const ly = H * 0.62,
          ry = H * 0.42;
        html += `<div class="stalk" style="left:${x.toFixed(1)}%;width:${w.toFixed(0)}px;margin-left:${(-w / 2).toFixed(0)}px;z-index:${row.z};filter:brightness(${row.dim});--sw:${rand(4.5, 8).toFixed(1)}s;--sd:${-rand(0, 8).toFixed(1)}s">
          <svg viewBox="0 0 100 ${H.toFixed(0)}">
            <path d="M50 ${H.toFixed(0)}C45 ${(H * 0.7).toFixed(0)} 56 ${(H * 0.4).toFixed(0)} 50 80" stroke="#2A3420" stroke-width="6" fill="none"/>
            <path d="M50 ${ly.toFixed(0)}C66 ${(ly - 22).toFixed(0)} 88 ${(ly - 18).toFixed(0)} 98 ${(ly - 6).toFixed(0)}C82 ${(ly + 6).toFixed(0)} 66 ${(ly + 6).toFixed(0)} 50 ${ly.toFixed(0)}Z" fill="#33401F"/>
            <path d="M50 ${ry.toFixed(0)}C34 ${(ry - 22).toFixed(0)} 12 ${(ry - 18).toFixed(0)} 2 ${(ry - 6).toFixed(0)}C18 ${(ry + 6).toFixed(0)} 34 ${(ry + 6).toFixed(0)} 50 ${ry.toFixed(0)}Z" fill="#3E4A2B"/>
            <use href="#mini" x="0" y="0" width="100" height="100" transform="rotate(${tilt} 50 50)"/>
          </svg></div>`;
      }
    });
    field.innerHTML = html;
  }

  /* Burst of petals (used on open and after an RSVP) */
  function burstPetals(x, y, n) {
    if (reduced) return;
    for (let i = 0; i < n; i++) {
      const p = document.createElement("span");
      p.className = "petal-burst";
      p.style.left = x + "px";
      p.style.top = y + "px";
      document.body.appendChild(p);
      const ang = rand(0, Math.PI * 2),
        dist = rand(80, 260);
      const dx = Math.cos(ang) * dist,
        dy = Math.sin(ang) * dist - rand(40, 140);
      const anim = p.animate(
        [
          { transform: "translate(0,0) rotate(0) scale(.5)", opacity: 1 },
          {
            transform: `translate(${dx}px,${dy}px) rotate(${rand(120, 360)}deg) scale(1)`,
            opacity: 1,
            offset: 0.45,
          },
          {
            transform: `translate(${dx * 1.15}px,${dy + rand(260, 520)}px) rotate(${rand(360, 720)}deg) scale(.8)`,
            opacity: 0,
          },
        ],
        { duration: rand(1800, 3200), easing: "cubic-bezier(.2,.7,.3,1)" },
      );
      anim.onfinish = () => p.remove();
    }
  }

  /* ---------- 6. Cover: the bud blooms when the guest opens it ---------- */
  let audio = null;
  function setupCover() {
    const cover = $("#cover"),
      btn = $("#openBtn");
    const coverSf = plant("#coverFlower", { seeds: isSmall ? 160 : 220 });
    const heroSf = plant("#heroFlower", {
      seeds: isSmall ? 240 : 340,
      sepals: true,
      spin: !reduced,
    });
    if (!cover || !btn) {
      bloom(heroSf);
      return;
    }
    let opened = false;
    btn.addEventListener("click", () => {
      if (opened) return;
      opened = true;
      btn.disabled = true;
      cover.classList.add("open");
      bloom(coverSf);
      startMusic(true);
      const r = coverSf ? coverSf.getBoundingClientRect() : null;
      if (r) burstPetals(r.left + r.width / 2, r.top + r.height / 2, 30);

      setTimeout(
        () => {
          cover.classList.add("gone");
          document.body.classList.remove("locked");
          window.scrollTo(0, 0);
          bloom(heroSf);
          $$("#home .rv").forEach((el, i) => {
            el.style.setProperty("--rd", 0.6 + i * 0.15 + "s");
            el.classList.add("in");
          });
          spawnPollen();
          setTimeout(() => {
            cover.hidden = true;
            layoutStem();
          }, 1300);
        },
        reduced ? 150 : 2300,
      );
    });
  }

  /* ---------- 7. Countdown rings ---------- */
  function setupCountdown() {
    const target = new Date(CONFIG.weddingDate).getTime();
    const C = 2 * Math.PI * 52;
    const units = [
      ["d", $("#cdD"), 365],
      ["h", $("#cdH"), 24],
      ["m", $("#cdM"), 60],
      ["s", $("#cdS"), 60],
    ].map(([u, el, max]) => ({
      el,
      max,
      ring: $(`.ring[data-unit="${u}"] .r-fg`),
    }));
    if (!units[0].el) return;
    const pad = (n) => String(n).padStart(2, "0");
    let timer;
    function tick() {
      if (isNaN(target)) {
        clearInterval(timer);
        return;
      }
      const diff = target - Date.now();
      if (diff <= 0) {
        const rings = $("#rings"),
          done = $("#cdDone");
        if (rings) rings.hidden = true;
        if (done) done.hidden = false;
        clearInterval(timer);
        return;
      }
      const s = Math.floor(diff / 1000);
      const vals = [
        Math.floor(s / 86400),
        Math.floor((s % 86400) / 3600),
        Math.floor((s % 3600) / 60),
        s % 60,
      ];
      units.forEach((u, i) => {
        const v = pad(vals[i]);
        if (u.el.textContent !== v) u.el.textContent = v;
        if (u.ring)
          u.ring.style.strokeDashoffset = `${C * (1 - Math.min(1, vals[i] / u.max))}`;
      });
    }
    tick();
    timer = setInterval(tick, 1000);
  }

  /* ---------- 8. RSVP (unchanged from the previous version) ---------- */
  const ATTEND_YES = "Joyfully Accept";
  const ATTEND_NO = "Regretfully Decline";
  const MAX_NAME = 80;

  /* ---- Reusable JSONP loader ----------------------------------------
     Apps Script web apps answer with a redirect to
     script.googleusercontent.com and cannot send CORS headers, so
     fetch() cannot read GET responses cross-origin. A <script> tag is
     not subject to CORS, so the backend wraps its JSON in callback(...).

     jsonp(url, { params, timeoutMs }) -> Promise<data>
     - unique callback name per request
     - rejects on script error or timeout
     - always removes the <script> and the temporary global callback
     - a late reply after timeout hits a harmless no-op, never a
       duplicate callback                                              */
  let jsonpSeq = 0;
  function jsonp(url, opts) {
    opts = opts || {};
    const timeoutMs = opts.timeoutMs || 12000;
    const params = opts.params || {};

    return new Promise((resolve, reject) => {
      const cbName = `__rsvpCb_${Date.now().toString(36)}_${++jsonpSeq}`;
      const script = document.createElement("script");
      let settled = false;
      let timer = null;

      const cleanup = (lateReplyPossible) => {
        clearTimeout(timer);
        script.onload = script.onerror = null;
        if (script.parentNode) script.parentNode.removeChild(script);
        if (lateReplyPossible) {
          // Script may still answer after a timeout: swallow it, then free the name.
          window[cbName] = function () {};
          setTimeout(() => {
            try {
              delete window[cbName];
            } catch (e) {
              window[cbName] = undefined;
            }
          }, 60000);
        } else {
          try {
            delete window[cbName];
          } catch (e) {
            window[cbName] = undefined;
          }
        }
      };

      const finish = (fn, value, late) => {
        if (settled) return;
        settled = true;
        cleanup(late);
        fn(value);
      };

      window[cbName] = (data) => finish(resolve, data, false);

      script.onerror = () =>
        finish(reject, new Error("JSONP script failed to load"), false);
      // If the script loaded but never called back (e.g. error page), fail quickly.
      script.onload = () =>
        setTimeout(() => {
          finish(reject, new Error("JSONP callback was not invoked"), false);
        }, 0);

      timer = setTimeout(
        () => finish(reject, new Error("JSONP request timed out"), true),
        timeoutMs,
      );

      const q = new URLSearchParams(params);
      q.set("callback", cbName);
      q.set("_", Date.now().toString(36)); // cache buster
      script.async = true;
      script.src = url + (url.indexOf("?") === -1 ? "?" : "&") + q.toString();
      document.head.appendChild(script);
    });
  }

  function setupRSVP() {
    const form = $("#rsvpForm");
    const guestsInput = $("#gCount");
    if (!form || !guestsInput) return;

    const max = CONFIG.rsvp.maxGuests || 10;
    guestsInput.max = max;
    const devNote = $("#devNote");
    if (CONFIG.rsvp.endpoint && devNote) devNote.hidden = true;

    const nameInput = $("#gName");
    const wishesInput = $("#gWishes");
    const guestsField = $("#guestsField");
    const errName = $("#errName");
    const errAtt = $("#errAtt");
    const errSend = $("#errSend");
    // Wishes are required. The error span is created here if index.html lacks one.
    let errWishes = $("#errWishes");
    if (!errWishes && wishesInput) {
      errWishes = document.createElement("span");
      errWishes.className = "err";
      errWishes.id = "errWishes";
      errWishes.setAttribute("role", "alert");
      wishesInput.insertAdjacentElement("afterend", errWishes);
    }
    if (wishesInput) {
      wishesInput.required = true;
      wishesInput.addEventListener("input", () => {
        errWishes.textContent = "";
      });
    }
    const btn = $("#rsvpBtn");
    const btnLabel = btn ? btn.textContent.trim() : "Send My RSVP";

    const clamp = (v) => {
      const n = parseInt(v, 10);
      return Number.isFinite(n) ? Math.max(1, Math.min(max, n)) : 1;
    };
    const step = (d) => {
      guestsInput.value = clamp(+guestsInput.value + d);
    };

    const gMinus = $("#gMinus");
    const gPlus = $("#gPlus");
    if (gMinus) gMinus.addEventListener("click", () => step(-1));
    if (gPlus) gPlus.addEventListener("click", () => step(1));
    guestsInput.addEventListener("change", () => {
      guestsInput.value = clamp(guestsInput.value);
    });

    $$("input[name=attendance]", form).forEach((r) =>
      r.addEventListener("change", () => {
        if (guestsField)
          guestsField.hidden = r.value === ATTEND_NO && r.checked;
        if (errAtt) errAtt.textContent = "";
      }),
    );
    if (nameInput && errName) {
      nameInput.addEventListener("input", () => {
        errName.textContent = "";
      });
    }

    /* POST strategy: "no-cors" + text/plain is a CORS "simple request", so
       no preflight is sent and Apps Script receives the body. The response is
       opaque: we cannot read status or body. So a resolved fetch only means the
       request left the browser; it is NOT confirmation that the row was saved.
       A rejected fetch means a network failure. We never retry automatically,
       because a retry could create a duplicate row. */
    async function postRsvp(payload) {
      if (!CONFIG.rsvp.endpoint) throw new Error("RSVP endpoint is not set");
      const ctrl = new AbortController();
      const t = setTimeout(
        () => ctrl.abort(),
        CONFIG.rsvp.postTimeoutMs || 20000,
      );
      try {
        await fetch(CONFIG.rsvp.endpoint, {
          method: "POST",
          mode: "no-cors",
          headers: { "Content-Type": "text/plain;charset=utf-8" },
          body: JSON.stringify(payload),
          signal: ctrl.signal,
        });
      } finally {
        clearTimeout(t);
      }
    }

    let sending = false;
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (sending) return;
      if (errSend) errSend.textContent = "";

      const name = nameInput.value.replace(/\s+/g, " ").trim();
      const checked = form.querySelector("input[name=attendance]:checked");
      const att = checked ? checked.value : "";
      const wishes = wishesInput ? wishesInput.value.trim() : "";

      let bad = false;
      if (!name) {
        errName.textContent = "Please tell us your name.";
        bad = true;
      } else if (name.length > MAX_NAME) {
        errName.textContent = `Please keep your name under ${MAX_NAME} characters.`;
        bad = true;
      }
      if (!att) {
        errAtt.textContent = "Please choose one of the options above.";
        bad = true;
      }
      if (!wishes) {
        errWishes.textContent = "Please leave us a wish or a prayer.";
        bad = true;
      }
      if (bad) {
        (!name || name.length > MAX_NAME
          ? nameInput
          : !att
            ? $("input[name=attendance]", form)
            : wishesInput
        ).focus();
        return;
      }

      const attending = att === ATTEND_YES;
      const payload = {
        name,
        attendance: att,
        guests: attending ? clamp(guestsInput.value) : 0,
        wishes,
      };

      sending = true;
      if (btn) {
        btn.disabled = true;
        btn.textContent = "Sending…";
      }

      let sent = false;
      try {
        await postRsvp(payload);
        sent = true;

        const first = name.split(" ")[0];
        $("#doneTitle").textContent = attending
          ? `Yay, ${first}!`
          : `Thank you, ${first}`;
        $("#doneText").textContent = attending
          ? "Thank you for confirming your attendance. We look forward to celebrating this special day with you."
          : "Thank you for letting us know. We truly appreciate your love, prayers, and warm wishes.";

        form.hidden = true;
        const rsvpDone = $("#rsvpDone");
        rsvpDone.hidden = false;
        rsvpDone.focus({ preventScroll: true });
        const r = rsvpDone.getBoundingClientRect();
        burstPetals(r.left + r.width / 2, r.top + 60, attending ? 40 : 16);

        // Give Apps Script a moment to write the row, then refresh the list.
        setTimeout(loadRsvpEntries, 2500);
      } catch (err) {
        console.error("RSVP failed:", err);
        if (errSend) {
          errSend.textContent =
            "We couldn't send your RSVP. Please check your connection and try again.";
        }
      } finally {
        sending = false;
        // Keep the button locked once sent so a second click cannot duplicate the row.
        if (btn && !sent) {
          btn.disabled = false;
          btn.textContent = btnLabel;
        }
      }
    });
  }

  /* ---------- RSVP wishes list (JSONP) ---------- */
  let rsvpLoading = null; // in-flight request, prevents duplicate loads
  function loadRsvpEntries() {
    const container = $("#rsvpEntries");
    if (!container) return Promise.resolve();
    if (rsvpLoading) return rsvpLoading;

    const note = (msg) => {
      container.innerHTML = `<p style="text-align:center;font-style:italic">${esc(msg)}</p>`;
    };

    if (!CONFIG.rsvp || !CONFIG.rsvp.endpoint) {
      note("Wishes will appear here.");
      return Promise.resolve();
    }

    note("Loading wishes...");

    rsvpLoading = jsonp(CONFIG.rsvp.endpoint, {
      params: { action: "rsvp" },
      timeoutMs: CONFIG.rsvp.listTimeoutMs || 12000,
    })
      .then((result) => {
        if (!Array.isArray(result)) throw new Error("Unexpected response");

        const items = result
          .filter((item) => item && String(item.name || "").trim())
          .reverse()
          .slice(0, 30);
        if (!items.length) {
          note("Be the first to leave us a wish!");
          return;
        }

        container.innerHTML = items
          .map((item) => {
            const accepted = item.attendance === ATTEND_YES;
            const wish = String(item.wishes || "").trim();
            return `<div class="rsvp-card-item">
            <div class="rsvp-card-header">
              <span class="rsvp-card-name">${esc(String(item.name).trim())}</span>
              <span class="rsvp-card-badge ${accepted ? "badge-accept" : "badge-decline"}">${accepted ? "Attending" : "Declined"}</span>
            </div>
            ${wish ? `<p class="rsvp-card-wish">"${esc(wish)}"</p>` : ""}
          </div>`;
          })
          .join("");
      })
      .catch((err) => {
        console.error("Could not load RSVP list:", err);
        note("Wishes could not be loaded right now.");
      })
      .finally(() => {
        rsvpLoading = null;
      });

    return rsvpLoading;
  }

  /* Bloom a little sunflower when the thank-you message appears */
  function watchRsvpDone() {
    const done = $("#rsvpDone");
    if (!done || !("MutationObserver" in window)) return;
    const sf = plant("#doneFlower", { seeds: 90, sepals: false });
    new MutationObserver(() => {
      if (!done.hidden) requestAnimationFrame(() => bloom(sf));
    }).observe(done, { attributes: true, attributeFilter: ["hidden"] });
  }

  /* ---------- 9. Music ---------- */
  function startMusic(fromCover) {
    const audioSrc = CONFIG.audio && CONFIG.audio.src;
    if (!audioSrc) return false;
    if (!audio) {
      audio = new Audio(audioSrc);
      audio.loop = true;
      audio.volume = 0.6;
      audio.addEventListener("error", () => {
        toast("Could not load the audio file. Please check audio configuration.");
        setPlaying(false);
      });
    }
    audio
      .play()
      .then(() => setPlaying(true))
      .catch(() => {
        setPlaying(false);
        if (!fromCover) toast("Your browser blocked the audio. Tap play again.");
      });
    return true;
  }
  function setPlaying(on) {
    const btn = $("#music");
    if (!btn) return;
    btn.classList.toggle("playing", on);
    btn.setAttribute("aria-pressed", on);
    btn.setAttribute("aria-label", on ? "Pause music" : "Play music");
  }
  let toastTimer;
  function toast(msg) {
    const t = $("#toast");
    if (!t) return;
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove("show"), 3800);
  }
  function setupMusic() {
    const btn = $("#music");
    if (!btn) return;
    btn.addEventListener("click", () => {
      if (!(CONFIG.audio && CONFIG.audio.src)) {
        toast("Add your own audio file to enable music.");
        return;
      }
      if (audio && !audio.paused) {
        audio.pause();
        setPlaying(false);
      } else {
        startMusic(false);
      }
    });
    // Pause when the guest leaves the tab, resume when they come back
    document.addEventListener("visibilitychange", async () => {
      if (document.hidden) {
        if (audio && !audio.paused) {
          audio.pause();
          setPlaying(false);
        }
      } else {
        const cover = $("#cover");
        if (audio && (!cover || cover.classList.contains("gone"))) {
          try {
            await audio.play();
            setPlaying(true);
          } catch (err) {
            /* autoplay blocked: the guest can tap play */
          }
        }
      }
    });
    window.addEventListener("pagehide", () => {
      if (audio && !audio.paused) audio.pause();
    });
  }

  /* ---------- 10. Scroll UI ---------- */
  function setupUI() {
    const top = $("#toTop");
    const toTop = () =>
      window.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" });
    if (top) top.addEventListener("click", toTop);
    const again = $("#againBtn");
    if (again) again.addEventListener("click", toTop);

    let ticking = false;
    const onScroll = () => {
      if (top) top.classList.toggle("show", window.scrollY > 700);
      growStem();
      ticking = false;
    };
    window.addEventListener(
      "scroll",
      () => {
        if (!ticking) {
          ticking = true;
          requestAnimationFrame(onScroll);
        }
      },
      { passive: true },
    );
    let rt;
    window.addEventListener("resize", () => {
      clearTimeout(rt);
      rt = setTimeout(layoutStem, 150);
    });
    window.addEventListener("load", layoutStem);
    if (document.fonts && document.fonts.ready)
      document.fonts.ready.then(layoutStem);
    onScroll();
  }

  /* ---------- 11. Copy account number ---------- */
  async function copyText(t) {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(t);
        return true;
      }
    } catch (e) {}
    try {
      const ta = document.createElement("textarea");
      ta.value = t;
      ta.setAttribute("readonly", "");
      ta.style.cssText = "position:fixed;top:0;left:0;opacity:0";
      document.body.appendChild(ta);
      ta.select();
      ta.setSelectionRange(0, t.length);
      const ok = document.execCommand("copy");
      ta.remove();
      return ok;
    } catch (e) {
      return false;
    }
  }

  function setupGift() {
    const grid = $("#giftGrid");
    if (!grid) return;
    grid.addEventListener("click", async (e) => {
      const b = e.target.closest("[data-copy]");
      if (!b) return;
      const ok = await copyText(b.dataset.copy);
      if (ok) {
        const old = b.textContent;
        b.textContent = "Copied";
        setTimeout(() => {
          b.textContent = old;
        }, 2200);
      }
    });
  }

  /* ---------- Public Visit Tracker ---------- */
  function trackPublicInvitation() {
    if (!CONFIG.rsvp || !CONFIG.rsvp.endpoint) return;

    const storageKey = "putriyoga_public_device_id";
    let deviceId = localStorage.getItem(storageKey);
    if (!deviceId) {
      deviceId =
        "dev_" +
        Math.random().toString(36).slice(2, 10) +
        "_" +
        Date.now().toString(36);
      localStorage.setItem(storageKey, deviceId);
    }

    const params = new URLSearchParams(window.location.search);
    const toParam = params.get("to") || "";
    const refParam = params.get("ref") || "";

    jsonp(CONFIG.rsvp.endpoint, {
      params: {
        action: "track",
        device_id: deviceId,
        to: toParam,
        ref: refParam,
      },
      timeoutMs: 10000,
    }).catch(() => {
      // Abaikan error jaringan agar tampilan undangan tetap lancar
    });
  }
  /* ---------- boot ---------- */
  function init() {
    buildMini();
    bindText();
    renderStory();
    spawnStars();
    plantField();
    setupReveals();
    setupCover();
    setupCountdown();
    setupRSVP();
    watchRsvpDone();
    setupMusic();
    setupUI();
    setupGift();
    layoutStem();
    loadRsvpEntries();
    trackPublicInvitation();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
