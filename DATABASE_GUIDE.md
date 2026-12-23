# 📊 Guide de la Base de Données Football

## Vue d'ensemble

La base de données `football_matches.db` est une base de données SQLite contenant **760 matches** de Premier League anglaise de deux saisons (2024-2025 et 2025-2026).

**Localisation:** `/mnt/user-data/outputs/football_matches.db`

---

## 📋 Structure des Tables

### 1. **seasons** - Saisons
| Colonne | Type | Description |
|---------|------|-------------|
| season_id | INTEGER | Clé primaire |
| season_name | TEXT | Nom de la saison (ex: 2024-2025) |
| start_year | INTEGER | Année de départ |
| end_year | INTEGER | Année de fin |
| division | TEXT | Division (E0 = Premier League) |

**Enregistrements:** 2

---

### 2. **teams** - Équipes
| Colonne | Type | Description |
|---------|------|-------------|
| team_id | INTEGER | Clé primaire |
| team_name | TEXT | Nom de l'équipe |
| short_name | TEXT | Code court (optionnel) |

**Enregistrements:** 23

---

### 3. **referees** - Arbitres
| Colonne | Type | Description |
|---------|------|-------------|
| referee_id | INTEGER | Clé primaire |
| referee_name | TEXT | Nom complet de l'arbitre |

**Enregistrements:** 30

---

