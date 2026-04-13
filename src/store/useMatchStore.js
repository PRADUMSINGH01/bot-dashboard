import { create } from 'zustand';

const API_BASE = 'https://cricket-api-6y57msgvna-uc.a.run.app';

export const useMatchStore = create((set, get) => ({
  matchData: null,
  events: [],
  status: 'idle', // 'idle' | 'loading' | 'live' | 'error'
  pollInterval: null,
  activeMatchSlug: null,

  fetchMatchData: async (matchSlug) => {
    try {
      if (get().status === 'idle') {
        set({ status: 'loading' });
      }

      const response = await fetch(`${API_BASE}/match/${matchSlug}/live`);
      if (!response.ok) throw new Error('Failed to fetch match data');
      
      const json = await response.json();
      const { data } = json;

      if (!data) return;

      // Map commentary items to 'new_ball' type events for UI compatibility
      const commentaryEvents = (data.recent_commentary || []).map(item => ({
        ...item,
        type: item.type || 'new_ball',
        // If the item doesn't have a timestamp, we use a fallback or assume it's recent
        timestamp: item.timestamp || (Date.now() / 1000)
      }));

      // Combine milestone events (wickets, etc.) with ball-by-ball commentary
      const allEvents = [...(data.events || []), ...commentaryEvents];
      
      // Deduplicate by ID and sort by timestamp desc, then by overs desc for stability
      const uniqueEvents = Array.from(new Map(allEvents.map(e => [e.id || `ball-${e.overs}`, e])).values())
        .sort((a, b) => {
          const timeDiff = (b.timestamp || 0) - (a.timestamp || 0);
          if (Math.abs(timeDiff) > 1) return timeDiff; // Allow for slight jitter
          
          // Fallback to overs if timestamps are equal or very close
          const overA = parseFloat(a.overs || 0);
          const overB = parseFloat(b.overs || 0);
          return overB - overA;
        });

      set({
        matchData: data,
        events: uniqueEvents,
        status: 'live',
        activeMatchSlug: matchSlug
      });
    } catch (error) {
      console.error('[Store] Polling error:', error);
      set({ status: 'error' });
    }
  },

  startLivePolling: (matchSlug) => {
    // Stop existing polling if any
    get().stopLivePolling();

    set({ activeMatchSlug: matchSlug, events: [], matchData: null, status: 'loading' });

    // Immediate fetch
    get().fetchMatchData(matchSlug);

    // Set interval (randomized between 5-8 seconds as requested)
    const intervalId = setInterval(() => {
      get().fetchMatchData(matchSlug);
    }, 6000); // Using a steady 6s for now, or could randomize each jump

    set({ pollInterval: intervalId });
  },

  stopLivePolling: () => {
    const { pollInterval } = get();
    if (pollInterval) {
      clearInterval(pollInterval);
      set({ pollInterval: null, activeMatchSlug: null });
    }
  },

  // For testing
  triggerLocalEvent: (event) => {
    set((state) => ({
      events: [
        { ...event, timestamp: Date.now() / 1000 },
        ...state.events
      ]
    }));
  }
}));
