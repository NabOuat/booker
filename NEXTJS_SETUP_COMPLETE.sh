#!/bin/bash
# 🚀 SETUP COMPLET NEXT.JS FOOTBALL APP
# Copier/coller tout ce script pour setup automatique

set -e

echo "🎯 CRÉATION DU PROJET NEXT.JS FOOTBALL APP"
echo "==========================================="
echo ""

# ============================================================================
# 1. CRÉER LE PROJET NEXT.JS
# ============================================================================

echo "📦 Étape 1: Création du projet Next.js..."

npx create-next-app@latest football-app \
  --typescript \
  --tailwind \
  --eslint \
  --src-dir \
  --app \
  --import-alias '@/*' \
  --use-npm \
  --no-git

cd football-app

# ============================================================================
# 2. INSTALLER LES DÉPENDANCES SUPPLÉMENTAIRES
# ============================================================================

echo ""
echo "📚 Étape 2: Installation des dépendances..."

npm install \
  @supabase/supabase-js \
  zustand \
  axios \
  react-query \
  @tanstack/react-query \
  clsx \
  tailwind-merge \
  lucide-react \
  next-themes \
  date-fns

echo "✅ Dépendances installées!"

# ============================================================================
# 3. CRÉER LA STRUCTURE DU PROJET
# ============================================================================

echo ""
echo "🏗️  Étape 3: Création de la structure..."

# Créer les dossiers
mkdir -p src/lib
mkdir -p src/components/{common,layout,matches,teams}
mkdir -p src/pages
mkdir -p src/hooks
mkdir -p src/types
mkdir -p src/utils
mkdir -p src/styles
mkdir -p public/images

echo "✅ Dossiers créés!"

# ============================================================================
# 4. CRÉER LES FICHIERS DE CONFIGURATION
# ============================================================================

echo ""
echo "⚙️  Étape 4: Configuration..."

# .env.local
cat > .env.local << 'EOF'
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=YOUR_ANON_KEY
EOF

# .env.example
cat > .env.example << 'EOF'
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=YOUR_ANON_KEY
EOF

# tsconfig.json (déjà créé par create-next-app, mais on peut le mettre à jour)
cat > tsconfig.json << 'EOF'
{
  "compilerOptions": {
    "target": "ES2020",
    "useDefineForClassFields": true,
    "lib": ["ES2020", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "skipLibCheck": true,
    "esModuleInterop": true,
    "allowSyntheticDefaultImports": true,

    /* Bundler mode */
    "moduleResolution": "bundler",
    "allowImportingTsExtensions": true,
    "resolveJsonModule": true,
    "isolatedModules": true,
    "noEmit": true,
    "jsx": "react-jsx",

    /* Linting */
    "strict": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "noFallthroughCasesInSwitch": true,
    "baseUrl": ".",
    "paths": {
      "@/*": ["./src/*"]
    }
  },
  "include": ["src"],
  "references": [{ "path": "./tsconfig.node.json" }]
}
EOF

echo "✅ Configuration créée!"

# ============================================================================
# 5. CRÉER LES FICHIERS DE BASE
# ============================================================================

echo ""
echo "📝 Étape 5: Création des fichiers de base..."

# lib/supabase.ts
cat > src/lib/supabase.ts << 'EOF'
import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseKey) {
  throw new Error('Missing Supabase credentials')
}

export const supabase = createClient(supabaseUrl, supabaseKey)

