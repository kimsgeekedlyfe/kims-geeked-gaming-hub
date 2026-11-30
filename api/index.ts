// Vercel Serverless Function entry point
// This wraps the Express app so /api/* routes work on Vercel
import type { VercelRequest, VercelResponse } from '@vercel/node';
import express from 'express';
import path from 'path';
import fs from 'fs';

// We can't import from server.ts directly because it calls createViteServer
// which has heavy deps. Instead, we set up a lightweight Express app here
// that mirrors the API routes from server.ts.

const app = express();
app.use(express.json({ limit: '25mb' }));

// ── Seed Data (same as server.ts) ──
const STORE_PATH = path.join(process.cwd(), 'data_store.json');
const defaultSettings = {
  title: 'KIMS GEEKED GAMING HUB',
  tagline: 'WHERE IDEAS BECOME GAMES.',
  creatorName: 'Simon Kimutai Ronoh Yegon',
  creatorTitle: 'Independent Game Creator & Developer',
  creatorCountry: 'Kenya 🇰🇪',
  creatorBio: 'KIMS GEEKED GAMING HUB is the personal game-development platform of Simon Kimutai Ronoh Yegon.',
  instagramPersonal: '@simply_.kim_',
  instagramBrand: '@_.kimsgeekedlyfe',
  announcementBanner: '🚀 Nairobi Cyberpunk 2088 Playable Alpha Teaser is Live! Try it in browser now.',
  isBannerActive: true,
};

const defaultGames = [
  // ── Simon's Indie Games ──
  { id: 'game-1', title: 'Nairobi Cyberpunk 2088', genre: 'Action RPG / Cyberpunk Sci-Fi', shortDescription: 'High-octane cyberpunk action RPG set in the glowing holographic skyline of Nairobi 2088.', fullDescription: 'Nairobi Cyberpunk 2088 takes players into a futuristic metropolis where neon lights clash with high-tech corporate syndates.', devStatus: 'IN DEVELOPMENT' as const, releaseDate: 'Q4 2026', rating: 4.9, coverImage: '/src/assets/images/nairobi_cyberpunk_cover_1786527041437.jpg', screenshots: ['/src/assets/images/nairobi_cyberpunk_cover_1786527041437.jpg', '/src/assets/images/kims_hero_banner_1786527029690.jpg'], features: ['Expansive futuristic Nairobi map', 'Cybernetic upgrades, hacking mechanics', 'Dynamic day/night weather engine', 'Original Afro-futuristic synth score'], systemRequirements: { os: 'Windows 10/11 64-bit', processor: 'Intel i7-10700K', memory: '16 GB RAM', graphics: 'NVIDIA RTX 3070', storage: '45 GB SSD' }, playMode: 'playable_embed' as const, playableType: 'cyber_runner' as const, isPublished: true, createdAt: new Date().toISOString(), developer: 'Simon Kimutai Ronoh Yegon 🇰🇪', progressPercent: 65 },
  { id: 'game-2', title: 'Geeked Racer: Neon Velocity', genre: 'Retro Arcade Highway Racer', shortDescription: 'Fast-paced synthwave arcade racer with glowing neon tracks, boosters, and high-score survival.', fullDescription: 'Feel the speed in Geeked Racer: Neon Velocity! Dodge traffic, hit hyper-speed boosters, and set high scores.', devStatus: 'RELEASED' as const, releaseDate: 'Available Now', rating: 5.0, coverImage: '/src/assets/images/kims_hero_banner_1786527029690.jpg', screenshots: ['/src/assets/images/kims_hero_banner_1786527029690.jpg'], features: ['Instant browser-playable', 'Dynamic speed scaling', 'Neon particle effects', 'High-score tracking'], systemRequirements: { os: 'Web Browser', processor: 'Any modern CPU', memory: '2 GB RAM', graphics: 'WebGL GPU', storage: 'Instant Play' }, playMode: 'playable_embed' as const, playableType: 'racer' as const, isPublished: true, createdAt: new Date().toISOString(), developer: 'Simon Kimutai Ronoh Yegon 🇰🇪', progressPercent: 100 },
  { id: 'game-3', title: 'Rift Valley Legends', genre: 'Open-World Fantasy Adventure', shortDescription: 'An epic fantasy action-adventure inspired by ancient African mythologies and Great Rift lore.', fullDescription: 'Embark on a heroic journey across mysterious rift valleys, ancient stone ruins, and mystical spirit realms.', devStatus: 'COMING SOON' as const, releaseDate: 'Early 2027', rating: 4.8, coverImage: '/src/assets/images/kims_hero_banner_1786527029690.jpg', screenshots: ['/src/assets/images/kims_hero_banner_1786527029690.jpg'], features: ['Rich mythological narrative', 'Fluid elemental sword combat', 'Dynamic creature taming'], systemRequirements: { os: 'Windows 11 64-bit', processor: 'Intel i5-12400', memory: '16 GB RAM', graphics: 'NVIDIA RTX 2060', storage: '30 GB' }, playMode: 'unreleased' as const, isPublished: true, createdAt: new Date().toISOString(), developer: 'Simon Kimutai Ronoh Yegon 🇰🇪', progressPercent: 35 },
  { id: 'game-4', title: 'Shadows of Savanna', genre: 'Tactical Stealth Action', shortDescription: 'Tactical covert ops infiltration game set across sprawling savanna military outposts.', fullDescription: 'Execute silent operations as elite operative Kael, relying on environmental camouflage and drone intelligence.', devStatus: 'UPDATED' as const, releaseDate: 'v1.4 Updated', rating: 4.7, coverImage: '/src/assets/images/nairobi_cyberpunk_cover_1786527041437.jpg', screenshots: ['/src/assets/images/nairobi_cyberpunk_cover_1786527041437.jpg'], features: ['Advanced stealth AI', 'Customizable tactical drone', 'Multiple entry and escape routes'], systemRequirements: { os: 'Windows 10/11 64-bit', processor: 'Intel i5', memory: '8 GB RAM', graphics: 'NVIDIA GTX 1060', storage: '15 GB' }, playMode: 'download_link' as const, downloadUrl: '#', isPublished: true, createdAt: new Date().toISOString(), developer: 'Simon Kimutai Ronoh Yegon 🇰🇪', progressPercent: 85 },
];

