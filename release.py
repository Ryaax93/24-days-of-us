"""Publication du jour (exécuté par GitHub Actions, chaque nuit et à chaque mise à jour).
Copie le site, puis écrit les clés des cases déjà ouvertes, enveloppées avec le code de chacun :
- k/g.json : son code ; seulement les cases dont le jour est arrivé à Paris (moins celles mises en attente dans release.json) ;
- k/a.json : le code de l'aperçu ; toutes les cases.
Les clés ne sont jamais dans le dépôt : elles viennent du secret CALENDAR_KEYS. Usage : python3 release.py site _site [minutes d'avance]"""
import json, os, shutil, sys, datetime, zoneinfo, pathlib
src, out = pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2]); ahead = int(sys.argv[3]) if len(sys.argv) > 3 else 1020   # 17 h (dès 7 h à Paris) : GitHub lance les tâches planifiées en retard, ou pas du tout
raw = os.environ.get('CALENDAR_KEYS', '').strip()
if not raw: sys.exit('Secret CALENDAR_KEYS absent : Settings → Secrets and variables → Actions → New repository secret.')
K = json.loads(raw)
hold = set(json.loads((src.parent / 'release.json').read_text()).get('hold', [])) if (src.parent / 'release.json').exists() else set()
now = datetime.datetime.now(zoneinfo.ZoneInfo('Europe/Paris')) + datetime.timedelta(minutes=ahead)   # la clé du lendemain arrive dans la journée ; la page attend minuit (heure du serveur)
if now.year > 2026: day = 24
elif now.year < 2026 or now.month < 12: day = 0
else: day = min(24, now.day)
open_ = [n for n in range(day + 1) if n == 0 or n not in hold]
if out.exists(): shutil.rmtree(out)
shutil.copytree(src, out); (out / 'k').mkdir()
(out / 'k' / 'g.json').write_text(json.dumps(dict(K['g'], items={str(n): K['g']['items'][str(n)] for n in open_})))
(out / 'k' / 'a.json').write_text(json.dumps(K['a']))
(out / '.nojekyll').write_text('')
print(f'Paris {now:%Y-%m-%d %H:%M} (+{ahead} min) : cases ouvertes {open_[1:] or "aucune"} ; en attente {sorted(hold) or "aucune"}')
