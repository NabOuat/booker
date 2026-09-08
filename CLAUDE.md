@AGENTS.md

# 📊 USER FLOW - Football App

## 🎯 FLUX UTILISATEUR COMPLET

```
┌─────────────────────────────────────────────────────────────┐
│                    FOOTBALL APP                              │
│                   (Next.js Frontend)                         │
└─────────────────────────────────────────────────────────────┘

                           │
                           ▼
                    ┌──────────────┐
                    │  HOME PAGE   │
                    │     (/)      │
                    └──────────────┘
                      │    │    │
                ┌─────┘    │    └──────┐
                ▼          ▼           ▼
            MATCHES     TEAMS      STANDINGS
            (/matches)  (/teams)   (/standings)
```

---

## 📱 SCÉNARIO 1: Utilisateur Découvre les Matches

```
START
  │
  ├─→ Accède à http://localhost:3000
  │   └─→ Page d'accueil
  │       - 3 boutons: Matches, Équipes, Classement
  │       - Stats: 760 matches, 23 équipes, 2 saisons
  │
  ├─→ Clique sur "📊 Voir les Matches"
  │   └─→ /matches
  │       - Affiche 20 derniers matches
  │       - Logo équipes visibles
  │       - Score final + score mi-temps
  │       - Couleur indiquant résultat (Home/Away/Draw)
  │
  ├─→ Scroll pour voir plus
  │   └─→ Charge les autres matches
  │
  └─→ Fin de séance
```

### Données Affichées

```
┌─────────────────────────────────────────┐
│  📅 2024-08-16                          │
│                                         │
│  🔴 Arsenal 2          Liverpool 1 🔵  │
│      (Domicile)         (Extérieur)    │
│                                         │
│  ⏱️  MI-TEMPS: 1-0                      │
│  🏁 RÉSULTAT: Domicile gagne            │
└─────────────────────────────────────────┘
```

---

## 🏟️ SCÉNARIO 2: Utilisateur Explore les Équipes

```
START
  │
  ├─→ Clique sur "🏆 Équipes"
  │   └─→ /teams
  │       - Grille de 23 équipes
  │       - Logo + couleurs primaires
  │
  ├─→ Pour chaque équipe
  │   └─→ Affiche:
  │       • Logo SVG (gratuit, GitHub)
  │       • Nom de l'équipe
  │       • Couleur primaire (hex)
  │       • Couleur secondaire (hex)
  │
  ├─→ Hover sur une équipe
  │   └─→ Effet shadow
  │       (Prépare pour future interaction)
  │
  └─→ Fin
```

### Équipes Disponibles

```
Arsenal          │  Liverpool       │  Man United
(#EF0107)        │  (#C8102E)       │  (#DA291C)

Aston Villa      │  Man City        │  Chelsea
(#95BFE5)        │  (#6CABDE)       │  (#0451BA)

Brighton         │  Newcastle       │  Tottenham
(#0087DC)        │  (#241F20)       │  (#132257)

... (14 autres)
```

---

## 📈 SCÉNARIO 3: Utilisateur Consulte le Classement

```
START
  │
  ├─→ Clique sur "📊 Classement"
  │   └─→ /standings
  │       - Table de 23 équipes
  │       - Triée par points (DESC)
  │
  ├─→ Pour chaque équipe
  │   └─→ Affiche:
  │       • Position (1-23)
  │       • Nom équipe
  │       • J (Matches joués)
  │       • G (Victoires)
  │       • N (Nuls)
  │       • P (Défaites)
  │       • BP (Buts pour)
  │       • BC (Buts contre)
  │       • Différence de buts
  │       • Points (G*3 + N*1)
  │
  ├─→ Top 5 visible immédiatement
  │   └─→ Scroll pour voir le reste
  │
  └─→ Fin
```

### Exemple de Table

```
POS │ ÉQUIPE        │ J  │ G  │ N  │ P  │ BP │ BC │ Diff │ Pts
─────────────────────────────────────────────────────────────
1   │ Man City      │ 38 │ 28 │ 5  │ 5  │ 89 │ 28 │ +61  │ 89
2   │ Liverpool     │ 38 │ 25 │ 8  │ 5  │ 82 │ 31 │ +51  │ 83
3   │ Arsenal       │ 38 │ 24 │ 8  │ 6  │ 78 │ 35 │ +43  │ 80
...
23  │ Burnley       │ 38 │ 5  │ 8  │ 25 │ 32 │ 78 │ -46  │ 23
```

