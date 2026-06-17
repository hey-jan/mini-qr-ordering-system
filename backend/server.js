const express = require('express');
const cors = require('cors');
const db = require('./db');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());

// Routes
app.use('/api/products', require('./routes/products'));
app.use('/api/orders', require('./routes/orders'));
app.use('/api/auth', require('./routes/auth'));

// Base Route
app.get('/', (req, res) => {
  res.json({
    message: 'Mini QR Ordering System API is running successfully.',
    status: 'healthy'
  });
});

// Test DB connection on startup
async function startServer() {
  try {
    // Attempt database handshake
    const [rows] = await db.query('SELECT 1 + 1 AS result');
    console.log(`[Database] Connection successful. Handshake result: ${rows[0].result}`);
    
    // Start listening
    app.listen(PORT, () => {
      console.log(`[Server] Running on http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error('[Database] Connection failed! Please check your credentials or if MySQL is running.');
    console.error(error.message);
    process.exit(1);
  }
}

startServer();
