import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import net from 'net';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;
const isProd = process.env.NODE_ENV === 'production';

interface FxCacheEntry {
  fetchedAt: number;
  data: {
    base: string;
    rates: Record<string, number>;
    lastUpdatedAt: string;
    source: string;
    available: boolean;
  };
}

let fxCache: FxCacheEntry | null = null;
const FX_TTL_MS = 30 * 60 * 1000;

function isPrivateOrBlockedHost(hostname: string): boolean {
  const h = hostname.toLowerCase();
  if (
    h === 'localhost' ||
    h === '127.0.0.1' ||
    h === '::1' ||
    h === '0.0.0.0' ||
    h.endsWith('.local') ||
    h.endsWith('.internal')
  ) {
    return true;
  }
  if (net.isIP(h)) {
    // Block IPv4 private/link-local/loopback ranges
    const parts = h.split('.').map(Number);
    if (parts.length === 4) {
      if (
        parts[0] === 10 ||
        parts[0] === 127 ||
        parts[0] === 0 ||
        (parts[0] === 169 && parts[1] === 254) ||
        (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31) ||
        (parts[0] === 192 && parts[1] === 168)
      ) {
        return true;
      }
    }
    if (h.startsWith('fc') || h.startsWith('fd') || h.startsWith('fe80')) {
      return true;
    }
  }
  return false;
}