### 4. **matches** - Matches (TABLE PRINCIPALE)
| Colonne | Type | Description |
|---------|------|-------------|
| match_id | INTEGER | Clé primaire |
| season_id | INTEGER | FK vers seasons |
| match_date | TEXT | Date du match (YYYY-MM-DD) |
| match_time | TEXT | Heure du match (HH:MM:SS) |
| home_team_id | INTEGER | FK vers teams (équipe domicile) |
| away_team_id | INTEGER | FK vers teams (équipe extérieure) |
| referee_id | INTEGER | FK vers referees |
| full_time_home_goals | INTEGER | Buts marqués à domicile (90') |
| full_time_away_goals | INTEGER | Buts marqués en déplacement (90') |
| full_time_result | TEXT | Résultat (H=Domicile, A=Extérieur, D=Match nul) |
| half_time_home_goals | INTEGER | Buts marqués à domicile (45') |
| half_time_away_goals | INTEGER | Buts marqués en déplacement (45') |
| half_time_result | TEXT | Résultat mi-temps (H/A/D) |
| created_at | TIMESTAMP | Timestamp de création |

**Enregistrements:** 760

---

### 5. **match_statistics** - Statistiques du Match
| Colonne | Type | Description |
|---------|------|-------------|
| stat_id | INTEGER | Clé primaire |
| match_id | INTEGER | FK vers matches (UNIQUE) |
| home_shots | INTEGER | Tirs de l'équipe domicile |
| away_shots | INTEGER | Tirs de l'équipe extérieure |
| home_shots_on_target | INTEGER | Tirs cadrés domicile |
| away_shots_on_target | INTEGER | Tirs cadrés extérieur |
| home_fouls | INTEGER | Fautes domicile |
| away_fouls | INTEGER | Fautes extérieur |
| home_corners | INTEGER | Corners domicile |
| away_corners | INTEGER | Corners extérieur |
| home_yellow_cards | INTEGER | Cartons jaunes domicile |
| away_yellow_cards | INTEGER | Cartons jaunes extérieur |
| home_red_cards | INTEGER | Cartons rouges domicile |
| away_red_cards | INTEGER | Cartons rouges extérieur |

**Enregistrements:** 760

---

### 6. **betting_odds** - Cotes de Paris
| Colonne | Type | Description |
|---------|------|-------------|
| odds_id | INTEGER | Clé primaire |
| match_id | INTEGER | FK vers matches (UNIQUE) |
| bookmaker | TEXT | Nom du bookmaker (ex: Bet365) |
| home_win | REAL | Cote victoire domicile |
| draw | REAL | Cote match nul |
| away_win | REAL | Cote victoire extérieur |
| over_2_5 | REAL | Cote OVER 2.5 buts |
| under_2_5 | REAL | Cote UNDER 2.5 buts |

**Enregistrements:** 760

---

### 7. **aggregated_odds** - Cotes Agrégées
| Colonne | Type | Description |
|---------|------|-------------|
| agg_odds_id | INTEGER | Clé primaire |
| match_id | INTEGER | FK vers matches (UNIQUE) |
| max_home_win | REAL | Cote MAX victoire domicile |
| max_draw | REAL | Cote MAX match nul |
| max_away_win | REAL | Cote MAX victoire extérieur |
| avg_home_win | REAL | Cote MOYENNE victoire domicile |
| avg_draw | REAL | Cote MOYENNE match nul |
| avg_away_win | REAL | Cote MOYENNE victoire extérieur |

**Enregistrements:** 760

---

### 8. **team_season_stats** - Statistiques Agrégées par Équipe/Saison
| Colonne | Type | Description |
|---------|------|-------------|
| team_season_id | INTEGER | Clé primaire |
| team_id | INTEGER | FK vers teams |
| season_id | INTEGER | FK vers seasons |
| matches_played | INTEGER | Matches joués |
| wins | INTEGER | Victoires |
| draws | INTEGER | Matchs nuls |
| losses | INTEGER | Défaites |
| goals_for | INTEGER | Buts marqués |
| goals_against | INTEGER | Buts encaissés |
| goal_difference | INTEGER | Différence de buts |
| points | INTEGER | Points (W*3 + D*1) |

**Enregistrements:** 40

---

## 🔍 Requêtes SQL Courantes

### 1. Récupérer les détails complets d'un match

```sql
SELECT 
    m.match_id,
    s.season_name,
    m.match_date,
    m.match_time,
    ht.team_name as home_team,
    at.team_name as away_team,
    m.full_time_home_goals,
    m.full_time_away_goals,
    m.full_time_result,
    r.referee_name,
    ms.home_shots,
    ms.away_shots,
    ms.home_shots_on_target,
    ms.away_shots_on_target,
    bo.home_win,
    bo.draw,
    bo.away_win
FROM matches m
JOIN seasons s ON m.season_id = s.season_id
JOIN teams ht ON m.home_team_id = ht.team_id
JOIN teams at ON m.away_team_id = at.team_id
LEFT JOIN referees r ON m.referee_id = r.referee_id
LEFT JOIN match_statistics ms ON m.match_id = ms.match_id
LEFT JOIN betting_odds bo ON m.match_id = bo.match_id
WHERE m.match_id = ?
```

### 2. Matches d'une équipe (domicile et extérieur)

```sql
SELECT 
    m.match_date,
    CASE WHEN m.home_team_id = ? THEN at.team_name ELSE ht.team_name END as opponent,
    CASE WHEN m.home_team_id = ? THEN 'Home' ELSE 'Away' END as location,
    CASE WHEN m.home_team_id = ? THEN m.full_time_home_goals ELSE m.full_time_away_goals END as goals_for,
    CASE WHEN m.home_team_id = ? THEN m.full_time_away_goals ELSE m.full_time_home_goals END as goals_against,
    m.full_time_result
FROM matches m
JOIN teams ht ON m.home_team_id = ht.team_id
JOIN teams at ON m.away_team_id = at.team_id
WHERE m.home_team_id = ? OR m.away_team_id = ?
ORDER BY m.match_date DESC
```

### 3. Classement par saison

```sql
SELECT 
    tss.team_season_id,
    t.team_name,
    tss.matches_played,
    tss.wins,
    tss.draws,
    tss.losses,
    tss.goals_for,
    tss.goals_against,
    tss.goal_difference,
    tss.points,
    RANK() OVER (ORDER BY tss.points DESC, tss.goal_difference DESC) as position
FROM team_season_stats tss
JOIN teams t ON tss.team_id = t.team_id
WHERE tss.season_id = ?
ORDER BY tss.points DESC, tss.goal_difference DESC
```

### 4. Performance de l'équipe domicile vs extérieur

```sql
SELECT 
    'Home' as location,
    COUNT(*) as matches,
    SUM(CASE WHEN full_time_result = 'H' THEN 1 ELSE 0 END) as wins,
    SUM(CASE WHEN full_time_result = 'D' THEN 1 ELSE 0 END) as draws,
    SUM(CASE WHEN full_time_result = 'A' THEN 1 ELSE 0 END) as losses,
    ROUND(AVG(full_time_home_goals), 2) as avg_goals_for,
    ROUND(AVG(full_time_away_goals), 2) as avg_goals_against
FROM matches
UNION ALL
SELECT 
    'Away' as location,
    COUNT(*) as matches,
    SUM(CASE WHEN full_time_result = 'A' THEN 1 ELSE 0 END) as wins,
    SUM(CASE WHEN full_time_result = 'D' THEN 1 ELSE 0 END) as draws,
    SUM(CASE WHEN full_time_result = 'H' THEN 1 ELSE 0 END) as losses,
    ROUND(AVG(full_time_away_goals), 2) as avg_goals_for,
    ROUND(AVG(full_time_home_goals), 2) as avg_goals_against
FROM matches
```

### 5. Top scoreurs (équipes) par saison

```sql
SELECT 
    t.team_name,
    s.season_name,
    SUM(CASE WHEN m.home_team_id = t.team_id THEN m.full_time_home_goals 
             ELSE m.full_time_away_goals END) as total_goals,
    COUNT(DISTINCT m.match_id) as matches,
    ROUND(SUM(CASE WHEN m.home_team_id = t.team_id THEN m.full_time_home_goals 
                   ELSE m.full_time_away_goals END) * 1.0 / 
          COUNT(DISTINCT m.match_id), 2) as avg_goals_per_match
FROM teams t
JOIN matches m ON (m.home_team_id = t.team_id OR m.away_team_id = t.team_id)
JOIN seasons s ON m.season_id = s.season_id
GROUP BY t.team_id, s.season_id
ORDER BY total_goals DESC
```

### 6. Analyse des cotes (arbitrage)

```sql
SELECT 
    m.match_id,
    ht.team_name as home_team,
    at.team_name as away_team,
    m.full_time_result,
    bo.home_win as bet365_odds,
    agg.avg_home_win as avg_odds,
    agg.max_home_win as max_odds,
    ROUND((agg.max_home_win - bo.home_win) * 100, 2) as arbitrage_opportunity
FROM matches m
JOIN teams ht ON m.home_team_id = ht.team_id
JOIN teams at ON m.away_team_id = at.team_id
LEFT JOIN betting_odds bo ON m.match_id = bo.match_id
LEFT JOIN aggregated_odds agg ON m.match_id = agg.match_id
WHERE bo.home_win IS NOT NULL AND agg.max_home_win IS NOT NULL
ORDER BY arbitrage_opportunity DESC
```

### 7. Statistiques de tirs (shots) par match

```sql
SELECT 
    m.match_date,
    ht.team_name as home_team,
    at.team_name as away_team,
    ms.home_shots,
    ms.away_shots,
    ms.home_shots_on_target,
    ms.away_shots_on_target,
    ROUND(CAST(ms.home_shots_on_target AS FLOAT) / ms.home_shots * 100, 1) as home_accuracy,
    ROUND(CAST(ms.away_shots_on_target AS FLOAT) / ms.away_shots * 100, 1) as away_accuracy,
    m.full_time_home_goals,
    m.full_time_away_goals
FROM matches m
JOIN teams ht ON m.home_team_id = ht.team_id
JOIN teams at ON m.away_team_id = at.team_id
JOIN match_statistics ms ON m.match_id = ms.match_id
WHERE ms.home_shots > 0 AND ms.away_shots > 0
ORDER BY m.match_date DESC
```

---

## 💻 Utilisation en Python

### Connexion et Requête Simple

```python
import sqlite3

db_path = '/mnt/user-data/outputs/football_matches.db'
conn = sqlite3.connect(db_path)
cursor = conn.cursor()

# Exemple: Récupérer les 5 derniers matches
cursor.execute('''
    SELECT m.match_date, ht.team_name, at.team_name, 
           m.full_time_home_goals, m.full_time_away_goals
    FROM matches m
    JOIN teams ht ON m.home_team_id = ht.team_id
    JOIN teams at ON m.away_team_id = at.team_id
    ORDER BY m.match_date DESC
    LIMIT 5
''')

for row in cursor.fetchall():
    print(row)

conn.close()
```

### Avec Pandas pour Analyse

```python
import pandas as pd
import sqlite3

db_path = '/mnt/user-data/outputs/football_matches.db'
conn = sqlite3.connect(db_path)

# Charger les matches
df_matches = pd.read_sql('''
    SELECT m.*, ht.team_name as home_team, at.team_name as away_team
    FROM matches m
    JOIN teams ht ON m.home_team_id = ht.team_id
    JOIN teams at ON m.away_team_id = at.team_id
''', conn)

# Charger les statistiques
df_stats = pd.read_sql('SELECT * FROM match_statistics', conn)

# Charger les cotes
df_odds = pd.read_sql('SELECT * FROM betting_odds', conn)

# Fusionner
df = df_matches.merge(df_stats, on='match_id').merge(df_odds, on='match_id')

conn.close()

# Analyses
print(df[['home_team', 'away_team', 'full_time_result', 'home_shots', 'away_shots']].head(10))
```

---

## 🚀 Intégration avec votre Application

### 1. Connexion via API Python

```python
from flask import Flask, jsonify
import sqlite3

app = Flask(__name__)
DB_PATH = '/mnt/user-data/outputs/football_matches.db'

def get_db():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row  # Pour accéder aux colonnes par nom
    return conn

@app.route('/api/matches/<int:season_id>')
def get_matches_by_season(season_id):
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute('''
        SELECT m.*, ht.team_name as home_team, at.team_name as away_team
        FROM matches m
        JOIN teams ht ON m.home_team_id = ht.team_id
        JOIN teams at ON m.away_team_id = at.team_id
        WHERE m.season_id = ?
    ''', (season_id,))
    
    matches = [dict(row) for row in cursor.fetchall()]
    conn.close()
    
    return jsonify(matches)

if __name__ == '__main__':
    app.run(debug=True)
```

### 2. Connexion via Node.js

```javascript
const sqlite3 = require('sqlite3').verbose();

const db = new sqlite3.Database('/mnt/user-data/outputs/football_matches.db');

// Récupérer les matches
db.all(`
    SELECT m.*, ht.team_name as home_team, at.team_name as away_team
    FROM matches m
    JOIN teams ht ON m.home_team_id = ht.team_id
    JOIN teams at ON m.away_team_id = at.team_id
    ORDER BY m.match_date DESC
    LIMIT 10
`, [], (err, rows) => {
    if (err) throw err;
    console.log(rows);
    db.close();
});
```

---

## 📊 Statistiques Disponibles

| Métrique | Couvert | Détails |
|----------|---------|---------|
| Résultats | ✅ | W/D/L complets |
| Buts | ✅ | Marqués et encaissés (45' et 90') |
| Tirs | ✅ | Totaux et cadrés |
| Fautes | ✅ | Par équipe |
| Corners | ✅ | Par équipe |
| Cartons | ✅ | Jaunes et rouges |
| Cotes | ✅ | Bet365 et agrégées |
| Équipes | ✅ | 23 clubs de Premier League |
| Arbitres | ✅ | 30 arbitres |
| Saisons | ✅ | 2024-2025 et 2025-2026 |

---

## 🔐 Intégrité des Données

- **Contraintes uniques:** Pas de matches dupliqués
- **Clés étrangères:** Toutes les relations sont respectées
- **Indexes:** Optimisés pour les requêtes courantes
- **Validations:** Vérifiées lors de l'importation

---

## 📝 Fichiers Fournis

```
/mnt/user-data/outputs/
├── football_matches.db          # 🗄️ Base de données SQLite
├── import_data.py              # 📥 Script d'importation
├── DATABASE_GUIDE.md           # 📖 Ce guide
├── API_EXAMPLES.py             # 🚀 Exemples d'utilisation Python
└── create_schema.sql           # 📋 DDL complet
```

---

## ⚠️ Notes Importants

- Base de données SQLite (pas de serveur requis)
- 760 matches disponibles
- Données jusqu'au 24 mai 2026
- Optimisée pour les requêtes analytiques

---

**Besoin d'aide?** Consultez les exemples dans `API_EXAMPLES.py` ou le script `import_data.py`