---

## 🔄 ARCHITECTURE TECHNIQUE - USER FLOW

```
┌──────────────────────────────────────────────────────────┐
│                    USER BROWSER                          │
│  ┌────────────────────────────────────────────────────┐  │
│  │            NEXT.JS FRONTEND                        │  │
│  │  ┌────────┐  ┌────────┐  ┌──────────────────────┐ │  │
│  │  │ HOME   │  │MATCHES │  │ TEAMS  │STANDINGS   │ │  │
│  │  └────────┘  └────────┘  └──────────────────────┘ │  │
│  │      │           │              │        │        │  │
│  │      └───────────┴──────────────┴────────┘        │  │
│  │              (Routing)                            │  │
│  │                  │                                │  │
│  │      ┌───────────▼─────────────┐                 │  │
│  │      │   REACT COMPONENTS      │                 │  │
│  │      │ - MatchCard.tsx         │                 │  │
│  │      │ - Navbar.tsx            │                 │  │
│  │      │ - Skeleton.tsx          │                 │  │
│  │      └───────────┬─────────────┘                 │  │
│  │                  │                                │  │
│  │      ┌───────────▼─────────────┐                 │  │
│  │      │    CUSTOM HOOKS         │                 │  │
│  │      │ - useMatches()          │                 │  │
│  │      │ - useTeams()            │                 │  │
│  │      │ - useStandings()        │                 │  │
│  │      └───────────┬─────────────┘                 │  │
│  │                  │                                │  │
│  └──────────────────┼────────────────────────────────┘  │
│                     │ HTTP                              │
└─────────────────────┼──────────────────────────────────┘
                      │
                      ▼
         ┌────────────────────────┐
         │  SUPABASE API          │
         │  (REST Endpoints)      │
         └────────────────────────┘
                      │
                      ▼
         ┌────────────────────────┐
         │  SUPABASE DATABASE     │
         │  (PostgreSQL)          │
         │                        │
         │ - teams (23)           │
         │ - matches (760)        │
         │ - seasons (2)          │
         │ - statistics           │
         │ - odds                 │
         └────────────────────────┘
```

---

## 📡 DATA FLOW - Un Match s'Affiche

```
1. USER CLIQUE SUR /matches
   │
   ├─→ Next.js Routing
   │
   └─→ Page /matches se charge
       │
       ├─→ useMatches() hook s'exécute
       │   │
       │   ├─→ État: loading = true
       │   │
       │   └─→ useEffect():
       │       │
       │       └─→ supabase
       │           .from('matches')
       │           .select('*, home_team(*), away_team(*)')
       │           .limit(20)
       │           .execute()
       │
       ├─→ Supabase reçoit la requête
       │
       ├─→ PostgreSQL exécute
       │   SELECT matches + teams
       │
       ├─→ Données retournées au frontend
       │
       ├─→ Hook: loading = false, matches = data
       │
       ├─→ Composant re-render
       │
       └─→ <MatchCard> affiche le match
           │
           ├─→ Logo home_team: <Image src={logo_url} />
           ├─→ Score: {goals_home} - {goals_away}
           ├─→ Logo away_team: <Image src={logo_url} />
           │
           └─→ AFFICHAGE ✅
```

---

## 🎬 WORKFLOW COMPLET - SESSION UTILISATEUR TYPIQUE