const defaultUpdates = [
  { id: 'update-1', title: 'Major Graphic Engine Upgrade for Nairobi Cyberpunk 2088', image: '/src/assets/images/nairobi_cyberpunk_cover_1786527041437.jpg', date: '2026-08-10', description: 'Upgraded lighting shaders and neon reflections.', content: 'Massive graphics overhaul with advanced shader technology.', tags: ['Nairobi Cyberpunk 2088', 'Graphics', 'DevLog'], isPublished: true, author: 'Simon Kimutai Ronoh Yegon' },
  { id: 'update-2', title: 'Welcoming the Geeked Community', image: '/src/assets/images/kims_hero_banner_1786527029690.jpg', date: '2026-08-01', description: 'Community feedback portal launched.', content: 'Submit your game concepts directly.', tags: ['Community', 'Announcement'], isPublished: true, author: 'Simon Kimutai Ronoh Yegon' },
  { id: 'update-3', title: 'Geeked Racer: Neon Velocity - Released!', image: '/src/assets/images/kims_hero_banner_1786527029690.jpg', date: '2026-07-20', description: 'Browser playability released!', content: 'Now fully playable in browser.', tags: ['Geeked Racer', 'Release'], isPublished: true, author: 'Simon Kimutai Ronoh Yegon' },
];

const defaultIdeas = [
  { id: 'idea-1', title: 'Futuristic Matatu Cyber-Chases', category: 'mechanic' as const, description: 'High-speed Matatu bus chases through Nairobi skyways!', authorName: 'KenyanGamer99', authorContact: '@kenyan_gamer99', status: 'saved' as const, createdAt: '2026-08-05T10:30:00.000Z', creatorNotes: 'Awesome idea!' },
  { id: 'idea-2', title: 'Electric Maasai Warrior Tech Spear', category: 'character' as const, description: 'A melee energy weapon that channels lightning plasma.', authorName: 'Amani_Dev', authorContact: 'amani@geeked.co.ke', status: 'reviewed' as const, createdAt: '2026-08-08T14:15:00.000Z', creatorNotes: 'Great concept!' },
];

