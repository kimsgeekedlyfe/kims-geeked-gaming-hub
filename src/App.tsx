import React, { Suspense, useEffect, useState } from 'react';
import { Game, DevUpdate, CommunityIdea, SiteSettings, IdeaCategory } from './types';
import { AnnouncementBanner } from './components/AnnouncementBanner';
import { Navbar } from './components/Navbar';
import { HeroSection } from './components/HeroSection';
import { VehicleShowcase } from './components/VehicleShowcase';
import { GamesSection } from './components/GamesSection';
import { MonetizationStrip } from './components/MonetizationStrip';
import { CommandSearch } from './components/CommandSearch';
import { IntroCinematic } from './components/IntroCinematic';
import { GameDetailModal } from './components/GameDetailModal';
import { ComingSoonSection } from './components/ComingSoonSection';
import { UpdatesSection } from './components/UpdatesSection';
import { ShareIdeaSection } from './components/ShareIdeaSection';
import { MeetCreatorSection } from './components/MeetCreatorSection';
import { DownloadableGamesSection } from './components/DownloadableGamesSection';
import { SupportRequestSection } from './components/SupportRequestSection';
import { SupportPopup } from './components/SupportPopup';
import { Footer } from './components/Footer';
import { AuthModal } from './components/AuthModal';
import { CreatorDashboard } from './components/CreatorDashboard';
import { MediaHub } from './components/MediaHub';
import { DiscoverShelf } from './components/DiscoverShelf';
import { GamesHub } from './components/games/GamesHub';
import { navigate, useRoute } from './lib/router';

// The 3D game layer (Three.js + engine + shell) must never ship on the homepage.
const LazyGamePage = React.lazy(() =>
  import('./components/games/GamePage').then((module) => ({ default: module.GamePage })),
);

const INTRO_KEY = 'kg_intro_seen';

const shouldPlayIntro = () => {
  if (typeof window === 'undefined') return false;
  try {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
    return !sessionStorage.getItem(INTRO_KEY);
  } catch {
    return true;
  }
};

