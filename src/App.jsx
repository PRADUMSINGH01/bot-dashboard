import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Trophy, MapPin, Activity, Zap, 
  ShieldAlert, BadgeCheck, Calendar, Clock, Play
} from 'lucide-react';
import { useMatchStore } from './store/useMatchStore';
import './App.css';

const API_BASE = 'https://cricket-api-6y57msgvna-uc.a.run.app';

const TEAM_COLORS = {
  'SRH': { primary: '#FF822A', accent: '#fbbf24' },
  'RCB': { primary: '#EC1C24', accent: '#f87171' },
  'MI':  { primary: '#004BA0', accent: '#60a5fa' },
  'CSK': { primary: '#FFCB05', accent: '#fbbf24' },
  'KKR': { primary: '#3A225D', accent: '#a78bfa' },
  'DC':  { primary: '#004C93', accent: '#60a5fa' },
  'PBKS':{ primary: '#D71920', accent: '#f87171' },
  'RR':  { primary: '#EA1A85', accent: '#f472b6' },
  'GT':  { primary: '#1C1C1C', accent: '#94a3b8' },
  'LSG': { primary: '#A72056', accent: '#f472b6' },
};

function App() {
  const [viewMode, setViewMode] = useState('loading'); // 'loading' | 'live' | 'upcoming'
  const [activeMatchSlug, setActiveMatchSlug] = useState(null);
  const [upcomingMatches, setUpcomingMatches] = useState([]);
  const [debugSlug, setDebugSlug] = useState(''); // For manual override testing

  useEffect(() => {
    const fetchFixtures = async () => {
      try {
        // 1. Check for global LIVE matches first (more reliable than series fixtures)
        const liveRes = await fetch(`${API_BASE}/matches/live`);
        const liveData = await liveRes.json();
        
        // Find if any match is LIVE and belongs to IPL
        const liveMatch = liveData.find(m => 
          m.state === 'LIVE' && 
          (m.series?.name?.includes('IPL') || m.series?.longName?.includes('Indian Premier League'))
        );

        if (liveMatch) {
          setViewMode('live');
          setActiveMatchSlug(liveMatch.slug);
          return; // Skip fixtures fetch if we found a live match
        }

        // 2. Fallback to fixtures if no live match found
        const res = await fetch(`${API_BASE}/ipl/fixtures`);
        const data = await res.json();
        const matches = data.content?.matches || [];
        
        // Sometimes fixtures also show LIVE matches
        const fixtureLive = matches.find(m => m.state === 'LIVE');
        const preMatches = matches.filter(m => m.state === 'PRE');
        
        if (fixtureLive) {
          setViewMode('live');
          setActiveMatchSlug(fixtureLive.slug);
        } else {
          setViewMode('upcoming');
          setUpcomingMatches(preMatches);
        }
      } catch (e) {
        console.error('Failed to fetch matches:', e);
        setViewMode('upcoming');
      }
    };

    fetchFixtures();
    const interval = setInterval(fetchFixtures, 60000); // Check every minute
    return () => clearInterval(interval);
  }, []);

  const [showEvent, setShowEvent] = useState(null);

  const triggerTestEvent = (type) => {
    let payload;
    if (type === 'WICKET') {
      payload = { type: 'wicket', batsman: 'V. Kohli', team_abbr: 'RCB', runs: 0 };
    } else {
      payload = { type: 'boundary', boundary_type: type, team_abbr: 'RCB', runs: type === 'SIX' ? 6 : 4 };
    }
    setShowEvent(payload);
    setTimeout(() => setShowEvent(null), 4000);
  };

  const handleManualOverride = () => {
    if (debugSlug) {
      setViewMode('live');
      setActiveMatchSlug(debugSlug);
    }
  };

  return (
    <div className="app-container">
      {/* Background Orbs */}
      <div className="bg-blobs">
        <div className="blob blob-1"></div>
        <div className="blob blob-2"></div>
        <div className="blob blob-3"></div>
      </div>

      <header className="main-header">
        <div className="brand">
          <div className="brand-logo">
            <Zap size={20} fill="currentColor" />
          </div>
          <div className="brand-text">
            🏏 CRICBOT
            <span className="beta-tag">IPL 2026</span>
          </div>
        </div>

        {/* Stream LIVE badge */}
        {viewMode === 'live' && (
          <div className="stream-live-badge">
            <div className="live-dot" />
            LIVE
          </div>
        )}
        
        {/* Debug / Override Input */}
        <div className="match-slug-input">
          <button className="test-btn six" onClick={() => triggerTestEvent('SIX')}>⚡ 6</button>
          <button className="test-btn four" onClick={() => triggerTestEvent('FOUR')}>🏏 4</button>
          <button className="test-btn wicket" onClick={() => triggerTestEvent('WICKET')}>🔴 W</button>
          <input 
            type="text" 
            placeholder="Paste match slug (e.g. mi-vs-rcb-12345)"
            value={debugSlug}
            onChange={(e) => setDebugSlug(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleManualOverride()}
          />
        </div>
      </header>

      <main className="main-content">
        {viewMode === 'loading' && (
          <div className="loading-state">
            <Activity size={32} className="spinner" />
            <p>Initializing Dashboard...</p>
          </div>
        )}

        {viewMode === 'upcoming' && (
          <UpcomingDashboard matches={upcomingMatches} />
        )}

        {viewMode === 'live' && activeMatchSlug && (
           <LiveDashboard matchSlug={activeMatchSlug} onGoBack={() => setViewMode('upcoming')} />
        )}
      </main>
      
      {/* Global Event Overlay (For Testing) */}
      <AnimatePresence>
        {showEvent && <BigEventPopup event={showEvent} />}
      </AnimatePresence>
    </div>
  );
}

// =========================================================================
// UPCOMING DASHBOARD VIEW
// =========================================================================

function UpcomingDashboard({ matches }) {
  if (!matches || matches.length === 0) {
    return <div className="empty-state">No upcoming matches scheduled.</div>;
  }

  const nextMatch = matches[0];
  const subsequentMatches = matches.slice(1, 7);

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} 
      className="upcoming-dashboard"
    >
      <div className="upcoming-header-banner">
        <div className="live-indicator-empty">
          <div className="dot"></div> No IPL matches currently live
        </div>
      </div>

      <h2 className="font-display section-title">Next Scheduled Match</h2>
      
      {/* Hero Upcoming Card */}
      <div className="upcoming-hero-card">
        <div className="hero-glow"></div>
        <div className="u-hero-top">
          <span className="match-title">{nextMatch.title || 'Next Match'}</span>
          <span className="match-venue"><MapPin size={14}/> {nextMatch.ground?.name || 'TBD'}</span>
        </div>

        <div className="u-hero-teams">
          <UpcomingTeamBlock team={nextMatch.teams?.[0]?.team} />
          <div className="u-vs-circle">VS</div>
          <UpcomingTeamBlock team={nextMatch.teams?.[1]?.team} align="right" />
        </div>

        <div className="u-hero-footer">
          <div className="start-time-box">
            <Clock size={18} />
            <div className="time-details">
              <strong>Starts at:</strong>
              <span>
                {new Date(nextMatch.startTime || nextMatch.startDate).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', weekday: 'long' })}
                {' '}({new Date(nextMatch.startTime || nextMatch.startDate).toLocaleDateString()})
              </span>
            </div>
          </div>
          <div className="automation-badge">
            <Play size={14} /> Auto-Stream Ready
          </div>
        </div>
      </div>

      <h2 className="font-display section-title mt-2">Later Fixtures</h2>
      <div className="upcoming-grid">
        {subsequentMatches.map(m => (
          <MiniUpcomingCard key={m.objectId} match={m} />
        ))}
      </div>
    </motion.div>
  );
}

