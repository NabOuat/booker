# 🏗️ Architecture & Intégration

Guide pour intégrer la base de données football dans votre application

---

## 📐 Architecture Générale

```
┌─────────────────────────────────────────────────────────┐
│                    VOTRE APPLICATION                      │
│  (Web, Mobile, Desktop, Analysis, ML, API, etc.)         │
└────────────────┬────────────────────────────────────────┘
                 │
                 │ SQL Queries / ORM / API Calls
                 │
┌────────────────▼────────────────────────────────────────┐
│              DATABASE ACCESS LAYER                        │
│  • Python (sqlite3, SQLAlchemy, Pandas)                  │
│  • Node.js (sqlite3, Sequelize)                          │
│  • Java (JDBC, Hibernate)                                │
│  • Any language with SQLite support                      │
└────────────────┬────────────────────────────────────────┘
                 │
                 │ Native SQLite Protocol
                 │
┌────────────────▼────────────────────────────────────────┐
│           football_matches.db (SQLite)                    │
│  • 760 Matches                                            │
│  • 23 Teams                                               │
│  • 30 Referees                                            │
│  • Statistics, Odds, Season Info                          │
└─────────────────────────────────────────────────────────┘
```

---

## 🏛️ Patterns d'Intégration

### 1️⃣ Modèle Direct (Simple)

**Pour:** Scripts, analysis, petites apps

```python
import sqlite3

conn = sqlite3.connect('/mnt/user-data/outputs/football_matches.db')
cursor = conn.cursor()

# Direct queries
cursor.execute('SELECT * FROM matches LIMIT 10')
data = cursor.fetchall()

conn.close()
```

**Pros:** Léger, facile  
**Cons:** Pas de abstraction, SQL en dur

---

### 2️⃣ Modèle Class-Based (Recommandé)

**Pour:** Applications de taille moyenne

```python
from API_EXAMPLES import FootballDB

db = FootballDB()

# Utilisation
matches = db.get_matches(limit=10)
standings = db.get_team_stats('2024-2025')
details = db.get_match_details(1)

db.close()
```

**Pros:** Réutilisable, maintenable  
**Cons:** Nécessite la classe FootballDB

---

### 3️⃣ Modèle API (Scalable)

**Pour:** Applications web, services distribués

```
┌─────────────────┐
│   Client        │  (Web, Mobile, Desktop)
└────────┬────────┘
         │
         │ HTTP/REST
         │
┌────────▼────────────────────┐
│   API Server                │
│  • FastAPI / Flask / Django │
│  • Express.js / Go / Rust   │
│  • Gère les requêtes        │
└────────┬────────────────────┘
         │
         │ SQL
         │
┌────────▼────────────────────┐
│   football_matches.db       │
└─────────────────────────────┘
```

**Python/FastAPI Example:**

```python
from fastapi import FastAPI
from API_EXAMPLES import FootballDB

app = FastAPI()
db = FootballDB()

@app.get("/api/matches")
async def get_matches(limit: int = 10):
    return db.get_matches(limit)

@app.get("/api/standings/{season}")
async def get_standings(season: str):
    return db.get_team_stats(season)

@app.get("/api/match/{match_id}")
async def get_match(match_id: int):
    return db.get_match_details(match_id)
```

**Pros:** Scalable, distribué, sécurisé  
**Cons:** Plus complexe, nécessite un serveur

---

### 4️⃣ Modèle ORM (Enterprise)

**Pour:** Applications complexes, migrations

```python
from sqlalchemy import create_engine, Column, Integer, String
from sqlalchemy.ext.declarative import declarative_base

# Setup
engine = create_engine('sqlite:////mnt/user-data/outputs/football_matches.db')
Base = declarative_base()

# Define models
class Team(Base):
    __tablename__ = 'teams'
    team_id = Column(Integer, primary_key=True)
    team_name = Column(String)

class Match(Base):
    __tablename__ = 'matches'
    match_id = Column(Integer, primary_key=True)
    # ... other columns

# Use
from sqlalchemy.orm import sessionmaker
Session = sessionmaker(bind=engine)
session = Session()

teams = session.query(Team).all()
matches = session.query(Match).filter(Match.season_id == 1).limit(10)
```

