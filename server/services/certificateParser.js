const pdf = require('pdf-parse');

const PLATFORM_KEYWORDS = [
  'coursera', 'udemy', 'linkedin learning', 'edx', 'pluralsight',
  'skillshare', 'datacamp', 'codecademy', 'google', 'microsoft',
  'amazon', 'aws', 'ibm', 'oracle', 'cisco', 'comptia', 'salesforce',
  'hubspot', 'hootsuite', 'semrush', 'meta', 'adobe', 'tableau', 'sap'
];

const DATE_PATTERNS = [
  /\b(january|february|march|april|may|june|july|august|september|october|november|december)\s+\d{1,2},?\s+\d{4}\b/i,
  /\b\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4}\b/,
  /\b\d{4}[\/\-]\d{1,2}[\/\-]\d{1,2}\b/,
  /\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)\s+\d{1,2},?\s+\d{4}\b/i
];

function extractPlatformFromText(text) {
  const lowerText = text.toLowerCase();
  for (const keyword of PLATFORM_KEYWORDS) {
    if (lowerText.includes(keyword)) {
      return keyword.charAt(0).toUpperCase() + keyword.slice(1);
    }
  }
  return null;
}

function extractDateFromText(text) {
  for (const pattern of DATE_PATTERNS) {
    const match = text.match(pattern);
    if (match) return match[0];
  }
  return null;
}

function extractTitleFromText(text) {
  const lines = text.split('\n').map(l => l.trim()).filter(Boolean);

  const certLine = lines.find(line =>
    /certificate|certification|completion|course|program/i.test(line) &&
    line.length > 10 && line.length < 150
  );
  if (certLine) return certLine;

  const longLines = lines.filter(l => l.length > 15 && l.length < 120);
  if (longLines.length > 0) return longLines[0];

  return lines[0] || 'Unknown Certificate';
}

async function parseFromPDFBuffer(buffer) {
  try {
    const data = await pdf(buffer);
    const text = data.text;
    return {
      title: extractTitleFromText(text),
      platform: extractPlatformFromText(text) || 'Unknown',
      date: extractDateFromText(text),
      rawText: text.substring(0, 500)
    };
  } catch (err) {
    console.error('PDF parse error:', err.message);
    return { title: 'Uploaded Certificate', platform: 'Unknown', date: null };
  }
}

function parseFromEmailSnippet(subject, sender, snippet) {
  const combinedText = `${subject} ${sender} ${snippet}`;
  const platform = extractPlatformFromText(combinedText) || extractPlatformFromSender(sender);
  const date = extractDateFromText(snippet || '');

  let title = subject || 'Unknown Certificate';
  title = title
    .replace(/^(fwd:|fw:|re:)\s*/i, '')
    .replace(/congratulations.*?completed\s*/i, '')
    .trim();

  return { title, platform: platform || 'Unknown', date };
}

function extractPlatformFromSender(sender) {
  if (!sender) return null;
  const domain = sender.match(/@([a-z0-9.-]+)/i)?.[1] || '';
  for (const keyword of PLATFORM_KEYWORDS) {
    if (domain.toLowerCase().includes(keyword.replace(' ', ''))) {
      return keyword.charAt(0).toUpperCase() + keyword.slice(1);
    }
  }
  return null;
}

module.exports = { parseFromPDFBuffer, parseFromEmailSnippet, extractPlatformFromText, extractDateFromText };
