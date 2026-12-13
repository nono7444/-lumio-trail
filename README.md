# Lumio Trail

Appli iPhone (React + Capacitor) de préparation trail pour Norman et son frère, basée sur les plans du livre *Trail ! Tome 2* (É. Lacroix) et corrigée par les études récentes.

## Ce qu'il y a dedans
- **Profil** : poids, taille, expérience, blessures passées, kettlebell, jours dispo → niveau proposé (Initié / Expert / Performer).
- **Objectif** : nom, date, distance, D+ → plan Court (12 sem.), Long (27 sem.) ou Ultra (27 sem.) du livre, daté et placé sur tes jours. Course proche : on démarre plus loin dans le plan ; course lointaine : semaines de préparation générale avant.
- **Planning** façon Run Motion : semaines, blocs, séances détaillées (échauffement / corps / retour au calme), **déplacement** (appui long + glisser, ou bouton « Déplacer ») avec alertes du livre (pas 2 séances dures d'affilée, charge qui monte trop).
- **Douleur / blessure** : ≤ 3/10 → séances allégées 2 semaines ; > 3/10 → vélo / natation + renfo doux ; guérison → reprise marche-course.
- **Exercices** : 6 fiches renfo du livre + version kettlebell, force kettlebell, mobilité, séances spéciales (Myo Cross Max, Jerk…), avec vidéos 3D.
- **Séances de course guidées à la voix** : gammes (≤ 5 min) en début de séance, fractionné annoncé 30 s avant avec l'allure cible, écran toujours allumé.
- **Allure à côté du RE** sur chaque séance dès qu'un test VMA est saisi.
- **Objectifs route** : 10 km et marathon avec un temps visé → plan personnalisé (allures VDOT de Daniels, 80/20, sortie longue progressive, affûtage de 2 semaines, renfo coureur).
- **Renfo en 20 ou 40 min** au choix.
- **Autres sports** récurrents (ex. foot le lundi soir) dans le planning et la charge.
- **Nutrition** : journal alimentaire (base d'aliments + aliments perso) comparé aux besoins du jour (sèche / maintien / prise), glucides selon la charge, plan de course (g/h, eau, sodium).
- **Équipe** : programme du frère, messages, bravos (via le serveur Lumio).
- **COROS** : export des séances vers intervals.icu, qui les envoie au calendrier COROS.
- **Sauvegarde** : sur le téléphone + sur le serveur Lumio (compte Jellyfin) → ton plan te suit partout.

## Compiler
1. Pousse sur `main` du dépôt `nono7444/-lumio-trail`.
2. Onglet **Actions** : la compilation démarre (~10 min).
3. FlareStore : `https://github.com/nono7444/-lumio-trail/releases/latest/download/altstore.json`

## Serveur
Le module `/api/trail/*` est dans `server/lumio/server.js` du dépôt `nono7444/lumio` (version 3.174.0). Données dans `/data/trail.json`.

## Tester sur ordinateur
```bash
npm install
npm run dev
npm run check   # vérifie les plans générés
```

## Refaire les vidéos 3D (Blender)
```bash
pip install bpy
node scripts/export-frames.mjs [ids]
python3 scripts/blender/render.py [ids]
./scripts/blender/encode.sh
```
Mouvements dans `src/anim/library.js`.


## Android

APK à chaque push sur main (même release que l'iPhone) : https://github.com/nono7444/-lumio-trail/releases/latest/download/lumio-trail.apk — signée avec la clé fixe `keystore/lumio-trail.keystore` (les mises à jour s'installent par-dessus).
