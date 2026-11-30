// Post-build: recreate the public/games symlink and clean dist/games
const fs = require('fs');
const path = require('path');

const gamesLink = path.join(__dirname, '..', 'public', 'games');
const marker = path.join(__dirname, '..', '.games-link-target');
const distGames = path.join(__dirname, '..', 'dist', 'games');

// 1. Clean up dist/games if Vite somehow still created it
if (fs.existsSync(distGames)) {
  try {
    fs.rmSync(distGames, { recursive: true, force: true });
    console.log('✅ Removed dist/games from build output');
  } catch (err) {
    try { fs.rmdirSync(distGames); } catch {}
    console.log('⚠️  Attempted cleanup of dist/games');
  }
}

// 2. Recreate the public/games symlink
if (fs.existsSync(marker)) {
  const target = fs.readFileSync(marker, 'utf-8').trim();
  if (!fs.existsSync(gamesLink)) {
    try {
      fs.symlinkSync(target, gamesLink, 'junction');
      console.log(`✅ Recreated public/games symlink → ${target}`);
    } catch (err) {
      // junction may need different approach on some systems
      try {
        fs.symlinkSync(target, gamesLink, 'dir');
        console.log(`✅ Recreated public/games dir symlink → ${target}`);
      } catch {
        console.warn(`⚠️  Could not recreate symlink. Run: npm run link-games`);
      }
    }
  }
  // Clean up marker
  try { fs.unlinkSync(marker); } catch {}
}