// Type definitions
export type Tables = {
  teams: {
    Row: {
      team_id: number
      team_name: string
      short_name: string | null
      logo_url: string | null
      color_primary: string | null
      color_secondary: string | null
      created_at: string
    }
  }
  seasons: {
    Row: {
      season_id: number
      season_name: string
      start_year: number
      end_year: number
      division: string
    }
  }
  matches: {
    Row: {
      match_id: number
      season_id: number
      match_date: string
      match_time: string | null
      home_team_id: number
      away_team_id: number
      referee_id: number | null
      full_time_home_goals: number
      full_time_away_goals: number
      full_time_result: string
      half_time_home_goals: number
      half_time_away_goals: number
      half_time_result: string
      created_at: string
    }
  }
  match_statistics: {
    Row: {
      stat_id: number
      match_id: number
      home_shots: number
      away_shots: number
      home_shots_on_target: number
      away_shots_on_target: number
      home_fouls: number
      away_fouls: number
      home_corners: number
      away_corners: number
      home_yellow_cards: number
      away_yellow_cards: number
      home_red_cards: number
      away_red_cards: number
    }
  }
  betting_odds: {
    Row: {
      odds_id: number
      match_id: number
      bookmaker: string
      home_win: number
      draw: number
      away_win: number
      over_2_5: number | null
      under_2_5: number | null
    }
  }
  aggregated_odds: {
    Row: {
      agg_odds_id: number
      match_id: number
      max_home_win: number
      max_draw: number
      max_away_win: number
      avg_home_win: number
      avg_draw: number
      avg_away_win: number
    }
  }
  team_season_stats: {
    Row: {
      team_season_id: number
      team_id: number
      season_id: number
      matches_played: number
      wins: number
      draws: number
      losses: number
      goals_for: number
      goals_against: number
      goal_difference: number
      points: number
    }
  }
}
EOF

# types/index.ts
cat > src/types/index.ts << 'EOF'
import { Tables } from '@/lib/supabase'

export type Team = Tables['teams']['Row']
export type Season = Tables['seasons']['Row']
export type Match = Tables['matches']['Row'] & {
  home_team?: Team
  away_team?: Team
}
export type MatchStatistics = Tables['match_statistics']['Row']
export type BettingOdds = Tables['betting_odds']['Row']
export type AggregatedOdds = Tables['aggregated_odds']['Row']
export type TeamSeasonStats = Tables['team_season_stats']['Row'] & {
  team?: Team
}

export interface MatchWithDetails extends Match {
  home_team: Team
  away_team: Team
  match_statistics?: MatchStatistics
  betting_odds?: BettingOdds
  aggregated_odds?: AggregatedOdds
}
EOF

# hooks/useMatches.ts
cat > src/hooks/useMatches.ts << 'EOF'
'use client'
import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { MatchWithDetails } from '@/types'

export function useMatches(limit: number = 10) {
  const [matches, setMatches] = useState<MatchWithDetails[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const fetchMatches = async () => {
      try {
        setLoading(true)
        const { data, error: err } = await supabase
          .from('matches')
          .select(`
            *,
            home_team:teams!home_team_id(*),
            away_team:teams!away_team_id(*)
          `)
          .limit(limit)
          .order('match_date', { ascending: false })

        if (err) throw err
        setMatches(data || [])
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Error fetching matches')
      } finally {
        setLoading(false)
      }
    }

    fetchMatches()
  }, [limit])

  return { matches, loading, error }
}
EOF

# hooks/useTeams.ts
cat > src/hooks/useTeams.ts << 'EOF'
'use client'
import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { Team } from '@/types'

export function useTeams() {
  const [teams, setTeams] = useState<Team[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const fetchTeams = async () => {
      try {
        setLoading(true)
        const { data, error: err } = await supabase
          .from('teams')
          .select('*')
          .order('team_name')

        if (err) throw err
        setTeams(data || [])
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Error fetching teams')
      } finally {
        setLoading(false)
      }
    }

    fetchTeams()
  }, [])

  return { teams, loading, error }
}
EOF

echo "✅ Fichiers créés!"

# ============================================================================
# 6. CRÉER LES COMPOSANTS
# ============================================================================

echo ""
echo "🎨 Étape 6: Création des composants..."

# MatchCard component
cat > src/components/matches/MatchCard.tsx << 'EOF'
'use client'
import { MatchWithDetails } from '@/types'
import Image from 'next/image'

interface MatchCardProps {
  match: MatchWithDetails
}

