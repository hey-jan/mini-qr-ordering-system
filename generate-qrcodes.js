const fs = require('fs');
const path = require('path');

// Dynamically load the 'qrcode' library from frontend's node_modules to avoid requiring root npm install
let QRCode;
try {
  QRCode = require('./frontend/node_modules/qrcode');
} catch (err) {
  try {
    QRCode = require('qrcode');
  } catch (e) {
    console.error('Error: "qrcode" package not found. Please ensure frontend/node_modules is installed.');
    process.exit(1);
  }
}

const OUTPUT_DIR = path.join(__dirname, 'qr_codes');
const BASE_URL = process.env.BASE_URL || 'http://localhost:5173';
const TOTAL_TABLES = parseInt(process.env.TOTAL_TABLES, 10) || 10;

// Ensure output directory exists
if (!fs.existsSync(OUTPUT_DIR)) {
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
}

console.log(`Generating QR Codes for ${TOTAL_TABLES} tables...`);
console.log(`Base URL: ${BASE_URL}\n`);

async function generateAll() {
  for (let table = 1; table <= TOTAL_TABLES; table++) {
    const targetUrl = `${BASE_URL}/?table=${table}`;
    const filename = `table_${table}.png`;
    const outputPath = path.join(OUTPUT_DIR, filename);

    try {
      await QRCode.toFile(outputPath, targetUrl, {
        width: 600, // High resolution for printing
        margin: 2,
        color: {
          dark: '#0B0C10', // Dark premium color matching Nero palette
          light: '#FFFFFF' // Clean white background for printing readability
        }
      });
      console.log(`[SUCCESS] Table ${table} -> ${filename} (${targetUrl})`);
    } catch (err) {
      console.error(`[ERROR] Failed to generate QR code for Table ${table}:`, err);
    }
  }
  
  console.log(`\nAll QR codes successfully generated in directory: ${OUTPUT_DIR}`);
}

generateAll();
