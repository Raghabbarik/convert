const { spawn, execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const PORT = 3000;

function log(msg) {
  console.log(`\x1b[36m[SmoothConvert]\x1b[0m ${msg}`);
}

function warn(msg) {
  console.log(`\x1b[33m[SmoothConvert Warn]\x1b[0m ${msg}`);
}

function freePort(port) {
  try {
    if (process.platform === 'win32') {
      const output = execSync(`netstat -ano | findstr :${port}`, { encoding: 'utf8', stdio: ['pipe', 'pipe', 'ignore'] });
      const lines = output.trim().split('\n');
      const pids = new Set();
      for (const line of lines) {
        if (line.includes('LISTENING')) {
          const parts = line.trim().split(/\s+/);
          const pid = parts[parts.length - 1];
          if (pid && pid !== '0' && pid !== String(process.pid)) {
            pids.add(pid);
          }
        }
      }
      for (const pid of pids) {
        try {
          warn(`Port ${port} is occupied by orphaned process (PID ${pid}). Terminating it...`);
          execSync(`taskkill /F /PID ${pid}`, { stdio: 'ignore' });
          log(`Successfully freed port ${port}.`);
        } catch (e) {
          // ignore if already exited
        }
      }
    } else {
      const pid = execSync(`lsof -t -i:${port}`, { encoding: 'utf8', stdio: ['pipe', 'pipe', 'ignore'] }).trim();
      if (pid && pid !== String(process.pid)) {
        warn(`Port ${port} occupied by PID ${pid}. Terminating it...`);
        execSync(`kill -9 ${pid}`, { stdio: 'ignore' });
        log(`Successfully freed port ${port}.`);
      }
    }
  } catch {
    // Port is already free
  }
}

function sanitizeCache() {
  const dotNext = path.join(process.cwd(), '.next');
  const buildId = path.join(dotNext, 'BUILD_ID');
  const exportMarker = path.join(dotNext, 'export-marker.json');

  // If a production build was previously executed, its chunks conflict with dev server CSS
  if (fs.existsSync(buildId) || fs.existsSync(exportMarker)) {
    log('Detected production build cache in .next. Resetting cache to ensure 100% clean CSS rendering...');
    try {
      fs.rmSync(dotNext, { recursive: true, force: true });
      log('Cache successfully reset.');
    } catch (err) {
      warn('Could not reset .next folder automatically: ' + err.message);
    }
  }
}

// 1. Ensure Port 3000 is free from zombie processes
log(`Checking port ${PORT}...`);
freePort(PORT);

// 2. Clear conflicting production cache if present
sanitizeCache();

// 3. Launch Next.js dev server
log(`Launching dev server at http://localhost:${PORT}...`);

const nextBin = path.join(process.cwd(), 'node_modules', '.bin', process.platform === 'win32' ? 'next.cmd' : 'next');
const child = spawn(nextBin, ['dev', '-p', String(PORT)], {
  stdio: 'inherit',
  shell: true,
  env: process.env,
});

let isCleaningUp = false;
function cleanup() {
  if (isCleaningUp) return;
  isCleaningUp = true;
  if (child && child.pid) {
    try {
      if (process.platform === 'win32') {
        execSync(`taskkill /T /F /PID ${child.pid}`, { stdio: 'ignore' });
      } else {
        process.kill(-child.pid, 'SIGKILL');
      }
    } catch {}
  }
  process.exit(0);
}

process.on('SIGINT', cleanup);
process.on('SIGTERM', cleanup);

child.on('exit', (code) => {
  if (!isCleaningUp) {
    process.exit(code || 0);
  }
});
