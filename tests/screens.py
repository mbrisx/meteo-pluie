"""Captures de l'interface avec des données factices (aucun appel réseau).

    python3 tests/screens.py            # toutes les vues
    CHROME=/usr/bin/google-chrome python3 tests/screens.py

Écrit les PNG dans tests/out/ et sort avec le code 1 si une vue a une erreur JS,
un débordement horizontal ou un verdict vide.
"""
import functools, http.server, json, math, os, random, socketserver, sys, threading
from datetime import date, timedelta
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "tests" / "out"
random.seed(1)

# --- Données factices -------------------------------------------------------
TODAY = date.today()
DAYS = [(TODAY + timedelta(i)).isoformat() for i in range(14)]
DET_P = {
    "ecmwf_ifs025": [0.7, 7, 8.4, 6.8, 4.9, 2.2, 0, 6, 1.2, 2.8, 0, 0, 1, 0],
    "ecmwf_aifs025_single": [1.1, 9.4, 8.6, 7.4, 11.2, 6, 4.6, 5.5, 11.2, 1.4, 0, 0, 2, 0],
    "gfs_seamless": [0, 17.1, 0.1, 2.7, 1.3, 6.3, 0.3, 0.3, 0.3, 0, 0, 3, 0, 0],
    "icon_seamless": [0.1, 0.3, 0.2, 0.9, 0.3, 0.3, 15.3] + [None] * 7,
    "meteofrance_seamless": [0.3, 1.6, 8.9, 1.5] + [None] * 10,
    "ukmo_seamless": [0.6, 3, 0.9, 0.6, 2.1, 0.3, 0] + [None] * 7,
    "gem_seamless": [0, 11.7, 8.9, 4.7, 13.5, 14.1, 20.7, 6.3, 9.3, 0, 0, 0, 0, 0],
    "jma_seamless": [0, 2.6, 1.5, 0, 2.6, 0, 0, 10, 0, 2.5, 0] + [None] * 3,
}


CC = [15, 85, 50, 10, 60, 95, 25, 40, 75, 5, 20, 55, 90, 30]


def det_json(n):
    daily = {"time": DAYS[:n]}
    for m, p in DET_P.items():
        p = p[:n]
        daily["precipitation_sum_" + m] = p
        daily["temperature_2m_max_" + m] = [None if v is None else 14 + random.random() * 3 for v in p]
        daily["temperature_2m_min_" + m] = [None if v is None else 8 + random.random() * 3 for v in p]
        daily["wind_gusts_10m_max_" + m] = [None if v is None else 30 + random.random() * 30 for v in p]
        daily["cloud_cover_mean_" + m] = [None if v is None else CC[i] for i, v in enumerate(p)]
    return {"elevation": 579, "daily": daily}


def ens_json(n_members, n_days):
    times = [f"{d}T{h:02d}:00" for d in DAYS[:n_days] for h in range(24)]
    hourly = {"time": times}
    for mi in range(n_members):
        key = "precipitation" if mi == 0 else f"precipitation_member{mi:02d}"
        vals = []
        for di in range(n_days):
            base = max(0.0, (DET_P["ecmwf_ifs025"] + [0] * 14)[di] * (0.4 + 1.2 * random.random()))
            vals += [round(base / 24, 3)] * 24
        hourly[key] = vals
    return {"hourly": hourly}


WT = [f"{d}T{h:02d}:00" for d in DAYS[:2] for h in range(24)]


def wv(base, amp, ph=14):
    return [round(base + amp * math.cos((int(t[11:13]) - ph) / 24 * 2 * math.pi), 1) for t in WT]


WEAR = {"utc_offset_seconds": 7200, "hourly": {
    "time": WT, "temperature_2m": wv(11, 4), "apparent_temperature": wv(8, 4),
    "precipitation_probability": [70 if 6 <= int(t[11:13]) <= 12 else 10 for t in WT],
    "precipitation": [0.4 if 6 <= int(t[11:13]) <= 10 else 0 for t in WT],
    "wind_gusts_10m": [50 if int(t[11:13]) >= 17 else 25 for t in WT],
    "cloud_cover": [10 if int(t[11:13]) < 12 else 60 for t in WT],
    "uv_index": [7 if 11 <= int(t[11:13]) <= 14 else 0 for t in WT],
    "is_day": [1 if 6 <= int(t[11:13]) < 17 else 0 for t in WT]},
    "current": {"temperature_2m": 12.4, "apparent_temperature": 9.8, "is_day": 1}}