**Pros:** Type-safe, migrations, relationships  
**Cons:** Overhead, learning curve

---

## 🔗 Patterns de Connexion

### Connexion Unique (Singleton)

```python
class DatabaseConnection:
    _instance = None
    
    def __new__(cls):
        if cls._instance is None:
            cls._instance = super().__new__(cls)
            cls._instance.conn = sqlite3.connect(DB_PATH)
        return cls._instance

db = DatabaseConnection()
```

### Connexion Poolée

```python
from sqlalchemy import create_engine

# Pool de connexions
engine = create_engine(
    'sqlite:////mnt/user-data/outputs/football_matches.db',
    poolclass=StaticPool,  # SQLite requires StaticPool
    connect_args={'check_same_thread': False}
)
```

### Connexion Asynchrone

```python
import aiosqlite

async def get_matches():
    async with aiosqlite.connect(DB_PATH) as db:
        async with db.execute('SELECT * FROM matches LIMIT 10') as cursor:
            return await cursor.fetchall()
```

---

## 🔒 Sécurité

### ✅ DO

```python
# Parameterized queries
cursor.execute('SELECT * FROM teams WHERE team_name = ?', (team_name,))

# ORM
Team.query.filter_by(team_name=team_name).first()
```

### ❌ DON'T

```python
# SQL Injection vulnerability!
cursor.execute(f"SELECT * FROM teams WHERE team_name = '{team_name}'")

# String formatting
query = f"SELECT * FROM matches WHERE match_id = {match_id}"
```

---

## 📦 Déploiement

### Insérer la BDD dans votre projet

```bash
# Option 1: Copier le fichier
cp /mnt/user-data/outputs/football_matches.db /path/to/your/project/data/

# Option 2: Inclure dans Docker
FROM python:3.9
COPY football_matches.db /app/data/
WORKDIR /app
```

### Docker Compose

```yaml
version: '3.8'
services:
  app:
    build: .
    volumes:
      - ./data:/app/data
    ports:
      - "8000:8000"
```

### Dockerfile

```dockerfile
FROM python:3.9-slim

WORKDIR /app

# Copier la BDD
COPY football_matches.db /app/data/

# Installer les dépendances
COPY requirements.txt .
RUN pip install -r requirements.txt

# Lancer l'app
COPY . .
CMD ["python", "app.py"]
```

---

## 📊 Performance & Optimisation

### Index Actuels

```sql
CREATE INDEX idx_matches_season ON matches(season_id)
CREATE INDEX idx_matches_date ON matches(match_date)
CREATE INDEX idx_matches_teams ON matches(home_team_id, away_team_id)
CREATE INDEX idx_matches_result ON matches(full_time_result)
CREATE INDEX idx_betting_bookmaker ON betting_odds(bookmaker)
CREATE INDEX idx_team_season ON team_season_stats(team_id, season_id)
```

### Ajouter des Index Personnalisés

```sql
-- Pour les recherches d'équipe rapides
CREATE INDEX idx_team_name ON teams(team_name)

-- Pour les filtres de saison
CREATE INDEX idx_match_season_date ON matches(season_id, match_date)

-- Pour les agrégations
CREATE INDEX idx_stats_match ON match_statistics(match_id)
```

### Requête Optimisée

```sql
-- ❌ Lent (sans index)
SELECT * FROM matches 
WHERE STRFTIME('%Y-%m', match_date) = '2024-08'

-- ✅ Rapide (avec index sur match_date)
SELECT * FROM matches 
WHERE match_date >= '2024-08-01' 
AND match_date < '2024-09-01'
```

---

## 🧪 Testing

### Unit Tests

