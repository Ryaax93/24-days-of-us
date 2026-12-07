# 24 Days of Us

Calendrier de l'Avent privé. Tout son contenu est chiffré (AES-256-GCM) : sans code personnel, ce dépôt ne contient rien de lisible.

- `site/` : le site publié (chargeur public, décors, fichiers chiffrés `d/*.bin`).
- `release.py` : chaque nuit, publie les clés (elles-mêmes chiffrées) des cases dont le jour est arrivé.
- `release.json` : cases mises en attente (`hold`), publiées dès qu'elles sont retirées de la liste.
- Les clés ne sont jamais dans le dépôt : elles viennent du secret `CALENDAR_KEYS`.