const defaultMedia = [
  { id: 'media-1', kind: 'video' as const, title: 'Nairobi Cyberpunk 2088 — Alpha Teaser', description: 'First look at the neon skyline and netrunner combat of futuristic Nairobi.', category: 'Game Trailers', thumbnail: '/src/assets/images/nairobi_cyberpunk_cover_1786527041437.jpg', source: 'youtube' as const, youtubeId: 'dQw4w9WgXcQ', duration: '3:32', views: '48.2K', featured: true, isPublished: true, createdAt: '2026-08-12T10:00:00.000Z' },
  { id: 'media-2', kind: 'video' as const, title: 'Geeked Racer: Neon Velocity — Launch Trailer', description: 'Hyper-speed arcade racing on infinite synthwave highways.', category: 'Game Trailers', thumbnail: '/src/assets/images/kims_hero_banner_1786527029690.jpg', source: 'youtube' as const, youtubeId: 'dQw4w9WgXcQ', duration: '2:08', views: '31.7K', featured: true, isPublished: true, createdAt: '2026-07-22T10:00:00.000Z' },
  { id: 'media-3', kind: 'video' as const, title: 'Building a Cyberpunk Nairobi — Devlog 01', description: 'Lighting, shaders and Afro-futuristic art direction.', category: 'Devlogs', thumbnail: '/src/assets/images/kims_hero_banner_1786527029690.jpg', source: 'youtube' as const, youtubeId: 'dQw4w9WgXcQ', duration: '11:46', views: '12.4K', featured: false, isPublished: true, createdAt: '2026-08-02T10:00:00.000Z' },
  { id: 'media-4', kind: 'short' as const, title: 'Neon city flythrough', description: '60 seconds over the holographic skyline.', category: 'Gameplay', thumbnail: '/src/assets/images/nairobi_cyberpunk_cover_1786527041437.jpg', source: 'youtube' as const, youtubeId: 'dQw4w9WgXcQ', duration: '0:28', views: '89.1K', featured: true, isPublished: true, createdAt: '2026-08-18T10:00:00.000Z' },
  { id: 'media-5', kind: 'short' as const, title: 'Garage drop: hypercar reveal', description: 'New ride rolling out of the Geeked garage.', category: 'Showroom', thumbnail: '/src/assets/images/kims_hero_banner_1786527029690.jpg', source: 'youtube' as const, youtubeId: 'dQw4w9WgXcQ', duration: '0:19', views: '54.8K', featured: false, isPublished: true, createdAt: '2026-08-16T10:00:00.000Z' },
  { id: 'media-6', kind: 'short' as const, title: 'Studio update from Nairobi 🇰🇪', description: 'Behind the scenes with Simon Kimutai Ronoh Yegon.', category: 'Studio', thumbnail: '/src/assets/images/simon_yegon_avatar_1786527054027.jpg', source: 'youtube' as const, youtubeId: 'dQw4w9WgXcQ', duration: '0:42', views: '21.3K', featured: false, isPublished: true, createdAt: '2026-08-14T10:00:00.000Z' },
];

function loadStore() {
  try {
    if (fs.existsSync(STORE_PATH)) {
      const data = JSON.parse(fs.readFileSync(STORE_PATH, 'utf-8'));
      return { settings: { ...defaultSettings, ...data.settings }, games: data.games || defaultGames, updates: data.updates || defaultUpdates, ideas: data.ideas || defaultIdeas, gameRequests: data.gameRequests || [], media: data.media || defaultMedia };
    }
  } catch {}
  return { settings: defaultSettings, games: defaultGames, updates: defaultUpdates, ideas: defaultIdeas, gameRequests: [], media: defaultMedia };
}

let store = loadStore();
function saveStore() { try { fs.writeFileSync(STORE_PATH, JSON.stringify(store, null, 2), 'utf-8'); } catch {} }

const ADMIN_PASSCODE = 'geeked2026';
const CREATOR_TOKEN = 'token_simon_yegon_geeked_creator_2026';
function isAuthorized(req: express.Request) { const h = req.headers.authorization; return h ? h.replace('Bearer ', '').trim() === CREATOR_TOKEN : false; }

// ── Auth ──
app.post('/api/auth/login', (req, res) => { const { password, passcode } = req.body; const p = password || passcode; if (p === ADMIN_PASSCODE || p === 'admin' || p === 'geeked') { res.json({ success: true, token: CREATOR_TOKEN }); } else { res.status(401).json({ success: false, error: 'Invalid.' }); } });
app.post('/api/auth/verify', (req, res) => { if (isAuthorized(req)) { res.json({ success: true, authenticated: true }); } else { res.status(401).json({ success: false, authenticated: false }); } });