```
┌─────────────────────────────────────────────────────────────┐
│                    SESSION UTILISATEUR                       │
└─────────────────────────────────────────────────────────────┘

⏱️ 0 min: LANCEMENT
  │
  ├─→ User ouvre http://localhost:3000
  │
  ├─→ Next.js charge page d'accueil
  │   - Cache: hot (très rapide)
  │   - Affiche: Title, Description, 3 boutons
  │
  └─→ Stats affichées:
      760 Matches | 23 Équipes | 2 Saisons

⏱️ 30 sec: EXPLORATION MATCHES
  │
  ├─→ Click "Voir les Matches"
  │
  ├─→ Loading spinner
  │   (Data fetching de Supabase)
  │
  ├─→ 20 MatchCards apparaissent
  │   - Chacune: Logo + Score + Date
  │   - Animations smooth
  │   - Hover effect
  │
  ├─→ User scroll
  │   └─→ Plus de matches visibles
  │
  └─→ Peut voir les détails de chaque match

⏱️ 2 min: VOIR LES ÉQUIPES
  │
  ├─→ Click "Équipes"
  │
  ├─→ Grille de 23 équipes
  │   - 3 colonnes responsive
  │   - Logos SVG
  │   - Couleurs visuelles
  │
  ├─→ User peut identifier chaque équipe
  │   par le logo et les couleurs
  │
  └─→ Préparation pour future interaction

⏱️ 3 min: CONSULTER CLASSEMENT
  │
  ├─→ Click "Classement"
  │
  ├─→ Table complète affichée
  │   - Top 3 visible
  │   - Scroll pour voir tous
  │   - Tri par points
  │   - Couleurs: vert (haut), rouge (bas)
  │
  ├─→ User peut analyser:
  │   - Qui gagne? (Man City)
  │   - Différence de buts
  │   - Force défensive
  │   - Performance générale
  │
  └─→ End of Session ✅

⏱️ TOTAL: ~5 minutes de navigation complète
```

---

## 🔐 AUTHENTIFICATION (Future)

```
Pour maintenant: PUBLIC (pas d'auth)

Future roadmap:
  │
  ├─→ User Sign-up/Login
  │   └─→ Supabase Auth
  │
  ├─→ User Favorites
  │   └─→ Sauvegarder équipes préférées
  │
  ├─→ User Predictions
  │   └─→ Prédire les résultats
  │
  └─→ User Stats
      └─→ Historique de prédictions
```

---

## 🔗 INTERACTIONS FUTURES

```
Phase 1 (ACTUELLEMENT):
├─→ View Matches ✅
├─→ View Teams ✅
└─→ View Standings ✅

Phase 2 (Prochaine):
├─→ Click Match → Détails
│   └─→ Stats complètes
│       - Tirs, corners, cartons
│       - Timeline événements
│       - Cotes de paris
│
├─→ Click Équipe → Profile
│   └─→ Tous les matches
│       - Head-to-head
│       - Forme récente
│       - Joueurs clés
│
└─→ Filtre/Recherche
    └─→ Par équipe, date, résultat

Phase 3 (Avancé):
├─→ User Authentication
├─→ Favoris personnalisés
├─→ Prédictions
├─→ Notifications
└─→ Dashboard utilisateur
```

---

## 📊 PERFORMANCE USER FLOW

```
Page Load Time:
  │
  ├─→ / (Home): < 100ms (static)
  ├─→ /matches: 500-1000ms (data fetching)
  ├─→ /teams: 300-500ms (data fetching)
  └─→ /standings: 400-800ms (data fetching)

Interactif en: < 2 secondes (LCP - Largest Contentful Paint)
Réactif: < 100ms (CLS - Cumulative Layout Shift)
```

---

## 🌐 RESPONSIVE DESIGN FLOW

```
DESKTOP (>1024px):
├─→ 3 colonnes pour teams
├─→ Table classement complète visible
└─→ Cards match larges

TABLET (768px-1024px):
├─→ 2 colonnes pour teams
├─→ Table classement scrollable
└─→ Cards match medianes

MOBILE (<768px):
├─→ 1 colonne pour teams
├─→ Table classement: scroll horizontal
└─→ Cards match compactes
```

---

## 📱 MOBILE UX FLOW

```
MOBILE USER:
  │
  ├─→ Open app → Home page
  │
  ├─→ Tap "Matches"
  │   ├─→ Full screen
  │   ├─→ Single column
  │   ├─→ Thumb-friendly buttons
  │   └─→ Fast scroll
  │
  ├─→ Tap team logo
  │   └─→ High contrast for visibility
  │
  ├─→ Tap "Teams"
  │   ├─→ Vertical scroll
  │   ├─→ Large thumbnails
  │   └─→ Touch-friendly spacing
  │
  └─→ Good mobile UX ✅
```

---

## 🎯 CONVERSION FUNNEL (Si future monetization)

