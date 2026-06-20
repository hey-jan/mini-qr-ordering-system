const fs = require('fs');
const path = require('path');
const os = require('os');
const { execSync, spawn } = require('child_process');

// 1. Auto-detect the local Wi-Fi IP address
const networkInterfaces = os.networkInterfaces();
let ipAddress = null;

// Look for a Wi-Fi or Ethernet IPv4 address that is not internal/loopback
for (const devName in networkInterfaces) {
  const iface = networkInterfaces[devName];
  for (const details of iface) {
    if (details.family === 'IPv4' && !details.internal) {
      // Prioritize common Wi-Fi/Ethernet interface names or fallback to first valid IPv4
      if (devName.toLowerCase().includes('wi-fi') || devName.toLowerCase().includes('wifi') || devName.toLowerCase().includes('ethernet') || devName.toLowerCase().includes('wlan')) {
        ipAddress = details.address;
        break;
      }
      if (!ipAddress) {
        ipAddress = details.address; // Fallback
      }
    }
  }
  if (ipAddress && (devName.toLowerCase().includes('wi-fi') || devName.toLowerCase().includes('wifi'))) {
    break; // If we found Wi-Fi, stop search immediately
  }
}

if (!ipAddress) {
  console.log('[WARNING] Could not determine a local network IP address. Falling back to localhost.');
  ipAddress = 'localhost';
}

const FRONTEND_ENV_PATH = path.join(__dirname, 'frontend', '.env');
const FRONTEND_URL = `http://${ipAddress}:5173`;
const BACKEND_URL = `http://${ipAddress}:5000`;

console.log('===================================================');
console.log('             NERO: LOCAL WI-FI TESTING SETUP       ');
console.log('===================================================');
console.log(`Detected IP Address: ${ipAddress}`);
console.log(`Frontend URL:        ${FRONTEND_URL}`);
console.log(`Backend API URL:     ${BACKEND_URL}`);
console.log('===================================================\n');

// 2. Write frontend configuration environment file
console.log('[Step 1/3] Writing frontend environment configuration...');
fs.writeFileSync(FRONTEND_ENV_PATH, `VITE_API_URL=${BACKEND_URL}\n`);
console.log(`[SUCCESS] Configured frontend VITE_API_URL to: ${BACKEND_URL}\n`);

// 3. Regenerate QR Codes for local IP address
console.log('[Step 2/3] Regenerating 10 QR codes pointing to network IP...');
try {
  process.env.BASE_URL = FRONTEND_URL;
  process.env.TOTAL_TABLES = '10';
  execSync('node generate-qrcodes.js', { stdio: 'inherit' });
  console.log('[SUCCESS] QR Codes updated in root "/qr_codes" directory.\n');
} catch (err) {
  console.error('[ERROR] Failed to regenerate QR Codes:', err.message);
}

// 4. Concurrently run both backend and frontend servers
console.log('[Step 3/3] Starting servers concurrently...');

// Start Backend Process
const backendProcess = spawn('npm', ['run', 'dev'], {
  cwd: path.join(__dirname, 'backend'),
  stdio: 'inherit',
  shell: true
});

// Start Frontend Process (with --host flag to bind to network)
const frontendProcess = spawn('npm', ['run', 'dev', '--', '--host'], {
  cwd: path.join(__dirname, 'frontend'),
  stdio: 'inherit',
  shell: true
});

// Handle graceful shutdown
const cleanShutdown = () => {
  console.log('\nShutting down servers...');
  backendProcess.kill();
  frontendProcess.kill();
  process.exit();
};

process.on('SIGINT', cleanShutdown);
process.on('SIGTERM', cleanShutdown);