export function MatchCard({ match }: MatchCardProps) {
  return (
    <div className="border rounded-lg p-4 hover:shadow-lg transition hover:bg-gray-50">
      <div className="flex justify-between items-center">
        {/* Home Team */}
        <div className="flex items-center gap-3 flex-1">
          {match.home_team?.logo_url && (
            <div className="relative w-10 h-10 flex-shrink-0">
              <Image
                src={match.home_team.logo_url}
                alt={match.home_team.team_name}
                fill
                className="object-contain"
              />
            </div>
          )}
          <span className="font-semibold truncate">{match.home_team?.team_name}</span>
        </div>

        {/* Score */}
        <div className="mx-4 text-center">
          <div className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
            {match.full_time_home_goals} - {match.full_time_away_goals}
          </div>
          <div className="text-xs text-gray-500">{match.match_date}</div>
        </div>

        {/* Away Team */}
        <div className="flex items-center gap-3 flex-1 justify-end">
          <span className="font-semibold truncate text-right">{match.away_team?.team_name}</span>
          {match.away_team?.logo_url && (
            <div className="relative w-10 h-10 flex-shrink-0">
              <Image
                src={match.away_team.logo_url}
                alt={match.away_team.team_name}
                fill
                className="object-contain"
              />
            </div>
          )}
        </div>
      </div>

      {/* Result Badge */}
      <div className="mt-3 flex gap-2">
        <span className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded">
          MT: {match.half_time_home_goals} - {match.half_time_away_goals}
        </span>
        <span className="text-xs bg-purple-100 text-purple-800 px-2 py-1 rounded">
          {match.full_time_result === 'H' 
            ? '🏠 Domicile' 
            : match.full_time_result === 'A' 
            ? '✈️ Extérieur' 
            : '🤝 Match nul'}
        </span>
      </div>
    </div>
  )
}
EOF

# Navbar component
cat > src/components/layout/Navbar.tsx << 'EOF'
'use client'
import Link from 'next/link'

export function Navbar() {
  return (
    <nav className="bg-white border-b sticky top-0 z-50">
      <div className="max-w-6xl mx-auto px-4 py-4">
        <div className="flex justify-between items-center">
          <Link href="/" className="font-bold text-2xl bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
            ⚽ Football
          </Link>
          <div className="flex gap-6">
            <Link href="/matches" className="hover:text-blue-600 transition">Matches</Link>
            <Link href="/teams" className="hover:text-blue-600 transition">Équipes</Link>
            <Link href="/standings" className="hover:text-blue-600 transition">Classement</Link>
          </div>
        </div>
      </div>
    </nav>
  )
}
EOF

# Loading skeleton
cat > src/components/common/Skeleton.tsx << 'EOF'
export function Skeleton({ className = '' }: { className?: string }) {
  return (
    <div className={`animate-pulse bg-gray-200 rounded ${className}`} />
  )
}

export function MatchCardSkeleton() {
  return (
    <div className="border rounded-lg p-4 space-y-3">
      <Skeleton className="h-12 w-full" />
      <Skeleton className="h-4 w-32" />
    </div>
  )
}
EOF

echo "✅ Composants créés!"

# ============================================================================
# 7. CRÉER LES PAGES
# ============================================================================

echo ""
echo "📄 Étape 7: Création des pages..."

# app/layout.tsx (mise à jour)
cat > src/app/layout.tsx << 'EOF'
import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import { Navbar } from '@/components/layout/Navbar'
import '@/styles/globals.css'

const inter = Inter({ subsets: ['latin'] })

export const metadata: Metadata = {
  title: 'Football Stats',
  description: 'Matches, Teams, Statistics - Premier League',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="fr">
      <body className={`${inter.className} bg-gray-50`}>
        <Navbar />
        {children}
      </body>
    </html>
  )
}
EOF

# app/page.tsx (home)
cat > src/app/page.tsx << 'EOF'
'use client'
import Link from 'next/link'