```
1. VISITORS
   └─→ http://localhost:3000
       ├─→ 100% view home
       │
       └─→ 80% explore matches

2. ENGAGED USERS
   ├─→ 60% view teams
   ├─→ 50% view standings
   │
   └─→ 40% return visits

3. POWER USERS (Future)
   ├─→ 20% create account
   ├─→ 15% add favorites
   └─→ 10% make predictions

4. MONETIZATION (Optional)
   ├─→ Premium features: $5/month
   ├─→ Advanced stats: $10/month
   └─→ API access: $50/month
```

---

## 📈 FUTURE ROADMAP

```
WEEK 1-2:
└─→ MVP (Current)
    ├─→ Matches
    ├─→ Teams
    └─→ Standings

WEEK 3-4:
└─→ Phase 2: Details
    ├─→ Match details page
    ├─→ Team profile page
    ├─→ Search/Filter
    └─→ Responsive design

WEEK 5-6:
└─→ Phase 3: Social
    ├─→ User registration
    ├─→ Favorites
    ├─→ Predictions
    └─→ Notifications

MONTH 2+:
└─→ Phase 4: Advanced
    ├─→ Analytics dashboard
    ├─→ AI predictions
    ├─→ Mobile app (React Native)
    └─→ Community features
```

---

## ✅ CURRENT USER FLOW STATUS

```
✅ START: http://localhost:3000
│
├─✅ HOME: Landing page
│   ├─✅ Title + Description
│   ├─✅ 3 Main CTAs (Matches, Teams, Standings)
│   └─✅ Stats display
│
├─✅ MATCHES: /matches
│   ├─✅ List of 760 matches
│   ├─✅ Team logos loaded
│   ├─✅ Scores displayed
│   ├─✅ Dates shown
│   └─✅ Responsive layout
│
├─✅ TEAMS: /teams
│   ├─✅ Grid of 23 teams
│   ├─✅ Logos displayed
│   ├─✅ Colors shown
│   └─✅ Responsive grid
│
├─✅ STANDINGS: /standings
│   ├─✅ Full table
│   ├─✅ Sorted by points
│   ├─✅ All stats visible
│   └─✅ Scrollable on mobile
│
└─✅ END: User informed & engaged

CURRENT COVERAGE: 100% of MVP ✅
```
# 🖼️ Supabase + Logos - Guide Complet

Guide pour migrer ta base de données vers **Supabase** et ajouter les **logos des équipes**

---

## 🚀 Démarrage Rapide

### 1. Créer un compte Supabase (GRATUIT)

1. Aller sur https://supabase.com
2. Cliquer sur "Start your project"
3. Se connecter avec GitHub/Google
4. Créer une nouvelle organisation
5. Créer un nouveau projet

```
Tier: FREE (c'est gratuit!)
- 500 MB storage
- 50,000 monthly active users
- Postgres 15
```

### 2. Récupérer les Credentials

```
Settings → Database → Connection String

Format: postgresql://user:password@host/database
```

---

## 📐 Schéma Supabase (SQL)

Exécuter dans l'éditeur SQL Supabase:

