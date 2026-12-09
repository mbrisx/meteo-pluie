// Test de scripts/calibrate.mjs avec de fausses API IMS et Open-Meteo.
//   node tests/calibrate.test.mjs
import assert from "node:assert/strict";
import fs from "node:fs";

globalThis.CAL_FAST = 1; // pas de pause entre les requêtes
const src = fs.readFileSync(new URL("../scripts/calibrate.mjs", import.meta.url), "utf8").split("// --- main (Node) ---")[0] + "\nexport { calibrate };";
const { calibrate } = await import("data:text/javascript;base64," + Buffer.from(src).toString("base64"));

const ids = [23, 77, 218];
const list = ids.map(id => ({ stationId: id, name: "S" + id, location: { latitude: 31.7, longitude: 35.2 }, monitors: [{ name: "Rain", channelId: 1, active: true }] }));
let seed = 1;
const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const ok = b => ({ status: 200, json: async () => b });

// Il pleut un jour sur cinq (14,4 mm mesurés). ICON prévoit 30 % de la pluie, les autres modèles environ 100 %.
const fakeFetch = async url => {
  if (url.endsWith("/stations")) return ok(list);
  if (url.includes("/data/")) {
    const m = url.match(/from=(\d+)\/(\d+)\/(\d+)&to=(\d+)\/(\d+)\/(\d+)/);
    const a = Date.UTC(+m[1], +m[2] - 1, +m[3]), b = Date.UTC(+m[4], +m[5] - 1, +m[6]);
    const data = [];
    for (let t = a - 2 * 3600e3 + 600e3; t <= b - 2 * 3600e3; t += 600e3) {
      const rainy = Math.floor(t / 86400e3) % 5 === 0;
      data.push({ datetime: new Date(t + 2 * 3600e3).toISOString().slice(0, 19) + "+02:00", channels: [{ value: rainy ? 0.1 : 0, valid: true }] });
    }
    return ok({ data });
  }
  if (url.includes("previous-runs")) {
    const s = url.match(/start_date=([\d-]+)/)[1], e = url.match(/end_date=([\d-]+)/)[1];
    const T = [];
    for (let t = Date.parse(s + "T00:00Z"); t <= Date.parse(e + "T23:00Z"); t += 3600e3) T.push(new Date(t).toISOString().slice(0, 16));
    const h = { time: T };
    for (const mo of url.match(/models=([^&]+)/)[1].split(","))
      for (const l of [1, 3])
        h[`precipitation_previous_day${l}_${mo}`] = T.map(t => {
          const day = Math.floor(Date.parse(t + "Z") / 86400e3);
          return (day % 5 === 0 ? 0.6 : 0) * (mo.includes("icon") ? 0.3 : 1) * (0.8 + 0.4 * rnd());
        });
    return ok({ hourly: h });
  }
  throw new Error("URL inattendue : " + url);
};

const r = await calibrate({ token: "x", fetch: fakeFetch, end: "2025-01-31" });

assert.equal(r.stations.length, 3);
assert.deepEqual(r.period, ["2024-10-01", "2025-01-31"]);
for (const [k, w] of Object.entries(r.weights)) assert.ok(w >= 0.5 && w <= 3, `poids hors bornes : ${k}=${w}`);
assert.equal(Math.max(...Object.values(r.weights)), 3, "le meilleur modèle doit recevoir 3");
for (const s of r.stations) {
  assert.ok(s.mm >= 100 && s.wet >= 15, `station ${s.id} : pas assez de pluie pour le test`);
  for (const f of Object.values(s.f)) assert.ok(f >= 0.4 && f <= 3, `facteur hors bornes : ${f}`);
  assert.ok(s.f.icon_seamless > 2.5, `ICON sous-estime : facteur attendu près de 3, obtenu ${s.f.icon_seamless}`);
  assert.ok(Math.abs(s.f.ecmwf_ifs025 - 1) < 0.25, `ECMWF juste : facteur attendu près de 1, obtenu ${s.f.ecmwf_ifs025}`);
}

console.log("calibrate.test.mjs : ok", JSON.stringify(r.weights));
