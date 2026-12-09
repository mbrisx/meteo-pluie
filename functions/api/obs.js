// Cloudflare Pages Function : pluie mesurée par la station IMS la plus proche.
// GET /api/obs?lat=31.65&lon=35.25
// Le token IMS reste côté serveur : variable d'environnement chiffrée IMS_TOKEN (réglages du projet Pages).

const IMS = "https://api.ims.gov.il/v1/envista";
const MAX_KM = 25;

const json = (body, status = 200, maxAge = 600) =>
  new Response(JSON.stringify(body), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": `public, max-age=${maxAge}`,
      "access-control-allow-origin": "*",
    },
  });

const km = (a, b, c, d) => {
  const r = Math.PI / 180, x = (d - b) * r * Math.cos(((a + c) / 2) * r), y = (c - a) * r;
  return 6371 * Math.hypot(x, y);
};

// Jour civil en heure d'hiver israélienne (UTC+2), comme l'horodatage IMS.
const istDay = ms => new Date(ms + 2 * 3600000).toISOString().slice(0, 10);
const slash = d => d.replaceAll("-", "/");

async function cached(cache, key, ttl, make) {
  const req = new Request("https://cache.meteo-pluie/" + key);
  const hit = await cache.match(req);
  if (hit) return hit.json();
  const val = await make();
  await cache.put(req, new Response(JSON.stringify(val), { headers: { "cache-control": `public, max-age=${ttl}` } }));
  return val;
}

export async function onRequestGet({ request, env }) {
  const url = new URL(request.url);
  const lat = parseFloat(url.searchParams.get("lat")), lon = parseFloat(url.searchParams.get("lon"));
  if (!isFinite(lat) || !isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) return json({ error: "lat/lon" }, 400, 0);
  if (!env.IMS_TOKEN) return json({ error: "token IMS absent" }, 503, 0);

  const cache = caches.default;
  const auth = { headers: { Authorization: "ApiToken " + env.IMS_TOKEN } };
  const key = `obs/${lat.toFixed(2)}/${lon.toFixed(2)}`;

  try {
    const stations = await cached(cache, "stations", 86400, async () => {
      const r = await fetch(`${IMS}/stations`, auth);
      if (!r.ok) throw new Error("IMS stations " + r.status);
      const list = await r.json();
      return list
        .filter(s => s.active && s.location && s.location.latitude && !/_1m/.test(s.name))
        .map(s => ({ id: s.stationId, name: s.name, lat: s.location.latitude, lon: s.location.longitude, ch: ((s.monitors || []).find(m => m.name === "Rain" && m.active) || {}).channelId }))
        .filter(s => s.ch);
    });

    const near = stations.map(s => ({ ...s, km: km(lat, lon, s.lat, s.lon) })).sort((a, b) => a.km - b.km)[0];
    if (!near || near.km > MAX_KM) return json({ station: null }, 200, 3600);

    const body = await cached(cache, key, 600, async () => {
      const now = Date.now();
      const from = istDay(now - 7 * 86400000), to = istDay(now + 86400000);
      const r = await fetch(`${IMS}/stations/${near.id}/data/${near.ch}?from=${slash(from)}&to=${slash(to)}`, auth);
      if (r.status === 204) return { station: { id: near.id, name: near.name, km: +near.km.toFixed(1) }, days: {}, last: null };
      if (!r.ok) throw new Error("IMS data " + r.status);
      const j = await r.json();
      const days = {};
      let last = null;
      for (const rec of j.data || []) {
        const c = rec.channels && rec.channels[0];
        if (!c || !c.valid || c.value == null || c.value < 0) continue;
        const t = Date.parse(rec.datetime);
        const d = istDay(t - 600000);
        days[d] = Math.round(((days[d] || 0) + c.value) * 10) / 10;
        last = rec.datetime;
      }
      return { station: { id: near.id, name: near.name, km: +near.km.toFixed(1) }, days, last };
    });

    const today = istDay(Date.now()), yesterday = istDay(Date.now() - 86400000);
    const week = Object.entries(body.days).filter(([d]) => d > istDay(Date.now() - 7 * 86400000)).reduce((a, [, v]) => a + v, 0);
    return json({ ...body, today: body.days[today] ?? 0, yesterday: body.days[yesterday] ?? 0, week: Math.round(week * 10) / 10 });
  } catch (e) {
    return json({ error: String(e.message || e) }, 502, 60);
  }
}