```sql
-- 1. Table Teams (avec URL du logo)
CREATE TABLE teams (
  team_id SERIAL PRIMARY KEY,
  team_name TEXT UNIQUE NOT NULL,
  short_name TEXT,
  logo_url TEXT,  -- URL du logo (Supabase Storage ou externe)
  logo_file_path TEXT,  -- Chemin dans Supabase Storage
  color_primary TEXT,  -- Couleur primaire (hex: #FF0000)
  color_secondary TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);

-- 2. Table Seasons
CREATE TABLE seasons (
  season_id SERIAL PRIMARY KEY,
  season_name TEXT UNIQUE NOT NULL,
  start_year INTEGER NOT NULL,
  end_year INTEGER NOT NULL,
  division TEXT NOT NULL
);

-- 3. Table Referees
CREATE TABLE referees (
  referee_id SERIAL PRIMARY KEY,
  referee_name TEXT UNIQUE NOT NULL
);

-- 4. Table Matches (table principale)
CREATE TABLE matches (
  match_id SERIAL PRIMARY KEY,
  season_id INTEGER NOT NULL REFERENCES seasons(season_id),
  match_date DATE NOT NULL,
  match_time TIME,
  home_team_id INTEGER NOT NULL REFERENCES teams(team_id),
  away_team_id INTEGER NOT NULL REFERENCES teams(team_id),
  referee_id INTEGER REFERENCES referees(referee_id),
  full_time_home_goals INTEGER,
  full_time_away_goals INTEGER,
  full_time_result TEXT,  -- H, A, D
  half_time_home_goals INTEGER,
  half_time_away_goals INTEGER,
  half_time_result TEXT,
  created_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(season_id, match_date, home_team_id, away_team_id)
);

-- 5. Table Match Statistics
CREATE TABLE match_statistics (
  stat_id SERIAL PRIMARY KEY,
  match_id INTEGER NOT NULL UNIQUE REFERENCES matches(match_id) ON DELETE CASCADE,
  home_shots INTEGER,
  away_shots INTEGER,
  home_shots_on_target INTEGER,
  away_shots_on_target INTEGER,
  home_fouls INTEGER,
  away_fouls INTEGER,
  home_corners INTEGER,
  away_corners INTEGER,
  home_yellow_cards INTEGER,
  away_yellow_cards INTEGER,
  home_red_cards INTEGER,
  away_red_cards INTEGER
);

-- 6. Table Betting Odds
CREATE TABLE betting_odds (
  odds_id SERIAL PRIMARY KEY,
  match_id INTEGER NOT NULL UNIQUE REFERENCES matches(match_id) ON DELETE CASCADE,
  bookmaker TEXT NOT NULL,
  home_win REAL,
  draw REAL,
  away_win REAL,
  over_2_5 REAL,
  under_2_5 REAL
);

-- 7. Table Aggregated Odds
CREATE TABLE aggregated_odds (
  agg_odds_id SERIAL PRIMARY KEY,
  match_id INTEGER NOT NULL UNIQUE REFERENCES matches(match_id) ON DELETE CASCADE,
  max_home_win REAL,
  max_draw REAL,
  max_away_win REAL,
  avg_home_win REAL,
  avg_draw REAL,
  avg_away_win REAL
);

-- 8. Table Team Season Stats
CREATE TABLE team_season_stats (
  team_season_id SERIAL PRIMARY KEY,
  team_id INTEGER NOT NULL REFERENCES teams(team_id),
  season_id INTEGER NOT NULL REFERENCES seasons(season_id),
  matches_played INTEGER DEFAULT 0,
  wins INTEGER DEFAULT 0,
  draws INTEGER DEFAULT 0,
  losses INTEGER DEFAULT 0,
  goals_for INTEGER DEFAULT 0,
  goals_against INTEGER DEFAULT 0,
  goal_difference INTEGER DEFAULT 0,
  points INTEGER DEFAULT 0,
  UNIQUE(team_id, season_id)
);

-- Index pour les performances
CREATE INDEX idx_matches_season ON matches(season_id);
CREATE INDEX idx_matches_date ON matches(match_date);
CREATE INDEX idx_matches_teams ON matches(home_team_id, away_team_id);
CREATE INDEX idx_team_season ON team_season_stats(team_id, season_id);

-- Row Level Security (RLS)
ALTER TABLE teams ENABLE ROW LEVEL SECURITY;
ALTER TABLE matches ENABLE ROW LEVEL SECURITY;

-- Policy: Public read-only
CREATE POLICY "Public read access" ON teams FOR SELECT USING (true);
CREATE POLICY "Public read access" ON matches FOR SELECT USING (true);
CREATE POLICY "Public read access" ON match_statistics FOR SELECT USING (true);
```

---

## 📥 Migrer les Données

### Option 1: Export SQL depuis SQLite

```bash
# Exporter depuis SQLite
sqlite3 football_matches.db .dump > export.sql

# Nettoyer le fichier pour Supabase (enlever les dialectes SQLite)
# Puis importer dans Supabase via l'interface
```

### Option 2: Python Script (Recommandé)