// ── Settings ──
app.get('/api/settings', (_req, res) => { res.json(store.settings); });
app.put('/api/settings', (req, res) => { if (!isAuthorized(req)) return res.status(403).json({ error: 'Unauthorized.' }); store.settings = { ...store.settings, ...req.body }; saveStore(); res.json({ success: true, settings: store.settings }); });

// ── Downloadable game entries helper ──
function getDownloadableGameEntries() {
  return [];
}

// ── Games ──
app.get('/api/games', (req, res) => { const auth = isAuthorized(req); const dlGames = getDownloadableGameEntries(); const all = [...store.games, ...dlGames]; res.json(auth ? all : all.filter((g: any) => g.isPublished !== false)); });
app.get('/api/games/:id', (req, res) => { const game = [...store.games, ...getDownloadableGameEntries()].find((g: any) => g.id === req.params.id); if (!game) return res.status(404).json({ error: 'Game not found' }); res.json(game); });
app.post('/api/games', (req, res) => { if (!isAuthorized(req)) return res.status(403).json({ error: 'Unauthorized.' }); const g = { id: `game-${Date.now()}`, createdAt: new Date().toISOString(), rating: 5.0, isPublished: true, developer: 'Simon Kimutai Ronoh Yegon 🇰🇪', screenshots: [], features: [], systemRequirements: { os: 'Windows 10/11', processor: 'Multi-core', memory: '8 GB RAM', graphics: 'Dedicated GPU', storage: '10 GB' }, ...req.body }; store.games.unshift(g); saveStore(); res.status(201).json(g); });
app.put('/api/games/:id', (req, res) => { if (!isAuthorized(req)) return res.status(403).json({ error: 'Unauthorized.' }); const i = store.games.findIndex((g: any) => g.id === req.params.id); if (i === -1) return res.status(404).json({ error: 'Game not found' }); store.games[i] = { ...store.games[i], ...req.body }; saveStore(); res.json(store.games[i]); });
app.delete('/api/games/:id', (req, res) => { if (!isAuthorized(req)) return res.status(403).json({ error: 'Unauthorized.' }); store.games = store.games.filter((g: any) => g.id !== req.params.id); saveStore(); res.json({ success: true }); });

// ── Updates ──
app.get('/api/updates', (req, res) => { const auth = isAuthorized(req); res.json(auth ? store.updates : store.updates.filter((u: any) => u.isPublished !== false)); });
app.post('/api/updates', (req, res) => { if (!isAuthorized(req)) return res.status(403).json({ error: 'Unauthorized.' }); const u = { id: `update-${Date.now()}`, date: new Date().toISOString().split('T')[0], isPublished: true, author: 'Simon Kimutai Ronoh Yegon', tags: ['DevLog'], ...req.body }; store.updates.unshift(u); saveStore(); res.status(201).json(u); });
app.put('/api/updates/:id', (req, res) => { if (!isAuthorized(req)) return res.status(403).json({ error: 'Unauthorized.' }); const i = store.updates.findIndex((u: any) => u.id === req.params.id); if (i === -1) return res.status(404).json({ error: 'Not found' }); store.updates[i] = { ...store.updates[i], ...req.body }; saveStore(); res.json(store.updates[i]); });
app.delete('/api/updates/:id', (req, res) => { if (!isAuthorized(req)) return res.status(403).json({ error: 'Unauthorized.' }); store.updates = store.updates.filter((u: any) => u.id !== req.params.id); saveStore(); res.json({ success: true }); });

// ── Ideas ──
app.get('/api/ideas', (req, res) => { if (!isAuthorized(req)) return res.status(403).json({ error: 'Unauthorized.' }); res.json(store.ideas); });
app.post('/api/ideas', (req, res) => { const { title, category, description, authorName, authorContact } = req.body; if (!title || !description) return res.status(400).json({ error: 'Title and description required.' }); const i = { id: `idea-${Date.now()}`, title, category: category || 'game', description, authorName: authorName || 'Anonymous', authorContact: authorContact || '', status: 'new' as const, createdAt: new Date().toISOString() }; store.ideas.unshift(i); saveStore(); res.status(201).json({ success: true, idea: i }); });
app.put('/api/ideas/:id', (req, res) => { if (!isAuthorized(req)) return res.status(403).json({ error: 'Unauthorized.' }); const i = store.ideas.findIndex((x: any) => x.id === req.params.id); if (i === -1) return res.status(404).json({ error: 'Not found' }); store.ideas[i] = { ...store.ideas[i], ...req.body }; saveStore(); res.json(store.ideas[i]); });
app.delete('/api/ideas/:id', (req, res) => { if (!isAuthorized(req)) return res.status(403).json({ error: 'Unauthorized.' }); store.ideas = store.ideas.filter((x: any) => x.id !== req.params.id); saveStore(); res.json({ success: true }); });

