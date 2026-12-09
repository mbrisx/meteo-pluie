// Calage des modèles météo sur la pluie mesurée par le Service météorologique israélien (IMS).
// Compare les prévisions passées de chaque modèle (Open-Meteo, API « Previous Runs », J-1 et J-3)
// aux mesures journalières des stations IMS, puis écrit calib.json :
//   - weights : poids de chaque modèle dans la prévision combinée (selon son score sur les jours de pluie)
//   - stations[].f : facteur de correction par modèle et par station (pluie mesurée / pluie prévue)
//
// Node 18+ :  IMS_TOKEN=xxxx node scripts/calibrate.mjs > calib.json
// Le même code tourne aussi dans un navigateur (sans la partie « main » en bas).

const STATIONS = [
  // Collines de Judée et désert
  23, 77, 218, 210, 504, 29, 65,
  // Samarie et vallée du Jourdain
  21, 24, 30,
  // Côte et centre
  178, 54, 107, 124, 208, 75,
  // Nord
  43, 106, 73, 62, 502, 241, 10, 2, 16, 500,
  // Néguev et Arava
  411, 350, 79, 98, 379, 64,
];
const MODELS = ["ecmwf_ifs025", "ecmwf_aifs025_single", "icon_seamless", "ukmo_seamless", "gfs_seamless", "meteofrance_seamless", "gem_seamless", "jma_seamless"];
const LEADS = [1, 3];
const START = "2024-10-01";
const RAINY_MONTHS = [10, 11, 12, 1, 2, 3, 4, 5];

const pad = x => String(x).padStart(2, "0");
const ymd = d => d.toISOString().slice(0, 10);

function rainyPeriods(start, end) {
  // Découpe [start, end] en saisons pluvieuses (octobre à mai), une requête Open-Meteo par saison.
  const out = [];
  let y = +start.slice(0, 4);
  while (`${y}-10-01` <= end) {
    const a = `${y}-10-01` < start ? start : `${y}-10-01`;
    const b = `${y + 1}-05-31` > end ? end : `${y + 1}-05-31`;
    if (a <= b) out.push([a, b]);
    y++;
  }
  return out;
}

function months(start, end) {
  const out = [];
  let d = new Date(start + "T00:00:00Z");
  while (ymd(d) <= end) {
    if (RAINY_MONTHS.includes(d.getUTCMonth() + 1)) out.push([d.getUTCFullYear(), d.getUTCMonth() + 1]);
    d = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1));
  }
  return out;
}

const sleep = ms => new Promise(res => setTimeout(res, ms));

async function getJSON(f, url, init, tries = 6) {
  for (let i = 0; i < tries; i++) {
    try {
      const r = await f(url, init);
      if (r.status === 204) return null;
      // Open-Meteo limite à 600 appels par minute (une grosse requête compte pour plusieurs appels) : on attend la minute suivante.
      if (r.status === 429) { await sleep(62000); continue; }
      if (r.status >= 500) throw new Error("HTTP " + r.status);
      return await r.json();
    } catch (e) {
      if (i === tries - 1) throw e;
      await sleep(3000 * (i + 1));
    }
  }
  throw new Error("trop de refus (429) : " + url.slice(0, 60));
}

async function pool(items, n, fn) {
  let i = 0;
  await Promise.all(Array.from({ length: n }, async () => { while (i < items.length) { const k = i++; await fn(items[k], k); } }));
}

// Mesures IMS : cumul journalier (heure d'hiver israélienne, UTC+2), jours avec au moins 90 % des relevés valides.
async function fetchObs(f, base, token, station, rainCh, start, end) {
  const acc = {};
  for (const [y, m] of months(start, end)) {
    const ny = m === 12 ? y + 1 : y, nm = m === 12 ? 1 : m + 1;
    const to = `${ny}-${pad(nm)}-01` > end ? end.replaceAll("-", "/") : `${ny}/${pad(nm)}/01`;
    const j = await getJSON(f, `${base}/v1/envista/stations/${station}/data/${rainCh}?from=${y}/${pad(m)}/01&to=${to}`, { headers: { Authorization: "ApiToken " + token } });
    for (const rec of (j && j.data) || []) {
      const c = rec.channels && rec.channels[0];
      // L'horodatage IMS marque la fin des 10 minutes : on recule de 10 minutes avant de choisir le jour.
      const t = Date.parse(rec.datetime) - 600000;
      const d = new Date(t + 2 * 3600000).toISOString().slice(0, 10);
      const o = acc[d] || (acc[d] = { s: 0, n: 0 });
      if (c && c.valid && c.value != null && c.value >= 0) { o.s += c.value; o.n++; }
    }
  }
  const out = {};
  for (const d in acc) if (acc[d].n >= 130) out[d] = acc[d].s;
  return out;
}

