// Test de functions/api/obs.js avec une fausse API IMS et un faux cache Cloudflare.
//   node tests/obs.test.mjs
import assert from "node:assert/strict";
import fs from "node:fs";

const src = fs.readFileSync(new URL("../functions/api/obs.js", import.meta.url), "utf8");
const { onRequestGet } = await import("data:text/javascript;base64," + Buffer.from(src).toString("base64"));

const store = new Map();
globalThis.caches = { default: {
  match: async r => store.get(r.url)?.clone() || null,
  put: async (r, res) => { store.set(r.url, res.clone()); },
} };

const now = Date.now();
let calls = 0;
globalThis.fetch = async (url, init) => {
  calls++;
  assert.ok(init.headers.Authorization.startsWith("ApiToken "), "en-tête Authorization manquant");
  if (url.endsWith("/stations")) return new Response(JSON.stringify([
    { stationId: 77, name: "ROSH ZURIM", active: true, location: { latitude: 31.6644, longitude: 35.1233 }, monitors: [{ name: "Rain", channelId: 1, active: true }] },
    { stationId: 286, name: "ROSH ZURIM_1m", active: true, location: { latitude: 31.6644, longitude: 35.1233 }, monitors: [{ name: "Rain_1_min", channelId: 1, active: true }] },
  ]));
  // 0,2 mm toutes les 6 heures pendant 8 jours
  const data = [];
  for (let t = now - 8 * 86400e3; t < now; t += 600e3)
    data.push({ datetime: new Date(t + 7200e3).toISOString().slice(0, 19) + "+02:00", channels: [{ value: Math.floor(t / 3600e3) % 6 === 0 ? 0.2 : 0, valid: true }] });
  return new Response(JSON.stringify({ data }));
};

const get = (q, env = { IMS_TOKEN: "t" }) => onRequestGet({ request: new Request("https://x/api/obs?" + q), env });

// Kfar Eldad : Rosh Tzurim est à environ 12 km
let r = await get("lat=31.6539&lon=35.2508");
assert.equal(r.status, 200);
let j = await r.json();
assert.equal(j.station.id, 77, "la station _1m doit être ignorée");
assert.ok(j.station.km > 5 && j.station.km < 20);
assert.ok(j.week > 0 && j.yesterday > 0);

// Tel Aviv : aucune station à moins de 25 km, la page masque alors la carte
r = await get("lat=32.08&lon=34.78");
assert.equal(r.status, 200);
assert.equal((await r.json()).station, null);

// Paramètres invalides, token absent
assert.equal((await get("lat=x")).status, 400);
assert.equal((await get("lat=31.65&lon=35.25", {})).status, 503);

// Deuxième appel servi par le cache
const before = calls;
r = await get("lat=31.6539&lon=35.2508");
assert.equal(r.status, 200);
assert.equal(calls, before, "le deuxième appel doit venir du cache");

console.log("obs.test.mjs : ok");
