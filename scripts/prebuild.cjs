// Pre-build: temporarily remove the public/games symlink so Vite
// doesn't follow it and try to copy 14GB+ of game binaries into dist/.
const fs = require('fs');
const path = require('path');

const gamesLink = path.join(__dirname, '..', 'public', 'games');
const marker = path.join(__dirname, '..', '.games-link-target');

if (fs.existsSync(gamesLink)) {
  const stat = fs.lstatSync(gamesLink);
  if (stat.isSymbolicLink()) {
    const target = fs.readlinkSync(gamesLink);
    // Save the symlink target so postbuild can recreate it
    fs.writeFileSync(marker, target, 'utf-8');
    fs.unlinkSync(gamesLink);
    console.log(`✅ Removed public/games symlink (target: ${target})`);
  } else {
    console.log('ℹ️  public/games is not a symlink, skipping');
  }
} else {
  console.log('ℹ️  public/games not found, skipping');
}
