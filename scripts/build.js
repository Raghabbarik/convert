const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const root = path.resolve(__dirname, '..');
const apiDir = path.join(root, 'src', 'app', 'api');
const backupDir = path.join(root, '.api_static_backup');
const isVercel = process.env.VERCEL === '1';

function restoreApiDir() {
  if (fs.existsSync(backupDir) && !fs.existsSync(apiDir)) {
    fs.renameSync(backupDir, apiDir);
  }
}

process.on('SIGINT', () => {
  restoreApiDir();
  process.exit(1);
});

let moved = false;
try {
  // Static export (Capacitor Android build) cannot include dynamic App Router API routes
  if (!isVercel && fs.existsSync(apiDir)) {
    if (fs.existsSync(backupDir)) {
      fs.rmSync(backupDir, { recursive: true, force: true });
    }
    fs.renameSync(apiDir, backupDir);
    moved = true;
  }

  const nextBin = path.join(root, 'node_modules', '.bin', process.platform === 'win32' ? 'next.cmd' : 'next');
  const result = spawnSync(nextBin, ['build'], {
    cwd: root,
    stdio: 'inherit',
    shell: process.platform === 'win32',
    env: process.env,
  });

  if (result.error) {
    throw result.error;
  }
  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
} finally {
  if (moved) {
    restoreApiDir();
  }
}