export default function Home() {
  return (
    <main className="max-w-6xl mx-auto px-4 py-12">
      <div className="text-center mb-12">
        <h1 className="text-5xl font-bold mb-4 bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
          ⚽ Football Analytics
        </h1>
        <p className="text-xl text-gray-600 mb-8">
          Découvrez les statistiques et les résultats de la Premier League
        </p>
        
        <div className="grid md:grid-cols-3 gap-4">
          <Link href="/matches" className="bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition">
            📊 Voir les Matches
          </Link>
          <Link href="/teams" className="bg-purple-600 text-white px-6 py-3 rounded-lg hover:bg-purple-700 transition">
            🏆 Équipes
          </Link>
          <Link href="/standings" className="bg-green-600 text-white px-6 py-3 rounded-lg hover:bg-green-700 transition">
            📈 Classements
          </Link>
        </div>
      </div>

      <div className="grid md:grid-cols-3 gap-6 mt-12">
        <div className="bg-white p-6 rounded-lg shadow">
          <h2 className="text-2xl font-bold mb-2">760</h2>
          <p className="text-gray-600">Matches</p>
        </div>
        <div className="bg-white p-6 rounded-lg shadow">
          <h2 className="text-2xl font-bold mb-2">23</h2>
          <p className="text-gray-600">Équipes</p>
        </div>
        <div className="bg-white p-6 rounded-lg shadow">
          <h2 className="text-2xl font-bold mb-2">2</h2>
          <p className="text-gray-600">Saisons</p>
        </div>
      </div>
    </main>
  )
}
EOF

# app/matches/page.tsx
cat > src/app/matches/page.tsx << 'EOF'
'use client'
import { useMatches } from '@/hooks/useMatches'
import { MatchCard } from '@/components/matches/MatchCard'
import { MatchCardSkeleton } from '@/components/common/Skeleton'

export default function MatchesPage() {
  const { matches, loading, error } = useMatches(20)

  return (
    <main className="max-w-6xl mx-auto px-4 py-8">
      <h1 className="text-4xl font-bold mb-8">Matches</h1>

      {error && (
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
          Erreur: {error}
        </div>
      )}

      <div className="space-y-4">
        {loading ? (
          <>
            <MatchCardSkeleton />
            <MatchCardSkeleton />
            <MatchCardSkeleton />
          </>
        ) : matches.length > 0 ? (
          matches.map((match) => (
            <MatchCard key={match.match_id} match={match} />
          ))
        ) : (
          <p className="text-center text-gray-500 py-8">Aucun match trouvé</p>
        )}
      </div>
    </main>
  )
}
EOF

# app/teams/page.tsx
cat > src/app/teams/page.tsx << 'EOF'
'use client'
import { useTeams } from '@/hooks/useTeams'
import Image from 'next/image'