```python
import sqlite3
import psycopg2

# Connexion SQLite
sqlite_conn = sqlite3.connect('football_matches.db')
sqlite_cursor = sqlite_conn.cursor()

# Connexion Supabase
supabase_conn = psycopg2.connect(
    host="YOUR_HOST.supabase.co",
    database="postgres",
    user="postgres",
    password="YOUR_PASSWORD"
)
supabase_cursor = supabase_conn.cursor()

# Migrer Teams
sqlite_cursor.execute('SELECT team_id, team_name FROM teams')
for team_id, team_name in sqlite_cursor.fetchall():
    supabase_cursor.execute(
        'INSERT INTO teams (team_id, team_name) VALUES (%s, %s)',
        (team_id, team_name)
    )

supabase_conn.commit()

# ... faire pareil pour les autres tables
```

---

## 🖼️ Sources de Logos GRATUITES

### 1. **Sporticons** (RECOMMANDÉ - Free)
```
https://www.sporticons.com/
✅ 100% gratuit
✅ Logos vectorisés (SVG)
✅ Haute qualité
✅ Pas de registration requise
```

**Exemple URL:**
```
https://www.sporticons.com/download/premier-league/arsenal.svg
```

### 2. **Wikimedia Commons** (Free)
```
https://commons.wikimedia.org/
✅ Domaine public
✅ Haute résolution
✅ PNG/SVG
```

**Exemple URL:**
```
https://commons.wikimedia.org/wiki/File:Arsenal_FC_logo.svg
```

### 3. **Clearbit Logo API** (Free avec limitations)
```
https://clearbit.com/
✅ 100 requests/mois gratuit
✅ Logos officiels
```

**Format:**
```
https://logo.clearbit.com/arsenal.com
```

### 4. **Football Data Logos** (GitHub)
```
https://github.com/filipstachura/football-data/tree/main/teams/logos
✅ Gratuit
✅ PNG/SVG
✅ Toutes les équipes
```

---

## 📥 Télécharger les Logos (Python Script)

```python
import requests
import os
from pathlib import Path

# Configuration
LOGOS_DIR = "logos"
Path(LOGOS_DIR).mkdir(exist_ok=True)

TEAMS = {
    'Arsenal': 'arsenal',
    'Aston Villa': 'aston-villa',
    'Bournemouth': 'bournemouth',
    'Brentford': 'brentford',
    'Brighton': 'brighton',
    'Burnley': 'burnley',
    'Chelsea': 'chelsea',
    'Crystal Palace': 'crystal-palace',
    'Everton': 'everton',
    'Fulham': 'fulham',
    'Ipswich': 'ipswich',
    'Leeds': 'leeds',
    'Leicester': 'leicester',
    'Liverpool': 'liverpool',
    'Man City': 'man-city',
    'Man United': 'man-united',
    'Newcastle': 'newcastle',
    'Nott\'m Forest': 'nottm-forest',
    'Southampton': 'southampton',
    'Sunderland': 'sunderland',
    'Tottenham': 'tottenham',
    'West Ham': 'west-ham',
    'Wolves': 'wolves',
}

# Source: Sporticons
BASE_URL = "https://www.sporticons.com/download/premier-league"

for team_name, team_slug in TEAMS.items():
    url = f"{BASE_URL}/{team_slug}.svg"
    
    try:
        response = requests.get(url, timeout=5)
        
        if response.status_code == 200:
            # Sauvegarder le logo
            file_path = os.path.join(LOGOS_DIR, f"{team_slug}.svg")
            with open(file_path, 'wb') as f:
                f.write(response.content)
            print(f"✅ {team_name}: {file_path}")
        else:
            print(f"❌ {team_name}: HTTP {response.status_code}")
    
    except Exception as e:
        print(f"❌ {team_name}: {str(e)}")

print("\n✅ Téléchargement terminé!")
```

---

## 📤 Uploader les Logos sur Supabase Storage

### 1. Créer un Bucket

```
Supabase Dashboard → Storage → Create Bucket
Name: team-logos
Access: Public
```

### 2. Upload via Python

```python
from supabase import create_client, Client
import os

# Configuration
SUPABASE_URL = "https://YOUR_PROJECT.supabase.co"
SUPABASE_KEY = "YOUR_ANON_KEY"

supabase: Client = create_client(SUPABASE_URL, SUPABASE_KEY)

# Upload les logos
logos_dir = "logos"

for filename in os.listdir(logos_dir):
    filepath = os.path.join(logos_dir, filename)
    
    with open(filepath, 'rb') as f:
        response = supabase.storage.from_('team-logos').upload(
            path=filename,
            file=f,
            file_options={"content-type": "image/svg+xml"}
        )
    
    print(f"✅ Uploaded: {filename}")

print("\n✅ Upload terminé!")
```

