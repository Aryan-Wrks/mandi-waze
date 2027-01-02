/* Mandi Waze — Profit Calculator, Pilot Map & Net-Return Ranking (Day 04–05) */

(function () {
  const STORAGE_KEY = "mw_calc_state_v1";

  const state = {
    mandis: [],
    links: [],
    dates: [],
    pricesByMandi: {},
    rankingPayload: null,
    homeId: "parbhani",
    selectedId: "latur",
    obsDate: "2016-11-28",
    qty: 100,
    transportRate: 0.25,
    handling: 10,
    commissionPct: 1,
    otherFee: 0,
    sortBy: "net",
    preset: "pickup",
  };

  let rankDebounceTimer = null;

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
    kpiWinnerName: document.getElementById("kpi-winner-name"),
    kpiWinnerBadge: document.getElementById("kpi-winner-badge"),
    kpiWinnerNet: document.getElementById("kpi-winner-net"),
    kpiLoadNet: document.getElementById("kpi-load-net"),
    kpiLoadSub: document.getElementById("kpi-load-sub"),
    kpiGainQ: document.getElementById("kpi-gain-q"),
    kpiGainLoad: document.getElementById("kpi-gain-load"),
    flipBanner: document.getElementById("flip-banner"),
    flipBannerText: document.getElementById("flip-banner-text"),
    rankTbody: document.getElementById("rank-tbody"),
    rankCards: document.getElementById("rank-cards"),
    waterfall: document.getElementById("waterfall-compare"),
  };

  const fmt = (n) => Math.round(n).toLocaleString("en-IN");
  const fmtSigned = (n) => {
    const r = Math.round(n);
    return `${r > 0 ? "+" : r < 0 ? "−" : ""}₹${Math.abs(r).toLocaleString("en-IN")}`;
  };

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
          sortBy: state.sortBy,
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
      Object.assign(state, JSON.parse(raw));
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
    document.querySelectorAll(".sort-btn").forEach((b) => {
      b.classList.toggle("active", b.dataset.sort === state.sortBy);
    });
  }

  async function fetchRanking() {
    const params = new URLSearchParams({
      home_mandi: state.homeId,
      date: state.obsDate,
      quantity_q: String(state.qty),
      transport_per_q_km: String(state.transportRate),
      handling_per_q: String(state.handling),
      commission_pct: String(state.commissionPct),
      other_per_q: String(state.otherFee),
      sort_by: state.sortBy,
      model: "ridge_plus",
    });
    const res = await fetch(`/api/rank?${params.toString()}`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const payload = await res.json();
    state.rankingPayload = payload;
    state.pricesByMandi = {};
    (payload.results || []).forEach((r) => {
      state.pricesByMandi[r.mandi_id] = r;
    });
    return payload;
  }

  function scheduleRankRefresh() {
    saveState();
    clearTimeout(rankDebounceTimer);
    rankDebounceTimer = setTimeout(async () => {
      try {
        await fetchRanking();
        renderAll();
      } catch (err) {
        els.badge.textContent = "Failed to refresh /api/rank";
        els.badge.className = "badge badge-terra";
        console.error(err);
      }
    }, 90);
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

  function getSelectedRow() {
    const list = state.rankingPayload?.results || [];
    return (
      list.find((r) => r.mandi_id === state.selectedId) ||
      state.rankingPayload?.best_by_net ||
      list[0] ||
      null
    );
  }

  function renderMap() {
    const byId = Object.fromEntries(state.mandis.map((m) => [m.id, m]));
    const home = byId[state.homeId] || state.mandis[0];
    const selected = byId[state.selectedId] || home;
    const bestId = state.rankingPayload?.best_by_net?.mandi_id;

    els.mapLinks.innerHTML = state.links
      .map((lnk) => {
        const a = byId[lnk.from_id];
        const b = byId[lnk.to_id];
        if (!a || !b) return "";
        return `<line x1="${a.map_x}" y1="${a.map_y}" x2="${b.map_x}" y2="${b.map_y}" stroke="rgba(255,255,255,0.22)" stroke-width="1" />`;
      })
      .join("");

    els.mapRoute.setAttribute("x1", home.map_x);
    els.mapRoute.setAttribute("y1", home.map_y);
    els.mapRoute.setAttribute("x2", selected.map_x);
    els.mapRoute.setAttribute("y2", selected.map_y);
    els.mapRoute.style.opacity = home.id === selected.id ? "0" : "1";

    const labelIds = new Set([
      home.id,
      selected.id,
      bestId,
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
        const isBest = m.id === bestId;
        const r = isHome || isSel || isBest ? 7.2 : 5;
        const fill =
          isBest || (isSel && !isHome) ? "#F0B429" : isHome ? "#7EE28F" : "#FFFFFF";
        const stroke = age > 0 ? "#F0B429" : isSel ? "#FFFFFF" : "rgba(27,94,50,0.65)";
        const strokeW = age > 0 ? 2.4 : isSel ? 2 : 1;
        const tx = m.map_x > 250 ? m.map_x - 10 : m.map_x + 10;
        const anchor = m.map_x > 250 ? "end" : "start";
        return `
          <g class="map-node" data-mandi-id="${m.id}" role="button" tabindex="0" aria-label="Select ${m.name}">
            ${
              isSel
                ? `<circle cx="${m.map_x}" cy="${m.map_y}" r="${r + 4.5}" fill="rgba(240,180,41,0.25)" />`
                : ""
            }
            <circle class="node-core" cx="${m.map_x}" cy="${m.map_y}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${strokeW}" />
            ${
              labelIds.has(m.id)
                ? `<text x="${tx}" y="${m.map_y + 4}" text-anchor="${anchor}" font-size="11" font-family="Plus Jakarta Sans, sans-serif" font-weight="${isSel || isHome || isBest ? 700 : 500}" fill="#FAF6EE">${m.name}${isBest ? " ★" : ""}</text>`
                : ""
            }
          </g>`;
      })
      .join("");

    els.mapNodes.querySelectorAll(".map-node").forEach((node) => {
      const pick = () => {
        state.selectedId = node.dataset.mandiId;
        saveState();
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
    const row = getSelectedRow();
    if (!row) return;

    els.costTitle.textContent = `Estimated Trip Costs → ${row.mandi_name}`;
    els.costDist.textContent = `${row.distance_km} km`;
    els.costTransport.textContent = `₹${row.transport_cost_rs_per_q.toFixed(1)}`;
    els.costHandling.textContent = `₹${(row.handling_cost_rs_per_q + row.other_cost_rs_per_q).toFixed(1)}`;
    els.costComm.textContent = `₹${row.commission_cost_rs_per_q.toFixed(1)}`;
    els.costTotalQ.textContent = `₹${row.total_cost_rs_per_q.toFixed(1)} / q`;
    els.costTotalLoad.textContent = `₹${fmt(row.total_load_cost_rs)}`;

    els.inspName.textContent = `${row.mandi_name}${row.is_home ? " (home)" : ""}`;
    els.inspSub.textContent = `${row.cluster} · ${row.name_mr} / ${row.name_hi}`;

    const age = row.quote_age_days;
    els.inspAge.textContent = age === 0 ? `today (${row.obs_date})` : `${age} d old`;
    els.inspAge.className = age === 0 ? "badge badge-green" : "badge badge-amber";
    els.inspPrice.textContent = `₹${fmt(row.headline_price_rs_per_q)}`;
    els.inspDist.textContent = `${row.distance_km} km`;
    els.inspDeduct.textContent = `−₹${fmt(row.total_cost_rs_per_q)}`;
    els.inspNet.textContent = `₹${fmt(row.net_return_rs_per_q)}`;

    const bestId = state.rankingPayload?.best_by_net?.mandi_id;
    els.chipList.innerHTML = state.mandis
      .map((m) => {
        const cls = [
          "mandi-chip",
          m.id === state.selectedId ? "active" : "",
          m.id === state.homeId ? "is-home" : "",
        ]
          .filter(Boolean)
          .join(" ");
        const mark = m.id === bestId ? " 🏆" : m.id === state.homeId ? " ★" : "";
        return `<button type="button" class="${cls}" data-id="${m.id}">${m.name}${mark}</button>`;
      })
      .join("");

    els.chipList.querySelectorAll(".mandi-chip").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.selectedId = btn.dataset.id;
        saveState();
        renderAll();
      });
    });
  }

  function renderKPIsAndFlip() {
    const p = state.rankingPayload;
    if (!p || !p.best_by_net) return;
    const best = p.best_by_net;
    const home = p.home_mandi;
    const hl = p.best_by_headline;

    els.kpiWinnerName.textContent = best.mandi_name;
    els.kpiWinnerBadge.textContent = best.is_home ? "Stay Home" : "#1 Best Net";
    els.kpiWinnerNet.textContent = `₹${fmt(best.net_return_rs_per_q)} / q net (headline ₹${fmt(best.headline_price_rs_per_q)})`;
    els.kpiLoadNet.textContent = `₹${fmt(best.total_load_net_rs)}`;
    els.kpiLoadSub.textContent = `${state.qty} q at ${best.mandi_name} after ₹${fmt(best.total_load_cost_rs)} costs`;

    els.kpiGainQ.textContent = `${fmtSigned(best.gain_vs_home_rs_per_q)} / q`;
    els.kpiGainQ.style.color =
      best.gain_vs_home_rs_per_q > 0 ? "var(--mw-sprout)" : "var(--mw-paddy)";
    els.kpiGainLoad.textContent = best.is_home
      ? `Selling at home (${home.mandi_name}) beats all travel trips`
      : `${fmtSigned(best.gain_vs_home_load_rs)} vs ${home.mandi_name} on ${state.qty} q`;

    if (p.ranking_flipped) {
      els.flipBanner.classList.remove("hidden");
      els.flipBannerText.textContent = ` ${hl.mandi_name} has the highest headline price (₹${fmt(hl.headline_price_rs_per_q)}/q), but ${best.mandi_name} wins on net return (₹${fmt(best.net_return_rs_per_q)} vs ₹${fmt(hl.net_return_rs_per_q)}/q) after transport & fees!`;
    } else {
      els.flipBanner.classList.add("hidden");
    }
  }

  function renderRankingList() {
    const p = state.rankingPayload;
    const rows = p?.results || [];
    if (!rows.length) {
      els.rankTbody.innerHTML = `<tr><td colspan="8" class="muted" style="text-align:center;padding:20px;">No historical quotes found for ${state.obsDate}.</td></tr>`;
      els.rankCards.innerHTML = `<p class="muted">No historical quotes found for ${state.obsDate}.</p>`;
      return;
    }

    const bestId = p.best_by_net.mandi_id;

    // Desktop table
    els.rankTbody.innerHTML = rows
      .map((r, idx) => {
        const isBest = r.mandi_id === bestId;
        const isSel = r.mandi_id === state.selectedId;
        const ageBadge =
          r.quote_age_days === 0
            ? `<span class="badge badge-green">today</span>`
            : `<span class="badge badge-amber">${r.quote_age_days} d old</span>`;
        const deltaHtml =
          r.rank_delta > 0
            ? `<span class="delta-up">▲ +${r.rank_delta}</span>`
            : r.rank_delta < 0
            ? `<span class="delta-down">▼ ${r.rank_delta}</span>`
            : "";
        return `
          <tr data-mandi-id="${r.mandi_id}" class="${isBest ? "is-best" : ""} ${isSel ? "is-selected" : ""}">
            <td class="mono"><strong>${idx + 1}</strong> ${deltaHtml}</td>
            <td>
              <div style="display:flex; flex-wrap:wrap; align-items:center; gap:6px;">
                <strong>${r.mandi_name}${r.is_home ? " (home)" : ""}</strong>
                ${isBest ? `<span class="badge badge-solid-green">BEST</span>` : ""}
                ${ageBadge}
              </div>
              <div class="muted" style="font-size:0.74rem;">${r.cluster}${r.is_prototype_core ? "" : " · pilot peer"}</div>
            </td>
            <td class="num">₹${fmt(r.headline_price_rs_per_q)}</td>
            <td class="num muted">${r.distance_km} km</td>
            <td class="num" style="color:var(--mw-terracotta);">−₹${fmt(r.total_cost_rs_per_q)}</td>
            <td class="num"><strong style="color:${isBest ? "var(--mw-paddy)" : "var(--mw-ink)"};">₹${fmt(r.net_return_rs_per_q)}</strong></td>
            <td class="num">₹${fmt(r.total_load_net_rs)}</td>
            <td class="num" style="color:${r.gain_vs_home_rs_per_q > 0 ? "var(--mw-sprout)" : r.gain_vs_home_rs_per_q < 0 ? "var(--mw-terracotta)" : "var(--mw-muted)"}; font-weight:700;">
              ${r.is_home ? "Baseline" : fmtSigned(r.gain_vs_home_rs_per_q)}
            </td>
          </tr>`;
      })
      .join("");

    // Mobile cards
    els.rankCards.innerHTML = rows
      .map((r, idx) => {
        const isBest = r.mandi_id === bestId;
        const isSel = r.mandi_id === state.selectedId;
        return `
          <article class="rank-mobile-card ${isBest ? "is-best" : ""} ${isSel ? "is-selected" : ""}" data-mandi-id="${r.mandi_id}">
            <div class="rmc-top">
              <div>
                <strong>#${idx + 1} ${r.mandi_name}${r.is_home ? " (home)" : ""}</strong>
                ${isBest ? `<span class="badge badge-solid-green" style="margin-left:4px;">BEST</span>` : ""}
              </div>
              <strong class="mono" style="font-size:1rem; color:var(--mw-paddy);">₹${fmt(r.net_return_rs_per_q)}/q</strong>
            </div>
            <div class="rmc-stats">
              <div><span>Headline</span><strong class="mono">₹${fmt(r.headline_price_rs_per_q)}</strong></div>
              <div><span>Dist. / Cost</span><strong class="mono">${r.distance_km}km · −₹${fmt(r.total_cost_rs_per_q)}</strong></div>
              <div><span>Vs Home</span><strong class="mono">${r.is_home ? "Base" : fmtSigned(r.gain_vs_home_rs_per_q)}</strong></div>
            </div>
          </article>`;
      })
      .join("");

    document.querySelectorAll("[data-mandi-id]").forEach((el) => {
      if (el.classList.contains("map-node")) return;
      el.addEventListener("click", () => {
        state.selectedId = el.dataset.mandiId;
        saveState();
        renderAll();
      });
    });
  }

  function renderWaterfallCard(row, roleLabel, isWinner) {
    const gross = Math.max(1, row.headline_price_rs_per_q);
    const netPct = Math.max(0, (row.net_return_rs_per_q / gross) * 100);
    const transPct = Math.max(0, (row.transport_cost_rs_per_q / gross) * 100);
    const feesPct = Math.max(0, 100 - netPct - transPct);
    const otherFees = row.handling_cost_rs_per_q + row.other_cost_rs_per_q + row.commission_cost_rs_per_q;

    return `
      <div class="wf-card ${isWinner ? "is-winner" : ""}">
        <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
          <div>
            <div style="font-size:0.7rem; font-weight:700; text-transform:uppercase; color:var(--mw-muted);">${roleLabel}</div>
            <strong style="font-size:1.1rem; color:var(--mw-paddy);">${row.mandi_name} (${row.distance_km} km)</strong>
          </div>
          ${isWinner ? `<span class="badge badge-solid-green">Higher Net</span>` : `<span class="badge badge-amber">Compare</span>`}
        </div>
        <div class="wf-bar-track" aria-label="Gross to net share for ${row.mandi_name}">
          <div class="wf-seg-net" style="width:${netPct.toFixed(1)}%;"></div>
          <div class="wf-seg-trans" style="width:${transPct.toFixed(1)}%;"></div>
          <div class="wf-seg-fees" style="width:${feesPct.toFixed(1)}%;"></div>
        </div>
        <div class="wf-row"><span>Headline price</span><span class="mono">₹${fmt(row.headline_price_rs_per_q)}</span></div>
        <div class="wf-row" style="color:var(--mw-amber-deep);"><span>Transport (${row.distance_km} km)</span><span class="mono">−₹${fmt(row.transport_cost_rs_per_q)}</span></div>
        <div class="wf-row" style="color:var(--mw-terracotta);"><span>Handling + comm. + other</span><span class="mono">−₹${fmt(otherFees)}</span></div>
        <div class="wf-row net"><span>Estimated Net / q</span><span class="mono" style="color:var(--mw-paddy);">₹${fmt(row.net_return_rs_per_q)}</span></div>
      </div>`;
  }

  function renderWaterfall() {
    const p = state.rankingPayload;
    if (!p || !p.results.length) return;
    const sel = getSelectedRow();
    // Compare selected mandi against home mandi (or best-by-headline if different!)
    const peer = p.ranking_flipped && sel.mandi_id !== p.best_by_headline.mandi_id
      ? p.best_by_headline
      : sel.mandi_id === p.home_mandi.mandi_id
      ? p.best_by_net
      : p.home_mandi;

    const selWins = sel.net_return_rs_per_q >= peer.net_return_rs_per_q;
    const selLabel = sel.is_home ? "Home Mandi" : "Selected Mandi";
    const peerLabel = peer.is_home
      ? "Home Mandi"
      : p.ranking_flipped && peer.mandi_id === p.best_by_headline.mandi_id
      ? "Highest Headline Price"
      : "Top Net-Return Mandi";

    els.waterfall.innerHTML =
      renderWaterfallCard(sel, selLabel, selWins) +
      renderWaterfallCard(peer, peerLabel, !selWins);
  }

  function renderAll() {
    renderMap();
    renderInspectorAndCosts();
    renderKPIsAndFlip();
    renderRankingList();
    renderWaterfall();
  }

  function bindEvents() {
    els.home.addEventListener("change", () => {
      state.homeId = els.home.value;
      scheduleRankRefresh();
    });

    els.date.addEventListener("change", () => {
      state.obsDate = els.date.value;
      els.badge.textContent = `Loading ${state.obsDate}…`;
      els.badge.className = "badge badge-amber";
      scheduleRankRefresh();
      setTimeout(() => {
        els.badge.textContent = `${state.obsDate} · Historical Demo (12 Mandis)`;
        els.badge.className = "badge badge-green";
      }, 220);
    });

    els.qty.addEventListener("input", () => {
      state.qty = Number(els.qty.value);
      els.lblQty.textContent = `${state.qty} q`;
      scheduleRankRefresh();
    });

    els.transport.addEventListener("input", () => {
      state.transportRate = Number(els.transport.value);
      state.preset = "custom";
      els.lblTransport.textContent = `₹${state.transportRate.toFixed(2)}`;
      document.querySelectorAll(".preset-btn").forEach((b) => b.classList.remove("active"));
      scheduleRankRefresh();
    });

    els.handling.addEventListener("input", () => {
      state.handling = Math.max(0, Number(els.handling.value) || 0);
      state.preset = "custom";
      document.querySelectorAll(".preset-btn").forEach((b) => b.classList.remove("active"));
      scheduleRankRefresh();
    });

    els.comm.addEventListener("input", () => {
      state.commissionPct = Math.max(0, Number(els.comm.value) || 0);
      scheduleRankRefresh();
    });

    els.other.addEventListener("input", () => {
      state.otherFee = Math.max(0, Number(els.other.value) || 0);
      scheduleRankRefresh();
    });

    document.querySelectorAll(".preset-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.preset = btn.dataset.preset;
        state.transportRate = Number(btn.dataset.transport);
        state.handling = Number(btn.dataset.handling);
        syncInputsFromState();
        scheduleRankRefresh();
      });
    });

    document.querySelectorAll(".sort-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.sortBy = btn.dataset.sort;
        document.querySelectorAll(".sort-btn").forEach((b) => {
          b.classList.toggle("active", b.dataset.sort === state.sortBy);
        });
        scheduleRankRefresh();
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
        sortBy: "net",
        preset: "pickup",
      });
      syncInputsFromState();
      saveState();
      await fetchRanking();
      renderAll();
    });
  }

  async function init() {
    loadSavedState();
    try {
      const [mRes, pRes] = await Promise.all([
        fetch("/api/mandis?max_link_km=150"),
        fetch("/api/prices"),
      ]);
      if (!mRes.ok || !pRes.ok) throw new Error("API unavailable");
      const mData = await mRes.json();
      const pData = await pRes.json();
      state.mandis = mData.mandis || [];
      state.links = mData.nearby_links || [];
      state.dates = pData.available_dates || ["2016-11-28"];
      if (!state.dates.includes(state.obsDate)) {
        state.obsDate = state.dates[state.dates.length - 1];
      }

      renderSelectOptions();
      syncInputsFromState();
      bindEvents();
      await fetchRanking();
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