export default function TeamsPage() {
  const { teams, loading, error } = useTeams()

  return (
    <main className="max-w-6xl mx-auto px-4 py-8">
      <h1 className="text-4xl font-bold mb-8">Équipes</h1>

      {error && (
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
          Erreur: {error}
        </div>
      )}

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
        {loading ? (
          <p>Chargement...</p>
        ) : teams.length > 0 ? (
          teams.map((team) => (
            <div key={team.team_id} className="bg-white p-4 rounded-lg shadow hover:shadow-lg transition">
              <div className="flex items-start gap-4">
                {team.logo_url && (
                  <div className="relative w-12 h-12 flex-shrink-0">
                    <Image
                      src={team.logo_url}
                      alt={team.team_name}
                      fill
                      className="object-contain"
                    />
                  </div>
                )}
                <div>
                  <h3 className="font-bold text-lg">{team.team_name}</h3>
                  <div className="flex gap-2 mt-2">
                    {team.color_primary && (
                      <div
                        className="w-6 h-6 rounded border border-gray-300"
                        style={{ backgroundColor: team.color_primary }}
                        title="Couleur primaire"
                      />
                    )}
                    {team.color_secondary && (
                      <div
                        className="w-6 h-6 rounded border border-gray-300"
                        style={{ backgroundColor: team.color_secondary }}
                        title="Couleur secondaire"
                      />
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))
        ) : (
          <p>Aucune équipe trouvée</p>
        )}
      </div>
    </main>
  )
}
EOF

# app/standings/page.tsx
cat > src/app/standings/page.tsx << 'EOF'
'use client'
import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { TeamSeasonStats } from '@/types'

export default function StandingsPage() {
  const [standings, setStandings] = useState<TeamSeasonStats[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchStandings = async () => {
      try {
        const { data, error } = await supabase
          .from('team_season_stats')
          .select('*, team:teams(*)')
          .eq('season_id', 1)
          .order('points', { ascending: false })
          .order('goal_difference', { ascending: false })

        if (error) throw error
        setStandings(data || [])
      } finally {
        setLoading(false)
      }
    }

    fetchStandings()
  }, [])

  return (
    <main className="max-w-6xl mx-auto px-4 py-8">
      <h1 className="text-4xl font-bold mb-8">Classement 2024-2025</h1>

      <div className="bg-white rounded-lg shadow overflow-hidden">
        <table className="w-full">
          <thead className="bg-gray-100 border-b">
            <tr>
              <th className="px-4 py-3 text-left">Pos</th>
              <th className="px-4 py-3 text-left">Équipe</th>
              <th className="px-4 py-3 text-center">J</th>
              <th className="px-4 py-3 text-center">G</th>
              <th className="px-4 py-3 text-center">N</th>
              <th className="px-4 py-3 text-center">P</th>
              <th className="px-4 py-3 text-center">BP</th>
              <th className="px-4 py-3 text-center">BC</th>
              <th className="px-4 py-3 text-center">Diff</th>
              <th className="px-4 py-3 text-center">Pts</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={10} className="px-4 py-3 text-center">Chargement...</td>
              </tr>
            ) : standings.length > 0 ? (
              standings.map((team, idx) => (
                <tr key={team.team_season_id} className="border-b hover:bg-gray-50">
                  <td className="px-4 py-3 font-bold text-lg">{idx + 1}</td>
                  <td className="px-4 py-3">{team.team_name || 'N/A'}</td>
                  <td className="px-4 py-3 text-center">{team.matches_played}</td>
                  <td className="px-4 py-3 text-center text-green-600 font-bold">{team.wins}</td>
                  <td className="px-4 py-3 text-center text-yellow-600 font-bold">{team.draws}</td>
                  <td className="px-4 py-3 text-center text-red-600 font-bold">{team.losses}</td>
                  <td className="px-4 py-3 text-center">{team.goals_for}</td>
                  <td className="px-4 py-3 text-center">{team.goals_against}</td>
                  <td className="px-4 py-3 text-center font-bold">{team.goal_difference}</td>
                  <td className="px-4 py-3 text-center text-lg font-bold text-blue-600">{team.points}</td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={10} className="px-4 py-3 text-center">Aucune donnée</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </main>
  )
}
EOF

echo "✅ Pages créées!"

# ============================================================================
# 8. CRÉER LES STYLES
# ============================================================================

echo ""
echo "🎨 Étape 8: Configuration des styles..."

# globals.css
cat > src/styles/globals.css << 'EOF'
@tailwind base;
@tailwind components;
@tailwind utilities;

* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

html {
  scroll-behavior: smooth;
}

body {
  background-color: #f9fafb;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Roboto', 'Oxygen',
    'Ubuntu', 'Cantarell', 'Fira Sans', 'Droid Sans', 'Helvetica Neue',
    sans-serif;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
}

code {
  font-family: source-code-pro, Menlo, Monaco, Consolas, 'Courier New',
    monospace;
}

/* Scrollbar */
::-webkit-scrollbar {
  width: 8px;
}

::-webkit-scrollbar-track {
  background: #f1f1f1;
}

::-webkit-scrollbar-thumb {
  background: #888;
  border-radius: 4px;
}

::-webkit-scrollbar-thumb:hover {
  background: #555;
}
EOF

echo "✅ Styles configurés!"

# ============================================================================
# 9. CRÉER FICHIERS DE CONFIGURATION
# ============================================================================

echo ""
echo "⚙️  Étape 9: Fichiers de configuration..."

# .gitignore (mise à jour)
cat >> .gitignore << 'EOF'

# Environment variables
.env
.env.local
.env.development.local
.env.test.local
.env.production.local

# IDE
.vscode/
.idea/
*.swp
*.swo
EOF

# next.config.js (mise à jour pour images)
cat > next.config.js << 'EOF'
/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'raw.githubusercontent.com',
      },
      {
        protocol: 'https',
        hostname: '**.supabase.co',
      },
    ],
  },
  typescript: {
    tsconfigPath: './tsconfig.json',
  },
}

