// Template for adding new platform integrations.
// To add a new platform (e.g., Coursera, Udemy):
// 1. Copy this file as courseraService.js
// 2. Implement the fetchCertificates() function
// 3. Register in /routes/connections.js
// 4. Add the platform enum to Connection model

async function fetchCertificates(credentials) {
  // Implement platform-specific API calls here
  // Return array of: { title, platform, date }
  throw new Error('Not implemented: override in platform-specific service');
}

function parseCredentials(rawInput) {
  // Parse API keys, tokens, or other auth data
  return rawInput;
}

module.exports = { fetchCertificates, parseCredentials };
