-- 🏆 FOOTBALL APP - SCHÉMA SUPABASE COMPLET
-- Copier/coller tout ce code dans l'éditeur SQL Supabase

-- ============================================================================
-- 1. TABLES DE BASE
-- ============================================================================

-- Saisons
CREATE TABLE seasons (
  season_id SERIAL PRIMARY KEY,
  season_name TEXT UNIQUE NOT NULL,
  start_year INTEGER NOT NULL,
  end_year INTEGER NOT NULL,
  division TEXT NOT NULL,
  is_current BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Équipes
CREATE TABLE teams (
  team_id SERIAL PRIMARY KEY,
  team_name TEXT UNIQUE NOT NULL,
  short_name TEXT,
  logo_url TEXT, -- URL du logo depuis GitHub
  color_primary TEXT, -- Couleur primaire (hex: #RRGGBB)
  color_secondary TEXT, -- Couleur secondaire
  stadium_name TEXT,
  founded_year INTEGER,
  city TEXT,
  website TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Arbitres
CREATE TABLE referees (
  referee_id SERIAL PRIMARY KEY,
  referee_name TEXT UNIQUE NOT NULL,
  experience_years INTEGER,
  total_matches INTEGER DEFAULT 0,
  created_at TIMESTAMP DEFAULT NOW()
);

-- ============================================================================
-- 2. MATCHES & RÉSULTATS
-- ============================================================================

-- Matches joués
CREATE TABLE matches (
  match_id SERIAL PRIMARY KEY,
  season_id INTEGER NOT NULL REFERENCES seasons(season_id),
  match_date DATE NOT NULL,
  match_time TIME,
  home_team_id INTEGER NOT NULL REFERENCES teams(team_id),
  away_team_id INTEGER NOT NULL REFERENCES teams(team_id),
  referee_id INTEGER REFERENCES referees(referee_id),
  
  -- Résultats
  full_time_home_goals INTEGER,
  full_time_away_goals INTEGER,
  full_time_result TEXT, -- H (Home), A (Away), D (Draw)
  half_time_home_goals INTEGER,
  half_time_away_goals INTEGER,
  half_time_result TEXT,
  
  -- Statut du match
  match_status TEXT DEFAULT 'scheduled', -- scheduled, live, completed, postponed, cancelled
  attendance INTEGER,
  venue TEXT,
  
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  
  UNIQUE(season_id, match_date, home_team_id, away_team_id)
);

-- ============================================================================
-- 3. STATISTIQUES AVANCÉES
-- ============================================================================

-- Statistiques détaillées de chaque match
CREATE TABLE match_statistics (
  stat_id SERIAL PRIMARY KEY,
  match_id INTEGER NOT NULL UNIQUE REFERENCES matches(match_id) ON DELETE CASCADE,
  
  -- Tirs
  home_shots INTEGER,
  away_shots INTEGER,
  home_shots_on_target INTEGER,
  away_shots_on_target INTEGER,
  home_shot_accuracy DECIMAL(5,2), -- Pourcentage
  away_shot_accuracy DECIMAL(5,2),
  
  -- Possession
  home_possession DECIMAL(5,2), -- Pourcentage
  away_possession DECIMAL(5,2),
  
  -- Passes
  home_passes INTEGER,
  away_passes INTEGER,
  home_pass_accuracy DECIMAL(5,2),
  away_pass_accuracy DECIMAL(5,2),
  
  -- Défense
  home_fouls INTEGER,
  away_fouls INTEGER,
  home_offsides INTEGER,
  away_offsides INTEGER,
  home_tackles INTEGER,
  away_tackles INTEGER,
  home_interceptions INTEGER,
  away_interceptions INTEGER,
  home_clearances INTEGER,
  away_clearances INTEGER,
  
  -- Jeu de balle
  home_corners INTEGER,
  away_corners INTEGER,
  home_throw_ins INTEGER,
  away_throw_ins INTEGER,
  
  -- Cartons
  home_yellow_cards INTEGER,
  away_yellow_cards INTEGER,
  home_red_cards INTEGER,
  away_red_cards INTEGER,
  
  -- Autres
  home_saves INTEGER,
  away_saves INTEGER,
  home_blocked_shots INTEGER,
  away_blocked_shots INTEGER,
  
  created_at TIMESTAMP DEFAULT NOW()
);

-- ============================================================================
-- 4. COTES DE PARIS
-- ============================================================================

-- Cotes de différents bookmakers
CREATE TABLE betting_odds (
  odds_id SERIAL PRIMARY KEY,
  match_id INTEGER NOT NULL UNIQUE REFERENCES matches(match_id) ON DELETE CASCADE,
  bookmaker TEXT NOT NULL,
  home_win DECIMAL(10,2),
  draw DECIMAL(10,2),
  away_win DECIMAL(10,2),
  over_2_5 DECIMAL(10,2),
  under_2_5 DECIMAL(10,2),
  over_1_5 DECIMAL(10,2),
  under_1_5 DECIMAL(10,2),
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Cotes agrégées (min, max, moyenne)
CREATE TABLE aggregated_odds (
  agg_odds_id SERIAL PRIMARY KEY,
  match_id INTEGER NOT NULL UNIQUE REFERENCES matches(match_id) ON DELETE CASCADE,
  
  -- Cotes victoire
  max_home_win DECIMAL(10,2),
  min_home_win DECIMAL(10,2),
  avg_home_win DECIMAL(10,2),
  
  -- Cotes nul
  max_draw DECIMAL(10,2),
  min_draw DECIMAL(10,2),
  avg_draw DECIMAL(10,2),
  
  -- Cotes victoire away
  max_away_win DECIMAL(10,2),
  min_away_win DECIMAL(10,2),
  avg_away_win DECIMAL(10,2),
  
  -- Over/Under
  max_over_2_5 DECIMAL(10,2),
  min_over_2_5 DECIMAL(10,2),
  avg_over_2_5 DECIMAL(10,2),
  
  bookmakers_count INTEGER, -- Nombre de bookmakers
  created_at TIMESTAMP DEFAULT NOW()
);

-- ============================================================================
-- 5. STATISTIQUES PAR ÉQUIPE & SAISON
-- ============================================================================

-- Statistiques cumulées par équipe et saison
CREATE TABLE team_season_stats (
  team_season_id SERIAL PRIMARY KEY,
  team_id INTEGER NOT NULL REFERENCES teams(team_id),
  season_id INTEGER NOT NULL REFERENCES seasons(season_id),
  
  -- Matches
  matches_played INTEGER DEFAULT 0,
  wins INTEGER DEFAULT 0,
  draws INTEGER DEFAULT 0,
  losses INTEGER DEFAULT 0,
  
  -- Buts
  goals_for INTEGER DEFAULT 0,
  goals_against INTEGER DEFAULT 0,
  goal_difference INTEGER DEFAULT 0,
  
  -- Points
  points INTEGER DEFAULT 0,
  
  -- Statistiques avancées
  avg_goals_per_match DECIMAL(5,2),
  avg_goals_conceded DECIMAL(5,2),
  avg_possession DECIMAL(5,2),
  avg_shots DECIMAL(5,2),
  avg_shots_on_target DECIMAL(5,2),
  
  -- Home/Away
  home_matches INTEGER DEFAULT 0,
  home_wins INTEGER DEFAULT 0,
  home_draws INTEGER DEFAULT 0,
  home_losses INTEGER DEFAULT 0,
  away_matches INTEGER DEFAULT 0,
  away_wins INTEGER DEFAULT 0,
  away_draws INTEGER DEFAULT 0,
  away_losses INTEGER DEFAULT 0,
  
  -- Streaks
  current_streak TEXT, -- 'win' ou 'loss' ou 'draw'
  current_streak_count INTEGER DEFAULT 0,
  
  -- Forme récente (derniers 5 matches)
  form TEXT, -- Ex: "WDWWL"
  
  position INTEGER, -- Position au classement
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  
  UNIQUE(team_id, season_id)
);

-- ============================================================================
-- 6. PRÉDICTIONS & COMPARAISONS
-- ============================================================================

-- Modèle de prédictions (stocké avant le match)
CREATE TABLE predictions (
  prediction_id SERIAL PRIMARY KEY,
  match_id INTEGER NOT NULL REFERENCES matches(match_id) ON DELETE CASCADE,
  
  -- Infos de prédiction
  prediction_date TIMESTAMP NOT NULL,
  prediction_source TEXT, -- 'model_v1', 'model_v2', 'ensemble', etc.
  confidence_level DECIMAL(5,2), -- 0-100%
  
  -- Prédictions
  predicted_home_goals DECIMAL(5,2),
  predicted_away_goals DECIMAL(5,2),
  predicted_result TEXT, -- 'H', 'D', 'A'
  predicted_over_2_5 BOOLEAN,
  
  -- Probabilités
  home_win_probability DECIMAL(5,2), -- 0-100%
  draw_probability DECIMAL(5,2),
  away_win_probability DECIMAL(5,2),
  over_2_5_probability DECIMAL(5,2),
  
  -- Facteurs considérés
  factors_considered TEXT[], -- Array: 'form', 'head_to_head', 'injuries', etc.
  
  created_at TIMESTAMP DEFAULT NOW(),
  
  UNIQUE(match_id, prediction_source)
);

-- Résultats de prédictions vs réalité
CREATE TABLE prediction_accuracy (
  accuracy_id SERIAL PRIMARY KEY,
  prediction_id INTEGER NOT NULL UNIQUE REFERENCES predictions(prediction_id) ON DELETE CASCADE,
  match_id INTEGER NOT NULL REFERENCES matches(match_id) ON DELETE CASCADE,
  
  -- Comparaison
  was_correct BOOLEAN, -- La prédiction était-elle correcte?
  result_difference DECIMAL(5,2), -- Différence entre prédits et réels
  
  -- Évaluation
  accuracy_score DECIMAL(5,2), -- 0-100% de précision
  
  -- Analyse
  correct_winner BOOLEAN, -- Le gagnant était correct?
  correct_goals_prediction BOOLEAN, -- Le nombre de buts était proche?
  correct_over_under BOOLEAN, -- Over/Under correct?
  
  -- Notes
  notes TEXT,
  
  calculated_at TIMESTAMP DEFAULT NOW()
);

-- ============================================================================
-- 7. CALENDRIER & PROCHAINS MATCHES
-- ============================================================================

-- Prochains matches (vue facilitée)
CREATE TABLE upcoming_matches (
  upcoming_id SERIAL PRIMARY KEY,
  match_id INTEGER NOT NULL UNIQUE REFERENCES matches(match_id) ON DELETE CASCADE,
  
  -- Infos du calendrier
  days_until_match INTEGER, -- Nombre de jours avant le match
  week_number INTEGER, -- Numéro de la semaine
  
  -- Prédictions associées
  latest_prediction_id INTEGER REFERENCES predictions(prediction_id),
  
  -- Stats pour la prédiction
  home_team_form TEXT,
  away_team_form TEXT,
  home_recent_avg_goals DECIMAL(5,2),
  away_recent_avg_goals DECIMAL(5,2),
  
  -- Facteurs à considérer
  is_derby BOOLEAN DEFAULT FALSE, -- Duel local?
  home_advantage_factor DECIMAL(5,2),
  recent_head_to_head_result TEXT,
  
  -- Status
  is_live BOOLEAN DEFAULT FALSE,
  is_postponed BOOLEAN DEFAULT FALSE,
  
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- ============================================================================
-- 8. HEAD-TO-HEAD (Historique)
-- ============================================================================

-- Historique des affrontements entre deux équipes
CREATE TABLE head_to_head (
  h2h_id SERIAL PRIMARY KEY,
  team_1_id INTEGER NOT NULL REFERENCES teams(team_id),
  team_2_id INTEGER NOT NULL REFERENCES teams(team_id),
  season_id INTEGER NOT NULL REFERENCES seasons(season_id),
  
  -- Statistiques
  total_matches INTEGER,
  team_1_wins INTEGER,
  team_2_wins INTEGER,
  draws INTEGER,
  
  -- Buts
  team_1_goals_for INTEGER,
  team_2_goals_for INTEGER,
  
  -- Tendances
  last_result TEXT, -- Dernier résultat
  last_match_date DATE,
  
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  
  UNIQUE(team_1_id, team_2_id, season_id)
);

-- ============================================================================
-- 9. JOUEURS & BLESSURES (Optional - Pour futures features)
-- ============================================================================

CREATE TABLE players (
  player_id SERIAL PRIMARY KEY,
  team_id INTEGER NOT NULL REFERENCES teams(team_id),
  
  player_name TEXT NOT NULL,
  position TEXT, -- 'GK', 'DEF', 'MID', 'FWD'
  number INTEGER,
  birth_date DATE,
  nationality TEXT,
  
  created_at TIMESTAMP DEFAULT NOW()
);

-- Blessures et indisponibilités
CREATE TABLE player_injuries (
  injury_id SERIAL PRIMARY KEY,
  player_id INTEGER NOT NULL REFERENCES players(player_id),
  match_id INTEGER REFERENCES matches(match_id),
  
  injury_type TEXT,
  injury_date DATE,
  expected_return_date DATE,
  is_active BOOLEAN DEFAULT TRUE,
  
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- ============================================================================
-- 10. UTILISATEURS & PRÉDICTIONS PERSONNELLES (Optional)
-- ============================================================================

CREATE TABLE users (
  user_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT UNIQUE NOT NULL,
  username TEXT UNIQUE NOT NULL,
  
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Prédictions des utilisateurs
CREATE TABLE user_predictions (
  user_prediction_id SERIAL PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(user_id),
  match_id INTEGER NOT NULL REFERENCES matches(match_id),
  
  -- Prédictions de l'utilisateur
  predicted_result TEXT, -- 'H', 'D', 'A'
  predicted_home_goals INTEGER,
  predicted_away_goals INTEGER,
  
  -- Stats utilisateur
  is_correct BOOLEAN,
  points_earned INTEGER,
  
  created_at TIMESTAMP DEFAULT NOW(),
  
  UNIQUE(user_id, match_id)
);

-- ============================================================================
-- 11. INDEXES POUR PERFORMANCE
-- ============================================================================

-- Matches
CREATE INDEX idx_matches_season ON matches(season_id);
CREATE INDEX idx_matches_date ON matches(match_date);
CREATE INDEX idx_matches_teams ON matches(home_team_id, away_team_id);
CREATE INDEX idx_matches_status ON matches(match_status);

-- Team stats
CREATE INDEX idx_team_season ON team_season_stats(team_id, season_id);
CREATE INDEX idx_team_position ON team_season_stats(season_id, position);

-- Predictions
CREATE INDEX idx_predictions_match ON predictions(match_id);
CREATE INDEX idx_predictions_date ON predictions(prediction_date);
CREATE INDEX idx_predictions_source ON predictions(prediction_source);

-- Accuracy
CREATE INDEX idx_accuracy_prediction ON prediction_accuracy(prediction_id);
CREATE INDEX idx_accuracy_correct ON prediction_accuracy(was_correct);

-- Upcoming
CREATE INDEX idx_upcoming_days ON upcoming_matches(days_until_match);
CREATE INDEX idx_upcoming_live ON upcoming_matches(is_live);

-- Odds
CREATE INDEX idx_odds_match ON betting_odds(match_id);
CREATE INDEX idx_odds_bookmaker ON betting_odds(bookmaker);

-- ============================================================================
-- 12. ROW LEVEL SECURITY (RLS)
-- ============================================================================

-- Enable RLS
ALTER TABLE teams ENABLE ROW LEVEL SECURITY;
ALTER TABLE matches ENABLE ROW LEVEL SECURITY;
ALTER TABLE match_statistics ENABLE ROW LEVEL SECURITY;
ALTER TABLE predictions ENABLE ROW LEVEL SECURITY;
ALTER TABLE upcoming_matches ENABLE ROW LEVEL SECURITY;

-- Policies - Lecture publique
CREATE POLICY "Public read - teams" ON teams FOR SELECT USING (true);
CREATE POLICY "Public read - matches" ON matches FOR SELECT USING (true);
CREATE POLICY "Public read - match_stats" ON match_statistics FOR SELECT USING (true);
CREATE POLICY "Public read - predictions" ON predictions FOR SELECT USING (true);
CREATE POLICY "Public read - upcoming" ON upcoming_matches FOR SELECT USING (true);
CREATE POLICY "Public read - odds" ON betting_odds FOR SELECT USING (true);

-- ============================================================================
-- 13. VIEWS UTILES
-- ============================================================================

-- Vue: Classement actuel
CREATE VIEW current_standings AS
SELECT 
  tss.position,
  t.team_id,
  t.team_name,
  t.logo_url,
  t.color_primary,
  tss.matches_played,
  tss.wins,
  tss.draws,
  tss.losses,
  tss.goals_for,
  tss.goals_against,
  tss.goal_difference,
  tss.points,
  tss.form,
  tss.current_streak,
  s.season_name
FROM team_season_stats tss
JOIN teams t ON tss.team_id = t.team_id
JOIN seasons s ON tss.season_id = s.season_id
WHERE s.is_current = TRUE
ORDER BY tss.position;

-- Vue: Prochains matches avec prédictions
CREATE VIEW upcoming_with_predictions AS
SELECT 
  m.match_id,
  m.match_date,
  m.match_time,
  ht.team_name as home_team,
  ht.logo_url as home_logo,
  at.team_name as away_team,
  at.logo_url as away_logo,
  um.days_until_match,
  p.predicted_result,
  p.home_win_probability,
  p.draw_probability,
  p.away_win_probability,
  p.confidence_level,
  agg.avg_home_win,
  agg.avg_draw,
  agg.avg_away_win
FROM matches m
JOIN upcoming_matches um ON m.match_id = um.match_id
JOIN teams ht ON m.home_team_id = ht.team_id
JOIN teams at ON m.away_team_id = at.team_id
LEFT JOIN predictions p ON m.match_id = p.match_id
LEFT JOIN aggregated_odds agg ON m.match_id = agg.match_id
WHERE m.match_status = 'scheduled'
ORDER BY m.match_date;

-- Vue: Précision des prédictions
CREATE VIEW prediction_stats AS
SELECT 
  p.prediction_source,
  COUNT(*) as total_predictions,
  SUM(CASE WHEN pa.was_correct THEN 1 ELSE 0 END) as correct,
  ROUND(AVG(CASE WHEN pa.was_correct THEN 100 ELSE 0 END), 2) as accuracy_percentage,
  AVG(pa.accuracy_score) as avg_accuracy_score
FROM predictions p
LEFT JOIN prediction_accuracy pa ON p.prediction_id = pa.prediction_id
GROUP BY p.prediction_source;

-- Vue: Performance des équipes à domicile vs extérieur
CREATE VIEW team_home_away_comparison AS
SELECT 
  t.team_id,
  t.team_name,
  t.logo_url,
  
  -- Home stats
  tss.home_matches,
  tss.home_wins,
  tss.home_draws,
  tss.home_losses,
  ROUND((tss.home_wins::FLOAT / NULLIF(tss.home_matches, 0) * 100), 2) as home_win_rate,
  
  -- Away stats
  tss.away_matches,
  tss.away_wins,
  tss.away_draws,
  tss.away_losses,
  ROUND((tss.away_wins::FLOAT / NULLIF(tss.away_matches, 0) * 100), 2) as away_win_rate
FROM team_season_stats tss
JOIN teams t ON tss.team_id = t.team_id
ORDER BY home_win_rate DESC;

-- ============================================================================
-- 14. FONCTIONS UTILES
-- ============================================================================

-- Fonction: Mettre à jour les stats d'une équipe après un match
CREATE OR REPLACE FUNCTION update_team_stats_after_match(match_id_param INTEGER)
RETURNS VOID AS $$
BEGIN
  -- Cette fonction serait exécutée après chaque match
  -- Elle met à jour les stats dans team_season_stats
  
  -- À implémenter selon les besoins spécifiques
END;
$$ LANGUAGE plpgsql;

-- ============================================================================
-- 15. INSÉRER LES ÉQUIPES
-- ============================================================================

INSERT INTO teams (team_id, team_name, short_name, logo_url, color_primary, color_secondary, city) VALUES
(1, 'Arsenal', 'ARS', 'https://raw.githubusercontent.com/filipstachura/football-data/main/teams/logos/Arsenal.svg', '#EF0107', '#FFFFFF', 'London'),
(2, 'Aston Villa', 'AVL', 'https://raw.githubusercontent.com/filipstachura/football-data/main/teams/logos/Aston%20Villa.svg', '#95BFE5', '#000000', 'Birmingham'),
(3, 'Bournemouth', 'BOU', 'https://raw.githubusercontent.com/filipstachura/football-data/main/teams/logos/Bournemouth.svg', '#DA291C', '#000000', 'Bournemouth'),
(4, 'Brentford', 'BRE', 'https://raw.githubusercontent.com/filipstachura/football-data/main/teams/logos/Brentford.svg', '#B41D27', '#FFFFFF', 'London'),
(5, 'Brighton', 'BHA', 'https://raw.githubusercontent.com/filipstachura/football-data/main/teams/logos/Brighton.svg', '#0087DC', '#FFFFFF', 'Brighton'),
(6, 'Burnley', 'BUR', 'https://raw.githubusercontent.com/filipstachura/football-data/main/teams/logos/Burnley.svg', '#6C1D45', '#FFFFFF', 'Burnley'),
(7, 'Chelsea', 'CHE', 'https://raw.githubusercontent.com/filipstachura/football-data/main/teams/logos/Chelsea.svg', '#0451BA', '#FFFFFF', 'London'),
(8, 'Crystal Palace', 'CRY', 'https://raw.githubusercontent.com/filipstachura/football-data/main/teams/logos/Crystal%20Palace.svg', '#1B50BE', '#C7031E', 'London'),
(9, 'Everton', 'EVE', 'https://raw.githubusercontent.com/filipstachura/football-data/main/teams/logos/Everton.svg', '#003DA5', '#FFFFFF', 'Liverpool'),
(10, 'Fulham', 'FUL', 'https://raw.githubusercontent.com/filipstachura/football-data/main/teams/logos/Fulham.svg', '#000000', '#FFFFFF', 'London'),
(11, 'Ipswich', 'IPS', 'https://raw.githubusercontent.com/filipstachura/football-data/main/teams/logos/Ipswich.svg', '#0048A4', '#FFFFFF', 'Ipswich'),
(12, 'Leeds', 'LEE', 'https://raw.githubusercontent.com/filipstachura/football-data/main/teams/logos/Leeds.svg', '#FFCD00', '#FFFFFF', 'Leeds'),
(13, 'Leicester', 'LEI', 'https://raw.githubusercontent.com/filipstachura/football-data/main/teams/logos/Leicester.svg', '#003DA5', '#FFFFFF', 'Leicester'),
(14, 'Liverpool', 'LIV', 'https://raw.githubusercontent.com/filipstachura/football-data/main/teams/logos/Liverpool.svg', '#C8102E', '#FFFFFF', 'Liverpool'),
(15, 'Man City', 'MCI', 'https://raw.githubusercontent.com/filipstachura/football-data/main/teams/logos/Man%20City.svg', '#6CABDE', '#FFF200', 'Manchester'),
(16, 'Man United', 'MUN', 'https://raw.githubusercontent.com/filipstachura/football-data/main/teams/logos/Man%20United.svg', '#DA291C', '#FFF200', 'Manchester'),
(17, 'Newcastle', 'NEW', 'https://raw.githubusercontent.com/filipstachura/football-data/main/teams/logos/Newcastle.svg', '#241F20', '#FFFFFF', 'Newcastle'),
(18, 'Nott''m Forest', 'NFO', 'https://raw.githubusercontent.com/filipstachura/football-data/main/teams/logos/Nottm%20Forest.svg', '#D91828', '#FFFFFF', 'Nottingham'),
(19, 'Southampton', 'SOU', 'https://raw.githubusercontent.com/filipstachura/football-data/main/teams/logos/Southampton.svg', '#130C0E', '#FFFFFF', 'Southampton'),
(20, 'Sunderland', 'SUN', 'https://raw.githubusercontent.com/filipstachura/football-data/main/teams/logos/Sunderland.svg', '#EB6E1F', '#000000', 'Sunderland'),
(21, 'Tottenham', 'TOT', 'https://raw.githubusercontent.com/filipstachura/football-data/main/teams/logos/Tottenham.svg', '#132257', '#FFFFFF', 'London'),
(22, 'West Ham', 'WHU', 'https://raw.githubusercontent.com/filipstachura/football-data/main/teams/logos/West%20Ham.svg', '#7D2C47', '#FFFFFF', 'London'),
(23, 'Wolves', 'WOL', 'https://raw.githubusercontent.com/filipstachura/football-data/main/teams/logos/Wolves.svg', '#FDB913', '#000000', 'Wolverhampton');

-- ============================================================================
-- 16. INSÉRER LES SAISONS
-- ============================================================================

INSERT INTO seasons (season_id, season_name, start_year, end_year, division, is_current) VALUES
(1, '2024-2025', 2024, 2025, 'E0', TRUE),
(2, '2025-2026', 2025, 2026, 'E0', FALSE);

-- ============================================================================
-- 17. CRÉER LES TRIGGERS (Optional - Pour automatisation)
-- ============================================================================

-- Trigger: Mettre à jour updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_matches_updated_at BEFORE UPDATE ON matches
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_team_stats_updated_at BEFORE UPDATE ON team_season_stats
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ============================================================================
-- 18. PERMISSIONS & SECURITY
-- ============================================================================

-- Public can read everything
GRANT SELECT ON ALL TABLES IN SCHEMA public TO anon, authenticated;

-- Admins can do everything (setup manually in Supabase)
-- GRANT ALL ON ALL TABLES IN SCHEMA public TO authenticated;

-- ============================================================================
-- DONE! 🎉
-- ============================================================================
-- La base de données est maintenant prête à l'emploi!
--
-- PROCHAINES ÉTAPES:
-- 1. Importer les données des matches depuis football_matches.db (SQLite)
-- 2. Remplir les tables match_statistics avec les stats
-- 3. Ajouter les cotes de paris
-- 4. Créer les prédictions initiales
-- 5. Lancer l'app Next.js!
