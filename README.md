# Ma super app

Application web personnelle, à installer sur l'écran d'accueil de l'iPhone :

- **Suivi élèves** : élèves, leçons, erreurs, indicateur « Prêt pour l'examen »
- **Calculatrice** style iPhone avec historique
- **Data1.0** : photos et vidéos **chiffrées sur l'appareil** (AES‑GCM, clé tirée du mot de passe Data1.0) avant l'envoi
- **Musique** : morceaux, playlists, lecteur avec commandes sur l'écran verrouillé

Les données sont stockées dans **ton propre projet Supabase**. Le code ne contient aucun secret.

## Installation (une seule fois)

### 1. Créer le projet Supabase
1. Va sur supabase.com → **New project** (nouveau projet, pas celui de Street Barber ni de Sunset).
2. Note bien le mot de passe de la base de données.

### 2. Créer les tables et le stockage privé
1. Dans le projet : **SQL Editor** → **New query**.
2. Copie tout le contenu du fichier [`supabase/schema.sql`](supabase/schema.sql), colle-le, puis **Run**.

### 3. Relier l'app au projet
1. **Project Settings → API** (ou *Data API*).
2. Copie **Project URL** et la clé **anon public**.
3. Mets-les dans [`config.js`](config.js) (jamais la clé `service_role`).

### 4. Créer ton compte puis fermer les inscriptions
1. Ouvre l'app et touche « Créer le compte ».
2. Si Supabase demande une confirmation par email, clique sur le lien reçu.
3. Ensuite : **Authentication → Sign In / Providers** (ou *Settings*) → désactive **Allow new users to sign up**. Ainsi personne d'autre ne pourra créer de compte sur ton projet.

### 5. Mise en ligne (GitHub Pages)
**Settings → Pages → Branch : `main` / `(root)` → Save.** Avec un compte GitHub gratuit, le dépôt doit être public.

### 6. Installer sur l'iPhone
Ouvre l'adresse dans **Safari** → bouton Partager → **Sur l'écran d'accueil**.

## Limites (offre gratuite Supabase)
- environ 1 Go de stockage au total ;
- 50 Mo maximum par fichier (environ 1 minute de vidéo iPhone).

## Important
Le mot de passe **Data1.0** chiffre tes photos et vidéos. **S'il est perdu, ces fichiers ne peuvent plus être lus par personne.**