module.exports = nextConfig
EOF

# package.json scripts
cat > package.json << 'EOF'
{
  "name": "football-app",
  "version": "0.1.0",
  "private": true,
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start",
    "lint": "next lint",
    "type-check": "tsc --noEmit"
  },
  "dependencies": {
    "@supabase/supabase-js": "^2.38.0",
    "@tanstack/react-query": "^5.22.0",
    "axios": "^1.6.0",
    "clsx": "^2.0.0",
    "date-fns": "^2.30.0",
    "lucide-react": "^0.294.0",
    "next": "14.0.0",
    "next-themes": "^0.2.1",
    "react": "^18.2.0",
    "react-dom": "^18.2.0",
    "react-query": "^3.39.0",
    "tailwind-merge": "^2.2.0",
    "zustand": "^4.4.0"
  },
  "devDependencies": {
    "@types/node": "^20.0.0",
    "@types/react": "^18.2.0",
    "@types/react-dom": "^18.2.0",
    "autoprefixer": "^10.4.0",
    "eslint": "^8.0.0",
    "eslint-config-next": "14.0.0",
    "postcss": "^8.4.0",
    "tailwindcss": "^3.3.0",
    "typescript": "^5.0.0"
  }
}
EOF

echo "✅ Configuration complète!"

# ============================================================================
# 10. CRÉER LE README
# ============================================================================

echo ""
echo "📚 Étape 10: Documentation..."

cat > README.md << 'EOF'
# ⚽ Football App - Next.js + Supabase

Application web pour visualiser les données de Premier League avec Next.js et Supabase.

## 📋 Prérequis

- Node.js 18+ 
- npm ou yarn
- Compte Supabase (gratuit)

## 🚀 Installation

```bash
# Variables d'environnement
cp .env.example .env.local
# Remplir avec tes credentials Supabase
```

## ⚙️ Configuration Supabase

1. Aller sur https://supabase.com
2. Créer un nouveau projet
3. Exécuter le schéma SQL depuis SUPABASE_QUICK_START.md
4. Récupérer les credentials:
   - Project URL
   - Anon Key
5. Les ajouter dans `.env.local`

## 🏃 Démarrage

```bash
npm run dev
# http://localhost:3000
```

## 📁 Structure

```
src/
├── app/              # Pages Next.js
├── components/       # Composants React
├── hooks/           # Custom hooks
├── lib/             # Configurations (Supabase)
├── types/           # TypeScript types
├── utils/           # Utilitaires
└── styles/          # CSS global
```

## 📚 Pages

- `/` - Page d'accueil
- `/matches` - Liste des matches
- `/teams` - Liste des équipes
- `/standings` - Classements

## 🔑 Dépendances Clés

- **Next.js 14** - Framework React
- **Supabase** - Backend & Base de données
- **Tailwind CSS** - Styling
- **TypeScript** - Type safety
- **Zustand** - State management
- **React Query** - Data fetching

## 🌐 Déploiement

### Vercel (Recommandé - 1 clic)

```bash
npm install -g vercel
vercel
```

### Variables d'env sur Vercel

Ajouter dans Vercel Settings:
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`

## 📖 Commandes

```bash
npm run dev         # Dev server
npm run build       # Build production
npm run start       # Start production
npm run lint        # Linter
npm run type-check  # TypeScript check
```

## 🤝 Contribution

Les PR sont les bienvenues!

## 📄 Licence

MIT
EOF

echo "✅ Documentation créée!"

# ============================================================================
# FINISH
# ============================================================================

echo ""
echo "==========================================="
echo "✅ SETUP TERMINÉ!"
echo "==========================================="
echo ""
echo "📝 Prochaines étapes:"
echo "1. Mettre à jour .env.local avec tes credentials Supabase"
echo "2. npm run dev"
echo "3. Ouvrir http://localhost:3000"
echo ""
echo "📚 Documentation:"
echo "- Voir README.md"
echo "- Consulter src/lib/supabase.ts pour les types"
echo ""
echo "🎉 Prêt à coder!"
echo ""
