/* Mandi Waze — Runtime Config Loader (Day 02)
 * Fetches safe public settings from /api/config and falls back cleanly
 * if opened directly without the FastAPI server running.
 */

window.MANDI_WAZE_CONFIG = {
  app_name: "Mandi Waze",
  data_mode: "historical_demo",
  is_live_data: false,
  historical_window: "2008 to June 2017",
  default_date: "2016-11-28",
  default_home_mandi: "Parbhani",
  supabase_configured: false,
  supabase_url: null,
  supabase_anon_key: null,
  supported_languages: ["en", "mr", "hi"],
  api_online: false,
};

window.loadMandiWazeConfig = async function () {
  try {
    const res = await fetch("/api/config", { headers: { Accept: "application/json" } });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    window.MANDI_WAZE_CONFIG = { ...window.MANDI_WAZE_CONFIG, ...data, api_online: true };
  } catch (err) {
    console.warn("Running with fallback config (FastAPI not reachable):", err.message);
  }
  return window.MANDI_WAZE_CONFIG;
};
