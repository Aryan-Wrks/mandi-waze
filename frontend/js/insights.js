/* Mandi Waze — Live Data Loader for Why Unique & Proof page (Day 03) */

(async function () {
  const modelsWrap = document.getElementById("mw-models-chart");
  const backtestWrap = document.getElementById("mw-backtest-grid");
  const mandisWrap = document.getElementById("mw-mandis-preview");
  const statusPill = document.getElementById("mw-data-status");

  try {
    const [modelsRes, btRes, mandisRes] = await Promise.all([
      fetch("/api/models"),
      fetch("/api/backtest"),
      fetch("/api/mandis"),
    ]);

    if (!modelsRes.ok || !btRes.ok || !mandisRes.ok) {
      throw new Error("Could not load historical benchmark APIs");
    }

    const modelsData = await modelsRes.json();
    const bt = await btRes.json();
    const mandisData = await mandisRes.json();

    if (statusPill) {
      statusPill.textContent = `Loaded ${mandisData.count} mandis · ${bt.data_window} (Historical Demo)`;
      statusPill.className = "badge badge-green";
    }

    if (backtestWrap) {
      backtestWrap.innerHTML = `
        <div class="card" style="text-align:center;">
          <div class="mono" style="font-size:1.6rem; font-weight:800; color:var(--mw-paddy);">+₹${bt.avg_gain_vs_nearest_rs_per_q}/q</div>
          <div class="muted" style="font-size:0.78rem;">Backtest gain (95% CI ₹${bt.avg_gain_ci_95[0]}–${bt.avg_gain_ci_95[1]})</div>
        </div>
        <div class="card" style="text-align:center;">
          <div class="mono" style="font-size:1.6rem; font-weight:800; color:var(--mw-sprout);">${bt.interval_coverage_pct}%</div>
          <div class="muted" style="font-size:0.78rem;">Inside ${bt.interval_target_pct}% range (n=${bt.interval_scored_rows.toLocaleString("en-IN")})</div>
        </div>
        <div class="card" style="text-align:center;">
          <div class="mono" style="font-size:1.6rem; font-weight:800; color:var(--mw-amber-deep);">${bt.same_day_quote_pct}%</div>
          <div class="muted" style="font-size:0.78rem;">Mandi-days with same-day quote</div>
        </div>
        <div class="card" style="text-align:center;">
          <div class="mono" style="font-size:1.6rem; font-weight:800; color:var(--mw-ink);">≈${(bt.observations_approx / 1000).toFixed(1)}k</div>
          <div class="muted" style="font-size:0.78rem;">Obs. across ${bt.mandis_count} mandis</div>
        </div>
      `;
    }

    if (modelsWrap) {
      const maxCut = Math.max(...modelsData.models.map((m) => m.error_cut_pct), 1);
      modelsWrap.innerHTML = modelsData.models
        .map((m) => {
          const pct = Math.max(m.error_cut_pct === 0 ? 2 : 6, (m.error_cut_pct / maxCut) * 100);
          const color =
            m.id === "xgboost"
              ? "var(--mw-paddy)"
              : m.id === "naive" || m.id === "ridge_orig"
              ? "#A5ACA6"
              : "var(--mw-sprout)";
          return `
            <div style="display:flex; align-items:center; gap:12px; font-size:0.84rem;">
              <span style="width:130px; font-weight:${m.id === "xgboost" ? "800" : "600"}; flex-shrink:0;">${m.name}</span>
              <div style="flex:1; height:18px; background:var(--mw-sand); border-radius:999px; overflow:hidden;">
                <div style="width:${pct}%; height:100%; background:${color}; border-radius:999px; transition:width 0.4s ease;"></div>
              </div>
              <span class="mono" style="width:128px; text-align:right; flex-shrink:0;">
                <strong>${m.error_cut_pct.toFixed(1)}%</strong> (${m.mae_pct.toFixed(3)}%)
              </span>
            </div>
          `;
        })
        .join("");
    }

    if (mandisWrap) {
      mandisWrap.innerHTML = mandisData.mandis
        .map((m) => {
          const badge = m.is_prototype_core
            ? `<span class="badge badge-green">Prototype Core</span>`
            : `<span class="badge badge-amber">Pilot Cluster Peer</span>`;
          return `
            <div class="card" style="padding:14px; display:flex; flex-direction:column; gap:6px;">
              <div style="display:flex; justify-content:space-between; align-items:center; gap:6px;">
                <strong style="font-size:0.95rem;">${m.name}</strong>
                ${badge}
              </div>
              <div class="muted" style="font-size:0.78rem;">${m.name_mr} · ${m.name_hi}</div>
              <div class="muted" style="font-size:0.76rem;">${m.cluster} · ${m.district}</div>
            </div>
          `;
        })
        .join("");
    }
  } catch (err) {
    if (statusPill) {
      statusPill.textContent = "Failed to load API data — start FastAPI server";
      statusPill.className = "badge badge-terra";
    }
    if (modelsWrap) {
      modelsWrap.innerHTML = `<p class="muted" style="font-size:0.86rem;">Error loading <code>/api/models</code>: ${err.message}</p>`;
    }
  }
})();
