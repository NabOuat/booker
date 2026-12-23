#!/usr/bin/env python3
"""
Football Database - Exemples d'utilisation Python

Exemples pour accéder et analyser les données de la base de données football
"""

import sqlite3
import pandas as pd
from typing import List, Dict, Tuple

DB_PATH = '/mnt/user-data/outputs/football_matches.db'


class FootballDB:
    """Classe pour faciliter l'accès à la base de données football"""
    
    def __init__(self, db_path: str = DB_PATH):
        self.db_path = db_path
        self.conn = None
    
    def connect(self):
        """Établir la connexion"""
        self.conn = sqlite3.connect(self.db_path)
        self.conn.row_factory = sqlite3.Row
        return self.conn.cursor()
    
    def close(self):
        """Fermer la connexion"""
        if self.conn:
            self.conn.close()
    
    def get_matches(self, limit: int = 10) -> List[Dict]:
        """Récupérer les derniers matches"""
        cursor = self.connect()
        cursor.execute('''
            SELECT 
                m.match_id,
                m.match_date,
                ht.team_name as home_team,
                at.team_name as away_team,
                m.full_time_home_goals,
                m.full_time_away_goals,
                m.full_time_result
            FROM matches m
            JOIN teams ht ON m.home_team_id = ht.team_id
            JOIN teams at ON m.away_team_id = at.team_id
            ORDER BY m.match_date DESC
            LIMIT ?
        ''', (limit,))
        
        results = [dict(row) for row in cursor.fetchall()]
        self.close()
        return results
    
    def get_team_matches(self, team_name: str) -> List[Dict]:
        """Récupérer tous les matches d'une équipe"""
        cursor = self.connect()
        cursor.execute('''
            SELECT 
                m.match_date,
                CASE WHEN m.home_team_id = t.team_id THEN at.team_name 
                     ELSE ht.team_name END as opponent,
                CASE WHEN m.home_team_id = t.team_id THEN 'Home' 
                     ELSE 'Away' END as location,
                CASE WHEN m.home_team_id = t.team_id THEN m.full_time_home_goals 
                     ELSE m.full_time_away_goals END as goals_for,
                CASE WHEN m.home_team_id = t.team_id THEN m.full_time_away_goals 
                     ELSE m.full_time_home_goals END as goals_against,
                m.full_time_result,
                r.referee_name
            FROM matches m
            JOIN teams t ON (m.home_team_id = t.team_id OR m.away_team_id = t.team_id)
            JOIN teams ht ON m.home_team_id = ht.team_id
            JOIN teams at ON m.away_team_id = at.team_id
            LEFT JOIN referees r ON m.referee_id = r.referee_id
            WHERE t.team_name = ?
            ORDER BY m.match_date DESC
        ''', (team_name,))
        
        results = [dict(row) for row in cursor.fetchall()]
        self.close()
        return results
    
    def get_team_stats(self, season: str) -> List[Dict]:
        """Récupérer le classement d'une saison"""
        cursor = self.connect()
        cursor.execute('''
            SELECT 
                ROW_NUMBER() OVER (ORDER BY tss.points DESC, tss.goal_difference DESC) as position,
                t.team_name,
                tss.matches_played,
                tss.wins,
                tss.draws,
                tss.losses,
                tss.goals_for,
                tss.goals_against,
                tss.goal_difference,
                tss.points
            FROM team_season_stats tss
            JOIN teams t ON tss.team_id = t.team_id
            JOIN seasons s ON tss.season_id = s.season_id
            WHERE s.season_name = ?
            ORDER BY tss.points DESC, tss.goal_difference DESC
        ''', (season,))
        
        results = [dict(row) for row in cursor.fetchall()]
        self.close()
        return results
    
    def get_match_details(self, match_id: int) -> Dict:
        """Récupérer les détails complets d'un match"""
        cursor = self.connect()
        cursor.execute('''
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
                m.half_time_home_goals,
                m.half_time_away_goals,
                r.referee_name,
                ms.home_shots,
                ms.away_shots,
                ms.home_shots_on_target,
                ms.away_shots_on_target,
                ms.home_fouls,
                ms.away_fouls,
                ms.home_corners,
                ms.away_corners,
                ms.home_yellow_cards,
                ms.away_yellow_cards,
                ms.home_red_cards,
                ms.away_red_cards,
                bo.home_win,
                bo.draw,
                bo.away_win,
                agg.avg_home_win,
                agg.avg_draw,
                agg.avg_away_win
            FROM matches m
            JOIN seasons s ON m.season_id = s.season_id
            JOIN teams ht ON m.home_team_id = ht.team_id
            JOIN teams at ON m.away_team_id = at.team_id
            LEFT JOIN referees r ON m.referee_id = r.referee_id
            LEFT JOIN match_statistics ms ON m.match_id = ms.match_id
            LEFT JOIN betting_odds bo ON m.match_id = bo.match_id
            LEFT JOIN aggregated_odds agg ON m.match_id = agg.match_id
            WHERE m.match_id = ?
        ''', (match_id,))
        
        row = cursor.fetchone()
        self.close()
        return dict(row) if row else None
    
    def get_home_away_stats(self) -> Dict:
        """Comparer les stats domicile/extérieur"""
        cursor = self.connect()
        cursor.execute('''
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
        ''')
        
        results = {row['location']: dict(row) for row in cursor.fetchall()}
        self.close()
        return results
    
    def get_high_scoring_matches(self, min_goals: int = 5) -> List[Dict]:
        """Matches avec beaucoup de buts"""
        cursor = self.connect()
        cursor.execute('''
            SELECT 
                m.match_date,
                ht.team_name as home_team,
                at.team_name as away_team,
                m.full_time_home_goals,
                m.full_time_away_goals,
                m.full_time_home_goals + m.full_time_away_goals as total_goals
            FROM matches m
            JOIN teams ht ON m.home_team_id = ht.team_id
            JOIN teams at ON m.away_team_id = at.team_id
            WHERE m.full_time_home_goals + m.full_time_away_goals >= ?
            ORDER BY total_goals DESC
        ''', (min_goals,))
        
        results = [dict(row) for row in cursor.fetchall()]
        self.close()
        return results
    
    def get_to_pandas_df(self, query: str) -> pd.DataFrame:
        """Exécuter une requête et retourner un DataFrame Pandas"""
        conn = sqlite3.connect(self.db_path)
        df = pd.read_sql_query(query, conn)
        conn.close()
        return df


