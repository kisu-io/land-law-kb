import https from 'https';
import http from 'http';
import { logger } from './logger.js';

const DEFAULT_HEADERS = {
  'User-Agent': 'LandLawKB/1.0 (Vietnamese Land Law Research; contact: research@landlaw.vn)',
  'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
  'Accept-Language': 'vi-VN,vi;q=0.9,en;q=0.8',
  'Accept-Encoding': 'identity',
};

export async function fetchUrl(url, options = {}) {
  const { retries = 3, delay = 1000, headers = {}, timeout = 15000 } = options;

  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      return await _fetch(url, { headers: { ...DEFAULT_HEADERS, ...headers }, timeout });
    } catch (err) {
      logger.warn(`Fetch attempt ${attempt}/${retries} failed`, { url, error: err.message });
      if (attempt === retries) throw err;
      await sleep(delay * attempt); // exponential backoff
    }
  }
}

function _fetch(url, { headers, timeout }) {
  return new Promise((resolve, reject) => {
    const parsed = new URL(url);
    const lib = parsed.protocol === 'https:' ? https : http;

    const req = lib.request({ hostname: parsed.hostname, path: parsed.pathname + parsed.search, headers, method: 'GET' }, (res) => {
      // Follow redirects
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        const redirectUrl = new URL(res.headers.location, url).href;
        return resolve(_fetch(redirectUrl, { headers, timeout }));
      }

      if (res.statusCode >= 400) {
        res.resume();
        return reject(new Error(`HTTP ${res.statusCode} for ${url}`));
      }

      const chunks = [];
      res.on('data', c => chunks.push(c));
      res.on('end', () => resolve({ status: res.statusCode, body: Buffer.concat(chunks).toString('utf8'), headers: res.headers }));
      res.on('error', reject);
    });

    req.setTimeout(timeout, () => { req.destroy(); reject(new Error(`Timeout fetching ${url}`)); });
    req.on('error', reject);
    req.end();
  });
}

export async function postJson(url, data, headers = {}) {
  const body = JSON.stringify(data);
  return new Promise((resolve, reject) => {
    const parsed = new URL(url);
    const req = https.request({
      hostname: parsed.hostname,
      path: parsed.pathname + parsed.search,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(body),
        ...headers,
      },
    }, (res) => {
      const chunks = [];
      res.on('data', c => chunks.push(c));
      res.on('end', () => {
        const text = Buffer.concat(chunks).toString('utf8');
        if (res.statusCode >= 400) return reject(new Error(`HTTP ${res.statusCode}: ${text.slice(0, 200)}`));
        try { resolve(JSON.parse(text)); } catch { resolve(text); }
      });
      res.on('error', reject);
    });
    req.on('error', reject);
    req.write(body);
    req.end();
  });
}

export const sleep = (ms) => new Promise(r => setTimeout(r, ms));
