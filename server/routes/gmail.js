const express = require('express');
const jwt = require('jsonwebtoken');
const authMiddleware = require('../middleware/auth');
const gmailService = require('../services/integrations/gmailService');
const { parseFromEmailSnippet } = require('../services/certificateParser');
const { generateHash } = require('../services/dedupService');
const Certificate = require('../models/Certificate');
const Connection = require('../models/Connection');

const router = express.Router();

router.get('/connect', authMiddleware, (req, res) => {
  const stateToken = jwt.sign({ userId: req.user._id }, process.env.JWT_SECRET, { expiresIn: '10m' });
  const authUrl = gmailService.getAuthUrl(stateToken);
  res.json({ authUrl });
});

router.get('/callback', async (req, res) => {
  const { code, state } = req.query;
  if (!code || !state) {
    return res.redirect(`${process.env.CLIENT_URL}/connections?error=missing_params`);
  }

  try {
    const decoded = jwt.verify(state, process.env.JWT_SECRET);
    const tokens = await gmailService.exchangeCode(code);

    await Connection.findOneAndUpdate(
      { userId: decoded.userId, platform: 'gmail' },
      {
        status: 'connected',
        metadata: { tokens },
        connectedAt: new Date()
      },
      { upsert: true, new: true }
    );

    res.redirect(`${process.env.CLIENT_URL}/connections?connected=gmail`);
  } catch (err) {
    console.error('Gmail callback error:', err.message);
    res.redirect(`${process.env.CLIENT_URL}/connections?error=gmail_auth_failed`);
  }
});

router.get('/fetch-certificates', authMiddleware, async (req, res) => {
  try {
    const connection = await Connection.findOne({ userId: req.user._id, platform: 'gmail' });
    if (!connection || connection.status !== 'connected') {
      return res.status(400).json({ error: 'Gmail not connected' });
    }

    const emails = await gmailService.fetchCertificateEmails(connection.metadata.tokens);

    const existingCerts = await Certificate.find({ userId: req.user._id }).select('hash');
    const existingHashes = existingCerts.map(c => c.hash);

    let added = 0;
    let skipped = 0;

    for (const email of emails) {
      const parsed = parseFromEmailSnippet(email.subject, email.from, email.snippet);
      const hash = generateHash(parsed.title, parsed.platform);

      if (existingHashes.includes(hash)) {
        skipped++;
        continue;
      }

      await Certificate.create({
        userId: req.user._id,
        title: parsed.title,
        platform: parsed.platform,
        date: parsed.date || email.date,
        source: 'gmail',
        hash,
        rawData: { subject: email.subject, from: email.from, snippet: email.snippet }
      });

      existingHashes.push(hash);
      added++;
    }

    await Connection.findOneAndUpdate(
      { userId: req.user._id, platform: 'gmail' },
      { lastSyncedAt: new Date() }
    );

    res.json({ message: `Sync complete: ${added} added, ${skipped} duplicates skipped`, added, skipped });
  } catch (err) {
    console.error('Fetch certificates error:', err.message);
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
