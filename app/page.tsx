'use client'

import React, { useState, useEffect, useCallback } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import {
  getSchedule,
  getScheduleLogs,
  pauseSchedule,
  resumeSchedule,
  triggerScheduleNow,
  cronToHuman,
  type Schedule,
  type ExecutionLog,
} from '@/lib/scheduler'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import { Switch } from '@/components/ui/switch'
import { Skeleton } from '@/components/ui/skeleton'
import { Checkbox } from '@/components/ui/checkbox'
import {
  FiTrendingUp,
  FiActivity,
  FiClock,
  FiMail,
  FiSettings,
  FiList,
  FiBarChart2,
  FiPlay,
  FiPause,
  FiRefreshCw,
  FiSearch,
  FiPlus,
  FiX,
  FiCheck,
  FiChevronDown,
  FiChevronUp,
  FiAlertTriangle,
  FiCalendar,
  FiHome,
  FiStar,
  FiEye,
  FiZap,
  FiGrid,
} from 'react-icons/fi'

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const MANAGER_AGENT_ID = '69995d08bdf6b4ca4c1beddb'
const SCHEDULE_ID = '69995d0e399dfadeac37e235'

const AGENTS = [
  { id: '69995d08bdf6b4ca4c1beddb', name: 'Stock Analysis Coordinator', role: 'Manager - orchestrates all sub-agents' },
  { id: '69995ce2bdf6b4ca4c1bedcd', name: 'Market & Price Agent', role: 'Fetches price movements & market data' },
  { id: '69995ce2746ef9435cac7db3', name: 'News & Sentiment Agent', role: 'Analyzes news & social sentiment' },
  { id: '69995ce3a63b170a3b81700f', name: 'Technicals & Fundamentals Agent', role: 'RSI, MACD, P/E, EPS analysis' },
  { id: '69995ce31b86f70befdb22f8', name: 'Analyst Ratings Agent', role: 'Analyst ratings & price targets' },
]

const COMPANY_NAMES: Record<string, string> = {
  AAPL: 'Apple',
  MSFT: 'Microsoft',
  GOOGL: 'Alphabet',
  AMZN: 'Amazon',
  NVDA: 'NVIDIA',
  TSLA: 'Tesla',
  META: 'Meta',
  NFLX: 'Netflix',
  JPM: 'JPMorgan Chase',
  V: 'Visa',
  JNJ: 'Johnson & Johnson',
  WMT: 'Walmart',
  PG: 'Procter & Gamble',
  MA: 'Mastercard',
  UNH: 'UnitedHealth',
  HD: 'Home Depot',
  DIS: 'Disney',
  BAC: 'Bank of America',
  ADBE: 'Adobe',
  CRM: 'Salesforce',
  PYPL: 'PayPal',
  INTC: 'Intel',
  AMD: 'AMD',
  QCOM: 'Qualcomm',
  COST: 'Costco',
  CSCO: 'Cisco',
  AVGO: 'Broadcom',
  TXN: 'Texas Instruments',
  ORCL: 'Oracle',
  IBM: 'IBM',
  UBER: 'Uber',
  ABNB: 'Airbnb',
  SQ: 'Block',
  SHOP: 'Shopify',
  SNAP: 'Snap',
  SPOT: 'Spotify',
  ZM: 'Zoom',
  COIN: 'Coinbase',
  PLTR: 'Palantir',
  RIVN: 'Rivian',
}

const DEFAULT_WATCHLIST = ['AAPL', 'MSFT', 'GOOGL', 'AMZN', 'NVDA']

const DEFAULT_PREFERENCES = {
  email: '',
  depth: 'detailed' as 'summary' | 'detailed',
  focusAreas: [
    'Price movements',
    'News & sentiment',
    'Technical indicators',
    'Earnings & fundamentals',
    'Analyst ratings',
    'Market context',
  ],
}

const ALL_FOCUS_AREAS = [
  'Price movements',
  'News & sentiment',
  'Technical indicators',
  'Earnings & fundamentals',
  'Analyst ratings',
  'Market context',
]

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface AnalysisResult {
  portfolio_overview: string
  market_context: string
  stock_analyses: string
  key_alerts: string
  action_items: string
  email_status: string
}

interface HistoryEntry {
  id: string
  timestamp: string
  stockCount: number
  watchlist: string[]
  result: AnalysisResult
}

interface Preferences {
  email: string
  depth: 'summary' | 'detailed'
  focusAreas: string[]
}

type ActiveSection = 'dashboard' | 'watchlist' | 'preferences' | 'schedule' | 'history'

// ---------------------------------------------------------------------------
// Sample Data
// ---------------------------------------------------------------------------

