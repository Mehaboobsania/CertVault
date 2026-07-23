const express = require('express');
const multer = require('multer');
const authMiddleware = require('../middleware/auth');
const { parseFromPDFBuffer } = require('../services/certificateParser');
const { generateHash } = require('../services/dedupService');
const Certificate = require('../models/Certificate');

const router = express.Router();
const storage = multer.memoryStorage();
const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = ['application/pdf', 'image/jpeg', 'image/png', 'image/jpg'];
    if (allowed.includes(file.mimetype)) cb(null, true);
    else cb(new Error('Only PDF and images are allowed'));
  }
});

router.get('/', authMiddleware, async (req, res) => {
  try {
    const filter = { userId: req.user._id };
    if (req.query.source) filter.source = req.query.source;
    if (req.query.platform) filter.platform = new RegExp(req.query.platform, 'i');

    const certs = await Certificate.find(filter).sort({ createdAt: -1 });
    res.json({ certificates: certs, total: certs.length });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/upload', authMiddleware, upload.single('file'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'No file uploaded' });

    let parsed = { title: req.file.originalname.replace(/\.[^/.]+$/, ''), platform: 'Unknown', date: null };

    if (req.file.mimetype === 'application/pdf') {
      parsed = await parseFromPDFBuffer(req.file.buffer);
    }

    const hash = generateHash(parsed.title, parsed.platform);
    const exists = await Certificate.findOne({ userId: req.user._id, hash });
    if (exists) {
      return res.status(409).json({ error: 'Duplicate certificate detected', certificate: exists });
    }

    const cert = await Certificate.create({
      userId: req.user._id,
      title: parsed.title,
      platform: parsed.platform,
      date: parsed.date,
      source: 'upload',
      hash,
      rawData: { filename: req.file.originalname, mimetype: req.file.mimetype }
    });

    res.status(201).json({ certificate: cert });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/manual', authMiddleware, async (req, res) => {
  try {
    const { title, platform, date, description } = req.body;
    if (!title) return res.status(400).json({ error: 'Title is required' });

    const hash = generateHash(title, platform || 'Unknown');
    const exists = await Certificate.findOne({ userId: req.user._id, hash });
    if (exists) {
      return res.status(409).json({ error: 'Duplicate certificate detected', certificate: exists });
    }

    const cert = await Certificate.create({
      userId: req.user._id,
      title: title.trim(),
      platform: (platform || 'Unknown').trim(),
      date: date || null,
      description: description || null,
      source: 'manual',
      hash
    });

    res.status(201).json({ certificate: cert });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.delete('/:id', authMiddleware, async (req, res) => {
  try {
    const cert = await Certificate.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
    if (!cert) return res.status(404).json({ error: 'Certificate not found' });
    res.json({ message: 'Certificate deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/export', authMiddleware, async (req, res) => {
  try {
    const certs = await Certificate.find({ userId: req.user._id }).sort({ createdAt: -1 });
    const format = req.query.format || 'json';

    if (format === 'text') {
      const text = certs.map((c, i) =>
        `${i + 1}. ${c.title}\n   Platform: ${c.platform}\n   Date: ${c.date || 'N/A'}\n   Source: ${c.source}`
      ).join('\n\n');
      res.setHeader('Content-Type', 'text/plain');
      res.setHeader('Content-Disposition', 'attachment; filename="certvault-export.txt"');
      return res.send(text);
    }

    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', 'attachment; filename="certvault-export.json"');
    res.json(certs.map(c => ({
      title: c.title,
      platform: c.platform,
      date: c.date,
      source: c.source,
      addedOn: c.createdAt
    })));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
