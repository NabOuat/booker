#!/usr/bin/env python3
"""
🏆 FOOTBALL DATA LOADER PRO - Tkinter GUI
Application pour charger les données Excel et les logos depuis ZIP vers Supabase
"""

import tkinter as tk
from tkinter import filedialog, messagebox, ttk, scrolledtext
import pandas as pd
import psycopg2
from psycopg2.extras import execute_values
import zipfile
import os
import io
import re
import requests
from pathlib import Path
from typing import Optional, List, Dict, Tuple
import threading
from datetime import datetime
import json
from PIL import Image, ImageTk

# ============================================================================
# CONFIGURATION
# ============================================================================

SUPABASE_CONFIG = {
    'host': 'aws-1-eu-west-2.pooler.supabase.com',
    'database': 'postgres',
    'user': 'postgres.suyvgxxraytfbwzzqfdy',
    'password': 'Booker.NIAKO.',
    'port': 5432,
    # Utilisés uniquement pour l'upload de logos vers Supabase Storage (API HTTP, pas Postgres).
    # ⚠️ Ne jamais committer ce fichier avec la vraie clé service_role dans un dépôt partagé.
    'project_url': 'https://suyvgxxraytfbwzzqfdy.supabase.co',
    'service_role_key': 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InN1eXZneHhyYXl0ZmJ3enpxZmR5Iiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc4MzQxMjExNSwiZXhwIjoyMDk4OTg4MTE1fQ.Dw2oOVXW--uTSoJqHcFpaH5coFVD8UrcSyCnV0LYzPg',
}

# Zips football-logos.cc présents dans img/ -> (pays / groupe, nom lisible de la compétition)
LOGO_ZIP_INFO = {
    'english-premier-league-2026-2027.football-logos.cc.zip': ('England', 'Premier League'),
    'england-efl-championship-2026-2027.football-logos.cc.zip': ('England', 'EFL Championship'),
    'scotland-premiership-2025-2026.football-logos.cc.zip': ('Scotland', 'Premiership'),
    'germany-bundesliga-2025-2026.football-logos.cc.zip': ('Germany', 'Bundesliga'),
    'germany-2-bundesliga-2025-2026.football-logos.cc.zip': ('Germany', '2. Bundesliga'),
    'spain-la-liga-2025-2026.football-logos.cc.zip': ('Spain', 'La Liga'),
    'spain-la-liga-2-2025-2026.football-logos.cc.zip': ('Spain', 'La Liga 2'),
    'italy-serie-a-2025-2026.football-logos.cc.zip': ('Italy', 'Serie A'),
    'italy-serie-b-2025-2026.football-logos.cc.zip': ('Italy', 'Serie B'),
    'france-ligue-1-2025-2026.football-logos.cc.zip': ('France', 'Ligue 1'),
    'france-ligue-2-2025-2026.football-logos.cc.zip': ('France', 'Ligue 2'),
    'netherlands-eredivisie-2025-2026.football-logos.cc.zip': ('Netherlands', 'Eredivisie'),
    'portugal-primeira-liga-2025-2026.football-logos.cc.zip': ('Portugal', 'Primeira Liga'),
    'turkey-super-lig-2025-2026.football-logos.cc.zip': ('Turkey', 'Süper Lig'),
    'ucl-champions-league-2025-2026.football-logos.cc.zip': ('Europe', 'UEFA Champions League'),
    'uefa-europa-league-2025-2026.football-logos.cc.zip': ('Europe', 'UEFA Europa League'),
    'uefa-conference-league-2025-2026.football-logos.cc.zip': ('Europe', 'UEFA Conference League'),
}

