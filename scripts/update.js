'use strict';

// Dijalankan otomatis sebelum `npm start`. Memperbarui salinan lokal ke versi main terbaru bila aman,
// dan memberi tahu bila tidak aman. Skrip ini tidak pernah menghentikan server.
const { execFileSync } = require('child_process');
const path = require('path');

// Keputusan dipisah dari efek samping supaya bisa diuji.
function decide({ branch, dirty, behind, fetchOk }) {
  if (!fetchOk) return { action: 'warn', message: 'Tidak bisa memeriksa pembaruan (tidak ada koneksi ke GitHub). Menjalankan versi yang ada.' };
  if (branch !== 'main') return { action: 'warn', message: `Anda di cabang "${branch}", bukan main. Jalankan: git checkout main && git pull` };
  if (behind === 0) return { action: 'none' };
  if (dirty) return { action: 'warn', message: `Ada ${behind} pembaruan, tetapi ada perubahan lokal yang belum disimpan. Simpan dulu (git stash), lalu jalankan: git pull` };
  return { action: 'update' };
}

function git(args, cwd) {
  return execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], timeout: 15000 }).trim();
}

function main(root = path.join(__dirname, '..')) {
  let hash;
  try { hash = git(['rev-parse', '--short', 'HEAD'], root); } catch { return; } // bukan repositori git, misalnya unduhan ZIP
  const branch = git(['rev-parse', '--abbrev-ref', 'HEAD'], root);

  let fetchOk = true;
  try { git(['fetch', '--quiet', 'origin', 'main'], root); } catch { fetchOk = false; }

  let behind = 0;
  let dirty = false;
  if (fetchOk) {
    behind = Number(git(['rev-list', '--count', 'HEAD..origin/main'], root));
    // Hanya perubahan pada berkas yang sudah dilacak yang dihitung; berkas baru yang belum dilacak tidak menghalangi.
    dirty = git(['status', '--porcelain', '--untracked-files=no'], root) !== '';
  }

  const d = decide({ branch, dirty, behind, fetchOk });
  if (d.action === 'update') {
    try {
      git(['merge', '--ff-only', 'origin/main'], root);
      hash = git(['rev-parse', '--short', 'HEAD'], root);
      console.log(`[update] Diperbarui ke versi terbaru (${hash}).`);
    } catch {
      console.log('[update] Tidak bisa memperbarui otomatis. Jalankan: git pull');
    }
  } else if (d.action === 'warn') {
    console.log(`[update] ${d.message}`);
  }
  console.log(`[update] Versi yang berjalan: ${hash}`);
}

if (require.main === module) {
  try { main(); } catch { /* jangan pernah menghentikan server */ }
}

module.exports = { decide };