const SAMPLE_ANALYSIS: AnalysisResult = {
  portfolio_overview:
    '## Portfolio Performance Summary\n\nYour watchlist of 5 stocks shows a **mixed performance** today. The portfolio is up **+0.73%** on aggregate.\n\n- **AAPL**: $198.42 (+1.2%) - Strong momentum\n- **MSFT**: $425.18 (+0.8%) - Steady gains\n- **GOOGL**: $171.33 (-0.4%) - Minor pullback\n- **AMZN**: $192.87 (+1.5%) - Leading gainer\n- **NVDA**: $878.36 (+0.3%) - Consolidating\n\nTotal portfolio value change: **+$2,340** from previous close.',
  market_context:
    '## Market Overview\n\n### Major Indices\n- **S&P 500**: 5,432.10 (+0.45%)\n- **NASDAQ**: 17,123.88 (+0.62%)\n- **Dow Jones**: 38,654.22 (+0.28%)\n\n### Sector Performance\n- Technology: **+0.8%** (outperforming)\n- Healthcare: +0.3%\n- Financials: +0.2%\n- Energy: -0.4%\n- Consumer Discretionary: **+0.9%**\n\n### Key Macro\n- 10Y Treasury: 4.25% (down 3bps)\n- VIX: 13.8 (low volatility)\n- DXY: 104.2 (stable)',
  stock_analyses:
    '## Individual Stock Analysis\n\n### AAPL - Apple Inc.\n**Price**: $198.42 | **Change**: +$2.35 (+1.2%)\n- RSI: 58.3 (neutral)\n- MACD: Bullish crossover confirmed\n- P/E: 31.2 | EPS (TTM): $6.36\n- **Analyst Consensus**: Buy (avg target $215)\n- **News**: New iPhone 16 supply chain reports positive\n\n### MSFT - Microsoft Corp.\n**Price**: $425.18 | **Change**: +$3.38 (+0.8%)\n- RSI: 62.1 (mildly overbought)\n- Support: $418 | Resistance: $432\n- P/E: 36.8 | Revenue growth: +15% YoY\n- **Analyst Consensus**: Strong Buy (avg target $480)\n- **News**: Azure AI revenue growing 40%+\n\n### GOOGL - Alphabet Inc.\n**Price**: $171.33 | **Change**: -$0.69 (-0.4%)\n- RSI: 45.2 (neutral)\n- 50-day MA: $170.50 (price at support)\n- P/E: 25.1 | Strong ad revenue growth\n- **Analyst Consensus**: Buy (avg target $195)\n- **News**: Gemini 2.0 launch receiving positive reception\n\n### AMZN - Amazon.com Inc.\n**Price**: $192.87 | **Change**: +$2.85 (+1.5%)\n- RSI: 64.5 (mildly overbought)\n- Breakout above $190 resistance\n- P/E: 42.3 | AWS margins expanding\n- **Analyst Consensus**: Strong Buy (avg target $225)\n- **News**: AWS new customer wins announced\n\n### NVDA - NVIDIA Corp.\n**Price**: $878.36 | **Change**: +$2.63 (+0.3%)\n- RSI: 55.8 (neutral)\n- Consolidating after recent rally\n- P/E: 65.2 | Revenue growth: +122% YoY\n- **Analyst Consensus**: Strong Buy (avg target $1,100)\n- **News**: Blackwell GPU shipments ramping up',
  key_alerts:
    '## Key Alerts\n\n- **AMZN** broke above $190 resistance - potential for continued upside\n- **MSFT** RSI approaching 65 - watch for overbought signals\n- **GOOGL** testing 50-day moving average support at $170.50\n- **NVDA** consolidation pattern may resolve with next earnings catalyst\n- VIX at 13.8 suggests complacency - keep stop losses in place',
  action_items:
    '## Recommended Actions\n\n1. **Hold AAPL** - Momentum is positive, iPhone cycle tailwinds\n2. **Hold MSFT** - Consider trimming if RSI exceeds 70\n3. **Monitor GOOGL** - Add on bounce from $170 support\n4. **Hold AMZN** - Breakout trade, trail stop at $188\n5. **Hold NVDA** - Long-term AI thesis intact, accumulate on dips\n\n### Risk Management\n- Set alerts for GOOGL below $168 (breakdown level)\n- Review portfolio beta exposure - currently 1.15\n- Next major catalyst: FOMC meeting in 12 days',
  email_status: 'Email digest successfully sent to investor@example.com at 7:02 AM ET',
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-2">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### '))
          return (
            <h4 key={i} className="font-semibold text-sm mt-3 mb-1 text-foreground">
              {formatInline(line.slice(4))}
            </h4>
          )
        if (line.startsWith('## '))
          return (
            <h3 key={i} className="font-semibold text-base mt-3 mb-1 text-foreground">
              {formatInline(line.slice(3))}
            </h3>
          )
        if (line.startsWith('# '))
          return (
            <h2 key={i} className="font-bold text-lg mt-4 mb-2 text-foreground">
              {formatInline(line.slice(2))}
            </h2>
          )
        if (line.startsWith('- ') || line.startsWith('* '))
          return (
            <li key={i} className="ml-4 list-disc text-sm text-muted-foreground">
              {formatInline(line.slice(2))}
            </li>
          )
        if (/^\d+\.\s/.test(line))
          return (
            <li key={i} className="ml-4 list-decimal text-sm text-muted-foreground">
              {formatInline(line.replace(/^\d+\.\s/, ''))}
            </li>
          )
        if (!line.trim()) return <div key={i} className="h-1" />
        return (
          <p key={i} className="text-sm text-muted-foreground">
            {formatInline(line)}
          </p>
        )
      })}
    </div>
  )
}

function formatInline(text: string): React.ReactNode {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) =>
    i % 2 === 1 ? (
      <strong key={i} className="font-semibold text-foreground">
        {part}
      </strong>
    ) : (
      <React.Fragment key={i}>{part}</React.Fragment>
    )
  )
}

function formatDate(dateStr: string | null | undefined): string {
  if (!dateStr) return 'N/A'
  try {
    const d = new Date(dateStr)
    return d.toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      timeZoneName: 'short',
    })
  } catch {
    return dateStr
  }
}

function generateId(): string {
  return Math.random().toString(36).substring(2, 15) + Date.now().toString(36)
}

// ---------------------------------------------------------------------------
// ErrorBoundary
// ---------------------------------------------------------------------------

class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props)
    this.state = { hasError: false, error: '' }
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
          <div className="text-center p-8 max-w-md">
            <h2 className="text-xl font-semibold mb-2">Something went wrong</h2>
            <p className="text-muted-foreground mb-4 text-sm">{this.state.error}</p>
            <button
              onClick={() => this.setState({ hasError: false, error: '' })}
              className="px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm"
            >
              Try again
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

// ---------------------------------------------------------------------------
// Sidebar Component
// ---------------------------------------------------------------------------