```python
import unittest
from API_EXAMPLES import FootballDB

class TestFootballDB(unittest.TestCase):
    def setUp(self):
        self.db = FootballDB()
    
    def tearDown(self):
        self.db.close()
    
    def test_get_matches(self):
        matches = self.db.get_matches(limit=5)
        self.assertEqual(len(matches), 5)
    
    def test_get_team_stats(self):
        stats = self.db.get_team_stats('2024-2025')
        self.assertGreater(len(stats), 0)
    
    def test_match_details(self):
        details = self.db.get_match_details(1)
        self.assertIsNotNone(details)
        self.assertIn('home_team', details)

if __name__ == '__main__':
    unittest.main()
```

### Integration Tests

```python
def test_full_workflow():
    db = FootballDB()
    
    # 1. Récupérer les matches
    matches = db.get_matches(limit=1)
    assert len(matches) == 1
    
    # 2. Récupérer les détails
    match = matches[0]
    details = db.get_match_details(match['match_id'])
    assert details is not None
    
    # 3. Vérifier les statistiques
    assert details['home_shots'] >= 0
    assert details['away_shots'] >= 0
    
    db.close()
```

---

## 🚀 Scaling

### Pour 10k+ matches

1. **Migrer vers PostgreSQL/MySQL**
   ```python
   # SQLite → PostgreSQL
   from sqlalchemy import create_engine
   
   pg_engine = create_engine('postgresql://user:pass@localhost/football')
   sqlite_engine = create_engine('sqlite:///football_matches.db')
   # Migrer...
   ```

2. **Ajouter du caching**
   ```python
   from functools import lru_cache
   
   @lru_cache(maxsize=100)
   def get_team_stats(season):
       # Cached for 1 hour
       return db.get_team_stats(season)
   ```

3. **Partitionner les données**
   ```sql
   -- Par saison
   CREATE TABLE matches_2024_2025 PARTITION OF matches
   WHERE season_id = 1
   ```

---

## 📈 Monitoring

### Vérifier l'intégrité

```python
def check_db_integrity():
    cursor = db.cursor()
    
    # Vérifier les tables
    cursor.execute(
        "SELECT name FROM sqlite_master WHERE type='table'"
    )
    tables = cursor.fetchall()
    print(f"✓ {len(tables)} tables")
    
    # Vérifier les enregistrements
    cursor.execute("SELECT COUNT(*) FROM matches")
    matches_count = cursor.fetchone()[0]
    print(f"✓ {matches_count} matches")
    
    # Vérifier l'intégrité
    cursor.execute("PRAGMA integrity_check")
    result = cursor.fetchone()[0]
    print(f"✓ {result}")
```

### Profiler les requêtes

```python
import time

def profile_query(query):
    start = time.time()
    cursor = db.cursor()
    cursor.execute(query)
    results = cursor.fetchall()
    elapsed = time.time() - start
    
    print(f"Query took {elapsed:.3f}s")
    print(f"Returned {len(results)} rows")
    return results
```

---

## 📚 Technologies Recommandées

| Cas d'Usage | Tech Stack |
|------------|-----------|
| **Python Script** | sqlite3, Pandas |
| **Web App** | FastAPI/Flask + SQLAlchemy |
| **Mobile** | SQLite native + API wrapper |
| **Data Science** | Jupyter + Pandas + SQLAlchemy |
| **Real-time Dashboard** | Vue/React + FastAPI + WebSocket |
| **Enterprise** | PostgreSQL + Django ORM |

---

## 🎯 Checklist d'Intégration

- [ ] Copier `football_matches.db` dans le projet
- [ ] Installer les dépendances (`sqlite3`, `pandas`, etc.)
- [ ] Tester la connexion
- [ ] Implémenter une classe/module d'accès
- [ ] Ajouter des tests unitaires
- [ ] Documenter les requêtes utilisées
- [ ] Configurer le caching si nécessaire
- [ ] Monitorer les performances
- [ ] Planifier la migration si scaling requis

---

**Besoin d'aide?** Consulter `API_EXAMPLES.py` pour les patterns courants.