function UpcomingTeamBlock({ team, align = 'left' }) {
  const abbr = team?.abbreviation || 'TBD';
  const name = team?.longName || 'Unknown Team';
  const colors = TEAM_COLORS[abbr] || { primary: '#334155', accent: '#94a3b8' };
  
  return (
    <div className={`u-hero-team ${align}`} style={{ '--t-color': colors.primary }}>
      <div className="u-hero-logo">{abbr}</div>
      <div className="u-hero-info">
        <h3 className="font-display">{name}</h3>
      </div>
    </div>
  );
}

function MiniUpcomingCard({ match }) {
  const teams = match.teams || [{}, {}];
  const t1 = teams[0]?.team?.abbreviation || 'T1';
  const t2 = teams[1]?.team?.abbreviation || 'T2';
  const matchTime = match.startTime || match.startDate;
  const time = new Date(matchTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const date = new Date(matchTime).toLocaleDateString([], { month: 'short', day: 'numeric' });

  return (
    <div className="mini-upcoming-card">
      <div className="m-card-top">
        <span className="m-title">{match.title}</span>
        <span className="m-time"><Clock size={12}/> {date}, {time}</span>
      </div>
      <div className="m-card-teams">
        <span className="m-team" style={{color: TEAM_COLORS[t1]?.primary || '#ccc'}}>{t1}</span>
        <span className="m-vs">vs</span>
        <span className="m-team" style={{color: TEAM_COLORS[t2]?.primary || '#ccc'}}>{t2}</span>
      </div>
    </div>
  );
}

// =========================================================================
// LIVE DASHBOARD VIEW (WebSocket Enabled)
// =========================================================================

function LiveDashboard({ matchSlug, onGoBack }) {
  const { matchData, events, status, startLivePolling, stopLivePolling } = useMatchStore();
  
  useEffect(() => {
    startLivePolling(matchSlug);
    return () => stopLivePolling();
  }, [matchSlug]);

  const [showLiveEvent, setShowLiveEvent] = useState(null);
  
  useEffect(() => {
    if (events.length > 0) {
      const latest = events[0];
      if (latest.type === 'wicket' || latest.type === 'boundary') {
        setShowLiveEvent(latest);
        const timer = setTimeout(() => setShowLiveEvent(null), 4000);
        return () => clearTimeout(timer);
      }
    }
  }, [events]);

  const matchInfo = matchData?.match || {};
  const innings = matchData?.innings || [];

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="live-dashboard">
      
      <div className="live-status-bar">
        <div className={`status-pill ${status}`}>
          <div className="status-dot"></div>
          {status}
        </div>
        <button className="back-btn" onClick={onGoBack}>Close Force Debug</button>
      </div>

      <section className="hero-section">
        <ScorecardHero matchInfo={matchInfo} innings={innings} />
      </section>

      <section className="stats-section">
        <LiveScorecard innings={innings} />
      </section>

      <div className="content-grid">
        <section className="commentary-list">
          <div className="section-header">
            <Activity size={18} />
            <h2 className="font-display">Live Commentary</h2>
          </div>
          <div className="commentary-container">
            <AnimatePresence initial={false}>
              {events
                .filter(e => {
                  const hasContent = (e.commentary || e.text || e.title);
                  const isBallType = ['new_ball', 'wicket', 'boundary'].includes(e.type);
                  const isVisible = hasContent || isBallType;
                  
                  if (!isVisible) {
                    console.warn('[Dashboard] Item filtered out:', e);
                  }
                  return isVisible;
                })
                .map((ball) => (
                  <CommentaryItem key={`${ball.id}-${ball.overs}`} ball={ball} />
                ))}
            </AnimatePresence>
            {events.length === 0 && 
              <div className="empty-state">Waiting for balls (no data from server)...</div>}
            {events.length > 0 && events.filter(e => (e.commentary || e.text || e.title)).length === 0 && 
              <div className="empty-state">Balls received but no commentary text yet...</div>}
          </div>
        </section>

        <section className="side-panel-right">
          <div className="card event-log">
            <div className="section-header">
              <Zap size={18} />
              <h2 className="font-display">Recent Events</h2>
            </div>
            <div className="events-mini-list">
              {events.slice(0, 15).map((e, i) => (
                <EventListItem key={i} event={e} />
              ))}
            </div>
          </div>
        </section>
      </div>

      <AnimatePresence>
        {showLiveEvent && <BigEventPopup event={showLiveEvent} />}
      </AnimatePresence>
    </motion.div>
  );
}