# Alias slug football-logos.cc -> team_name exact tel que stocké en base (issu des noms football-data.co.uk).
# Construit en comparant les slugs de chaque zip aux noms d'équipes réels de chaque division chargée.
TEAM_SLUG_ALIASES = {
    # Angleterre — Premier League / Championship
    'arsenal': 'Arsenal', 'aston-villa': 'Aston Villa', 'bournemouth': 'Bournemouth',
    'brentford': 'Brentford', 'brighton': 'Brighton', 'burnley': 'Burnley', 'chelsea': 'Chelsea',
    'coventry-city': 'Coventry', 'crystal-palace': 'Crystal Palace', 'everton': 'Everton',
    'fulham': 'Fulham', 'hull-city': 'Hull', 'ipswich': 'Ipswich', 'leeds-united': 'Leeds',
    'liverpool': 'Liverpool', 'manchester-city': 'Man City', 'manchester-united': 'Man United',
    'newcastle': 'Newcastle', 'nottingham-forest': "Nott'm Forest", 'sunderland': 'Sunderland',
    'tottenham': 'Tottenham', 'west-ham': 'West Ham', 'wolves': 'Wolves',
    'birmingham': 'Birmingham', 'blackburn-rovers': 'Blackburn', 'bristol-city': 'Bristol City',
    'charlton': 'Charlton', 'derby-county': 'Derby', 'middlesbrough': 'Middlesbrough',
    'millwall': 'Millwall', 'norwich-city': 'Norwich', 'portsmouth': 'Portsmouth',
    'preston-north-end': 'Preston', 'queens-park-rangers': 'QPR', 'sheffield-united': 'Sheffield United',
    'southampton': 'Southampton', 'stoke-city': 'Stoke', 'swansea-city': 'Swansea',
    'watford': 'Watford', 'west-bromwich-albion': 'West Brom', 'wrexham': 'Wrexham',

    # Écosse
    'aberdeen': 'Aberdeen', 'celtic': 'Celtic', 'dundee': 'Dundee', 'dundee-united': 'Dundee United',
    'falkirk': 'Falkirk', 'hearts': 'Hearts', 'hibernian': 'Hibernian', 'kilmarnock': 'Kilmarnock',
    'motherwell': 'Motherwell', 'rangers': 'Rangers', 'st-johnstone': 'St Johnstone', 'st-mirren': 'St Mirren',

    # Allemagne
    'augsburg': 'Augsburg', 'bayer-leverkusen': 'Leverkusen', 'bayern-munchen': 'Bayern Munich',
    'borussia-dortmund': 'Dortmund', 'borussia-monchengladbach': "M'gladbach",
    'eintracht-frankfurt': 'Ein Frankfurt', 'freiburg': 'Freiburg', 'hamburger-sv': 'Hamburg',
    'hoffenheim': 'Hoffenheim', 'koln': 'FC Koln', 'mainz-05': 'Mainz', 'rb-leipzig': 'RB Leipzig',
    'schalke-04': 'Schalke 04', 'sv-elversberg': 'Elversberg', 'union-berlin': 'Union Berlin',
    'vfb-stuttgart': 'Stuttgart', 'werder-bremen': 'Werder Bremen',
    '1-fc-magdeburg': 'Magdeburg', 'arminia-bielefeld': 'Bielefeld', 'darmstadt': 'Darmstadt',
    'dynamo-dresden': 'Dresden', 'eintracht-braunschweig': 'Braunschweig', 'fc-heidenheim': 'Heidenheim',
    'fc-kaiserslautern': 'Kaiserslautern', 'fc-nurnberg': 'Nurnberg', 'hannover-96': 'Hannover',
    'hertha-bsc': 'Hertha', 'holstein-kiel': 'Holstein Kiel', 'karlsruher': 'Karlsruhe',
    'osnabruck': 'Osnabruck', 'spvgg-greuther-furth': 'Greuther Furth', 'st-pauli': 'St Pauli',
    'vfl-bochum': 'Bochum', 'wolfsburg': 'Wolfsburg', 'paderborn': 'Paderborn',

    # Espagne
    'athletic-club': 'Ath Bilbao', 'atletico-madrid': 'Ath Madrid', 'barcelona': 'Barcelona',
    'celta': 'Celta', 'deportivo': 'La Coruna', 'deportivo-la-coruna': 'La Coruna', 'elche': 'Elche',
    'espanyol': 'Espanol', 'getafe': 'Getafe', 'girona': 'Girona', 'levante': 'Levante',
    'osasuna': 'Osasuna', 'racing': 'Santander', 'rayo-vallecano': 'Vallecano',
    'real-betis': 'Betis', 'real-madrid': 'Real Madrid', 'real-sociedad': 'Sociedad',
    'sevilla': 'Sevilla', 'valencia': 'Valencia', 'villarreal': 'Villarreal',
    'albacete': 'Albacete', 'almeria': 'Almeria', 'burgos': 'Burgos', 'cadiz': 'Cadiz',
    'castellon': 'Castellon', 'ceuta': 'Ceuta', 'cordoba': 'Cordoba', 'eibar': 'Eibar',
    'eldense': 'Eldense', 'fc-andorra': 'Andorra', 'las-palmas': 'Las Palmas', 'leganes': 'Leganes',
    'mallorca': 'Mallorca', 'oviedo': 'Oviedo', 'sabadell': 'Sabadell', 'sporting-gijon': 'Sp Gijon',
    'tenerife': 'Tenerife', 'valladolid': 'Valladolid', 'malaga': 'Malaga',

    # Italie
    'atalanta': 'Atalanta', 'bologna': 'Bologna', 'cagliari': 'Cagliari', 'como-1907': 'Como',
    'fiorentina': 'Fiorentina', 'genoa': 'Genoa', 'inter': 'Inter', 'juventus': 'Juventus',
    'lazio': 'Lazio', 'lecce': 'Lecce', 'milan': 'Milan', 'napoli': 'Napoli', 'parma': 'Parma',
    'roma': 'Roma', 'sassuolo': 'Sassuolo', 'torino': 'Torino', 'udinese': 'Udinese',
    'frosinone': 'Frosinone', 'monza': 'Monza', 'venezia': 'Venezia', 'cremonese': 'Cremonese',
    'pisa': 'Pisa', 'verona': 'Verona',
    'arezzo': 'Arezzo', 'ascoli': 'Ascoli', 'benevento': 'Benevento', 'carrarese': 'Carrarese',
    'catanzaro': 'Catanzaro', 'cesena': 'Cesena', 'empoli': 'Empoli', 'juve-stabia': 'Juve Stabia',
    'mantova-1911': 'Mantova', 'modena': 'Modena', 'padova': 'Padova', 'palermo': 'Palermo',
    'sampdoria': 'Sampdoria', 'suditrol': 'Sudtirol', 'us-avellino-1912': 'Avellino',
    'vicenza': 'Vicenza', 'virtus-entella': 'Virtus Entella',

    # France
    'angers': 'Angers', 'as-monaco': 'Monaco', 'auxerre': 'Auxerre', 'brest': 'Brest',
    'le-havre-ac': 'Le Havre', 'lille': 'Lille', 'lorient': 'Lorient', 'lyon': 'Lyon',
    'marseille': 'Marseille', 'nice': 'Nice', 'paris-fc': 'Paris FC',
    'paris-saint-germain': 'Paris SG', 'rc-lens': 'Lens', 'rc-strasbourg-alsace': 'Strasbourg',
    'rennes': 'Rennes', 'toulouse': 'Toulouse', 'troyes': 'Troyes', 'le-mans': 'Le Mans',
    'annecy': 'Annecy', 'as-saint-etienne': 'St Etienne', 'boulogne': 'Boulogne',
    'clermont-foot': 'Clermont', 'dijon': 'Dijon', 'dunkerque': 'Dunkerque', 'fc-metz': 'Metz',
    'grenoble-foot-38': 'Grenoble', 'guingamp': 'Guingamp', 'montpellier': 'Montpellier',
    'nancy': 'Nancy', 'nantes': 'Nantes', 'pau': 'Pau FC', 'red-star-fc': 'Red Star',
    'rodez-af': 'Rodez', 'sochaux': 'Sochaux', 'stade-de-reims': 'Reims', 'stade-lavallois': 'Laval',

    # Pays-Bas
    'ado-den-haag': 'ADO Den Haag', 'ajax': 'Ajax', 'az-alkmaar': 'AZ Alkmaar',
    'excelsior-rotterdam': 'Excelsior', 'fc-groningen': 'Groningen', 'fc-utrecht': 'Utrecht',
    'feyenoord': 'Feyenoord', 'fortuna-sittard': 'For Sittard', 'go-ahead-eagles': 'Go Ahead Eagles',
    'nec-nijmegen': 'Nijmegen', 'pec-zwolle': 'Zwolle', 'psv': 'PSV Eindhoven',
    'sc-cambuur': 'SC Cambuur', 'sc-heerenveen': 'Heerenveen', 'sparta-rotterdam': 'Sparta Rotterdam',
    'telstar': 'Telstar', 'twente': 'Twente', 'willem-ii': 'Willem II',

    # Portugal
    'academico-de-viseu': 'Academico de Viseu', 'alverca': 'Alverca', 'arouca': 'Arouca',
    'benfica': 'Benfica', 'casa-pia-ac': 'Casa Pia', 'estoril': 'Estoril',
    'estrela-da-amadora': 'Estrela', 'famalicao': 'Famalicao', 'fc-porto': 'Porto',
    'gil-vicente': 'Gil Vicente', 'maritimo': 'Maritimo', 'moreirense': 'Moreirense',
    'nacional-da-madeira': 'Nacional', 'rio-ave': 'Rio Ave', 'santa-clara': 'Santa Clara',
    'sc-braga': 'Sp Braga', 'sporting-cp': 'Sp Lisbon', 'vitoria-de-guimaraes': 'Guimaraes',

    # Turquie
    'alanyaspor': 'Alanyaspor', 'antalyaspor': 'Antalyaspor', 'basaksehir': 'Buyuksehyr',
    'besiktas': 'Besiktas', 'eyupspor': 'Eyupspor', 'fatih-karagumruk': 'Karagumruk',
    'fenerbahce': 'Fenerbahce', 'galatasaray': 'Galatasaray', 'gaziantep': 'Gaziantep',
    'genclerbirligi': 'Genclerbirligi', 'goztepe-izmir': 'Goztep', 'kasimpasa': 'Kasimpasa',
    'kayserispor': 'Kayserispor', 'kocaelispor': 'Kocaelispor', 'konyaspor': 'Konyaspor',
    'rizespor': 'Rizespor', 'samsunspor': 'Samsunspor', 'trabzonspor': 'Trabzonspor',

    # Grèce / Belgique (clubs présents dans les zips compétitions continentales)
    'aek-athens': 'AEK', 'olympiacos': 'Olympiakos', 'panathinaikos': 'Panathinaikos', 'paok': 'PAOK',
    'club-brugge': 'Club Brugge', 'genk': 'Genk', 'union-saint-gilloise': 'St. Gilloise',

    # Correctifs / clubs additionnels repérés lors de la vérification de couverture
    'bolton': 'Bolton', 'cardiff-city': 'Cardiff', 'lincoln-city': 'Lincoln City',
    'energie-cottbus': 'Energie Cottbus', 'granada': 'Granada',

    # Autres clubs européens des coupes continentales (probablement pas encore en base,
    # car leur championnat national n'est pas chargé) — alias fournis pour éviter les slugs "inconnus".
    'copenhagen': 'Copenhagen', 'kairat': 'Kairat Almaty', 'pafos': 'Pafos', 'qarabag': 'Qarabag',
    'slavia-praha': 'Slavia Praha', 'bodo-glimt': 'Bodo/Glimt',
    'aek-larnaca': 'AEK Larnaca', 'breidablik': 'Breidablik', 'celje': 'Celje', 'drita': 'Drita',
    'dynamo-kyiv': 'Dynamo Kyiv', 'hacken': 'Hacken', 'hamrun-spartans': 'Hamrun Spartans',
    'jagiellonia': 'Jagiellonia', 'kups': 'KuPS', 'lausanne-sport': 'Lausanne Sport',
    'lech-poznan': 'Lech Poznan', 'legia-warszawa': 'Legia Warszawa', 'lincoln-red-imps': 'Lincoln Red Imps',
    'noah': 'Noah', 'olomouc': 'Olomouc', 'omonoia': 'Omonoia', 'rakow': 'Rakow',
    'rapid-vienna': 'Rapid Vienna', 'rijeka': 'Rijeka', 's-bratislava': 'Slovan Bratislava',
    'shakhtar': 'Shakhtar Donetsk', 'shamrock-rovers': 'Shamrock Rovers', 'shelbourne': 'Shelbourne',
    'shkendija': 'Shkendija', 'sparta-praha': 'Sparta Praha', 'u-craiova': 'Universitatea Craiova',
    'zrinjski': 'Zrinjski',
    'basel': 'Basel', 'brann': 'Brann', 'crvena-zvezda': 'Crvena Zvezda', 'dinamo-zagreb': 'Dinamo Zagreb',
    'fcsb': 'FCSB', 'ferencvaros': 'Ferencvaros', 'ludogorets': 'Ludogorets',
    'maccabi-tel-aviv': 'Maccabi Tel Aviv', 'malmo': 'Malmo', 'midtjylland': 'Midtjylland',
    'salzburg': 'Salzburg', 'sturm-graz': 'Sturm Graz', 'viktoria-plzen': 'Viktoria Plzen',
    'young-boys': 'Young Boys',
}

