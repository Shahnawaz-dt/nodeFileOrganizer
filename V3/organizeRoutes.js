// routes/organizeRoutes.js
const express = require('express');
const router = express.Router();
const { organizeFolder } = require('../controllers/organizerController');
const config = require('../config/config');

// Serve main page
router.get('/', (req, res) => {
  res.sendFile(__dirname + '/../public/index.html');
});

// API endpoint
router.get('/organize', async (req, res) => {
  console.log('Organize requested!');
  try {
    const summary = await organizeFolder();
    res.json({
      ok: true,
      message: 'Files organized successfully!',
      summary
    });
  } catch (error) {
    res.status(500).json({
      ok: false,
      message: error.message
    });
  }
});

module.exports = router;