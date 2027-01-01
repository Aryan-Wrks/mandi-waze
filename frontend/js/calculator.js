/* Mandi Waze — Interactive Profit Calculator & 12-Mandi Pilot Map (Day 04) */

(function () {
  const STORAGE_KEY = "mw_calc_state_v1";

  const state = {
    mandis: [],
    links: [],
    dates: [],
    pricesByMandi: {},
    homeId: "parbhani",
    selectedId: "latur",
    obsDate: "2016-11-28",
    qty: 100,
    transportRate: 0.25,
    handling: 10,
    commissionPct: 1,
    otherFee: 0,
    preset: "pickup",
  };

  const els = {
    badge: document.getElementById("calc-data-badge"),
    home: document.getElementById("inp-home"),
    date: document.getElementById("inp-date"),
    qty: document.getElementById("inp-qty"),
    lblQty: document.getElementById("lbl-qty"),
    transport: document.getElementById("inp-transport"),
    lblTransport: document.getElementById("lbl-transport"),
    handling: document.getElementById("inp-handling"),
    comm: document.getElementById("inp-comm"),
    other: document.getElementById("inp-other"),
    resetBtn: document.getElementById("btn-reset-costs"),
    mapLinks: document.getElementById("map-links"),
    mapRoute: document.getElementById("map-route-line"),
    mapNodes: document.getElementById("map-nodes"),
    routePill: document.getElementById("map-route-pill"),
    chipList: document.getElementById("mandi-chip-list"),
    costTitle: document.getElementById("cost-box-title"),
    costDist: document.getElementById("cost-dist"),
    costTransport: document.getElementById("cost-transport"),
    costHandling: document.getElementById("cost-handling"),
    costComm: document.getElementById("cost-comm"),
    costTotalQ: document.getElementById("cost-total-q"),
    costTotalLoad: document.getElementById("cost-total-load"),
    inspName: document.getElementById("insp-name"),
    inspSub: document.getElementById("insp-sub"),
    inspAge: document.getElementById("insp-age-badge"),
    inspPrice: document.getElementById("insp-price"),
    inspDist: document.getElementById("insp-dist"),
    inspDeduct: document.getElementById("insp-deduct"),
    inspNet: document.getElementById("insp-net"),
  };

  const fmt = (n) => Math.round(n).toLocaleString("en-IN");

  function haversineKm(a, b) {
    const rad = Math.PI / 180;
    const p1 = a.lat * rad, p2 = b.lat * rad;
    const dp = (b.lat - a.lat) * rad;
    const dl = (b.lon - a.lon) * rad;
    const h =
      Math.sin(dp / 2) ** 2 +
      Math.cos(p1) * Math.cos(p2) * Math.sin(dl / 2) ** 2;
    return 2 * 6371 * Math.asin(Math.sqrt(h));
  }

  function distanceKm(fromMandi, toMandi) {
    if (!fromMandi || !toMandi || fromMandi.id === toMandi.id) return 0;
    if (fromMandi.id === "parbhani") return toMandi.dist_from_parbhani_km;
    if (toMandi.id === "parbhani") return fromMandi.dist_from_parbhani_km;
    return Math.round(haversineKm(fromMandi, toMandi) * 1.22);
  }

  function saveState() {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          homeId: state.homeId,
          selectedId: state.selectedId,
          obsDate: state.obsDate,
          qty: state.qty,
          transportRate: state.transportRate,
          handling: state.handling,
          commissionPct: state.commissionPct,
          otherFee: state.otherFee,
          preset: state.preset,
        })
      );
    } catch {
      /* ignore storage errors */
    }
  }

  function loadSavedState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const saved = JSON.parse(raw);
      Object.assign(state, saved);
    } catch {
      /* ignore corrupt storage */
    }
  }

  function syncInputsFromState() {
    els.home.value = state.homeId;
    els.date.value = state.obsDate;
    els.qty.value = state.qty;
    els.transport.value = state.transportRate;
    els.handling.value = state.handling;
    els.comm.value = state.commissionPct;
    els.other.value = state.otherFee;
    els.lblQty.textContent = `${state.qty} q`;
    els.lblTransport.textContent = `₹${Number(state.transportRate).toFixed(2)}`;
    document.querySelectorAll(".preset-btn").forEach((b) => {
      b.classList.toggle("active", b.dataset.preset === state.preset);
    });
  }

  async function fetchPricesForDate(dateStr) {
    const res = await fetch(`/api/prices?date=${encodeURIComponent(dateStr)}`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const payload = await res.json();
    state.dates = payload.available_dates || [dateStr];
    state.pricesByMandi = {};
    (payload.records || []).forEach((r) => {
      state.pricesByMandi[r.mandi_id] = r;
    });
  }

  function renderSelectOptions() {
    els.home.innerHTML = state.mandis
      .map((m) => `<option value="${m.id}">${m.name} (${m.cluster})</option>`)
      .join("");
    els.date.innerHTML = state.dates
      .slice()
      .reverse()
      .map(
        (d) =>
          `<option value="${d}">${d}${d === "2016-11-28" ? " (prototype day)" : ""}</option>`
      )
      .join("");
  }

  function computeTrip(mandi) {
    const home = state.mandis.find((m) => m.id === state.homeId) || state.mandis[0];
    const priceRow = state.pricesByMandi[mandi.id];
    const dist = distanceKm(home, mandi);
    const headline = priceRow ? Number(priceRow.price_rs_per_q) : null;
    const transportCost = dist * state.transportRate;
    const handlingPlusOther = state.handling + state.otherFee;
    const commCost = headline !== null ? headline * (state.commissionPct / 100) : 0;
    const totalCostQ = transportCost + handlingPlusOther + commCost;
    const netQ = headline !== null ? headline - totalCostQ : null;
    return {
      home,
      mandi,
      priceRow,
      dist,
      headline,
      transportCost,
      handlingPlusOther,
      commCost,
      totalCostQ,
      netQ,
    };
  }

  function renderMap() {
    const byId = Object.fromEntries(state.mandis.map((m) => [m.id, m]));
    const home = byId[state.homeId] || state.mandis[0];
    const selected = byId[state.selectedId] || home;

    // Draw 150 km connection lines
    els.mapLinks.innerHTML = state.links
      .map((lnk) => {
        const a = byId[lnk.from_id];
        const b = byId[lnk.to_id];
        if (!a || !b) return "";
        return `<line x1="${a.map_x}" y1="${a.map_y}" x2="${b.map_x}" y2="${b.map_y}" stroke="rgba(255,255,255,0.22)" stroke-width="1" />`;
      })
      .join("");

    // Optimal / selected route dashed amber line
    els.mapRoute.setAttribute("x1", home.map_x);
    els.mapRoute.setAttribute("y1", home.map_y);
    els.mapRoute.setAttribute("x2", selected.map_x);
    els.mapRoute.setAttribute("y2", selected.map_y);
    els.mapRoute.style.opacity = home.id === selected.id ? "0" : "1";

    // Draw nodes
    const labelIds = new Set([
      home.id,
      selected.id,
      "parbhani",
      "latur",
      "jalna",
      "amravati",
      "nagpur",
    ]);

    els.mapNodes.innerHTML = state.mandis
      .map((m) => {
        const pr = state.pricesByMandi[m.id];
        const age = pr ? pr.quote_age_days : 0;
        const isHome = m.id === home.id;
        const isSel = m.id === selected.id;
        const r = isHome || isSel ? 7.2 : 5;
        const fill = isSel && !isHome ? "#F0B429" : isHome ? "#7EE28F" : "#FFFFFF";
        const stroke = age > 0 ? "#F0B429" : isSel ? "#FFFFFF" : "rgba(27,94,50,0.65)";
        const strokeW = age > 0 ? 2.4 : isSel ? 2 : 1;
        const tx = m.map_x > 250 ? m.map_x - 10 : m.map_x + 10;
        const anchor = m.map_x > 250 ? "end" : "start";
        return `
          <g class="map-node" data-mandi-id="${m.id}" role="button" tabindex="0" aria-label="Select ${m.name}">
            ${
              isSel
                ? `<circle cx="${m.map_x}" cy="${m.map_y}" r="${r + 4.5}" fill="rgba(240,180,41,0.22)" />`
                : ""
            }
            <circle class="node-core" cx="${m.map_x}" cy="${m.map_y}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${strokeW}" />
            ${
              labelIds.has(m.id)
                ? `<text x="${tx}" y="${m.map_y + 4}" text-anchor="${anchor}" font-size="11" font-family="Plus Jakarta Sans, sans-serif" font-weight="${isSel || isHome ? 700 : 500}" fill="#FAF6EE">${m.name}</text>`
                : ""
            }
          </g>`;
      })
      .join("");

    els.mapNodes.querySelectorAll(".map-node").forEach((node) => {
      const pick = () => {
        state.selectedId = node.dataset.mandiId;
        renderAll();
      };
      node.addEventListener("click", pick);
      node.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          pick();
        }
      });
    });

    els.routePill.textContent =
      home.id === selected.id
        ? `${home.name} (home mandi)`
        : `${home.name} → ${selected.name}`;
  }

  function renderInspectorAndCosts() {
    const selected =
      state.mandis.find((m) => m.id === state.selectedId) || state.mandis[0];
    if (!selected) return;

    const trip = computeTrip(selected);
    const pr = trip.priceRow;

    els.costTitle.textContent = `Estimated Trip Costs → ${selected.name}`;
    els.costDist.textContent = `${trip.dist} km`;
    els.costTransport.textContent = `₹${trip.transportCost.toFixed(1)}`;
    els.costHandling.textContent = `₹${trip.handlingPlusOther.toFixed(1)}`;
    els.costComm.textContent = `₹${trip.commCost.toFixed(1)}`;
    els.costTotalQ.textContent = `₹${trip.totalCostQ.toFixed(1)} / q`;
    els.costTotalLoad.textContent = `₹${fmt(trip.totalCostQ * state.qty)}`;

    els.inspName.textContent = `${selected.name}${selected.id === state.homeId ? " (home)" : ""}`;
    els.inspSub.textContent = `${selected.cluster} · ${selected.name_mr} / ${selected.name_hi}`;

    if (pr) {
      const age = pr.quote_age_days;
      els.inspAge.textContent = age === 0 ? `today (${pr.obs_date})` : `${age} d old`;
      els.inspAge.className = age === 0 ? "badge badge-green" : "badge badge-amber";
      els.inspPrice.textContent = `₹${fmt(trip.headline)}`;
      els.inspDist.textContent = `${trip.dist} km`;
      els.inspDeduct.textContent = `−₹${fmt(trip.totalCostQ)}`;
      els.inspNet.textContent = `₹${fmt(trip.netQ)}`;
    } else {
      els.inspAge.textContent = "No quote";
      els.inspAge.className = "badge badge-terra";
      els.inspPrice.textContent = "—";
      els.inspDist.textContent = `${trip.dist} km`;
      els.inspDeduct.textContent = "—";
      els.inspNet.textContent = "—";
    }

    // Quick mandi selector chips
    els.chipList.innerHTML = state.mandis
      .map((m) => {
        const cls = [
          "mandi-chip",
          m.id === state.selectedId ? "active" : "",
          m.id === state.homeId ? "is-home" : "",
        ]
          .filter(Boolean)
          .join(" ");
        const suffix = m.id === state.homeId ? " ★" : "";
        return `<button type="button" class="${cls}" data-id="${m.id}">${m.name}${suffix}</button>`;
      })
      .join("");

    els.chipList.querySelectorAll(".mandi-chip").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.selectedId = btn.dataset.id;
        renderAll();
      });
    });
  }

  function renderAll() {
    saveState();
    renderMap();
    renderInspectorAndCosts();
  }

  function bindEvents() {
    els.home.addEventListener("change", () => {
      state.homeId = els.home.value;
      renderAll();
    });

    els.date.addEventListener("change", async () => {
      state.obsDate = els.date.value;
      els.badge.textContent = `Loading ${state.obsDate}…`;
      els.badge.className = "badge badge-amber";
      try {
        await fetchPricesForDate(state.obsDate);
        els.badge.textContent = `${state.obsDate} · Historical Demo`;
        els.badge.className = "badge badge-green";
      } catch {
        els.badge.textContent = "Failed to load date quotes";
        els.badge.className = "badge badge-terra";
      }
      renderAll();
    });

    els.qty.addEventListener("input", () => {
      state.qty = Number(els.qty.value);
      els.lblQty.textContent = `${state.qty} q`;
      renderAll();
    });

    els.transport.addEventListener("input", () => {
      state.transportRate = Number(els.transport.value);
      state.preset = "custom";
      els.lblTransport.textContent = `₹${state.transportRate.toFixed(2)}`;
      document.querySelectorAll(".preset-btn").forEach((b) => b.classList.remove("active"));
      renderAll();
    });

    els.handling.addEventListener("input", () => {
      state.handling = Math.max(0, Number(els.handling.value) || 0);
      state.preset = "custom";
      document.querySelectorAll(".preset-btn").forEach((b) => b.classList.remove("active"));
      renderAll();
    });

    els.comm.addEventListener("input", () => {
      state.commissionPct = Math.max(0, Number(els.comm.value) || 0);
      renderAll();
    });

    els.other.addEventListener("input", () => {
      state.otherFee = Math.max(0, Number(els.other.value) || 0);
      renderAll();
    });

    document.querySelectorAll(".preset-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.preset = btn.dataset.preset;
        state.transportRate = Number(btn.dataset.transport);
        state.handling = Number(btn.dataset.handling);
        syncInputsFromState();
        renderAll();
      });
    });

    els.resetBtn.addEventListener("click", async () => {
      Object.assign(state, {
        homeId: "parbhani",
        selectedId: "latur",
        obsDate: "2016-11-28",
        qty: 100,
        transportRate: 0.25,
        handling: 10,
        commissionPct: 1,
        otherFee: 0,
        preset: "pickup",
      });
      await fetchPricesForDate(state.obsDate);
      syncInputsFromState();
      renderAll();
    });
  }

  async function init() {
    loadSavedState();
    try {
      const mRes = await fetch("/api/mandis?max_link_km=150");
      if (!mRes.ok) throw new Error(`HTTP ${mRes.status}`);
      const mData = await mRes.json();
      state.mandis = mData.mandis || [];
      state.links = mData.nearby_links || [];

      await fetchPricesForDate(state.obsDate);
      if (!state.dates.includes(state.obsDate)) {
        state.obsDate = state.dates[state.dates.length - 1] || "2016-11-28";
        await fetchPricesForDate(state.obsDate);
      }

      renderSelectOptions();
      syncInputsFromState();
      bindEvents();
      renderAll();

      els.badge.textContent = `${state.obsDate} · Historical Demo (12 Mandis)`;
      els.badge.className = "badge badge-green";
    } catch (err) {
      els.badge.textContent = "API unreachable — run FastAPI";
      els.badge.className = "badge badge-terra";
      console.error("Calculator init failed:", err);
    }
  }

  document.addEventListener("DOMContentLoaded", init);
})();