# ============================================================================
# EXEMPLES D'UTILISATION
# ============================================================================

if __name__ == '__main__':
    db = FootballDB()
    
    print("=" * 80)
    print("🏆 EXEMPLES D'UTILISATION - BASE DE DONNÉES FOOTBALL")
    print("=" * 80)
    
    # EXEMPLE 1: Derniers matches
    print("\n📅 EXEMPLE 1: Les 5 derniers matches")
    print("-" * 80)
    matches = db.get_matches(limit=5)
    for match in matches:
        print(f"{match['match_date']}: {match['home_team']} {match['full_time_home_goals']}-"
              f"{match['full_time_away_goals']} {match['away_team']} [{match['full_time_result']}]")
    
    # EXEMPLE 2: Matches d'une équipe
    print("\n\n🔴 EXEMPLE 2: Matches d'Arsenal")
    print("-" * 80)
    arsenal_matches = db.get_team_matches('Arsenal')
    for match in arsenal_matches[:5]:
        result = "✓ WIN" if (match['location'] == 'Home' and match['full_time_result'] == 'H') or \
                            (match['location'] == 'Away' and match['full_time_result'] == 'A') else \
                 "✗ LOSS" if (match['location'] == 'Home' and match['full_time_result'] == 'A') or \
                             (match['location'] == 'Away' and match['full_time_result'] == 'H') else \
                 "= DRAW"
        print(f"{match['match_date']} ({match['location']}): vs {match['opponent']} {match['goals_for']}-"
              f"{match['goals_against']} {result}")
    
    # EXEMPLE 3: Classement
    print("\n\n🏅 EXEMPLE 3: Top 5 du classement 2024-2025")
    print("-" * 80)
    standings = db.get_team_stats('2024-2025')
    print(f"{'Pos':<4} {'Équipe':<20} {'J':<3} {'G':<3} {'N':<3} {'P':<3} {'BP':<3} {'BC':<3} {'Diff':<5} {'Pts':<3}")
    print("-" * 80)
    for team in standings[:5]:
        print(f"{team['position']:<4} {team['team_name']:<20} {team['matches_played']:<3} "
              f"{team['wins']:<3} {team['draws']:<3} {team['losses']:<3} {team['goals_for']:<3} "
              f"{team['goals_against']:<3} {team['goal_difference']:<5} {team['points']:<3}")
    
    # EXEMPLE 4: Détails d'un match
    print("\n\n📊 EXEMPLE 4: Détails d'un match (Match #1)")
    print("-" * 80)
    match_details = db.get_match_details(1)
    if match_details:
        print(f"Date: {match_details['match_date']}")
        print(f"Équipes: {match_details['home_team']} vs {match_details['away_team']}")
        print(f"Résultat FT: {match_details['full_time_home_goals']}-{match_details['full_time_away_goals']}")
        print(f"Résultat MT: {match_details['half_time_home_goals']}-{match_details['half_time_away_goals']}")
        print(f"Arbitre: {match_details['referee_name']}")
        print(f"\nStatistiques:")
        print(f"  Tirs: {match_details['home_team']} {match_details['home_shots']} - "
              f"{match_details['away_shots']} {match_details['away_team']}")
        print(f"  Tirs cadrés: {match_details['home_shots_on_target']} - "
              f"{match_details['away_shots_on_target']}")
        print(f"  Corners: {match_details['home_corners']} - {match_details['away_corners']}")
        print(f"  Cartons jaunes: {match_details['home_yellow_cards']} - "
              f"{match_details['away_yellow_cards']}")
        print(f"\nCotes Bet365: {match_details['home_team']} {match_details['home_win']} - "
              f"Draw {match_details['draw']} - {match_details['away_team']} "
              f"{match_details['away_win']}")
    
    # EXEMPLE 5: Comparaison Domicile/Extérieur
    print("\n\n🏠 EXEMPLE 5: Performance Domicile vs Extérieur")
    print("-" * 80)
    home_away = db.get_home_away_stats()
    for location, stats in home_away.items():
        win_pct = (stats['wins'] / stats['matches'] * 100) if stats['matches'] > 0 else 0
        print(f"{location}:")
        print(f"  Matches: {stats['matches']}")
        print(f"  W-D-L: {stats['wins']}-{stats['draws']}-{stats['losses']}")
        print(f"  Taux victoire: {win_pct:.1f}%")
        print(f"  Buts marqués/encaissés: {stats['avg_goals_for']}/{stats['avg_goals_against']}")
    
    # EXEMPLE 6: Matches à gros score
    print("\n\n⚽ EXEMPLE 6: Matches avec 5+ buts")
    print("-" * 80)
    high_scoring = db.get_high_scoring_matches(min_goals=5)
    for match in high_scoring[:5]:
        print(f"{match['match_date']}: {match['home_team']} {match['full_time_home_goals']}-"
              f"{match['full_time_away_goals']} {match['away_team']} "
              f"(Total: {match['total_goals']} buts)")
    
    # EXEMPLE 7: Pandas DataFrame
    print("\n\n📈 EXEMPLE 7: Utiliser Pandas pour l'analyse")
    print("-" * 80)
    query = '''
        SELECT 
            s.season_name,
            m.full_time_result,
            COUNT(*) as count,
            AVG(m.full_time_home_goals + m.full_time_away_goals) as avg_goals
        FROM matches m
        JOIN seasons s ON m.season_id = s.season_id
        GROUP BY s.season_name, m.full_time_result
    '''
    df = db.get_to_pandas_df(query)
    print("\nRésultats par saison:")
    print(df.to_string(index=False))
    
    print("\n" + "=" * 80)
    print("✅ Exemples terminés!")
    print("=" * 80)