OBS = {"station": {"id": 77, "name": "ROSH ZURIM", "km": 12.1}, "days": {}, "today": 3.6,
       "yesterday": 21.4, "week": 142.3, "last": "x"}


def handle(port, route):
    u = route.request.url
    q = dict(p.split("=", 1) for p in u.split("?", 1)[1].split("&")) if "?" in u else {}
    n = int(q.get("forecast_days", 10))
    if "ensemble-api" in u:
        body = ens_json(21, n)
    elif "api.open-meteo.com" in u and "hourly=" in u:
        body = WEAR
    elif "api.open-meteo.com" in u:
        body = det_json(n)
    elif "/api/obs" in u:
        body = OBS
    elif f"localhost:{port}" in u:
        return route.continue_()
    else:
        return route.abort()
    route.fulfill(status=200, content_type="application/json",
                  headers={"Access-Control-Allow-Origin": "*"}, body=json.dumps(body))


# --- Serveur local ----------------------------------------------------------
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


def serve():
    httpd = socketserver.TCPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=str(ROOT)))
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    return httpd


# --- Vues -------------------------------------------------------------------
VIEWS = [  # nom, requête, largeur, hauteur, thème
    ("mobile-fr", "?lang=fr", 390, 844, "light"),
    ("mobile-he-dark", "?lang=he", 390, 844, "dark"),
    ("mobile-fr-small", "?lang=fr", 360, 740, "light"),
    ("desktop-fr", "?lang=fr", 1280, 900, "light"),
    ("desktop-he", "?lang=he", 1280, 900, "light"),
]


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    httpd = serve()
    port = httpd.server_address[1]
    failed = False
    with sync_playwright() as p:
        kw = {"args": ["--no-sandbox"]}
        if os.environ.get("CHROME"):
            kw["executable_path"] = os.environ["CHROME"]
        b = p.chromium.launch(**kw)
        for name, q, w, h, scheme in VIEWS:
            ctx = b.new_context(viewport={"width": w, "height": h}, locale="fr-FR", timezone_id="Asia/Jerusalem",
                                color_scheme=scheme, device_scale_factor=2 if w < 500 else 1)
            pg = ctx.new_page()
            errs = []
            pg.on("pageerror", lambda e: errs.append(str(e)))
            pg.on("console", lambda m: errs.append(m.text)
                  if m.type == "error" and "Failed to load resource" not in m.text else None)
            pg.route("**/*", functools.partial(handle, port))
            pg.goto(f"http://localhost:{port}/index.html{q}")
            pg.wait_for_timeout(1800)
            pg.screenshot(path=str(OUT / f"{name}.png"), full_page=True)
            verdict = pg.inner_text("#verdict").strip()
            sw = pg.evaluate("document.documentElement.scrollWidth")
            rtl = pg.evaluate("document.documentElement.dir")
            problems = list(errs)
            if not verdict:
                problems.append("verdict vide")
            if sw > w:
                problems.append(f"débordement horizontal ({sw}px > {w}px)")
            if "lang=he" in q and rtl != "rtl":
                problems.append("hébreu sans dir=rtl")
            if name == "mobile-fr":
                pg.click("#placeBtn")
                pg.wait_for_timeout(400)
                pg.screenshot(path=str(OUT / "mobile-fr-sheet.png"))
                pg.click("[data-city=haifa]")
                pg.wait_for_timeout(1200)
                if pg.evaluate("document.querySelector('#sheet').open"):
                    problems.append("le sélecteur reste ouvert après le choix d'une ville")
            print(f"{'ÉCHEC' if problems else 'ok   '} {name:16} {verdict[:90]}")
            for pb in problems:
                print("      -", pb)
            failed |= bool(problems)
            ctx.close()
        b.close()
    httpd.shutdown()
    print(f"Captures : {OUT}")
    sys.exit(1 if failed else 0)


if __name__ == "__main__":
    main()