function Sidebar({
  activeSection,
  setActiveSection,
  activeAgentId,
}: {
  activeSection: ActiveSection
  setActiveSection: (s: ActiveSection) => void
  activeAgentId: string | null
}) {
  const navItems: { id: ActiveSection; label: string; icon: React.ReactNode }[] = [
    { id: 'dashboard', label: 'Dashboard', icon: <FiHome size={18} /> },
    { id: 'watchlist', label: 'Watchlist', icon: <FiStar size={18} /> },
    { id: 'preferences', label: 'Preferences', icon: <FiSettings size={18} /> },
    { id: 'schedule', label: 'Schedule', icon: <FiCalendar size={18} /> },
    { id: 'history', label: 'History', icon: <FiClock size={18} /> },
  ]

  return (
    <div className="w-[250px] min-h-screen bg-[hsl(160,30%,5%)] border-r border-[hsl(160,22%,12%)] flex flex-col">
      <div className="p-5 border-b border-[hsl(160,22%,12%)]">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-lg bg-[hsl(160,70%,40%)] flex items-center justify-center">
            <FiActivity size={20} className="text-white" />
          </div>
          <div>
            <h1 className="text-lg font-bold tracking-tight text-foreground font-sans">StockPulse</h1>
            <p className="text-[11px] text-muted-foreground tracking-wide uppercase">Morning Digest</p>
          </div>
        </div>
        {activeAgentId && (
          <div className="mt-3 flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-[hsl(160,70%,40%)] animate-pulse" />
            <span className="text-xs text-[hsl(160,70%,40%)]">Agent active</span>
          </div>
        )}
      </div>

      <nav className="flex-1 p-3 space-y-1">
        {navItems.map((item) => (
          <button
            key={item.id}
            onClick={() => setActiveSection(item.id)}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 ${activeSection === item.id ? 'bg-[hsl(160,22%,12%)] text-[hsl(160,70%,40%)]' : 'text-muted-foreground hover:text-foreground hover:bg-[hsl(160,22%,12%)]/50'}`}
          >
            {item.icon}
            {item.label}
          </button>
        ))}
      </nav>

      <div className="p-3 border-t border-[hsl(160,22%,12%)]">
        <div className="bg-card rounded-lg p-3 space-y-2">
          <p className="text-[11px] text-muted-foreground uppercase tracking-wider font-medium">Agent Network</p>
          {AGENTS.map((agent) => (
            <div key={agent.id} className="flex items-center gap-2">
              <span
                className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${activeAgentId === agent.id ? 'bg-[hsl(160,70%,40%)] animate-pulse' : 'bg-muted-foreground/40'}`}
              />
              <span className="text-[11px] text-muted-foreground truncate">{agent.name}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Loading Skeleton
// ---------------------------------------------------------------------------

function AnalysisSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((n) => (
          <div key={n} className="bg-card rounded-xl border border-border p-5">
            <Skeleton className="h-3 w-20 mb-3 bg-muted" />
            <Skeleton className="h-8 w-24 mb-2 bg-muted" />
            <Skeleton className="h-3 w-16 bg-muted" />
          </div>
        ))}
      </div>
      <div className="bg-card rounded-xl border border-border p-6">
        <Skeleton className="h-5 w-48 mb-4 bg-muted" />
        <Skeleton className="h-3 w-full mb-2 bg-muted" />
        <Skeleton className="h-3 w-5/6 mb-2 bg-muted" />
        <Skeleton className="h-3 w-4/6 mb-4 bg-muted" />
        <Skeleton className="h-3 w-full mb-2 bg-muted" />
        <Skeleton className="h-3 w-3/4 bg-muted" />
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {[1, 2].map((n) => (
          <div key={n} className="bg-card rounded-xl border border-border p-6">
            <Skeleton className="h-5 w-36 mb-4 bg-muted" />
            <Skeleton className="h-3 w-full mb-2 bg-muted" />
            <Skeleton className="h-3 w-5/6 mb-2 bg-muted" />
            <Skeleton className="h-3 w-4/6 bg-muted" />
          </div>
        ))}
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Collapsible Section
// ---------------------------------------------------------------------------

function CollapsibleSection({
  title,
  icon,
  children,
  defaultOpen = false,
}: {
  title: string
  icon: React.ReactNode
  children: React.ReactNode
  defaultOpen?: boolean
}) {
  const [isOpen, setIsOpen] = useState(defaultOpen)

  return (
    <div className="border border-border rounded-xl overflow-hidden bg-card">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between px-5 py-4 hover:bg-secondary/50 transition-colors"
      >
        <div className="flex items-center gap-3">
          <span className="text-[hsl(160,70%,40%)]">{icon}</span>
          <span className="font-semibold text-sm text-foreground">{title}</span>
        </div>
        {isOpen ? <FiChevronUp size={16} className="text-muted-foreground" /> : <FiChevronDown size={16} className="text-muted-foreground" />}
      </button>
      {isOpen && (
        <div className="px-5 pb-5 border-t border-border pt-4">
          {children}
        </div>
      )}
    </div>
  )
}

// ---------------------------------------------------------------------------
// Dashboard View
// ---------------------------------------------------------------------------

function DashboardView({
  latestAnalysis,
  isLoading,
  error,
  onRunAnalysis,
  lastRunTimestamp,
  showSample,
  watchlist,
}: {
  latestAnalysis: AnalysisResult | null
  isLoading: boolean
  error: string | null
  onRunAnalysis: () => void
  lastRunTimestamp: string | null
  showSample: boolean
  watchlist: string[]
}) {
  const data = showSample ? SAMPLE_ANALYSIS : latestAnalysis
  const hasData = data !== null

  return (
    <div className="space-y-6">
      {/* Header Row */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-foreground tracking-tight">Dashboard</h2>
          <p className="text-sm text-muted-foreground mt-1">
            {lastRunTimestamp ? `Last analysis: ${formatDate(lastRunTimestamp)}` : 'No analysis run yet'}
          </p>
        </div>
        <Button
          onClick={onRunAnalysis}
          disabled={isLoading}
          className="bg-[hsl(160,70%,40%)] hover:bg-[hsl(160,70%,35%)] text-white font-medium px-5"
        >
          {isLoading ? (
            <>
              <FiRefreshCw size={16} className="mr-2 animate-spin" />
              Analyzing...
            </>
          ) : (
            <>
              <FiZap size={16} className="mr-2" />
              Run Analysis Now
            </>
          )}
        </Button>
      </div>

      {/* Error */}
      {error && (
        <div className="bg-[hsl(0,63%,31%)]/10 border border-[hsl(0,63%,31%)]/30 rounded-xl p-4 flex items-start gap-3">
          <FiAlertTriangle size={18} className="text-[hsl(0,63%,40%)] mt-0.5 flex-shrink-0" />
          <div>
            <p className="text-sm font-medium text-[hsl(0,63%,40%)]">Analysis Error</p>
            <p className="text-xs text-muted-foreground mt-1">{error}</p>
          </div>
        </div>
      )}

      {/* Loading */}
      {isLoading && <AnalysisSkeleton />}

      {/* Empty state */}
      {!isLoading && !hasData && !error && (
        <div className="bg-card border border-border rounded-xl p-12 text-center">
          <div className="w-16 h-16 rounded-2xl bg-secondary mx-auto mb-4 flex items-center justify-center">
            <FiBarChart2 size={28} className="text-muted-foreground" />
          </div>
          <h3 className="text-lg font-semibold text-foreground mb-2">No Analysis Yet</h3>
          <p className="text-sm text-muted-foreground max-w-md mx-auto mb-6">
            Click &quot;Run Analysis Now&quot; to get a comprehensive AI-powered analysis of your watchlist stocks, or wait for the next scheduled run.
          </p>
          <Button
            onClick={onRunAnalysis}
            className="bg-[hsl(160,70%,40%)] hover:bg-[hsl(160,70%,35%)] text-white"
          >
            <FiZap size={16} className="mr-2" />
            Run First Analysis
          </Button>
        </div>
      )}

      {/* Stats Row */}
      {hasData && !isLoading && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card className="bg-card border-border shadow-md">
              <CardContent className="p-5">
                <p className="text-xs text-muted-foreground uppercase tracking-wider font-medium mb-2">Portfolio Change</p>
                <p className="text-2xl font-bold font-mono text-[hsl(160,70%,40%)]">+0.73%</p>
                <p className="text-xs text-muted-foreground mt-1">+$2,340 today</p>
              </CardContent>
            </Card>

            <Card className="bg-card border-border shadow-md">
              <CardContent className="p-5">
                <p className="text-xs text-muted-foreground uppercase tracking-wider font-medium mb-2">Market Status</p>
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-[hsl(160,70%,40%)]" />
                  <p className="text-2xl font-bold text-foreground">Open</p>
                </div>
                <p className="text-xs text-muted-foreground mt-1">NYSE / NASDAQ</p>
              </CardContent>
            </Card>

            <Card className="bg-card border-border shadow-md">
              <CardContent className="p-5">
                <p className="text-xs text-muted-foreground uppercase tracking-wider font-medium mb-2">Top Mover</p>
                <div className="flex items-center gap-2">
                  <span className="font-mono font-bold text-2xl text-foreground">AMZN</span>
                  <FiTrendingUp size={18} className="text-[hsl(160,70%,40%)]" />
                </div>
                <p className="text-xs text-[hsl(160,70%,40%)] mt-1">+1.5% today</p>
              </CardContent>
            </Card>

            <Card className="bg-card border-border shadow-md">
              <CardContent className="p-5">
                <p className="text-xs text-muted-foreground uppercase tracking-wider font-medium mb-2">Sentiment</p>
                <Badge className="bg-[hsl(160,70%,40%)]/15 text-[hsl(160,70%,40%)] border-[hsl(160,70%,40%)]/30 text-lg px-3 py-1 font-semibold">
                  Bullish
                </Badge>
                <p className="text-xs text-muted-foreground mt-2">4 of 5 stocks positive</p>
              </CardContent>
            </Card>
          </div>

          {/* Digest Sections */}
          <div className="space-y-3">
            <CollapsibleSection title="Portfolio Overview" icon={<FiGrid size={16} />} defaultOpen={true}>
              {renderMarkdown(data?.portfolio_overview ?? '')}
            </CollapsibleSection>

            <CollapsibleSection title="Market Context" icon={<FiTrendingUp size={16} />} defaultOpen={true}>
              {renderMarkdown(data?.market_context ?? '')}
            </CollapsibleSection>

            <CollapsibleSection title="Stock Analyses" icon={<FiBarChart2 size={16} />} defaultOpen={false}>
              {renderMarkdown(data?.stock_analyses ?? '')}
            </CollapsibleSection>

            <CollapsibleSection title="Key Alerts" icon={<FiAlertTriangle size={16} />} defaultOpen={true}>
              {renderMarkdown(data?.key_alerts ?? '')}
            </CollapsibleSection>

            <CollapsibleSection title="Action Items" icon={<FiCheck size={16} />} defaultOpen={false}>
              {renderMarkdown(data?.action_items ?? '')}
            </CollapsibleSection>

            <CollapsibleSection title="Email Delivery Status" icon={<FiMail size={16} />} defaultOpen={false}>
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-[hsl(160,70%,40%)]/15 flex items-center justify-center">
                  <FiCheck size={16} className="text-[hsl(160,70%,40%)]" />
                </div>
                <p className="text-sm text-muted-foreground">{data?.email_status ?? 'No email status available'}</p>
              </div>
            </CollapsibleSection>
          </div>

          {/* Watchlist quick view */}
          <Card className="bg-card border-border shadow-md">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Tracked Stocks</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-2">
                {watchlist.map((ticker) => (
                  <Badge
                    key={ticker}
                    variant="secondary"
                    className="bg-secondary text-secondary-foreground font-mono font-bold text-sm px-3 py-1"
                  >
                    {ticker}
                  </Badge>
                ))}
              </div>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  )
}

// ---------------------------------------------------------------------------
// Watchlist View
// ---------------------------------------------------------------------------

function WatchlistView({
  watchlist,
  setWatchlist,
}: {
  watchlist: string[]
  setWatchlist: (w: string[]) => void
}) {
  const [newTicker, setNewTicker] = useState('')

  const addTicker = () => {
    const ticker = newTicker.trim().toUpperCase()
    if (!ticker) return
    if (watchlist.includes(ticker)) return
    const updated = [...watchlist, ticker]
    setWatchlist(updated)
    setNewTicker('')
  }

  const removeTicker = (ticker: string) => {
    setWatchlist(watchlist.filter((t) => t !== ticker))
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-foreground tracking-tight">Watchlist</h2>
        <p className="text-sm text-muted-foreground mt-1">Manage the stocks tracked in your morning analysis</p>
      </div>

      {/* Add ticker input */}
      <Card className="bg-card border-border shadow-md">
        <CardContent className="p-5">
          <div className="flex gap-3">
            <div className="relative flex-1">
              <FiSearch size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Enter ticker symbol (e.g., AAPL)"
                value={newTicker}
                onChange={(e) => setNewTicker(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && addTicker()}
                className="pl-10 bg-[hsl(160,22%,20%)] border-[hsl(160,22%,15%)] text-foreground font-mono uppercase placeholder:normal-case placeholder:font-sans"
              />
            </div>
            <Button
              onClick={addTicker}
              disabled={!newTicker.trim()}
              className="bg-[hsl(160,70%,40%)] hover:bg-[hsl(160,70%,35%)] text-white px-5"
            >
              <FiPlus size={16} className="mr-2" />
              Add
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Watchlist Grid */}
      {watchlist.length === 0 ? (
        <div className="bg-card border border-border rounded-xl p-12 text-center">
          <div className="w-16 h-16 rounded-2xl bg-secondary mx-auto mb-4 flex items-center justify-center">
            <FiStar size={28} className="text-muted-foreground" />
          </div>
          <h3 className="text-lg font-semibold text-foreground mb-2">Add your first stock to get started</h3>
          <p className="text-sm text-muted-foreground">Type a ticker symbol above and click Add</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {watchlist.map((ticker) => (
            <Card key={ticker} className="bg-card border-border shadow-md group hover:border-[hsl(160,70%,40%)]/30 transition-all duration-200">
              <CardContent className="p-5 flex items-center justify-between">
                <div>
                  <p className="font-mono font-bold text-xl text-foreground">{ticker}</p>
                  <p className="text-sm text-muted-foreground">{COMPANY_NAMES[ticker] ?? ticker}</p>
                </div>
                <button
                  onClick={() => removeTicker(ticker)}
                  className="w-8 h-8 rounded-lg flex items-center justify-center text-muted-foreground hover:text-[hsl(0,63%,40%)] hover:bg-[hsl(0,63%,31%)]/10 transition-colors opacity-0 group-hover:opacity-100"
                  title="Remove"
                >
                  <FiX size={16} />
                </button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <p className="text-xs text-muted-foreground">{watchlist.length} stocks tracked</p>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Preferences View
// ---------------------------------------------------------------------------

function PreferencesView({
  preferences,
  setPreferences,
}: {
  preferences: Preferences
  setPreferences: (p: Preferences) => void
}) {
  const [localPrefs, setLocalPrefs] = useState<Preferences>(preferences)
  const [saved, setSaved] = useState(false)

  const handleSave = () => {
    setPreferences(localPrefs)
    setSaved(true)
    setTimeout(() => setSaved(false), 3000)
  }

  const toggleFocusArea = (area: string) => {
    setLocalPrefs((prev) => ({
      ...prev,
      focusAreas: prev.focusAreas.includes(area)
        ? prev.focusAreas.filter((a) => a !== area)
        : [...prev.focusAreas, area],
    }))
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-foreground tracking-tight">Preferences</h2>
        <p className="text-sm text-muted-foreground mt-1">Configure your analysis and email settings</p>
      </div>

      {/* Email */}
      <Card className="bg-card border-border shadow-md">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <FiMail size={16} className="text-[hsl(160,70%,40%)]" />
            Email Recipient
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Label htmlFor="email" className="text-sm text-muted-foreground mb-2 block">
            Digest will be sent to this email address
          </Label>
          <Input
            id="email"
            type="email"
            placeholder="you@example.com"
            value={localPrefs.email}
            onChange={(e) => setLocalPrefs((prev) => ({ ...prev, email: e.target.value }))}
            className="bg-[hsl(160,22%,20%)] border-[hsl(160,22%,15%)] text-foreground max-w-md"
          />
        </CardContent>
      </Card>

      {/* Analysis Depth */}
      <Card className="bg-card border-border shadow-md">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <FiEye size={16} className="text-[hsl(160,70%,40%)]" />
            Analysis Depth
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex gap-3">
            <button
              onClick={() => setLocalPrefs((prev) => ({ ...prev, depth: 'summary' }))}
              className={`flex-1 py-3 px-4 rounded-lg text-sm font-medium transition-all border ${localPrefs.depth === 'summary' ? 'bg-[hsl(160,70%,40%)] text-white border-[hsl(160,70%,40%)]' : 'bg-secondary border-border text-muted-foreground hover:text-foreground'}`}
            >
              Summary
            </button>
            <button
              onClick={() => setLocalPrefs((prev) => ({ ...prev, depth: 'detailed' }))}
              className={`flex-1 py-3 px-4 rounded-lg text-sm font-medium transition-all border ${localPrefs.depth === 'detailed' ? 'bg-[hsl(160,70%,40%)] text-white border-[hsl(160,70%,40%)]' : 'bg-secondary border-border text-muted-foreground hover:text-foreground'}`}
            >
              Detailed
            </button>
          </div>
        </CardContent>
      </Card>

      {/* Focus Areas */}
      <Card className="bg-card border-border shadow-md">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <FiList size={16} className="text-[hsl(160,70%,40%)]" />
            Focus Areas
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {ALL_FOCUS_AREAS.map((area) => (
              <div
                key={area}
                className="flex items-center gap-3 p-3 rounded-lg bg-secondary/50 hover:bg-secondary transition-colors cursor-pointer"
                onClick={() => toggleFocusArea(area)}
              >
                <Checkbox
                  checked={localPrefs.focusAreas.includes(area)}
                  onCheckedChange={() => toggleFocusArea(area)}
                  className="border-[hsl(160,22%,15%)] data-[state=checked]:bg-[hsl(160,70%,40%)] data-[state=checked]:border-[hsl(160,70%,40%)]"
                />
                <span className="text-sm text-foreground">{area}</span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Save */}
      <div className="flex items-center gap-4">
        <Button
          onClick={handleSave}
          className="bg-[hsl(160,20%,95%)] text-[hsl(160,30%,10%)] hover:bg-[hsl(160,20%,90%)] font-medium px-6"
        >
          <FiCheck size={16} className="mr-2" />
          Save Preferences
        </Button>
        {saved && (
          <span className="text-sm text-[hsl(160,70%,40%)] flex items-center gap-2">
            <FiCheck size={14} />
            Preferences saved successfully
          </span>
        )}
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Schedule View
// ---------------------------------------------------------------------------

function ScheduleView() {
  const [schedule, setSchedule] = useState<Schedule | null>(null)
  const [logs, setLogs] = useState<ExecutionLog[]>([])
  const [loading, setLoading] = useState(true)
  const [logsLoading, setLogsLoading] = useState(false)
  const [actionLoading, setActionLoading] = useState<string | null>(null)
  const [scheduleError, setScheduleError] = useState<string | null>(null)
  const [actionMsg, setActionMsg] = useState<string | null>(null)

  const loadScheduleData = useCallback(async () => {
    setLoading(true)
    setScheduleError(null)
    try {
      const result = await getSchedule(SCHEDULE_ID)
      if (result.success && result.schedule) {
        setSchedule(result.schedule)
      } else {
        setScheduleError(result.error ?? 'Failed to load schedule')
      }
    } catch {
      setScheduleError('Failed to load schedule data')
    }
    setLoading(false)
  }, [])

  const loadLogs = useCallback(async () => {
    setLogsLoading(true)
    try {
      const result = await getScheduleLogs(SCHEDULE_ID, { limit: 10 })
      if (result.success) {
        setLogs(result.executions)
      }
    } catch {
      // silent
    }
    setLogsLoading(false)
  }, [])

  useEffect(() => {
    loadScheduleData()
    loadLogs()
  }, [loadScheduleData, loadLogs])

  const handleToggle = async () => {
    if (!schedule) return
    setActionLoading('toggle')
    setActionMsg(null)
    if (schedule.is_active) {
      const result = await pauseSchedule(schedule.id)
      if (result.success) {
        setActionMsg('Schedule paused successfully')
      } else {
        setActionMsg(result.error ?? 'Failed to pause schedule')
      }
    } else {
      const result = await resumeSchedule(schedule.id)
      if (result.success) {
        setActionMsg('Schedule resumed successfully')
      } else {
        setActionMsg(result.error ?? 'Failed to resume schedule')
      }
    }
    // Refresh schedule list to sync UI
    await loadScheduleData()
    setActionLoading(null)
  }

  const handleTrigger = async () => {
    setActionLoading('trigger')
    setActionMsg(null)
    const result = await triggerScheduleNow(SCHEDULE_ID)
    if (result.success) {
      setActionMsg('Schedule triggered! Analysis will run shortly.')
    } else {
      setActionMsg(result.error ?? 'Failed to trigger schedule')
    }
    setActionLoading(null)
    setTimeout(() => loadLogs(), 5000)
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-foreground tracking-tight">Schedule Management</h2>
        <p className="text-sm text-muted-foreground mt-1">Monitor and control your automated morning analysis</p>
      </div>

      {loading ? (
        <div className="space-y-4">
          {[1, 2].map((n) => (
            <Card key={n} className="bg-card border-border">
              <CardContent className="p-6 animate-pulse">
                <Skeleton className="h-5 w-48 mb-4 bg-muted" />
                <Skeleton className="h-3 w-full mb-2 bg-muted" />
                <Skeleton className="h-3 w-3/4 bg-muted" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : scheduleError ? (
        <div className="bg-[hsl(0,63%,31%)]/10 border border-[hsl(0,63%,31%)]/30 rounded-xl p-4 flex items-start gap-3">
          <FiAlertTriangle size={18} className="text-[hsl(0,63%,40%)] mt-0.5 flex-shrink-0" />
          <div>
            <p className="text-sm font-medium text-[hsl(0,63%,40%)]">Schedule Error</p>
            <p className="text-xs text-muted-foreground mt-1">{scheduleError}</p>
            <Button variant="outline" size="sm" className="mt-3" onClick={loadScheduleData}>
              <FiRefreshCw size={14} className="mr-2" />
              Retry
            </Button>
          </div>
        </div>
      ) : (
        <>
          {/* Schedule Info Card */}
          <Card className="bg-card border-border shadow-md">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-base">
                <FiCalendar size={16} className="text-[hsl(160,70%,40%)]" />
                Schedule Configuration
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <div className="bg-secondary/50 rounded-lg p-4">
                  <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Schedule</p>
                  <p className="text-sm font-medium text-foreground">
                    {schedule?.cron_expression ? cronToHuman(schedule.cron_expression) : 'N/A'}
                  </p>
                  <p className="text-xs text-muted-foreground font-mono mt-1">{schedule?.cron_expression ?? ''}</p>
                </div>
                <div className="bg-secondary/50 rounded-lg p-4">
                  <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Timezone</p>
                  <p className="text-sm font-medium text-foreground">{schedule?.timezone ?? 'America/New_York'}</p>
                </div>
                <div className="bg-secondary/50 rounded-lg p-4">
                  <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Status</p>
                  <div className="flex items-center gap-2">
                    <span className={`w-2 h-2 rounded-full ${schedule?.is_active ? 'bg-[hsl(160,70%,40%)]' : 'bg-[hsl(0,63%,40%)]'}`} />
                    <p className={`text-sm font-medium ${schedule?.is_active ? 'text-[hsl(160,70%,40%)]' : 'text-[hsl(0,63%,40%)]'}`}>
                      {schedule?.is_active ? 'Active' : 'Paused'}
                    </p>
                  </div>
                </div>
              </div>

              <Separator className="bg-border" />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Next Run</p>
                  <p className="text-sm text-foreground">{formatDate(schedule?.next_run_time)}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Last Run</p>
                  <p className="text-sm text-foreground">{formatDate(schedule?.last_run_at)}</p>
                </div>
              </div>

              <Separator className="bg-border" />

              <div className="flex flex-wrap gap-3">
                <Button
                  onClick={handleToggle}
                  disabled={actionLoading === 'toggle'}
                  variant="outline"
                  className="border-border"
                >
                  {actionLoading === 'toggle' ? (
                    <FiRefreshCw size={14} className="mr-2 animate-spin" />
                  ) : schedule?.is_active ? (
                    <FiPause size={14} className="mr-2" />
                  ) : (
                    <FiPlay size={14} className="mr-2" />
                  )}
                  {schedule?.is_active ? 'Pause Schedule' : 'Resume Schedule'}
                </Button>

                <Button
                  onClick={handleTrigger}
                  disabled={actionLoading === 'trigger'}
                  className="bg-[hsl(160,70%,40%)] hover:bg-[hsl(160,70%,35%)] text-white"
                >
                  {actionLoading === 'trigger' ? (
                    <FiRefreshCw size={14} className="mr-2 animate-spin" />
                  ) : (
                    <FiPlay size={14} className="mr-2" />
                  )}
                  Run Now
                </Button>
              </div>

              {actionMsg && (
                <p className="text-sm text-[hsl(160,70%,40%)] flex items-center gap-2">
                  <FiCheck size={14} />
                  {actionMsg}
                </p>
              )}
            </CardContent>
          </Card>

          {/* Schedule ID Info */}
          <Card className="bg-card border-border shadow-md">
            <CardContent className="p-4">
              <div className="flex items-center gap-4 text-xs text-muted-foreground">
                <span>Schedule ID: <span className="font-mono">{SCHEDULE_ID}</span></span>
                <span>Agent ID: <span className="font-mono">{MANAGER_AGENT_ID}</span></span>
              </div>
            </CardContent>
          </Card>

          {/* Execution History */}
          <Card className="bg-card border-border shadow-md">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-2 text-base">
                  <FiClock size={16} className="text-[hsl(160,70%,40%)]" />
                  Execution History
                </CardTitle>
                <Button variant="ghost" size="sm" onClick={loadLogs} disabled={logsLoading}>
                  <FiRefreshCw size={14} className={logsLoading ? 'animate-spin' : ''} />
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {logs.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-6">No execution history yet</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-border">
                        <th className="text-left py-2 px-3 text-xs text-muted-foreground font-medium uppercase tracking-wider">Date/Time</th>
                        <th className="text-left py-2 px-3 text-xs text-muted-foreground font-medium uppercase tracking-wider">Status</th>
                        <th className="text-left py-2 px-3 text-xs text-muted-foreground font-medium uppercase tracking-wider">Attempt</th>
                        <th className="text-left py-2 px-3 text-xs text-muted-foreground font-medium uppercase tracking-wider">Message</th>
                      </tr>
                    </thead>
                    <tbody>
                      {logs.map((log) => (
                        <tr key={log.id} className="border-b border-border/50 hover:bg-secondary/30 transition-colors">
                          <td className="py-2.5 px-3 text-foreground whitespace-nowrap">{formatDate(log.executed_at)}</td>
                          <td className="py-2.5 px-3">
                            <Badge className={log.success ? 'bg-[hsl(160,70%,40%)]/15 text-[hsl(160,70%,40%)] border-[hsl(160,70%,40%)]/30' : 'bg-[hsl(0,63%,31%)]/15 text-[hsl(0,63%,40%)] border-[hsl(0,63%,31%)]/30'}>
                              {log.success ? 'Success' : 'Failed'}
                            </Badge>
                          </td>
                          <td className="py-2.5 px-3 text-muted-foreground font-mono">{log.attempt}/{log.max_attempts}</td>
                          <td className="py-2.5 px-3 text-muted-foreground truncate max-w-[200px]">{log.error_message ?? 'Completed'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  )
}

// ---------------------------------------------------------------------------
// History View
// ---------------------------------------------------------------------------

function HistoryView({ history }: { history: HistoryEntry[] }) {
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [dateFilter, setDateFilter] = useState('')

  const filtered = dateFilter
    ? history.filter((h) => h.timestamp.startsWith(dateFilter))
    : history

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-foreground tracking-tight">Analysis History</h2>
        <p className="text-sm text-muted-foreground mt-1">Review past analysis results</p>
      </div>

      {/* Date Filter */}
      <div className="flex items-center gap-3">
        <Label className="text-sm text-muted-foreground">Filter by date:</Label>
        <Input
          type="date"
          value={dateFilter}
          onChange={(e) => setDateFilter(e.target.value)}
          className="bg-[hsl(160,22%,20%)] border-[hsl(160,22%,15%)] text-foreground max-w-[200px]"
        />
        {dateFilter && (
          <Button variant="ghost" size="sm" onClick={() => setDateFilter('')}>
            <FiX size={14} className="mr-1" />
            Clear
          </Button>
        )}
      </div>

      {filtered.length === 0 ? (
        <div className="bg-card border border-border rounded-xl p-12 text-center">
          <div className="w-16 h-16 rounded-2xl bg-secondary mx-auto mb-4 flex items-center justify-center">
            <FiClock size={28} className="text-muted-foreground" />
          </div>
          <h3 className="text-lg font-semibold text-foreground mb-2">
            {history.length === 0 ? 'No analysis history yet' : 'No results for this date'}
          </h3>
          <p className="text-sm text-muted-foreground">
            {history.length === 0 ? 'Run your first analysis!' : 'Try a different date filter'}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((entry) => (
            <Card key={entry.id} className="bg-card border-border shadow-md">
              <CardContent className="p-0">
                <button
                  onClick={() => setExpandedId(expandedId === entry.id ? null : entry.id)}
                  className="w-full flex items-center justify-between p-5 hover:bg-secondary/30 transition-colors"
                >
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-lg bg-[hsl(160,70%,40%)]/15 flex items-center justify-center">
                      <FiBarChart2 size={18} className="text-[hsl(160,70%,40%)]" />
                    </div>
                    <div className="text-left">
                      <p className="text-sm font-medium text-foreground">{formatDate(entry.timestamp)}</p>
                      <p className="text-xs text-muted-foreground">
                        {entry.stockCount} stocks: {entry.watchlist.join(', ')}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <Badge variant="secondary" className="bg-secondary text-secondary-foreground">
                      {entry.stockCount} stocks
                    </Badge>
                    {expandedId === entry.id ? (
                      <FiChevronUp size={16} className="text-muted-foreground" />
                    ) : (
                      <FiChevronDown size={16} className="text-muted-foreground" />
                    )}
                  </div>
                </button>
                {expandedId === entry.id && (
                  <div className="px-5 pb-5 border-t border-border pt-4 space-y-4">
                    <div>
                      <h4 className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-2">Portfolio Overview</h4>
                      {renderMarkdown(entry.result?.portfolio_overview ?? '')}
                    </div>
                    <Separator className="bg-border" />
                    <div>
                      <h4 className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-2">Market Context</h4>
                      {renderMarkdown(entry.result?.market_context ?? '')}
                    </div>
                    <Separator className="bg-border" />
                    <div>
                      <h4 className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-2">Stock Analyses</h4>
                      {renderMarkdown(entry.result?.stock_analyses ?? '')}
                    </div>
                    <Separator className="bg-border" />
                    <div>
                      <h4 className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-2">Key Alerts</h4>
                      {renderMarkdown(entry.result?.key_alerts ?? '')}
                    </div>
                    <Separator className="bg-border" />
                    <div>
                      <h4 className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-2">Action Items</h4>
                      {renderMarkdown(entry.result?.action_items ?? '')}
                    </div>
                    <Separator className="bg-border" />
                    <div>
                      <h4 className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-2">Email Status</h4>
                      <p className="text-sm text-muted-foreground">{entry.result?.email_status ?? 'N/A'}</p>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}

// ---------------------------------------------------------------------------
// Main Page
// ---------------------------------------------------------------------------

export default function Page() {
  // Navigation
  const [activeSection, setActiveSection] = useState<ActiveSection>('dashboard')

  // Data states
  const [watchlist, setWatchlist] = useState<string[]>(DEFAULT_WATCHLIST)
  const [preferences, setPreferences] = useState<Preferences>(DEFAULT_PREFERENCES)
  const [latestAnalysis, setLatestAnalysis] = useState<AnalysisResult | null>(null)
  const [history, setHistory] = useState<HistoryEntry[]>([])
  const [lastRunTimestamp, setLastRunTimestamp] = useState<string | null>(null)

  // UI states
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)
  const [showSample, setShowSample] = useState(false)
  const [mounted, setMounted] = useState(false)

  // Load from localStorage on mount
  useEffect(() => {
    setMounted(true)
    try {
      const savedWatchlist = localStorage.getItem('stockpulse_watchlist')
      if (savedWatchlist) {
        const parsed = JSON.parse(savedWatchlist)
        if (Array.isArray(parsed)) setWatchlist(parsed)
      }
    } catch { /* ignore */ }

    try {
      const savedPrefs = localStorage.getItem('stockpulse_preferences')
      if (savedPrefs) {
        const parsed = JSON.parse(savedPrefs)
        if (parsed && typeof parsed === 'object') {
          setPreferences({
            email: parsed.email ?? '',
            depth: parsed.depth === 'summary' ? 'summary' : 'detailed',
            focusAreas: Array.isArray(parsed.focusAreas) ? parsed.focusAreas : DEFAULT_PREFERENCES.focusAreas,
          })
        }
      }
    } catch { /* ignore */ }

    try {
      const savedHistory = localStorage.getItem('stockpulse_history')
      if (savedHistory) {
        const parsed = JSON.parse(savedHistory)
        if (Array.isArray(parsed)) setHistory(parsed)
      }
    } catch { /* ignore */ }

    try {
      const savedLatest = localStorage.getItem('stockpulse_latest')
      if (savedLatest) {
        const parsed = JSON.parse(savedLatest)
        if (parsed && typeof parsed === 'object') {
          setLatestAnalysis(parsed.result ?? null)
          setLastRunTimestamp(parsed.timestamp ?? null)
        }
      }
    } catch { /* ignore */ }
  }, [])

  // Persist watchlist
  useEffect(() => {
    if (mounted) {
      localStorage.setItem('stockpulse_watchlist', JSON.stringify(watchlist))
    }
  }, [watchlist, mounted])

  // Persist preferences
  const handleSetPreferences = useCallback((prefs: Preferences) => {
    setPreferences(prefs)
    localStorage.setItem('stockpulse_preferences', JSON.stringify(prefs))
  }, [])

  // Run Analysis
  const handleRunAnalysis = useCallback(async () => {
    setIsLoading(true)
    setError(null)
    setActiveAgentId(MANAGER_AGENT_ID)

    const depth = preferences.depth
    const focusAreas = preferences.focusAreas
    const recipientEmail = preferences.email || 'not specified'

    const message = `Run the full stock analysis workflow for the configured watchlist. Stocks: ${watchlist.join(', ')}. Analysis depth: ${depth}. Focus areas: ${focusAreas.join(', ')}. Send the digest email to: ${recipientEmail}`

    try {
      const result = await callAIAgent(message, MANAGER_AGENT_ID)
      if (result.success) {
        const data = result?.response?.result ?? {}
        const analysisResult: AnalysisResult = {
          portfolio_overview: (data as Record<string, string>).portfolio_overview ?? '',
          market_context: (data as Record<string, string>).market_context ?? '',
          stock_analyses: (data as Record<string, string>).stock_analyses ?? '',
          key_alerts: (data as Record<string, string>).key_alerts ?? '',
          action_items: (data as Record<string, string>).action_items ?? '',
          email_status: (data as Record<string, string>).email_status ?? '',
        }

        const timestamp = new Date().toISOString()
        setLatestAnalysis(analysisResult)
        setLastRunTimestamp(timestamp)

        // Save to localStorage
        localStorage.setItem('stockpulse_latest', JSON.stringify({ result: analysisResult, timestamp }))

        // Add to history
        const historyEntry: HistoryEntry = {
          id: generateId(),
          timestamp,
          stockCount: watchlist.length,
          watchlist: [...watchlist],
          result: analysisResult,
        }
        setHistory((prev) => {
          const updated = [historyEntry, ...prev].slice(0, 50) // keep last 50
          localStorage.setItem('stockpulse_history', JSON.stringify(updated))
          return updated
        })
      } else {
        setError(result.error ?? 'Analysis failed. Please try again.')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An unexpected error occurred')
    } finally {
      setIsLoading(false)
      setActiveAgentId(null)
    }
  }, [watchlist, preferences])

  if (!mounted) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <FiRefreshCw size={24} className="text-muted-foreground animate-spin" />
      </div>
    )
  }

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-background text-foreground flex">
        {/* Sidebar */}
        <Sidebar
          activeSection={activeSection}
          setActiveSection={setActiveSection}
          activeAgentId={activeAgentId}
        />

        {/* Main Content */}
        <div className="flex-1 min-h-screen flex flex-col overflow-hidden">
          {/* Top Header */}
          <header className="h-14 border-b border-border bg-card flex items-center justify-between px-6 flex-shrink-0">
            <div className="flex items-center gap-3">
              <h2 className="text-sm font-medium text-foreground capitalize">{activeSection}</h2>
              {activeAgentId && (
                <Badge className="bg-[hsl(160,70%,40%)]/15 text-[hsl(160,70%,40%)] border-[hsl(160,70%,40%)]/30 text-xs">
                  <FiActivity size={10} className="mr-1 animate-pulse" />
                  Processing
                </Badge>
              )}
            </div>
            <div className="flex items-center gap-3">
              <Label htmlFor="sample-toggle" className="text-xs text-muted-foreground cursor-pointer">
                Sample Data
              </Label>
              <Switch
                id="sample-toggle"
                checked={showSample}
                onCheckedChange={setShowSample}
                className="data-[state=checked]:bg-[hsl(160,70%,40%)]"
              />
            </div>
          </header>

          {/* Scrollable Content */}
          <ScrollArea className="flex-1">
            <main className="p-6 max-w-[1200px]">
              {activeSection === 'dashboard' && (
                <DashboardView
                  latestAnalysis={latestAnalysis}
                  isLoading={isLoading}
                  error={error}
                  onRunAnalysis={handleRunAnalysis}
                  lastRunTimestamp={lastRunTimestamp}
                  showSample={showSample}
                  watchlist={watchlist}
                />
              )}
              {activeSection === 'watchlist' && (
                <WatchlistView watchlist={watchlist} setWatchlist={setWatchlist} />
              )}
              {activeSection === 'preferences' && (
                <PreferencesView preferences={preferences} setPreferences={handleSetPreferences} />
              )}
              {activeSection === 'schedule' && <ScheduleView />}
              {activeSection === 'history' && <HistoryView history={history} />}
            </main>
          </ScrollArea>
        </div>
      </div>
    </ErrorBoundary>
  )
}
