// Netlify serverless proxy for football-data.org
// Keeps your API token secret (server-side) and bypasses browser CORS.
// Set the token in Netlify: Site settings → Environment variables → FOOTBALL_DATA_TOKEN

const ALLOWED = new Set(['standings', 'matches', 'scorers']);

exports.handler = async (event) => {
  // Lock CORS to your own site. Set ALLOWED_ORIGIN in Netlify env vars to your
  // domain (e.g. https://my-wc2026.netlify.app). Falls back to '*' if unset so
  // local dev still works, but set it in production to stop other sites from
  // burning your API quota through this proxy.
  const origin = process.env.ALLOWED_ORIGIN || '*';
  const headers = {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Methods': 'GET, OPTIONS',
    'Content-Type': 'application/json',
    // cache at the edge for 60s so we stay well under the free-tier rate limit
    'Cache-Control': 'public, max-age=60, s-maxage=60',
    // defense-in-depth security headers
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'no-referrer',
  };

  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 204, headers, body: '' };
  }

  const params = event.queryStringParameters || {};
  const resource = params.resource || '';
  if (!ALLOWED.has(resource)) {
    return { statusCode: 400, headers, body: JSON.stringify({ error: 'invalid resource' }) };
  }

  const token = process.env.FOOTBALL_DATA_TOKEN;
  if (!token) {
    return { statusCode: 500, headers, body: JSON.stringify({ error: 'missing FOOTBALL_DATA_TOKEN env var' }) };
  }

  let url;
  {
    // competition-level lists: /competitions/WC/{resource}
    const qs = new URLSearchParams();
    const limit = parseInt(params.limit, 10);
    if (Number.isInteger(limit) && limit >= 1 && limit <= 100) qs.set('limit', String(limit));
    if (/^\d{4}$/.test(params.season || '')) qs.set('season', params.season);
    url = `https://api.football-data.org/v4/competitions/WC/${resource}` + (qs.toString() ? `?${qs.toString()}` : '');
  }

  try {
    const res = await fetch(url, { headers: { 'X-Auth-Token': token } });
    const text = await res.text();
    return { statusCode: res.status, headers, body: text };
  } catch (err) {
    return { statusCode: 502, headers, body: JSON.stringify({ error: String(err) }) };
  }
};