# Mapping des équipes
TEAM_MAPPING = {
    'arsenal': 'Arsenal',
    'aston-villa': 'Aston Villa',
    'aston_villa': 'Aston Villa',
    'bournemouth': 'Bournemouth',
    'brentford': 'Brentford',
    'brighton': 'Brighton',
    'burnley': 'Burnley',
    'chelsea': 'Chelsea',
    'crystal-palace': 'Crystal Palace',
    'crystal_palace': 'Crystal Palace',
    'coventry-city': 'Coventry City',
    'everton': 'Everton',
    'fulham': 'Fulham',
    'hull-city': 'Hull City',
    'ipswich': 'Ipswich',
    'leeds': 'Leeds',
    'leicester': 'Leicester',
    'liverpool': 'Liverpool',
    'man-city': 'Man City',
    'man_city': 'Man City',
    'manchester-city': 'Man City',
    'manchester_city': 'Man City',
    'man-united': 'Man United',
    'man_united': 'Man United',
    'manchester-united': 'Man United',
    'manchester_united': 'Man United',
    'newcastle': 'Newcastle',
    'nottingham-forest': "Nott'm Forest",
    'nottm-forest': "Nott'm Forest",
    'nottm_forest': "Nott'm Forest",
    'southampton': 'Southampton',
    'sunderland': 'Sunderland',
    'tottenham': 'Tottenham',
    'west-ham': 'West Ham',
    'west_ham': 'West Ham',
    'wolves': 'Wolves',
    'wolverhampton': 'Wolves',
}

CHAMPIONSHIPS = {
    'Premier League': 'english-premier-league-2026-2027',
    'La Liga': 'spanish-la-liga',
    'Serie A': 'italian-serie-a',
    'Bundesliga': 'german-bundesliga',
    'Ligue 1': 'french-ligue-1',
}

# Hiérarchie pays / championnat pour chaque code division football-data.co.uk
# (division_code -> (pays, nom du championnat, niveau, confédération continentale))
DIVISION_INFO = {
    'E0':  ('England', 'Premier League', 1, 'UEFA'),
    'E1':  ('England', 'Championship', 2, 'UEFA'),
    'E2':  ('England', 'League One', 3, 'UEFA'),
    'E3':  ('England', 'League Two', 4, 'UEFA'),
    'EC':  ('England', 'National League', 5, 'UEFA'),
    'SC0': ('Scotland', 'Premiership', 1, 'UEFA'),
    'SC1': ('Scotland', 'Championship', 2, 'UEFA'),
    'SC2': ('Scotland', 'League One', 3, 'UEFA'),
    'SC3': ('Scotland', 'League Two', 4, 'UEFA'),
    'D1':  ('Germany', 'Bundesliga', 1, 'UEFA'),
    'D2':  ('Germany', 'Bundesliga 2', 2, 'UEFA'),
    'SP1': ('Spain', 'La Liga', 1, 'UEFA'),
    'SP2': ('Spain', 'La Liga 2', 2, 'UEFA'),
    'I1':  ('Italy', 'Serie A', 1, 'UEFA'),
    'I2':  ('Italy', 'Serie B', 2, 'UEFA'),
    'F1':  ('France', 'Ligue 1', 1, 'UEFA'),
    'F2':  ('France', 'Ligue 2', 2, 'UEFA'),
    'B1':  ('Belgium', 'Pro League', 1, 'UEFA'),
    'N1':  ('Netherlands', 'Eredivisie', 1, 'UEFA'),
    'P1':  ('Portugal', 'Primeira Liga', 1, 'UEFA'),
    'T1':  ('Turkey', 'Süper Lig', 1, 'UEFA'),
    'G1':  ('Greece', 'Super League', 1, 'UEFA'),
}

# ============================================================================
# CLASSE PRINCIPALE
# ============================================================================

