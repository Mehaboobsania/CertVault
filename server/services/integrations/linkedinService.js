// LinkedIn integration service
// LinkedIn's API heavily restricts third-party access to certification data,
// so this service handles manual/JSON import workflows.

function parseLinkedInJSON(jsonData) {
  const results = [];

  // Handle LinkedIn data export format
  if (Array.isArray(jsonData)) {
    for (const item of jsonData) {
      const cert = extractCertFromItem(item);
      if (cert) results.push(cert);
    }
  } else if (jsonData.certifications) {
    for (const item of jsonData.certifications) {
      const cert = extractCertFromItem(item);
      if (cert) results.push(cert);
    }
  } else if (jsonData.Certifications) {
    for (const item of jsonData.Certifications) {
      const cert = extractCertFromItem(item);
      if (cert) results.push(cert);
    }
  } else {
    const cert = extractCertFromItem(jsonData);
    if (cert) results.push(cert);
  }

  return results;
}

function extractCertFromItem(item) {
  if (!item) return null;

  const title =
    item.name || item.title || item.certificationName ||
    item['Certification Name'] || item.Name || null;

  if (!title) return null;

  const platform =
    item.authority || item.issuingOrganization || item.platform ||
    item['Issuing Organization'] || item.Authority || 'LinkedIn';

  const date =
    item.startedOn || item.issueDate || item.date ||
    item['Started On'] || item.Date || null;

  const formattedDate = date
    ? (typeof date === 'object' ? `${date.month || ''}/${date.year || ''}` : String(date))
    : null;

  return { title: String(title).trim(), platform: String(platform).trim(), date: formattedDate };
}

module.exports = { parseLinkedInJSON };
