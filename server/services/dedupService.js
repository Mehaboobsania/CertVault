const crypto = require('crypto');

function normalizeTitle(title) {
  return (title || '').toLowerCase().trim().replace(/\s+/g, ' ');
}

function normalizePlatform(platform) {
  return (platform || '').toLowerCase().trim();
}

function generateHash(title, platform) {
  const normalized = `${normalizeTitle(title)}::${normalizePlatform(platform)}`;
  return crypto.createHash('sha256').update(normalized).digest('hex');
}

function isDuplicate(existingHashes, hash) {
  return existingHashes.includes(hash);
}

module.exports = { generateHash, isDuplicate, normalizeTitle, normalizePlatform };
