const express = require('express');
const authMiddleware = require('../middleware/auth');
const Connection = require('../models/Connection');

const router = express.Router();

const AVAILABLE_PLATFORMS = [
  {
    id: 'gmail',
    name: 'Gmail',
    description: 'Import certificates from your Gmail inbox automatically',
    icon: 'mail',
    authType: 'oauth',
    category: 'email'
  },
  {
    id: 'linkedin',
    name: 'LinkedIn',
    description: 'Import your LinkedIn certifications via JSON export or manual entry',
    icon: 'linkedin',
    authType: 'manual',
    category: 'professional'
  },
  {
    id: 'manual',
    name: 'Manual Entry',
    description: 'Manually add certificates from any platform',
    icon: 'edit',
    authType: 'none',
    category: 'manual'
  },
  {
    id: 'upload',
    name: 'File Upload',
    description: 'Upload PDF certificates for automatic parsing',
    icon: 'upload',
    authType: 'none',
    category: 'file'
  }
];

router.get('/', authMiddleware, async (req, res) => {
  try {
    const userConnections = await Connection.find({ userId: req.user._id });
    const connectionMap = {};
    userConnections.forEach(c => { connectionMap[c.platform] = c; });

    const platforms = AVAILABLE_PLATFORMS.map(platform => ({
      ...platform,
      status: connectionMap[platform.id]?.status || 'disconnected',
      connectedAt: connectionMap[platform.id]?.connectedAt || null,
      lastSyncedAt: connectionMap[platform.id]?.lastSyncedAt || null
    }));

    res.json({ platforms });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/connect', authMiddleware, async (req, res) => {
  try {
    const { platform } = req.body;
    if (!platform) return res.status(400).json({ error: 'Platform is required' });

    const validPlatforms = AVAILABLE_PLATFORMS.map(p => p.id);
    if (!validPlatforms.includes(platform)) {
      return res.status(400).json({ error: 'Invalid platform' });
    }

    const connection = await Connection.findOneAndUpdate(
      { userId: req.user._id, platform },
      { status: 'connected', connectedAt: new Date() },
      { upsert: true, new: true }
    );

    res.json({ connection });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/disconnect', authMiddleware, async (req, res) => {
  try {
    const { platform } = req.body;
    if (!platform) return res.status(400).json({ error: 'Platform is required' });

    await Connection.findOneAndUpdate(
      { userId: req.user._id, platform },
      { status: 'disconnected', metadata: {} },
      { upsert: true }
    );

    res.json({ message: `${platform} disconnected` });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