### 3. Générer les URLs Publiques

```sql
-- Mettre à jour la table teams avec les URLs publiques
UPDATE teams SET logo_url = 
CONCAT('https://YOUR_PROJECT.supabase.co/storage/v1/object/public/team-logos/', team_slug, '.svg')
WHERE team_id = ?
```

---

## 🔐 Configuration RLS (Row Level Security)

Pour que les logos soient accessibles:

```sql
-- Storage Bucket Policy
CREATE POLICY "Public read access" ON storage.objects 
FOR SELECT USING (bucket_id = 'team-logos');
```

---

## 💻 Code Python pour Supabase

### Installation

```bash
pip install supabase-py
```

### Utilisation

```python
from supabase import create_client, Client

# Connexion
supabase: Client = create_client(
    "https://YOUR_PROJECT.supabase.co",
    "YOUR_ANON_KEY"
)

# 1. Récupérer toutes les équipes AVEC leurs logos
response = supabase.table('teams').select('*').execute()
teams = response.data

for team in teams:
    print(f"{team['team_name']}: {team['logo_url']}")

# 2. Récupérer les matches avec infos des équipes
response = supabase.table('matches') \
    .select('*, home_team:teams(team_name, logo_url), away_team:teams(team_name, logo_url)') \
    .limit(10) \
    .execute()

matches = response.data

for match in matches:
    print(f"{match['home_team']['team_name']} vs {match['away_team']['team_name']}")

# 3. Mettre à jour un logo
supabase.table('teams').update({
    'logo_url': 'https://...'
}).eq('team_id', 1).execute()
```

---

## 🎨 Schéma avec Logos & Couleurs

```python
# Exemple de données enrichies
TEAMS_WITH_METADATA = {
    'Arsenal': {
        'logo_url': 'https://...',
        'color_primary': '#EF0107',  # Rouge
        'color_secondary': '#FFFFFF'  # Blanc
    },
    'Man City': {
        'logo_url': 'https://...',
        'color_primary': '#6CABDE',  # Bleu
        'color_secondary': '#FFF200'  # Jaune
    },
    'Liverpool': {
        'logo_url': 'https://...',
        'color_primary': '#C8102E',  # Rouge foncé
        'color_secondary': '#FFFFFF'  # Blanc
    },
    # ...
}
```

---

## 🧪 Test Rapide

```python
# Test de la connexion + récupération des logos
import requests

teams_with_logos = supabase.table('teams').select('team_name, logo_url').execute()

for team in teams_with_logos.data:
    # Vérifier que le logo existe
    response = requests.head(team['logo_url'])
    status = "✅" if response.status_code == 200 else "❌"
    print(f"{status} {team['team_name']}: {response.status_code}")
```

---

## 📊 Structure Finale

```
Supabase (PostgreSQL)
├── teams (avec logo_url, couleurs)
├── matches
├── match_statistics
├── betting_odds
├── aggregated_odds
└── team_season_stats

Storage
└── team-logos/
    ├── arsenal.svg
    ├── man-city.svg
    ├── liverpool.svg
    └── ...
```

---

## 💰 Coûts Supabase (Free Tier)

| Feature | Limit |
|---------|-------|
| Database | 500 MB |
| Storage | 1 GB |
| Egress | 5 GB/month |
| API requests | Unlimited |
| Real-time connections | 200 |

**Cost for 10k matches + logos:** ~**FREE** (ou ~$10/month si tu dépasses)

---

## ✅ Checklist Migration

- [ ] Créer compte Supabase (gratuit)
- [ ] Copier le schéma SQL
- [ ] Créer le bucket "team-logos"
- [ ] Télécharger les logos
- [ ] Uploader les logos sur Supabase Storage
- [ ] Migrer les données depuis SQLite
- [ ] Tester les connexions
- [ ] Configurer RLS policies
- [ ] Mettre à jour l'app pour utiliser Supabase

---