// ... Current Live Dashboard Sub-Components (ScorecardHero, etc.) ...

function LiveScorecard({ innings }) {
  const currentInning = innings.find(inn => inn.isCurrent) || innings[innings.length - 1];
  
  if (!currentInning) return null;

  const batsmen = currentInning.batsmen || [];
  const bowlers = currentInning.bowlers || [];

  return (
    <div className="live-stats-container">
      <div className="stat-card batting-stats">
        <div className="card-header">
          <div className="header-icon batting"><Trophy size={16} /></div>
          <h3>Batting: {currentInning.team_abbr}</h3>
        </div>
        <div className="stats-table-wrapper">
          <table className="stats-table">
            <thead>
              <tr>
                <th>Batter</th>
                <th>R</th>
                <th>B</th>
                <th>4s</th>
                <th>6s</th>
                <th>SR</th>
              </tr>
            </thead>
            <tbody>
              {batsmen.map((b, i) => (
                <tr key={i} className={b.isStriker ? 'is-active' : ''}>
                  <td className="player-name">
                    {b.player?.longName || b.name}
                    {b.isStriker && <span className="active-dot"></span>}
                  </td>
                  <td className="bold">{b.runs}</td>
                  <td>{b.balls}</td>
                  <td>{b.fours}</td>
                  <td>{b.sixes}</td>
                  <td className="text-secondary">{b.strikeRate}</td>
                </tr>
              ))}
              {batsmen.length === 0 && <tr><td colSpan="6" className="text-center">No batting data</td></tr>}
            </tbody>
          </table>
        </div>
      </div>

      <div className="stat-card bowling-stats">
        <div className="card-header">
          <div className="header-icon bowling"><Zap size={16} /></div>
          <h3>Bowling</h3>
        </div>
        <div className="stats-table-wrapper">
          <table className="stats-table">
            <thead>
              <tr>
                <th>Bowler</th>
                <th>O</th>
                <th>M</th>
                <th>R</th>
                <th>W</th>
                <th>Econ</th>
              </tr>
            </thead>
            <tbody>
              {bowlers.map((b, i) => (
                <tr key={i} className={b.isCurrentBowler ? 'is-active' : ''}>
                  <td className="player-name">
                    {b.player?.longName || b.name}
                    {b.isCurrentBowler && <span className="active-dot bowl"></span>}
                  </td>
                  <td className="bold">{b.overs}</td>
                  <td>{b.maidens}</td>
                  <td>{b.runs}</td>
                  <td className="bold text-red">{b.wickets}</td>
                  <td className="text-secondary">{b.economy}</td>
                </tr>
              ))}
              {bowlers.length === 0 && <tr><td colSpan="6" className="text-center">No bowling data</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
// These remain identical to our previous implementation but scoped here

function ScorecardHero({ matchInfo, innings }) {
  const teams = matchInfo.teams || [{}, {}];
  const t1Abbr = teams[0]?.team?.abbreviation || teams[0]?.abbr || '?';
  const t2Abbr = teams[1]?.team?.abbreviation || teams[1]?.abbr || '?';
  const t1Color = TEAM_COLORS[t1Abbr]?.primary || '#3b82f6';
  const t2Color = TEAM_COLORS[t2Abbr]?.primary || '#a78bfa';

  return (
    <div className="hero-card">
      {/* Dynamic team-colored orbs */}
      <div className="hero-card-glow left" style={{ background: t1Color }} />
      <div className="hero-card-glow right" style={{ background: t2Color }} />

      <div className="hero-card-inner">
        <div className="hero-top">
          <div className="venue-meta">
            <MapPin size={14} />
            {matchInfo.ground?.longName || matchInfo.venue || 'Stadium'}
          </div>
          <div className="match-status">
            {matchInfo.statusText || matchInfo.status || 'Match in Progress'}
          </div>
        </div>

        <div className="teams-row">
          <TeamBlock team={teams[0]} isBatting={innings[0]?.isCurrent} side="left" innings={innings[0]} />
          <div className="vs-circle">VS</div>
          <TeamBlock team={teams[1]} isBatting={innings[1]?.isCurrent} side="right" innings={innings[1]} />
        </div>

        <div className="hero-footer">
          {innings.map((inn, idx) => (
            <div key={idx} className="inning-summary">
              <span className="inn-label">Inn {inn.inningNumber || idx + 1} — {inn.team}</span>
              <span className="inn-score">{inn.runs}/{inn.wickets} <small>({inn.overs} ov)</small></span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function TeamBlock({ team, isBatting, side, innings }) {
  const abbr = team?.team?.abbreviation || team?.abbr || '?';
  const name = team?.team?.longName || team?.name || 'Loading...';
  const colors = TEAM_COLORS[abbr] || { primary: '#334155', accent: '#94a3b8' };
  // Build score from innings data if available
  const score = innings ? `${innings.runs ?? 0}/${innings.wickets ?? 0}` : (team.score || '—');
  const scoreInfo = innings ? `(${innings.overs ?? 0} ov)` : (team.scoreInfo || '');
  
  return (
    <div className={`team-block ${side} ${isBatting ? 'batting' : ''}`} style={{ '--team-color': colors.primary }}>
      <div className="team-logo-container">
        <div className="logo-placeholder">{abbr}</div>
        {isBatting && <div className="batting-indicator">🏏 BATTING</div>}
      </div>
      <div className="team-info">
        <h3 className="font-display">{name}</h3>
        <div className="score-display">
          {score}
          <span className="score-info">{scoreInfo}</span>
        </div>
      </div>
    </div>
  );
}

function CommentaryItem({ ball }) {
  const isBoundary = ball.is_four || ball.is_six;
  const isWicket = ball.is_wicket;

  return (
    <motion.div 
      initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }}
      className={`commentary-item ${isBoundary ? 'boundary' : ''} ${isWicket ? 'wicket' : ''}`}
    >
      <div className="over-label">{ball.overs}</div>
      <div className="comm-content">
        <div className="comm-header">
          <div className="players-meta">
            <span className="bowler-name">{ball.bowler}</span> to <span className="batsman-name">{ball.batsman}</span>
          </div>
          {ball.title && <div className={`comm-title-badge ${ball.is_six ? 'six' : ball.is_four ? 'four' : ball.is_wicket ? 'wicket' : ''}`}>{ball.title}</div>}
        </div>
        
        {isWicket && ball.dismissal_text && (
          <div className="dismissal-info">
            <ShieldAlert size={14} />
            <span>{ball.dismissal_text}</span>
          </div>
        )}

        <p className="comm-text" dangerouslySetInnerHTML={{ __html: ball.commentary || ball.text || ball.title || 'Ball processed' }}></p>
      </div>
      <div className={`ball-result ${isBoundary ? 'boundary-badge' : isWicket ? 'wicket-badge' : ''} ${ball.is_six ? 'six' : ''}`}>
        {isWicket ? 'W' : ball.runs}
      </div>
    </motion.div>
  );
}

function EventListItem({ event }) {
  const isSix    = event.is_six;
  const isFour   = event.is_four;
  const isWicket = event.is_wicket;
  const typeClass = isSix ? 'six' : isFour ? 'four' : isWicket ? 'wicket' : '';

  const getIcon = () => {
    if (isWicket) return <ShieldAlert size={14} className="text-red" />;
    if (isSix)    return <span style={{fontSize:'14px'}}>⚡</span>;
    if (isFour)   return <span style={{fontSize:'14px'}}>💥</span>;
    if (event.type === 'automation_triggered') return <Play size={14} className="text-cyan" />;
    return <BadgeCheck size={14} className="text-blue" />;
  };

  const getDesc = () => {
    if (isWicket) return `${event.batsman || 'Batsman'} OUT!`;
    if (isSix)    return `SIX! ${event.overs} — ${event.batsman}`;
    if (isFour)   return `FOUR! ${event.overs} — ${event.batsman}`;
    return `${event.overs ?? ''} — ${event.runs ?? 0} run${event.runs === 1 ? '' : 's'}`;
  };

  const ts = event.timestamp ? new Date(typeof event.timestamp === 'number' ? event.timestamp * 1000 : event.timestamp) : null;

  return (
    <div className={`event-list-item ${typeClass}`}>
      <div className="event-icon">{getIcon()}</div>
      <div className="event-details">
        <div className="event-type">{isWicket ? '🔴 Wicket' : isSix ? '🟡 Six' : isFour ? '🔵 Four' : 'Ball'}</div>
        <div className="event-desc">{getDesc()}</div>
      </div>
      {ts && <div className="event-time">{ts.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div>}
    </div>
  );
}

function BigEventPopup({ event }) {
  const isWicket = event.type === 'wicket';
  const isSix = event.boundary_type === 'SIX';
  const isFour = event.boundary_type === 'FOUR';

  // Animation Variants for Stream-Friendly Overlays
  const variants = {
    six: {
      initial: { scale: 0.1, opacity: 0, rotate: -15 },
      animate: { 
        scale: [0.5, 1.4, 1], 
        opacity: [0, 1, 1],
        rotate: [-15, 5, 0],
        transition: { type: 'spring', damping: 8, stiffness: 100 }
      },
      exit: { scale: 2, opacity: 0, filter: 'blur(10px)', transition: { duration: 0.4 } }
    },
    four: {
      initial: { x: '-100vw', skewX: '-20deg' },
      animate: { 
        x: 0, skewX: '0deg',
        transition: { type: 'spring', damping: 12, stiffness: 120 }
      },
      exit: { x: '100vw', skewX: '20deg', transition: { duration: 0.4 } }
    },
    wicket: {
      initial: { scale: 3, opacity: 0, rotate: -5 },
      animate: { 
        scale: [3, 0.8, 1], 
        opacity: [0, 1, 1],
        rotate: [-5, 5, -5, 5, 0],
        x: [0, -20, 20, -20, 20, 0],
        transition: { duration: 0.6, type: 'spring', bounce: 0.4 }
      },
      exit: { opacity: 0, scale: 0.5, y: 50, transition: { duration: 0.3 } }
    }
  };

  const getVariant = () => {
    if (isWicket) return variants.wicket;
    if (isSix) return variants.six;
    if (isFour) return variants.four;
    return variants.six; // fallback
  };

  const getClass = () => {
    if (isWicket) return 'wicket-anim';
    if (isSix) return 'six-anim';
    if (isFour) return 'four-anim';
    return '';
  };

  const label = isWicket ? 'WICKET!' : (event.boundary_type || 'EVENT');
  const subtext = isWicket ? `${event.batsman} OUT` : `${event.team_abbr} scores ${event.runs} runs`;

  return (
    <motion.div 
      className={`stream-event-overlay ${getClass()}`}
      variants={getVariant()}
      initial="initial"
      animate="animate"
      exit="exit"
    >
      <div className="stream-glow-burst"></div>
      <div className="stream-content">
        <h2 className="stream-title font-display">{label}</h2>
        <div className="stream-subtitle-plate">
          <p>{subtext}</p>
        </div>
      </div>
    </motion.div>
  );
}

export default App;