export default function App() {
  const route = useRoute();
  const [activeTab, setActiveTab] = useState<string>('home');
  const [games, setGames] = useState<Game[]>([]);
  const [updates, setUpdates] = useState<DevUpdate[]>([]);
  const [ideas, setIdeas] = useState<CommunityIdea[]>([]);
  const [settings, setSettings] = useState<SiteSettings>({
    title: 'KIMS GEEKED GAMING HUB',
    tagline: 'WHERE IDEAS BECOME GAMES.',
    creatorName: 'Simon Kimutai Ronoh Yegon',
    creatorTitle: 'Independent Game Creator',
    creatorCountry: 'Kenya 🇰🇪',
    creatorBio: 'KIMS GEEKED GAMING HUB is the personal game-development platform of Simon Kimutai Ronoh Yegon...',
    instagramPersonal: '@simply_.kim_',
    instagramBrand: '@_.kimsgeekedlyfe',
    announcementBanner: '🚀 Nairobi Cyberpunk 2088 Playable Alpha Teaser is Live! Try it in browser now.',
    isBannerActive: true,
  });

  const [selectedGameForModal, setSelectedGameForModal] = useState<Game | null>(null);
  const [activePlayableGame, setActivePlayableGame] = useState<Game | null>(null);

  // AUTH STATE
  const [isCreatorLoggedIn, setIsCreatorLoggedIn] = useState<boolean>(() => {
    return !!localStorage.getItem('geeked_creator_token');
  });
  const [isAuthModalOpen, setIsAuthModalOpen] = useState<boolean>(false);
  const [isBannerActive, setIsBannerActive] = useState<boolean>(true);

  // EXPERIENCE STATE
  const [introDone, setIntroDone] = useState<boolean>(() => !shouldPlayIntro());
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isSearchOpen, setIsSearchOpen] = useState<boolean>(false);

  // FETCH DATA FROM SERVER
  const fetchData = async () => {
    try {
      const headers: Record<string, string> = {};
      const token = localStorage.getItem('geeked_creator_token');
      if (token) headers['Authorization'] = `Bearer ${token}`;

      // Settings
      const setRes = await fetch('/api/settings');
      if (setRes.ok) {
        const setData = await setRes.json();
        setSettings(setData);
      }

      // Games
      const gamesRes = await fetch('/api/games', { headers });
      if (gamesRes.ok) {
        const gamesData = await gamesRes.json();
        setGames(gamesData);
      }

      // Updates
      const updRes = await fetch('/api/updates', { headers });
      if (updRes.ok) {
        const updData = await updRes.json();
        setUpdates(updData);
      }

      // Ideas (If creator logged in)
      if (token) {
        const ideasRes = await fetch('/api/ideas', { headers });
        if (ideasRes.ok) {
          const ideasData = await ideasRes.json();
          setIdeas(ideasData);
        }
      }
    } catch (err) {
      console.error('Error fetching data from API:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [isCreatorLoggedIn]);

  // GLOBAL SEARCH SHORTCUT
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setIsSearchOpen(true);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const goToTab = (tab: string) => {
    if (tab === 'games') {
      setActiveTab('games');
      navigate('/games');
    } else {
      setActiveTab(tab);
      if (route.name !== 'home') navigate('/');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Keep the dock highlight in sync with real routes (refresh-safe URLs).
  useEffect(() => {
    if (route.name !== 'home') setActiveTab('games');
  }, [route]);

  // LOGIN HANDLER
  const handleCreatorLogin = async (passcode: string): Promise<boolean> => {
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcode }),
      });
      const data = await res.json();
      if (data.success && data.token) {
        localStorage.setItem('geeked_creator_token', data.token);
        setIsCreatorLoggedIn(true);
        setActiveTab('creator');
        return true;
      }
    } catch (err) {
      console.error('Login error:', err);
    }
    return false;
  };

  const handleCreatorLogout = () => {
    localStorage.removeItem('geeked_creator_token');
    setIsCreatorLoggedIn(false);
    if (activeTab === 'creator') setActiveTab('home');
  };

  // API MUTATION HANDLERS
  const getAuthHeaders = () => {
    const token = localStorage.getItem('geeked_creator_token');
    return {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token || ''}`,
    };
  };

  const handleSaveGame = async (gameData: Partial<Game>) => {
    const isEdit = !!gameData.id;
    const url = isEdit ? `/api/games/${gameData.id}` : '/api/games';
    const method = isEdit ? 'PUT' : 'POST';

    const res = await fetch(url, {
      method,
      headers: getAuthHeaders(),
      body: JSON.stringify(gameData),
    });

    if (res.ok) {
      await fetchData();
    }
  };

  const handleDeleteGame = async (id: string) => {
    const res = await fetch(`/api/games/${id}`, {
      method: 'DELETE',
      headers: getAuthHeaders(),
    });
    if (res.ok) {
      await fetchData();
    }
  };

  const handleSaveUpdate = async (updateData: Partial<DevUpdate>) => {
    const isEdit = !!updateData.id;
    const url = isEdit ? `/api/updates/${updateData.id}` : '/api/updates';
    const method = isEdit ? 'PUT' : 'POST';

    const res = await fetch(url, {
      method,
      headers: getAuthHeaders(),
      body: JSON.stringify(updateData),
    });

    if (res.ok) {
      await fetchData();
    }
  };

  const handleDeleteUpdate = async (id: string) => {
    const res = await fetch(`/api/updates/${id}`, {
      method: 'DELETE',
      headers: getAuthHeaders(),
    });
    if (res.ok) {
      await fetchData();
    }
  };

  const handleSubmitIdea = async (idea: {
    title: string;
    category: IdeaCategory;
    description: string;
    authorName: string;
    authorContact: string;
  }): Promise<boolean> => {
    try {
      const res = await fetch('/api/ideas', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(idea),
      });
      return res.ok;
    } catch (err) {
      console.error('Submit idea error:', err);
      return false;
    }
  };

  const handlePolishIdeaWithAI = async (rawIdea: string, category: IdeaCategory): Promise<string> => {
    try {
      const res = await fetch('/api/gemini/enhance-idea', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rawIdea, category }),
      });
      const data = await res.json();
      return data.enhancedText || rawIdea;
    } catch (err) {
      console.error('Gemini polish error:', err);
      return rawIdea;
    }
  };

  const handleUpdateIdeaStatus = async (
    id: string,
    status: 'new' | 'reviewed' | 'saved' | 'archived',
    creatorNotes?: string
  ) => {
    const res = await fetch(`/api/ideas/${id}`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify({ status, creatorNotes }),
    });
    if (res.ok) {
      await fetchData();
    }
  };

  const handleDeleteIdea = async (id: string) => {
    const res = await fetch(`/api/ideas/${id}`, {
      method: 'DELETE',
      headers: getAuthHeaders(),
    });
    if (res.ok) {
      await fetchData();
    }
  };

  const handleSaveSettings = async (settingsData: Partial<SiteSettings>) => {
    const res = await fetch('/api/settings', {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify(settingsData),
    });
    if (res.ok) {
      await fetchData();
    }
  };

  const featuredGame =
    games.find((game) => game.title.toLowerCase().includes('nairobi cyberpunk')) ?? games[0];

  return (
    <div className="app-shell relative isolate min-h-screen w-full overflow-x-hidden font-sans text-white selection:bg-cyan-500 selection:text-black">
      {/* OLED ambient lighting */}
      <div className="aurora -z-10" aria-hidden="true">
        <span />
        <span />
        <span />
        <span />
      </div>

      {/* Dynamic light beams + drifting smoke */}
      <div className="light-beams -z-10" aria-hidden="true">
        <span />
        <span />
        <span />
      </div>
      <div className="smoke-accent -z-10" aria-hidden="true">
        <span />
        <span />
      </div>

      {/* Premium top loading sweep */}
      {isLoading && <div className="loading-bar" aria-hidden="true" />}

      {!introDone && (
        <IntroCinematic
          onComplete={() => {
            try {
              sessionStorage.setItem(INTRO_KEY, '1');
            } catch {
              /* storage may be blocked */
            }
            setIntroDone(true);
          }}
        />
      )}

      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[90] focus:rounded-lg focus:bg-cyan-500 focus:px-4 focus:py-2 focus:font-mono focus:text-xs focus:font-bold focus:text-black"
      >
        Skip to content
      </a>

      {/* ANNOUNCEMENT TOP BANNER */}
      <AnnouncementBanner
        text={settings.announcementBanner}
        isActive={isBannerActive && settings.isBannerActive}
        onDismiss={() => setIsBannerActive(false)}
      />

      {/* TOP NAVIGATION */}
      <Navbar
        activeTab={activeTab}
        setActiveTab={goToTab}
        onOpenCreatorAuth={() => setIsAuthModalOpen(true)}
        isCreatorLoggedIn={isCreatorLoggedIn}
        onCreatorLogout={handleCreatorLogout}
        onOpenSearch={() => setIsSearchOpen(true)}
      />

      {/* MAIN VIEW CONTENT */}
      <main id="main">
        {route.name === 'game' && (
          <Suspense
            fallback={
              <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 px-6 text-center">
                <div className="h-10 w-10 animate-spin rounded-full border-2 border-cyan-400/30 border-t-cyan-300" />
                <p className="font-mono text-[10px] uppercase tracking-[0.24em] text-cyan-300/80">
                  Loading KimsGeeked Engine
                </p>
              </div>
            }
          >
            <LazyGamePage
              slug={route.slug}
              onBack={() => navigate('/games')}
              onHome={() => {
                navigate('/');
                setActiveTab('home');
              }}
            />
          </Suspense>
        )}

        {route.name === 'games' && (
          <GamesHub
            games={games}
            loading={isLoading}
            onSelectGame={(game) => setSelectedGameForModal(game)}
            onPlayLegacy={(game) => setActivePlayableGame(game)}
            legacyGame={activePlayableGame}
            onCloseLegacy={() => setActivePlayableGame(null)}
            onPlayEngine={(slug) => navigate(`/games/${slug}`)}
          />
        )}

        {route.name === 'home' && (
        <div key={activeTab} className="page-enter">
        {activeTab === 'home' && (
          <>
            <HeroSection
              onExploreGames={() => goToTab('games')}
              onShareIdea={() => goToTab('idea')}
              onExploreVehicles={() => goToTab('vehicles')}
              onPlayFeatured={() => {
                if (featuredGame) setSelectedGameForModal(featuredGame);
                else goToTab('games');
              }}
              gameCount={games.length}
            />

            <DiscoverShelf
              games={games}
              loading={isLoading}
              onSelectGame={(game) => setSelectedGameForModal(game)}
              onPlayGame={(game) => setActivePlayableGame(game)}
              onNavigate={goToTab}
            />

            <VehicleShowcase onExploreGames={() => goToTab('games')} />

            <GamesSection
              games={games}
              loading={isLoading}
              onSelectGame={(game) => setSelectedGameForModal(game)}
              onPlayDirect={(game) => setActivePlayableGame(game)}
            />

            <MonetizationStrip
              onNavigateSupport={() => goToTab('support')}
              onNavigateIdea={() => goToTab('idea')}
            />

            <DownloadableGamesSection />

            <SupportRequestSection />

            <ComingSoonSection
              games={games}
              onSelectGame={(game) => setSelectedGameForModal(game)}
            />

            <UpdatesSection updates={updates} />

            <ShareIdeaSection
              onSubmitIdea={handleSubmitIdea}
              onPolishIdeaWithAI={handlePolishIdeaWithAI}
            />

            <MeetCreatorSection />
          </>
        )}

        {activeTab === 'vehicles' && (
          <div className="pt-4">
            <VehicleShowcase onExploreGames={() => goToTab('games')} />
            <GamesSection
              games={games}
              loading={isLoading}
              onSelectGame={(game) => setSelectedGameForModal(game)}
              onPlayDirect={(game) => setActivePlayableGame(game)}
            />
          </div>
        )}

        {activeTab === 'coming-soon' && (
          <div className="pt-8">
            <ComingSoonSection
              games={games}
              onSelectGame={(game) => setSelectedGameForModal(game)}
            />
          </div>
        )}

        {activeTab === 'updates' && (
          <div className="pt-8">
            <UpdatesSection updates={updates} />
          </div>
        )}

        {activeTab === 'about' && (
          <div className="pt-8">
            <MeetCreatorSection />
          </div>
        )}

        {activeTab === 'idea' && (
          <div className="pt-8">
            <ShareIdeaSection
              onSubmitIdea={handleSubmitIdea}
              onPolishIdeaWithAI={handlePolishIdeaWithAI}
            />
          </div>
        )}

        {activeTab === 'connect' && (
          <div className="mx-auto max-w-4xl space-y-8 px-4 pb-12 pt-8">
            <ShareIdeaSection
              onSubmitIdea={handleSubmitIdea}
              onPolishIdeaWithAI={handlePolishIdeaWithAI}
            />
            <MeetCreatorSection />
          </div>
        )}

        {activeTab === 'support' && (
          <div className="pt-8">
            <SupportRequestSection />
          </div>
        )}

        {activeTab === 'requests' && (
          <div className="pt-8">
            <SupportRequestSection />
          </div>
        )}

        {activeTab === 'videos' && (
          <MediaHub
            initialTab="videos"
            isCreatorLoggedIn={isCreatorLoggedIn}
            onOpenAuth={() => setIsAuthModalOpen(true)}
          />
        )}

        {activeTab === 'shorts' && (
          <MediaHub
            initialTab="shorts"
            isCreatorLoggedIn={isCreatorLoggedIn}
            onOpenAuth={() => setIsAuthModalOpen(true)}
          />
        )}

        {activeTab === 'media-hub' && (
          <MediaHub
            initialTab="videos"
            isCreatorLoggedIn={isCreatorLoggedIn}
            onOpenAuth={() => setIsAuthModalOpen(true)}
          />
        )}

        {activeTab === 'contact' && (
          <div className="mx-auto max-w-4xl space-y-8 px-4 pb-12 pt-8">
            <ShareIdeaSection
              onSubmitIdea={handleSubmitIdea}
              onPolishIdeaWithAI={handlePolishIdeaWithAI}
            />
            <MeetCreatorSection />
          </div>
        )}

        {/* PRIVATE CREATOR DASHBOARD VIEW */}
        {activeTab === 'creator' && isCreatorLoggedIn && (
          <CreatorDashboard
            games={games}
            updates={updates}
            ideas={ideas}
            settings={settings}
            onSaveGame={handleSaveGame}
            onDeleteGame={handleDeleteGame}
            onSaveUpdate={handleSaveUpdate}
            onDeleteUpdate={handleDeleteUpdate}
            onUpdateIdeaStatus={handleUpdateIdeaStatus}
            onDeleteIdea={handleDeleteIdea}
            onSaveSettings={handleSaveSettings}
          />
        )}
        </div>
        )}
      </main>

      {/* FOOTER */}
      <Footer
        onNavClick={goToTab}
        onOpenCreatorAuth={() => setIsAuthModalOpen(true)}
        isCreatorLoggedIn={isCreatorLoggedIn}
      />

      {/* GAME DETAILS MODAL */}
      <GameDetailModal
        game={selectedGameForModal}
        onClose={() => setSelectedGameForModal(null)}
      />

      {/* COMMAND PALETTE SEARCH */}
      <CommandSearch
        open={isSearchOpen}
        onClose={() => setIsSearchOpen(false)}
        onSelectGame={(game) => setSelectedGameForModal(game)}
        extraGames={games}
      />

      {/* SUPPORT POPUP (auto-appears once per session) */}
      <SupportPopup
        onNavigateToSupport={() => {
          setActiveTab('support');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />

      {/* AUTH MODAL FOR SIMON KIMUTAI RONOH YEGON */}
      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        onLogin={handleCreatorLogin}
      />
    </div>
  );
}