// ── Game Requests ──
app.post('/api/game-requests', (req, res) => { const { name, email, requestedGame, message, paymentMethod, paymentConfirmationId, amount, currency } = req.body; if (!name || !email || !requestedGame) return res.status(400).json({ error: 'Required fields missing.' }); const r = { id: `req-${Date.now()}`, name, email, requestedGame, message: message || '', paymentMethod: paymentMethod || 'unknown', paymentConfirmationId: paymentConfirmationId || '', amount: amount || '', currency: currency || '', createdAt: new Date().toISOString() }; if (!store.gameRequests) store.gameRequests = []; store.gameRequests.unshift(r); saveStore(); res.status(201).json({ success: true, request: r }); });
app.get('/api/game-requests', (req, res) => { if (!isAuthorized(req)) return res.status(403).json({ error: 'Unauthorized.' }); res.json(store.gameRequests || []); });
app.delete('/api/game-requests/:id', (req, res) => { if (!isAuthorized(req)) return res.status(403).json({ error: 'Unauthorized.' }); store.gameRequests = (store.gameRequests || []).filter((r: any) => r.id !== req.params.id); saveStore(); res.json({ success: true }); });

// ── Media Hub ──
app.get('/api/media', (req, res) => { const auth = isAuthorized(req); res.json(auth ? store.media : store.media.filter((m: any) => m.isPublished !== false)); });
app.post('/api/media', (req, res) => { if (!isAuthorized(req)) return res.status(403).json({ error: 'Unauthorized.' }); const item = { id: `media-${Date.now()}`, kind: req.body.kind === 'short' ? 'short' : 'video', title: req.body.title || 'Untitled upload', description: req.body.description || '', category: req.body.category || 'Videos', thumbnail: req.body.thumbnail || '', source: req.body.source === 'upload' ? 'upload' : 'youtube', youtubeId: req.body.youtubeId || '', mediaUrl: req.body.mediaUrl || '', duration: req.body.duration || '', views: req.body.views || '0', featured: !!req.body.featured, isPublished: req.body.isPublished !== false, createdAt: new Date().toISOString() }; if (!item.title || (!item.youtubeId && !item.mediaUrl)) return res.status(400).json({ error: 'Title and a YouTube link or video file are required.' }); store.media.unshift(item as any); saveStore(); res.status(201).json(item); });
app.put('/api/media/:id', (req, res) => { if (!isAuthorized(req)) return res.status(403).json({ error: 'Unauthorized.' }); const i = store.media.findIndex((m: any) => m.id === req.params.id); if (i === -1) return res.status(404).json({ error: 'Not found' }); store.media[i] = { ...store.media[i], ...req.body, id: store.media[i].id }; saveStore(); res.json(store.media[i]); });
app.delete('/api/media/:id', (req, res) => { if (!isAuthorized(req)) return res.status(403).json({ error: 'Unauthorized.' }); store.media = store.media.filter((m: any) => m.id !== req.params.id); saveStore(); res.json({ success: true }); });
app.post('/api/media/upload', (_req, res) => { res.status(501).json({ error: 'Local uploads require a writable server. Use a YouTube link on Vercel.' }); });

// ── Gemini AI ──
app.post('/api/gemini/enhance-idea', async (req, res) => { const { rawIdea, category } = req.body; res.json({ enhancedText: `${rawIdea} — [Geeked Game Concept Note]` }); });

// ── Downloadable Games ──
const TRAILER_KEY_MAP: Record<string, string> = { 'dl-gta5': 'GTA5', 'dl-fc5': 'FarCry5', 'dl-fc4': 'FarCry4', 'dl-fc3': 'FarCry3', 'dl-fc6': 'FarCry6' };
app.get('/api/downloadable-games', (req, res) => { res.json(getDownloadableGameEntries().map(g => ({ folderName: g.id, title: g.title, coverImage: g.coverImage, trailerKey: TRAILER_KEY_MAP[g.id] || '', genre: g.genre, totalSize: 0, fileCount: 0, hasWebGL: false, downloadPath: g.downloadUrl }))); });

// Vercel serverless handler
export default function handler(req: VercelRequest, res: VercelResponse) {
  return app(req, res);
}