function parseRobotsAllowsPath(robotsTxt: string, targetPath: string): { allowed: boolean; matchedRule: string | null } {
  const lines = robotsTxt.split(/\r?\n/);
  let inGlobalAgent = false;
  const disallows: string[] = [];
  const allows: string[] = [];

  for (const rawLine of lines) {
    const line = rawLine.split('#')[0].trim();
    if (!line) continue;
    const colonIdx = line.indexOf(':');
    if (colonIdx === -1) continue;
    const directive = line.slice(0, colonIdx).trim().toLowerCase();
    const value = line.slice(colonIdx + 1).trim();

    if (directive === 'user-agent') {
      inGlobalAgent = value === '*';
    } else if (inGlobalAgent && directive === 'disallow' && value) {
      disallows.push(value);
    } else if (inGlobalAgent && directive === 'allow' && value) {
      allows.push(value);
    }
  }

  // Longest matching path rule wins
  let bestAllow = '';
  for (const rule of allows) {
    if (targetPath.startsWith(rule) && rule.length > bestAllow.length) {
      bestAllow = rule;
    }
  }
  let bestDisallow = '';
  for (const rule of disallows) {
    if (rule === '/' || targetPath.startsWith(rule)) {
      if (rule.length > bestDisallow.length) {
        bestDisallow = rule;
      }
    }
  }

  if (bestDisallow && bestDisallow.length > bestAllow.length) {
    return { allowed: false, matchedRule: `Disallow: ${bestDisallow}` };
  }
  return { allowed: true, matchedRule: bestAllow ? `Allow: ${bestAllow}` : null };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '256kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'flyfinder' });
  });

  app.get('/api/fx-rates', async (_req, res) => {
    const now = Date.now();
    if (fxCache && now - fxCache.fetchedAt < FX_TTL_MS) {
      res.json(fxCache.data);
      return;
    }

    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 5000);
      const response = await fetch('https://open.er-api.com/v6/latest/USD', {
        signal: controller.signal,
      });
      clearTimeout(timer);

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      const json = (await response.json()) as {
        result?: string;
        rates?: Record<string, number>;
        time_last_update_utc?: string;
      };

      if (!json.rates || typeof json.rates.INR !== 'number') {
        throw new Error('Unexpected FX payload');
      }

      const payload = {
        base: 'USD',
        rates: {
          USD: 1,
          INR: json.rates.INR,
          EUR: json.rates.EUR,
          GBP: json.rates.GBP,
          AED: json.rates.AED,
          SGD: json.rates.SGD,
        },
        lastUpdatedAt: new Date().toISOString(),
        source: 'ExchangeRate-API (Open Access)',
        available: true,
      };
      fxCache = { fetchedAt: now, data: payload };
      res.json(payload);
    } catch {
      // Fallback to Frankfurter (ECB) for major currencies
      try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 5000);
        const response = await fetch('https://api.frankfurter.app/latest?from=USD&to=INR,EUR,GBP,SGD', {
          signal: controller.signal,
        });
        clearTimeout(timer);
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }
        const json = (await response.json()) as { rates?: Record<string, number>; date?: string };
        if (!json.rates) throw new Error('No rates');

        const payload = {
          base: 'USD',
          rates: {
            USD: 1,
            INR: json.rates.INR,
            EUR: json.rates.EUR,
            GBP: json.rates.GBP,
            SGD: json.rates.SGD,
          },
          lastUpdatedAt: new Date().toISOString(),
          source: 'Frankfurter (European Central Bank)',
          available: true,
        };
        fxCache = { fetchedAt: now, data: payload };
        res.json(payload);
      } catch {
        res.json({
          base: 'USD',
          rates: {},
          lastUpdatedAt: null,
          source: 'Unavailable',
          available: false,
          error: 'Free exchange rate feed is currently unreachable. Prices remain in their original currencies.',
        });
      }
    }
  });

  /**
   * Permitted Source Compliance Inspector:
   * Inspects robots.txt and public HTTP headers for a user-supplied URL.
   * Never bypasses CAPTCHA, login, or anti-bot protections.
   */
  app.post('/api/check-source', async (req, res) => {
    const rawUrl = typeof req.body?.url === 'string' ? req.body.url.trim() : '';
    if (!rawUrl) {
      res.status(400).json({ error: 'Please provide a valid http(s) URL to check.' });
      return;
    }

    let parsed: URL;
    try {
      parsed = new URL(rawUrl);
    } catch {
      res.status(400).json({ error: 'Invalid URL format.' });
      return;
    }

    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      res.status(400).json({ error: 'Only HTTP/HTTPS URLs are supported.' });
      return;
    }

    if (isPrivateOrBlockedHost(parsed.hostname)) {
      res.status(400).json({ error: 'Private or local network URLs cannot be checked.' });
      return;
    }

    const robotsUrl = `${parsed.origin}/robots.txt`;
    let robotsStatus: number | null = null;
    let robotsAllowed = true;
    let matchedRule: string | null = null;
    let robotsPreview = '';

    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 5000);
      const rRes = await fetch(robotsUrl, {
        headers: { 'User-Agent': 'FlyFinder-ComplianceCheck/1.0' },
        signal: controller.signal,
      });
      clearTimeout(timer);
      robotsStatus = rRes.status;
      if (rRes.ok) {
        const text = await rRes.text();
        robotsPreview = text.slice(0, 600);
        const evaluation = parseRobotsAllowsPath(text, parsed.pathname || '/');
        robotsAllowed = evaluation.allowed;
        matchedRule = evaluation.matchedRule;
      }
    } catch {
      robotsStatus = null;
    }

    // Known OTA commercial sites disallow automated scraping in ToS regardless of robots.txt
    const tosRestrictedDomains = [
      'google.com',
      'skyscanner.com',
      'skyscanner.net',
      'kayak.com',
      'makemytrip.com',
      'ixigo.com',
      'expedia.com',
      'booking.com',
    ];
    const isTosRestricted = tosRestrictedDomains.some(
      (d) => parsed.hostname === d || parsed.hostname.endsWith(`.${d}`)
    );

    if (isTosRestricted || !robotsAllowed) {
      res.json({
        url: parsed.toString(),
        robotsUrl,
        robotsStatus,
        permitted: false,
        matchedRule,
        reason: isTosRestricted
          ? 'Commercial flight search engines restrict automated extraction in their Terms of Service and employ anti-bot protection. Use External Deep Search or Manual Entry instead.'
          : `Automated access to ${parsed.pathname} is disallowed by robots.txt (${matchedRule || 'Disallow rule'}).`,
        robotsPreview,
        checkedAt: new Date().toISOString(),
      });
      return;
    }

    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 5000);
      const headRes = await fetch(parsed.toString(), {
        method: 'GET',
        headers: { 'User-Agent': 'FlyFinder-ComplianceCheck/1.0' },
        signal: controller.signal,
      });
      clearTimeout(timer);

      const contentType = headRes.headers.get('content-type') || '';
      const hasAntiBotHeader =
        Boolean(headRes.headers.get('cf-mitigated')) ||
        headRes.status === 403 ||
        headRes.status === 429;

      res.json({
        url: parsed.toString(),
        robotsUrl,
        robotsStatus,
        httpStatus: headRes.status,
        contentType,
        permitted: headRes.ok && !hasAntiBotHeader,
        matchedRule,
        reason: hasAntiBotHeader
          ? 'Endpoint returned access restriction / anti-bot challenge. FlyFinder will not bypass protections.'
          : headRes.ok
            ? 'Public endpoint accessible without bypassing restrictions.'
            : `Endpoint returned HTTP ${headRes.status}.`,
        robotsPreview,
        checkedAt: new Date().toISOString(),
      });
    } catch (err) {
      res.json({
        url: parsed.toString(),
        robotsUrl,
        robotsStatus,
        permitted: false,
        reason: err instanceof Error ? `Network check failed: ${err.message}` : 'Network check failed.',
        checkedAt: new Date().toISOString(),
      });
    }
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`FlyFinder server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
