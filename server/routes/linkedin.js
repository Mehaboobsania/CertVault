const express = require('express');
const authMiddleware = require('../middleware/auth');
const { parseLinkedInJSON } = require('../services/integrations/linkedinService');
const { generateHash } = require('../services/dedupService');
const Certificate = require('../models/Certificate');
const Connection = require('../models/Connection');

const router = express.Router();

router.post('/import', authMiddleware, async (req, res) => {
  try {
    const { certifications, jsonData } = req.body;

    let items = [];

    if (jsonData) {
      let parsed;
      if (typeof jsonData === 'string') {
        try { parsed = JSON.parse(jsonData); }
        catch { return res.status(400).json({ error: 'Invalid JSON format' }); }
      } else {
        parsed = jsonData;
      }
      items = parseLinkedInJSON(parsed);
    } else if (Array.isArray(certifications)) {
      items = certifications;
    } else {
      return res.status(400).json({ error: 'No data provided' });
    }

    if (items.length === 0) {
      return res.status(400).json({ error: 'No certifications found in provided data' });
    }

    const existingCerts = await Certificate.find({ userId: req.user._id }).select('hash');
    const existingHashes = existingCerts.map(c => c.hash);

    let added = 0;
    let skipped = 0;

    for (const item of items) {
      if (!item.title) continue;
      const hash = generateHash(item.title, item.platform || 'LinkedIn');
      if (existingHashes.includes(hash)) { skipped++; continue; }

      await Certificate.create({
        userId: req.user._id,
        title: item.title,
        platform: item.platform || 'LinkedIn',
        date: item.date || null,
        source: 'linkedin',
        hash
      });
      existingHashes.push(hash);
      added++;
    }

    await Connection.findOneAndUpdate(
      { userId: req.user._id, platform: 'linkedin' },
      { status: 'connected', connectedAt: new Date(), lastSyncedAt: new Date() },
      { upsert: true }
    );

    res.json({ message: `Import complete: ${added} added, ${skipped} duplicates skipped`, added, skipped });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
