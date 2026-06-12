const express = require('express');
const router = express.Router();
const db = require('../db');

// @route   GET /api/products
// @desc    Get all active menu products
// @access  Public
router.get('/', async (req, res) => {
  try {
    const [products] = await db.query(
      'SELECT id, name, description, price, category, image_url, is_available FROM products WHERE is_available = 1 ORDER BY category, name'
    );
    res.json(products);
  } catch (error) {
    console.error('[API Products Error]:', error.message);
    res.status(500).json({ error: 'Failed to retrieve products from the database.' });
  }
});

module.exports = router;