class FootballDataLoaderPRO:
    """Application GUI PRO pour charger les données football"""
    
    def __init__(self, root):
        self.root = root
        self.root.title("🏆 Football Data Loader PRO")
        self.root.geometry("1100x800")
        self.root.configure(bg="#0d1117")
        
        # Variables
        self.excel_file = None
        self.zip_file = None
        self.championship = None
        self.is_loading = False
        self.conn = None
        
        # Configuration du style
        self.setup_style()
        
        # UI Setup
        self.setup_ui()
        
    def setup_style(self):
        """Configurer les styles"""
        style = ttk.Style()
        style.theme_use('clam')
        
        # Couleurs
        bg_color = "#0d1117"
        fg_color = "#c9d1d9"
        accent_color = "#00d4ff"
        success_color = "#3fb950"
        error_color = "#f85149"
        
        # Configurations
        style.configure('TFrame', background=bg_color)
        style.configure('TLabel', background=bg_color, foreground=fg_color)
        style.configure('Header.TLabel', background=bg_color, foreground=accent_color, font=('Arial', 16, 'bold'))
        style.configure('Subheader.TLabel', background=bg_color, foreground=accent_color, font=('Arial', 12, 'bold'))
        style.configure('TButton', background='#21262d', foreground=fg_color, borderwidth=1)
        style.map('TButton', background=[('active', '#30363d')])
        style.configure('Success.TLabel', background=bg_color, foreground=success_color)
        style.configure('Error.TLabel', background=bg_color, foreground=error_color)
        style.configure('TLabelframe', background=bg_color, foreground=fg_color)
        style.configure('TCheckbutton', background=bg_color, foreground=fg_color)
        style.configure('TCombobox', fieldbackground='#21262d', background='#21262d', foreground=fg_color)
        
    def setup_ui(self):
        """Créer l'interface utilisateur"""
        
        # Frame principal
        main_frame = ttk.Frame(self.root)
        main_frame.pack(fill=tk.BOTH, expand=True, padx=15, pady=15)
        
        # ===== TITRE =====
        title = ttk.Label(main_frame, text="🏆 Football Data Loader PRO", style='Header.TLabel')
        title.pack(pady=15)
        
        subtitle = ttk.Label(main_frame, text="Charger les données Excel et logos vers Supabase", foreground='#8b949e')
        subtitle.pack(pady=5)
        
        # ===== NOTEBOOK (Onglets) =====
        notebook = ttk.Notebook(main_frame)
        notebook.pack(fill=tk.BOTH, expand=True, pady=10)
        
        # Onglet 1: Configuration
        self.setup_config_tab(notebook)
        
        # Onglet 2: Excel
        self.setup_excel_tab(notebook)
        
        # Onglet 3: Logos
        self.setup_logos_tab(notebook)
        
        # Onglet 4: Logs
        self.setup_logs_tab(notebook)
        
        # ===== BUTTONS FOOTER =====
        button_frame = ttk.Frame(main_frame)
        button_frame.pack(fill=tk.X, pady=10)
        
        ttk.Button(button_frame, text="🚀 Charger tout", command=self.load_all).pack(side=tk.LEFT, padx=5)
        ttk.Button(button_frame, text="📊 Excel uniquement", command=self.load_excel_data).pack(side=tk.LEFT, padx=5)
        ttk.Button(button_frame, text="🖼️ Logos uniquement", command=self.load_logos).pack(side=tk.LEFT, padx=5)
        ttk.Button(button_frame, text="🔄 Reset", command=self.reset).pack(side=tk.LEFT, padx=5)
        ttk.Button(button_frame, text="❌ Quitter", command=self.root.quit).pack(side=tk.RIGHT, padx=5)
        
        # Progress bar
        self.progress = ttk.Progressbar(main_frame, mode='indeterminate', length=300)
        self.progress.pack(fill=tk.X, pady=10)
        
    def setup_config_tab(self, notebook):
        """Onglet Configuration"""
        frame = ttk.Frame(notebook)
        notebook.add(frame, text="⚙️ Configuration")
        
        config_frame = ttk.LabelFrame(frame, text="📡 Connexion Supabase", padding=20)
        config_frame.pack(fill=tk.BOTH, expand=True, padx=15, pady=15)
        
        # Host
        ttk.Label(config_frame, text="Host Supabase:", style='Subheader.TLabel').grid(row=0, column=0, sticky=tk.W, pady=10)
        self.host_entry = ttk.Entry(config_frame, width=50)
        self.host_entry.insert(0, SUPABASE_CONFIG['host'])
        self.host_entry.grid(row=0, column=1, sticky=tk.EW, padx=10)
        
        # User
        ttk.Label(config_frame, text="Utilisateur:", style='Subheader.TLabel').grid(row=1, column=0, sticky=tk.W, pady=10)
        self.user_entry = ttk.Entry(config_frame, width=50)
        self.user_entry.insert(0, SUPABASE_CONFIG['user'])
        self.user_entry.grid(row=1, column=1, sticky=tk.EW, padx=10)
        
        # Password
        ttk.Label(config_frame, text="Password:", style='Subheader.TLabel').grid(row=2, column=0, sticky=tk.W, pady=10)
        self.password_entry = ttk.Entry(config_frame, width=50, show="*")
        self.password_entry.insert(0, SUPABASE_CONFIG['password'])
        self.password_entry.grid(row=2, column=1, sticky=tk.EW, padx=10)
        
        # Database
        ttk.Label(config_frame, text="Base de données:", style='Subheader.TLabel').grid(row=3, column=0, sticky=tk.W, pady=10)
        self.db_entry = ttk.Entry(config_frame, width=50)
        self.db_entry.insert(0, SUPABASE_CONFIG['database'])
        self.db_entry.grid(row=3, column=1, sticky=tk.EW, padx=10)
        
        # Port
        ttk.Label(config_frame, text="Port:", style='Subheader.TLabel').grid(row=4, column=0, sticky=tk.W, pady=10)
        self.port_entry = ttk.Entry(config_frame, width=50)
        self.port_entry.insert(0, str(SUPABASE_CONFIG['port']))
        self.port_entry.grid(row=4, column=1, sticky=tk.EW, padx=10)
        
        # Test Connection Button
        test_frame = ttk.Frame(config_frame)
        test_frame.grid(row=5, column=0, columnspan=2, sticky=tk.W, pady=20)

        ttk.Button(test_frame, text="🔗 Tester la connexion", command=self.test_connection).pack(side=tk.LEFT, padx=5)

        self.connection_status = ttk.Label(test_frame, text="❌ Non connecté", style='Error.TLabel')
        self.connection_status.pack(side=tk.LEFT, padx=20)

        config_frame.columnconfigure(1, weight=1)

        # ===== SUPABASE STORAGE (upload des logos) =====
        storage_frame = ttk.LabelFrame(frame, text="🗄️ Supabase Storage (upload des logos)", padding=20)
        storage_frame.pack(fill=tk.BOTH, expand=True, padx=15, pady=15)

        ttk.Label(storage_frame, text="URL du projet:", style='Subheader.TLabel').grid(row=0, column=0, sticky=tk.W, pady=10)
        self.project_url_entry = ttk.Entry(storage_frame, width=50)
        self.project_url_entry.insert(0, SUPABASE_CONFIG.get('project_url', ''))
        self.project_url_entry.grid(row=0, column=1, sticky=tk.EW, padx=10)

        ttk.Label(storage_frame, text="Clé service_role:", style='Subheader.TLabel').grid(row=1, column=0, sticky=tk.W, pady=10)
        self.service_key_entry = ttk.Entry(storage_frame, width=50, show="*")
        self.service_key_entry.insert(0, SUPABASE_CONFIG.get('service_role_key', ''))
        self.service_key_entry.grid(row=1, column=1, sticky=tk.EW, padx=10)

        storage_frame.columnconfigure(1, weight=1)
        
    def setup_excel_tab(self, notebook):
        """Onglet Excel"""
        frame = ttk.Frame(notebook)
        notebook.add(frame, text="📊 Excel")
        
        excel_frame = ttk.LabelFrame(frame, text="📥 Charger données Excel", padding=20)
        excel_frame.pack(fill=tk.BOTH, expand=True, padx=15, pady=15)
        
        # File selector
        file_frame = ttk.Frame(excel_frame)
        file_frame.pack(fill=tk.X, pady=10)
        
        ttk.Button(file_frame, text="📁 Sélectionner fichier Excel", command=self.select_excel_file).pack(side=tk.LEFT, padx=5)
        self.excel_label = ttk.Label(file_frame, text="❌ Aucun fichier", foreground='#f85149')
        self.excel_label.pack(side=tk.LEFT, padx=20)
        
        # Options
        options_frame = ttk.LabelFrame(excel_frame, text="Tables à charger", padding=15)
        options_frame.pack(fill=tk.X, pady=15)
        
        self.excel_checks = {}
        tables = [
            ('matches', '🎮 Matches (résultats)'),
            ('match_statistics', '📊 Statistiques des matches'),
            ('betting_odds', '💰 Cotes de paris'),
            ('aggregated_odds', '📈 Cotes agrégées'),
            ('team_season_stats', '🏆 Stats des équipes'),
        ]
        
        for i, (table, label) in enumerate(tables):
            var = tk.BooleanVar(value=True)
            self.excel_checks[table] = var
            row = i // 2
            col = i % 2
            ttk.Checkbutton(options_frame, text=label, variable=var).grid(row=row, column=col, sticky=tk.W, padx=20, pady=5)
        
        # Info
        info_text = "Les données Excel seront importées dans les tables sélectionnées. Les doublons seront ignorés."
        ttk.Label(excel_frame, text=info_text, foreground='#8b949e', wraplength=500).pack(pady=15)
        
    def setup_logos_tab(self, notebook):
        """Onglet Logos"""
        frame = ttk.Frame(notebook)
        notebook.add(frame, text="🖼️ Logos")
        
        logos_frame = ttk.LabelFrame(frame, text="🖼️ Charger les logos", padding=20)
        logos_frame.pack(fill=tk.BOTH, expand=True, padx=15, pady=15)
        
        # File selector
        file_frame = ttk.Frame(logos_frame)
        file_frame.pack(fill=tk.X, pady=10)
        
        ttk.Button(file_frame, text="📁 Sélectionner fichier ZIP", command=self.select_zip_file).pack(side=tk.LEFT, padx=5)
        self.zip_label = ttk.Label(file_frame, text="❌ Aucun fichier", foreground='#f85149')
        self.zip_label.pack(side=tk.LEFT, padx=20)
        
        # Championship selector
        champ_frame = ttk.LabelFrame(logos_frame, text="Championnat", padding=15)
        champ_frame.pack(fill=tk.X, pady=15)
        
        ttk.Label(champ_frame, text="Sélectionner le championnat:", style='Subheader.TLabel').pack(anchor=tk.W, pady=5)
        
        self.championship_var = tk.StringVar()
        self.championship_combo = ttk.Combobox(
            champ_frame,
            textvariable=self.championship_var,
            values=list(CHAMPIONSHIPS.keys()),
            state='readonly',
            width=40
        )
        self.championship_combo.pack(fill=tk.X, padx=20, pady=10)
        self.championship_combo.set('Premier League')
        
        # Logo size selector
        size_frame = ttk.LabelFrame(logos_frame, text="Taille des logos", padding=15)
        size_frame.pack(fill=tk.X, pady=15)
        
        self.logo_size_var = tk.StringVar(value='256x256')
        for size in ['64x64', '128x128', '256x256', '512x512']:
            ttk.Radiobutton(size_frame, text=f"{size}px", variable=self.logo_size_var, value=size).pack(side=tk.LEFT, padx=10)
        
        # Info
        info_text = "Les logos seront chargés depuis le ZIP et leur URL sera mise à jour dans la base de données."
        ttk.Label(logos_frame, text=info_text, foreground='#8b949e', wraplength=500).pack(pady=15)

        # ===== IMPORT MASSIF DEPUIS img/ =====
        bulk_frame = ttk.LabelFrame(frame, text="📦 Import massif (dossier img/, tous championnats)", padding=20)
        bulk_frame.pack(fill=tk.BOTH, expand=True, padx=15, pady=15)

        ttk.Button(bulk_frame, text="🚀 Uploader tous les logos vers Supabase Storage", command=self.import_all_logos).pack(anchor=tk.W, pady=5)

        info_bulk = (
            "Parcourt tous les .zip de football-logos.cc dans img/, uploade chaque logo (taille sélectionnée "
            "ci-dessus) vers le bucket Supabase Storage 'team-logos', puis met à jour teams.logo_url — "
            "uniquement pour les clubs déjà présents en base."
        )
        ttk.Label(bulk_frame, text=info_bulk, foreground='#8b949e', wraplength=500).pack(pady=10)

    def setup_logs_tab(self, notebook):
        """Onglet Logs"""
        frame = ttk.Frame(notebook)
        notebook.add(frame, text="📋 Logs")
        
        logs_frame = ttk.LabelFrame(frame, text="📋 Historique des opérations", padding=10)
        logs_frame.pack(fill=tk.BOTH, expand=True, padx=15, pady=15)
        
        self.log_text = scrolledtext.ScrolledText(
            logs_frame,
            height=20,
            width=100,
            bg='#0d1117',
            fg='#79c0ff',
            font=('Courier', 9),
            insertbackground='#79c0ff'
        )
        self.log_text.pack(fill=tk.BOTH, expand=True)
        
    # =========================================================================
    # MÉTHODES DE SÉLECTION DE FICHIERS
    # =========================================================================
    
    def select_excel_file(self):
        """Sélectionner un fichier Excel"""
        file = filedialog.askopenfilename(
            title="Sélectionner un fichier Excel",
            filetypes=[("Excel files", "*.xlsx *.xls"), ("CSV files", "*.csv"), ("All files", "*.*")]
        )
        if file:
            self.excel_file = file
            self.excel_label.config(text=f"✅ {Path(file).name}", foreground='#3fb950')
            self.log(f"✅ Excel sélectionné: {Path(file).name}")
    
    def select_zip_file(self):
        """Sélectionner un fichier ZIP"""
        file = filedialog.askopenfilename(
            title="Sélectionner un fichier ZIP",
            filetypes=[("ZIP files", "*.zip"), ("All files", "*.*")]
        )
        if file:
            self.zip_file = file
            self.zip_label.config(text=f"✅ {Path(file).name}", foreground='#3fb950')
            self.log(f"✅ ZIP sélectionné: {Path(file).name}")
            
            # Afficher les infos du ZIP
            self._show_zip_info(file)
    
    def _show_zip_info(self, zip_path):
        """Afficher les infos du ZIP"""
        try:
            with zipfile.ZipFile(zip_path, 'r') as zip_ref:
                file_list = zip_ref.namelist()
                png_count = sum(1 for f in file_list if f.endswith('.png'))
                self.log(f"   📊 {len(file_list)} fichiers total")
                self.log(f"   🖼️ {png_count} fichiers PNG")
        except Exception as e:
            self.log(f"   ⚠️ Erreur lecture ZIP: {str(e)}")
    
    # =========================================================================
    # MÉTHODES DE CONNEXION
    # =========================================================================
    
    def test_connection(self):
        """Tester la connexion Supabase"""
        try:
            self.log("🔗 Test de connexion...")
            config = {
                'host': self.host_entry.get(),
                'database': self.db_entry.get(),
                'user': self.user_entry.get(),
                'password': self.password_entry.get(),
                'port': int(self.port_entry.get())
            }
            
            conn = psycopg2.connect(**config)
            cursor = conn.cursor()
            cursor.execute("SELECT COUNT(*) FROM teams")
            team_count = cursor.fetchone()[0]
            cursor.close()
            conn.close()
            
            self.connection_status.config(text=f"✅ Connecté ({team_count} équipes)", style='Success.TLabel')
            self.log("✅ Connexion réussie!")
            messagebox.showinfo("Succès", f"Connecté! {team_count} équipes trouvées.")
            
        except Exception as e:
            self.connection_status.config(text="❌ Erreur", style='Error.TLabel')
            self.log(f"❌ Erreur: {str(e)}")
            messagebox.showerror("Erreur", f"Erreur de connexion: {str(e)}")
    
    def connect(self) -> bool:
        """Établir la connexion"""
        try:
            self.conn = psycopg2.connect(
                host=self.host_entry.get(),
                database=self.db_entry.get(),
                user=self.user_entry.get(),
                password=self.password_entry.get(),
                port=int(self.port_entry.get())
            )
            return True
        except Exception as e:
            self.log(f"❌ Erreur de connexion: {str(e)}")
            return False
    
    # =========================================================================
    # CHARGEMENT DONNÉES EXCEL
    # =========================================================================
    
    def load_excel_data(self):
        """Charger les données depuis Excel"""
        if not self.excel_file:
            messagebox.showwarning("Attention", "Sélectionnez un fichier Excel!")
            return
        
        if not self.connect():
            messagebox.showerror("Erreur", "Impossible de se connecter à Supabase")
            return
        
        thread = threading.Thread(target=self._load_excel_thread)
        thread.start()
    
    @staticmethod
    def _val(row, column, cast=None):
        """Extraire une valeur de la ligne, en gérant les NaN et le cast de type"""
        value = row.get(column)
        if pd.isna(value):
            return None
        return cast(value) if cast else value

    @staticmethod
    def _sync_sequences(cursor):
        """Resynchronise les séquences SERIAL avec le MAX(id) réel.
        Nécessaire car teams/seasons ont été peuplées avec des ID explicites dans
        SUPABASE_COMPLETE_SCHEMA.sql, ce qui ne fait pas avancer leur séquence."""
        for table, id_column in (('teams', 'team_id'), ('seasons', 'season_id')):
            cursor.execute(f"""
                SELECT setval(
                    pg_get_serial_sequence('{table}', '{id_column}'),
                    COALESCE((SELECT MAX({id_column}) FROM {table}), 1)
                )
            """)

    def _get_or_create(self, cursor, cache, cache_key, table, id_column, name_column, name_value, extra_cols=None):
        """Upsert générique par nom unique, renvoie l'id (créé ou existant).
        Les extra_cols sont aussi rafraîchies en cas de conflit (ex: relier une équipe à sa compétition actuelle)."""
        if pd.isna(name_value):
            return None
        if cache_key in cache:
            return cache[cache_key]

        extra_cols = extra_cols or {}
        columns = [name_column] + list(extra_cols.keys())
        values = [name_value] + list(extra_cols.values())
        placeholders = ', '.join(['%s'] * len(columns))
        update_clause = ', '.join(f"{col} = EXCLUDED.{col}" for col in columns)

        cursor.execute(f"""
            INSERT INTO {table} ({', '.join(columns)})
            VALUES ({placeholders})
            ON CONFLICT ({name_column}) DO UPDATE SET {update_clause}
            RETURNING {id_column}
        """, values)
        result_id = cursor.fetchone()[0]
        cache[cache_key] = result_id
        return result_id

    @staticmethod
    def _ensure_schema(cursor):
        """Crée la hiérarchie géographique si absente (migration additive, sans danger à rejouer)"""
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS countries (
                country_id SERIAL PRIMARY KEY,
                country_name TEXT UNIQUE NOT NULL,
                confederation TEXT NOT NULL DEFAULT 'UEFA',
                created_at TIMESTAMP DEFAULT NOW()
            );

            CREATE TABLE IF NOT EXISTS competitions (
                competition_id SERIAL PRIMARY KEY,
                competition_name TEXT NOT NULL,
                division_code TEXT UNIQUE NOT NULL,
                country_id INTEGER NOT NULL REFERENCES countries(country_id),
                tier INTEGER,
                created_at TIMESTAMP DEFAULT NOW()
            );

            ALTER TABLE teams ADD COLUMN IF NOT EXISTS competition_id INTEGER REFERENCES competitions(competition_id);
            ALTER TABLE seasons ADD COLUMN IF NOT EXISTS competition_id INTEGER REFERENCES competitions(competition_id);
        """)

    def _get_or_create_country(self, cursor, cache, country_name, confederation):
        return self._get_or_create(
            cursor, cache, country_name, 'countries', 'country_id', 'country_name', country_name,
            extra_cols={'confederation': confederation}
        )

    def _get_or_create_competition(self, cursor, cache, division, competition_name, country_id, tier):
        return self._get_or_create(
            cursor, cache, division, 'competitions', 'competition_id', 'division_code', division,
            extra_cols={'competition_name': competition_name, 'country_id': country_id, 'tier': tier}
        )

    def _get_or_create_season(self, cursor, cache, season_base, division, start_year, end_year, competition_id):
        """Récupère/crée la saison. E0 réutilise le nom pré-seedé, les autres divisions ont un nom dédié."""
        season_name = season_base if division == 'E0' else f"{season_base}-{division}"
        if season_name in cache:
            return cache[season_name]

        cursor.execute("""
            INSERT INTO seasons (season_name, start_year, end_year, division, competition_id)
            VALUES (%s, %s, %s, %s, %s)
            ON CONFLICT (season_name) DO UPDATE SET
                division = EXCLUDED.division, competition_id = EXCLUDED.competition_id
            RETURNING season_id
        """, (season_name, start_year, end_year, division, competition_id))
        season_id = cursor.fetchone()[0]
        cache[season_name] = season_id
        return season_id

    def _recompute_team_season_stats(self, cursor, season_id):
        """Recalcule matches_played/wins/draws/losses/buts/points/position pour une saison"""
        cursor.execute("""
            INSERT INTO team_season_stats (
                team_id, season_id, matches_played, wins, draws, losses,
                goals_for, goals_against, goal_difference, points,
                home_matches, home_wins, home_draws, home_losses,
                away_matches, away_wins, away_draws, away_losses
            )
            SELECT
                team_id, %(season_id)s,
                COUNT(*),
                SUM(CASE WHEN result = 'W' THEN 1 ELSE 0 END),
                SUM(CASE WHEN result = 'D' THEN 1 ELSE 0 END),
                SUM(CASE WHEN result = 'L' THEN 1 ELSE 0 END),
                SUM(goals_for), SUM(goals_against), SUM(goals_for) - SUM(goals_against),
                SUM(CASE WHEN result = 'W' THEN 3 WHEN result = 'D' THEN 1 ELSE 0 END),
                SUM(CASE WHEN is_home THEN 1 ELSE 0 END),
                SUM(CASE WHEN is_home AND result = 'W' THEN 1 ELSE 0 END),
                SUM(CASE WHEN is_home AND result = 'D' THEN 1 ELSE 0 END),
                SUM(CASE WHEN is_home AND result = 'L' THEN 1 ELSE 0 END),
                SUM(CASE WHEN NOT is_home THEN 1 ELSE 0 END),
                SUM(CASE WHEN NOT is_home AND result = 'W' THEN 1 ELSE 0 END),
                SUM(CASE WHEN NOT is_home AND result = 'D' THEN 1 ELSE 0 END),
                SUM(CASE WHEN NOT is_home AND result = 'L' THEN 1 ELSE 0 END)
            FROM (
                SELECT home_team_id AS team_id, TRUE AS is_home,
                       full_time_home_goals AS goals_for, full_time_away_goals AS goals_against,
                       CASE full_time_result WHEN 'H' THEN 'W' WHEN 'A' THEN 'L' ELSE 'D' END AS result
                FROM matches WHERE season_id = %(season_id)s AND full_time_result IS NOT NULL
                UNION ALL
                SELECT away_team_id AS team_id, FALSE AS is_home,
                       full_time_away_goals AS goals_for, full_time_home_goals AS goals_against,
                       CASE full_time_result WHEN 'A' THEN 'W' WHEN 'H' THEN 'L' ELSE 'D' END AS result
                FROM matches WHERE season_id = %(season_id)s AND full_time_result IS NOT NULL
            ) team_matches
            GROUP BY team_id
            ON CONFLICT (team_id, season_id) DO UPDATE SET
                matches_played = EXCLUDED.matches_played,
                wins = EXCLUDED.wins, draws = EXCLUDED.draws, losses = EXCLUDED.losses,
                goals_for = EXCLUDED.goals_for, goals_against = EXCLUDED.goals_against,
                goal_difference = EXCLUDED.goal_difference, points = EXCLUDED.points,
                home_matches = EXCLUDED.home_matches, home_wins = EXCLUDED.home_wins,
                home_draws = EXCLUDED.home_draws, home_losses = EXCLUDED.home_losses,
                away_matches = EXCLUDED.away_matches, away_wins = EXCLUDED.away_wins,
                away_draws = EXCLUDED.away_draws, away_losses = EXCLUDED.away_losses,
                updated_at = NOW()
        """, {'season_id': season_id})

        cursor.execute("""
            UPDATE team_season_stats tss SET position = ranked.pos
            FROM (
                SELECT team_season_id,
                       ROW_NUMBER() OVER (ORDER BY points DESC, goal_difference DESC, goals_for DESC) AS pos
                FROM team_season_stats WHERE season_id = %(season_id)s
            ) ranked
            WHERE tss.team_season_id = ranked.team_season_id
        """, {'season_id': season_id})

    def _load_excel_thread(self):
        """Thread de chargement Excel (format brut football-data.co.uk : une feuille par division)"""
        cursor = None
        try:
            self.is_loading = True
            self.progress.start()
            self.log("📥 Chargement des données Excel...")

            excel_file = pd.ExcelFile(self.excel_file)
            sheets = {sheet: pd.read_excel(self.excel_file, sheet_name=sheet) for sheet in excel_file.sheet_names}
            self.log(f"📋 Feuilles: {', '.join(excel_file.sheet_names)}")

            year_match = re.search(r'(\d{4})-(\d{4})', Path(self.excel_file).stem)
            if year_match:
                start_year, end_year = int(year_match.group(1)), int(year_match.group(2))
            else:
                start_year, end_year = datetime.now().year, datetime.now().year + 1
            season_base = f"{start_year}-{end_year}"

            load_stats = self.excel_checks['match_statistics'].get()
            load_odds = self.excel_checks['betting_odds'].get()
            load_agg_odds = self.excel_checks['aggregated_odds'].get()
            load_team_stats = self.excel_checks['team_season_stats'].get()

            cursor = self.conn.cursor()
            self._ensure_schema(cursor)
            self._sync_sequences(cursor)
            self.conn.commit()

            team_cache, referee_cache, season_cache = {}, {}, {}
            country_cache, competition_cache = {}, {}
            touched_season_ids = set()
            total_matches = 0
            last_country = None
            skipped_divisions = []

            for division, df in sheets.items():
                if 'HomeTeam' not in df.columns or 'AwayTeam' not in df.columns:
                    continue  # feuille sans données de match exploitable

                if division not in DIVISION_INFO:
                    skipped_divisions.append(division)
                    self.log(f"⚠️ Division inconnue ignorée: {division} (ajoute-la à DIVISION_INFO)")
                    continue

                country_name, competition_name, tier, confederation = DIVISION_INFO[division]

                try:
                    if country_name != last_country:
                        self.log(f"\n🌍 ===== {country_name} ({confederation}) =====")
                        last_country = country_name

                    country_id = self._get_or_create_country(cursor, country_cache, country_name, confederation)
                    competition_id = self._get_or_create_competition(cursor, competition_cache, division, competition_name, country_id, tier)
                    season_id = self._get_or_create_season(cursor, season_cache, season_base, division, start_year, end_year, competition_id)
                    touched_season_ids.add(season_id)

                    self.log(f"  📤 {competition_name} ({division}): {len(df)} matches...")
                    div_loaded = 0

                    for _, row in df.iterrows():
                        home_name, away_name = row.get('HomeTeam'), row.get('AwayTeam')
                        if pd.isna(home_name) or pd.isna(away_name) or pd.isna(row.get('Date')):
                            continue

                        team_extra = {'competition_id': competition_id}
                        home_team_id = self._get_or_create(cursor, team_cache, home_name, 'teams', 'team_id', 'team_name', home_name, extra_cols=team_extra)
                        away_team_id = self._get_or_create(cursor, team_cache, away_name, 'teams', 'team_id', 'team_name', away_name, extra_cols=team_extra)
                        referee_name = row.get('Referee')
                        referee_id = self._get_or_create(cursor, referee_cache, referee_name, 'referees', 'referee_id', 'referee_name', referee_name)

                        match_date = pd.to_datetime(row.get('Date')).date()
                        match_time = row.get('Time') if pd.notna(row.get('Time')) else None
                        is_played = pd.notna(row.get('FTR'))

                        cursor.execute("""
                            INSERT INTO matches
                            (season_id, match_date, match_time, home_team_id, away_team_id, referee_id,
                             full_time_home_goals, full_time_away_goals, full_time_result,
                             half_time_home_goals, half_time_away_goals, half_time_result, match_status)
                            VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
                            ON CONFLICT (season_id, match_date, home_team_id, away_team_id)
                            DO UPDATE SET
                                full_time_home_goals = EXCLUDED.full_time_home_goals,
                                full_time_away_goals = EXCLUDED.full_time_away_goals,
                                full_time_result = EXCLUDED.full_time_result,
                                half_time_home_goals = EXCLUDED.half_time_home_goals,
                                half_time_away_goals = EXCLUDED.half_time_away_goals,
                                half_time_result = EXCLUDED.half_time_result,
                                match_status = EXCLUDED.match_status,
                                updated_at = NOW()
                            RETURNING match_id
                        """, (
                            season_id, match_date, match_time, home_team_id, away_team_id, referee_id,
                            self._val(row, 'FTHG', int), self._val(row, 'FTAG', int), row.get('FTR'),
                            self._val(row, 'HTHG', int), self._val(row, 'HTAG', int), row.get('HTR'),
                            'completed' if is_played else 'scheduled',
                        ))
                        match_id = cursor.fetchone()[0]

                        if load_stats and is_played:
                            cursor.execute("""
                                INSERT INTO match_statistics
                                (match_id, home_shots, away_shots, home_shots_on_target, away_shots_on_target,
                                 home_fouls, away_fouls, home_corners, away_corners,
                                 home_yellow_cards, away_yellow_cards, home_red_cards, away_red_cards)
                                VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
                                ON CONFLICT (match_id) DO UPDATE SET
                                    home_shots = EXCLUDED.home_shots, away_shots = EXCLUDED.away_shots,
                                    home_shots_on_target = EXCLUDED.home_shots_on_target,
                                    away_shots_on_target = EXCLUDED.away_shots_on_target,
                                    home_fouls = EXCLUDED.home_fouls, away_fouls = EXCLUDED.away_fouls,
                                    home_corners = EXCLUDED.home_corners, away_corners = EXCLUDED.away_corners,
                                    home_yellow_cards = EXCLUDED.home_yellow_cards,
                                    away_yellow_cards = EXCLUDED.away_yellow_cards,
                                    home_red_cards = EXCLUDED.home_red_cards, away_red_cards = EXCLUDED.away_red_cards
                            """, (
                                match_id,
                                self._val(row, 'HS', int), self._val(row, 'AS', int),
                                self._val(row, 'HST', int), self._val(row, 'AST', int),
                                self._val(row, 'HF', int), self._val(row, 'AF', int),
                                self._val(row, 'HC', int), self._val(row, 'AC', int),
                                self._val(row, 'HY', int), self._val(row, 'AY', int),
                                self._val(row, 'HR', int), self._val(row, 'AR', int),
                            ))

                        if load_odds and pd.notna(row.get('B365H')):
                            cursor.execute("""
                                INSERT INTO betting_odds
                                (match_id, bookmaker, home_win, draw, away_win, over_2_5, under_2_5)
                                VALUES (%s, 'B365', %s, %s, %s, %s, %s)
                                ON CONFLICT (match_id) DO UPDATE SET
                                    bookmaker = EXCLUDED.bookmaker, home_win = EXCLUDED.home_win,
                                    draw = EXCLUDED.draw, away_win = EXCLUDED.away_win,
                                    over_2_5 = EXCLUDED.over_2_5, under_2_5 = EXCLUDED.under_2_5,
                                    updated_at = NOW()
                            """, (
                                match_id,
                                self._val(row, 'B365H', float), self._val(row, 'B365D', float), self._val(row, 'B365A', float),
                                self._val(row, 'B365>2.5', float), self._val(row, 'B365<2.5', float),
                            ))

                        if load_agg_odds and (pd.notna(row.get('MaxH')) or pd.notna(row.get('AvgH'))):
                            bookmakers_count = sum(
                                1 for prefix in ('B365', 'BW', 'BF', 'PS', 'WH', '1XB')
                                if pd.notna(row.get(f'{prefix}H'))
                            )
                            cursor.execute("""
                                INSERT INTO aggregated_odds
                                (match_id, max_home_win, avg_home_win, max_draw, avg_draw,
                                 max_away_win, avg_away_win, max_over_2_5, avg_over_2_5, bookmakers_count)
                                VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
                                ON CONFLICT (match_id) DO UPDATE SET
                                    max_home_win = EXCLUDED.max_home_win, avg_home_win = EXCLUDED.avg_home_win,
                                    max_draw = EXCLUDED.max_draw, avg_draw = EXCLUDED.avg_draw,
                                    max_away_win = EXCLUDED.max_away_win, avg_away_win = EXCLUDED.avg_away_win,
                                    max_over_2_5 = EXCLUDED.max_over_2_5, avg_over_2_5 = EXCLUDED.avg_over_2_5,
                                    bookmakers_count = EXCLUDED.bookmakers_count
                            """, (
                                match_id,
                                self._val(row, 'MaxH', float), self._val(row, 'AvgH', float),
                                self._val(row, 'MaxD', float), self._val(row, 'AvgD', float),
                                self._val(row, 'MaxA', float), self._val(row, 'AvgA', float),
                                self._val(row, 'Max>2.5', float), self._val(row, 'Avg>2.5', float),
                                bookmakers_count,
                            ))

                        div_loaded += 1

                    self.conn.commit()
                    total_matches += div_loaded
                    self.log(f"  ✅ {competition_name} ({division}): {div_loaded} matches chargés")

                except Exception as div_error:
                    if self.conn.closed:
                        self.log(f"  ❌ Connexion perdue pendant {division}: {str(div_error)}")
                        self.log("❌ Connexion à la base perdue, arrêt du chargement (relance sans risque de doublons).")
                        raise
                    self.conn.rollback()
                    skipped_divisions.append(division)
                    self.log(f"  ⚠️ Erreur sur {division}, feuille ignorée: {str(div_error)}")
                    continue

            if skipped_divisions:
                self.log(f"\n⚠️ Divisions non chargées: {', '.join(skipped_divisions)}")

            if load_team_stats and touched_season_ids:
                self.log("📤 Calcul du classement (team_season_stats)...")
                for season_id in touched_season_ids:
                    self._recompute_team_season_stats(cursor, season_id)
                self.conn.commit()
                self.log(f"✅ Classement recalculé pour {len(touched_season_ids)} saison(s)")

            cursor.close()
            messagebox.showinfo("Succès", f"✅ {total_matches} matches chargés avec succès!")
            self.log(f"✅ Chargement terminé! {total_matches} matches au total.")

        except Exception as e:
            if self.conn and not self.conn.closed:
                try:
                    self.conn.rollback()
                except Exception:
                    pass
            self.log(f"❌ Erreur: {str(e)}")
            messagebox.showerror("Erreur", f"Erreur lors du chargement: {str(e)}")

        finally:
            self.progress.stop()
            self.is_loading = False
            if self.conn and not self.conn.closed:
                try:
                    self.conn.close()
                except Exception:
                    pass
    
    # =========================================================================
    # CHARGEMENT LOGOS
    # =========================================================================
    
    def load_logos(self):
        """Charger les logos depuis ZIP"""
        if not self.zip_file:
            messagebox.showwarning("Attention", "Sélectionnez un fichier ZIP!")
            return
        
        championship = self.championship_var.get()
        if not championship:
            messagebox.showwarning("Attention", "Sélectionnez un championnat!")
            return
        
        thread = threading.Thread(target=self._load_logos_thread, args=(championship,))
        thread.start()
    
    def _load_logos_thread(self, championship):
        """Thread de chargement des logos"""
        try:
            self.is_loading = True
            self.progress.start()
            
            logo_size = self.logo_size_var.get()
            self.log(f"🖼️ Chargement des logos ({logo_size}) pour {championship}...")
            
            if not self.connect():
                self.log("❌ Erreur de connexion")
                return
            
            logos_loaded = 0
            logos_skipped = 0
            
            with zipfile.ZipFile(self.zip_file, 'r') as zip_ref:
                file_list = zip_ref.namelist()
                self.log(f"📋 {len(file_list)} fichiers trouvés")
                
                cursor = self.conn.cursor()
                
                # Filtrer les fichiers par taille
                size_files = [f for f in file_list if logo_size in f]
                self.log(f"   📊 {len(size_files)} fichiers de taille {logo_size}")
                
                for file_path in size_files:
                    if file_path.endswith('.png'):
                        # Extraire le nom de l'équipe
                        filename = Path(file_path).stem
                        
                        # Mapper au nom dans la BD
                        team_name = self._map_filename_to_team(filename)
                        
                        if team_name:
                            # Créer le nom stocké
                            stored_name = f"{filename}.png"
                            
                            # Créer l'URL Supabase Storage
                            logo_url = f"https://YOUR_PROJECT.supabase.co/storage/v1/object/public/team-logos/{championship}/{logo_size}/{stored_name}"
                            
                            # Mettre à jour la BD
                            cursor.execute("""
                                UPDATE teams 
                                SET logo_url = %s 
                                WHERE team_name = %s
                            """, (logo_url, team_name))
                            
                            logos_loaded += 1
                            self.log(f"   ✅ {team_name}")
                        else:
                            logos_skipped += 1
                            self.log(f"   ⚠️ Équipe non reconnue: {filename}")
                
                self.conn.commit()
                cursor.close()
            
            messagebox.showinfo("Succès", f"✅ {logos_loaded} logos chargés!\n({logos_skipped} ignorés)")
            self.log(f"✅ {logos_loaded} logos chargés! ({logos_skipped} ignorés)")
            
        except Exception as e:
            self.log(f"❌ Erreur: {str(e)}")
            messagebox.showerror("Erreur", f"Erreur lors du chargement des logos: {str(e)}")
        
        finally:
            self.progress.stop()
            self.is_loading = False
            if self.conn:
                self.conn.close()
    
    def _map_filename_to_team(self, filename: str) -> Optional[str]:
        """Mapper le nom de fichier au nom de l'équipe"""
        return TEAM_MAPPING.get(filename.lower())

    # =========================================================================
    # IMPORT MASSIF DES LOGOS (dossier img/) VERS SUPABASE STORAGE
    # =========================================================================

    def _storage_headers(self, service_key, content_type=None):
        headers = {'Authorization': f'Bearer {service_key}', 'apikey': service_key}
        if content_type:
            headers['Content-Type'] = content_type
            headers['x-upsert'] = 'true'
        return headers

    def _ensure_storage_bucket(self, project_url, service_key, bucket='team-logos'):
        """Crée le bucket public s'il n'existe pas déjà (idempotent)"""
        resp = requests.post(
            f"{project_url}/storage/v1/bucket",
            headers=self._storage_headers(service_key),
            json={'id': bucket, 'name': bucket, 'public': True},
            timeout=30,
        )
        if resp.status_code not in (200, 201) and 'already exists' not in resp.text.lower():
            raise RuntimeError(f"Impossible de créer le bucket '{bucket}': {resp.status_code} {resp.text}")

    def _upload_logo(self, project_url, service_key, bucket, path, data):
        """Uploade un fichier vers Supabase Storage (écrase si déjà présent), renvoie son URL publique"""
        resp = requests.post(
            f"{project_url}/storage/v1/object/{bucket}/{path}",
            headers=self._storage_headers(service_key, content_type='image/png'),
            data=data,
            timeout=30,
        )
        if resp.status_code not in (200, 201):
            raise RuntimeError(f"Upload échoué ({resp.status_code}): {resp.text}")
        return f"{project_url}/storage/v1/object/public/{bucket}/{path}"

    @staticmethod
    def _slugify(text):
        return re.sub(r'[^a-z0-9]+', '-', text.lower()).strip('-')

    def import_all_logos(self):
        """Uploader tous les logos du dossier img/ vers Supabase Storage et mettre à jour teams.logo_url"""
        img_dir = Path(__file__).parent / 'img'
        if not img_dir.is_dir():
            messagebox.showwarning("Attention", f"Dossier introuvable: {img_dir}")
            return

        if not self.project_url_entry.get() or not self.service_key_entry.get():
            messagebox.showwarning("Attention", "Renseigne l'URL du projet et la clé service_role dans l'onglet Configuration!")
            return

        if not self.connect():
            messagebox.showerror("Erreur", "Impossible de se connecter à Supabase")
            return

        thread = threading.Thread(target=self._import_all_logos_thread, args=(img_dir,))
        thread.start()

    def _import_all_logos_thread(self, img_dir):
        cursor = None
        try:
            self.is_loading = True
            self.progress.start()

            project_url = self.project_url_entry.get().rstrip('/')
            service_key = self.service_key_entry.get()
            logo_size = self.logo_size_var.get()

            self.log(f"📦 Import massif des logos ({logo_size}) depuis {img_dir}...")
            self._ensure_storage_bucket(project_url, service_key)

            zip_paths = sorted(
                img_dir.glob('*.zip'),
                key=lambda p: LOGO_ZIP_INFO.get(p.name, ('ZZZ', p.name))[0]
            )
            if not zip_paths:
                self.log("⚠️ Aucun fichier .zip trouvé dans img/")
                return

            cursor = self.conn.cursor()
            last_country = None
            total_matched, total_skipped = 0, 0
            unmapped_slugs = set()

            for zip_path in zip_paths:
                country_name, competition_name = LOGO_ZIP_INFO.get(
                    zip_path.name, ('Autre', zip_path.stem)
                )
                competition_slug = self._slugify(competition_name)

                if country_name != last_country:
                    self.log(f"\n🌍 ===== {country_name} =====")
                    last_country = country_name

                matched, skipped = 0, 0
                with zipfile.ZipFile(zip_path, 'r') as zip_ref:
                    entries = [n for n in zip_ref.namelist() if n.startswith(f'{logo_size}/') and n.endswith('.png')]

                    for entry in entries:
                        filename = entry.split('/')[-1]
                        slug = filename.split('.')[0]
                        team_name = TEAM_SLUG_ALIASES.get(slug)
                        if not team_name:
                            unmapped_slugs.add(slug)
                            skipped += 1
                            continue

                        data = zip_ref.read(entry)
                        storage_path = f"{competition_slug}/{logo_size}/{slug}.png"
                        logo_url = self._upload_logo(project_url, service_key, 'team-logos', storage_path, data)

                        cursor.execute("UPDATE teams SET logo_url = %s WHERE team_name = %s", (logo_url, team_name))
                        if cursor.rowcount > 0:
                            matched += 1
                        else:
                            skipped += 1  # club pas encore en base (pas encore chargé via Excel)

                self.conn.commit()
                total_matched += matched
                total_skipped += skipped
                self.log(f"  ✅ {competition_name}: {matched} logos mis à jour, {skipped} ignorés")

            cursor.close()

            if unmapped_slugs:
                self.log(f"\n⚠️ Slugs sans alias connu (ajoute-les à TEAM_SLUG_ALIASES si besoin): {', '.join(sorted(unmapped_slugs))}")

            messagebox.showinfo("Succès", f"✅ {total_matched} logos mis à jour!\n({total_skipped} ignorés, clubs absents de la base)")
            self.log(f"✅ Import terminé! {total_matched} logos mis à jour, {total_skipped} ignorés.")

        except Exception as e:
            if self.conn and not self.conn.closed:
                try:
                    self.conn.rollback()
                except Exception:
                    pass
            self.log(f"❌ Erreur: {str(e)}")
            messagebox.showerror("Erreur", f"Erreur lors de l'import des logos: {str(e)}")

        finally:
            self.progress.stop()
            self.is_loading = False
            if self.conn and not self.conn.closed:
                try:
                    self.conn.close()
                except Exception:
                    pass

    # =========================================================================
    # MÉTHODES UTILITAIRES
    # =========================================================================
    
    def load_all(self):
        """Charger tout (Excel + Logos)"""
        if not self.excel_file or not self.zip_file:
            messagebox.showwarning("Attention", "Sélectionnez les fichiers Excel ET ZIP!")
            return
        
        self.log("🚀 Démarrage du chargement complet...")
        self.load_excel_data()
        self.root.after(3000, self.load_logos)
    
    def reset(self):
        """Réinitialiser"""
        self.excel_file = None
        self.zip_file = None
        self.excel_label.config(text="❌ Aucun fichier", foreground='#f85149')
        self.zip_label.config(text="❌ Aucun fichier", foreground='#f85149')
        self.log("🔄 Réinitialisation...")
    
    def log(self, message: str):
        """Ajouter un message au log"""
        timestamp = datetime.now().strftime("%H:%M:%S")
        log_message = f"[{timestamp}] {message}\n"
        self.log_text.insert(tk.END, log_message)
        self.log_text.see(tk.END)
        self.root.update()

# ============================================================================
# MAIN
# ============================================================================

if __name__ == '__main__':
    root = tk.Tk()
    app = FootballDataLoaderPRO(root)
    root.mainloop()
