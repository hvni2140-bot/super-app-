# Super app — notes pour Claude

- Site statique servi par GitHub Pages depuis `main` (racine). Pas d'étape de build.
- Fichiers : `index.html` (coquille + chargeur), `style.css`, `app.js`, `config.js` (URL + clé publishable Supabase), `supabase/schema.sql`.
- **À chaque modification, mettre à jour `version.json`** (`{"v":"<timestamp>"}`) : l'app compare ce numéro toutes les minutes et se recharge seule quand c'est sans risque (pas d'envoi, pas de lecture, pas en mode conduite ni dans une saisie de leçon). Sinon elle affiche un bandeau « Nouvelle version ».
  Commande : `echo "{\"v\":\"$(date +%s)\"}" > version.json`
- Data1.0 : fichiers chiffrés côté client (AES-GCM, PBKDF2). Ne jamais stocker la clé ni le mot de passe.
- Tout changement de schéma doit être ajouté à `supabase/schema.sql` et donné à l'utilisateur sous forme de SQL à coller dans Supabase > SQL Editor.
- L'utilisateur parle français et travaille depuis son iPhone.