// Prévisions passées Open-Meteo : cumul journalier par modèle et par échéance (UTC+2).
async function fetchFc(f, lat, lon, periods) {
  const fc = {};
  for (const [s, e] of periods) {
    const vars = LEADS.map(l => "precipitation_previous_day" + l).join(",");
    const u = `https://previous-runs-api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&hourly=${vars}&models=${MODELS.join(",")}&timezone=Etc%2FGMT-2&start_date=${s}&end_date=${e}`;
    const j = await getJSON(f, u);
    if (!j || j.error || !j.hourly) continue;
    const h = j.hourly, T = h.time;
    for (const m of MODELS) for (const l of LEADS) {
      const arr = h[`precipitation_previous_day${l}_${m}`];
      if (!arr) continue;
      const tgt = ((fc[m] ||= {})[l] ||= {});
      const day = {};
      T.forEach((t, i) => { const d = t.slice(0, 10); const o = day[d] || (day[d] = { s: 0, n: 0 }); if (arr[i] != null) { o.s += Math.max(0, arr[i]); o.n++; } });
      for (const d in day) if (day[d].n === 24) tgt[d] = day[d].s;
    }
    await sleep(globalThis.CAL_FAST ? 0 : 4000);
  }
  return fc;
}

function ets(rows, k, thr = 5) {
  let h = 0, mi = 0, fa = 0;
  for (const r of rows) { const f = r.v[k], o = r.o; if (f >= thr && o >= thr) h++; else if (o >= thr) mi++; else if (f >= thr) fa++; }
  const n = rows.length, hr = (h + mi) * (h + fa) / n, den = h + mi + fa - hr;
  return den > 0 ? (h - hr) / den : 0;
}

async function calibrate({ token, fetch: f = globalThis.fetch.bind(globalThis), base = "https://api.ims.gov.il", end, log = () => {} }) {
  end = end || ymd(new Date(Date.now() - 86400000));
  const list = await getJSON(f, `${base}/v1/envista/stations`, { headers: { Authorization: "ApiToken " + token } });
  const byId = Object.fromEntries(list.map(s => [s.stationId, s]));
  const periods = rainyPeriods(START, end);
  const data = [];
  await pool(STATIONS, 1, async id => {
    const s = byId[id];
    const mon = s && (s.monitors || []).find(m => m.name === "Rain");
    if (!s || !mon || !s.location) { log(`station ${id} absente`); return; }
    const lat = s.location.latitude, lon = s.location.longitude;
    try {
      const [obs, fc] = await Promise.all([fetchObs(f, base, token, id, mon.channelId, START, end), fetchFc(f, lat, lon, periods)]);
      data.push({ id, name: s.name, lat, lon, obs, fc });
      log(`${s.name} : ${Object.keys(obs).length} jours mesurés`);
    } catch (e) { log(`${s.name} : erreur ${e.message}`); }
  });

  // Poids : score ETS (jours de 5 mm ou plus) sur les jours où tous les modèles existent, J-1 et J-3 confondus.
  const skill = {};
  for (const lead of [1, 3]) {
    const rows = [];
    for (const st of data) for (const d in st.obs) {
      const v = MODELS.map(m => st.fc[m]?.[lead]?.[d]);
      if (v.some(x => x == null)) continue;
      rows.push({ o: st.obs[d], v });
    }
    MODELS.forEach((m, k) => { skill[m] = (skill[m] || 0) + ets(rows, k) / 2; });
  }
  const best = Math.max(...Object.values(skill));
  const weights = Object.fromEntries(MODELS.map(m => [m, best > 0 ? Math.min(3, Math.max(0.5, Math.round(6 * (Math.max(skill[m], 0) / best) ** 2) / 2)) : 1]));

  // Facteurs par station : pluie mesurée / pluie prévue (J-1 et J-3), seulement là où il a assez plu pour juger.
  const stations = [];
  for (const st of data.sort((a, b) => a.id - b.id)) {
    const days = Object.keys(st.obs), obsTot = days.reduce((a, d) => a + st.obs[d], 0);
    const wet = days.filter(d => st.obs[d] >= 1).length;
    const f = {};
    if (obsTot >= 100 && wet >= 15) {
      for (const m of MODELS) {
        let o = 0, p = 0;
        for (const lead of [1, 3]) for (const d of days) { const v = st.fc[m]?.[lead]?.[d]; if (v == null) continue; o += st.obs[d]; p += v; }
        if (p > 0) f[m] = +Math.min(3, Math.max(0.4, o / p)).toFixed(2);
      }
    }
    stations.push({ id: st.id, name: st.name, lat: +st.lat.toFixed(4), lon: +st.lon.toFixed(4), days: days.length, mm: Math.round(obsTot), wet, f });
  }
  return { updated: ymd(new Date()), period: [START, end], weights, skill: Object.fromEntries(MODELS.map(m => [m, +skill[m].toFixed(3)])), stations };
}

// --- main (Node) ---
if (typeof process !== "undefined" && process.argv && /calibrate\.mjs$/.test(process.argv[1] || "")) {
  const token = process.env.IMS_TOKEN;
  if (!token) { console.error("IMS_TOKEN manquant"); process.exit(1); }
  const res = await calibrate({ token, log: m => console.error(m) });
  if (res.stations.length < 10) { console.error("Trop peu de stations, calib.json non modifié"); process.exit(1); }
  process.stdout.write(JSON.stringify(res, null, 1) + "\n");
}
