import fs from 'node:fs';
import path from 'node:path';
import express, { type NextFunction, type Request, type Response } from 'express';
import { LettersStore } from './server/lettersStore.ts';

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';
const ROOT_DIR = process.cwd();

const store = new LettersStore();
const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);

app.use(express.json({ limit: '2.5mb' }));

function setNoIndexHeaders(res: Response): void {
  res.setHeader('X-Robots-Tag', 'noindex, nofollow, noarchive');
  res.setHeader('Cache-Control', 'no-store, private');
}

function extractBearerToken(req: Request): string {
  const header = req.headers.authorization;
  if (typeof header !== 'string') return '';
  const match = header.match(/^Bearer\s+(.+)$/i);
  return match ? match[1].trim() : '';
}

function injectRobotsNoIndex(html: string): string {
  if (html.includes('name="robots"')) return html;
  return html.replace(
    '</head>',
    '  <meta name="robots" content="noindex, nofollow, noarchive" />\n</head>'
  );
}

// Disallow shared letter links & API routes from search indexing
app.get('/robots.txt', (_req: Request, res: Response) => {
  res.type('text/plain; charset=utf-8');
  res.send('User-agent: *\nDisallow: /l/\nDisallow: /api/\n');
});

app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ ok: true });
});

app.post('/api/letters', (req: Request, res: Response) => {
  setNoIndexHeaders(res);
  try {
    const created = store.createLetter(req.body);
    res.status(201).json({
      id: created.id,
      shareToken: created.shareToken,
      manageToken: created.manageToken,
      sharePath: `/l/${created.shareToken}`,
      envelope: created.envelope,
      createdAt: created.createdAt,
    });
  } catch (err) {
    res.status(400).json({
      error: err instanceof Error ? err.message : 'تعذر إنشاء رابط الرسالة',
    });
  }
});

app.get('/api/letters/:token', (req: Request, res: Response) => {
  setNoIndexHeaders(res);
  const token = String(req.params.token || '');
  const result = store.readPublicLetter(token);
  if (result.status === 'not_found') {
    res.status(404).json(result);
    return;
  }
  if (result.status === 'revoked' || result.status === 'expired') {
    res.status(410).json(result);
    return;
  }
  res.json(result);
});

app.post('/api/letters/:token/unlock', (req: Request, res: Response) => {
  setNoIndexHeaders(res);
  const token = String(req.params.token || '');
  const accessCode =
    req.body && typeof req.body.accessCode === 'string' ? req.body.accessCode : '';
  const result = store.unlockLetter(token, accessCode);
  if (!result.ok) {
    const statusMap: Record<string, number> = {
      not_found: 404,
      revoked: 410,
      expired: 410,
      scheduled: 403,
      invalid_passcode: 403,
      rate_limited: 429,
    };
    res.status(statusMap[result.code] || 400).json({
      code: result.code,
      error: result.message,
    });
    return;
  }
  res.json({
    status: 'ready',
    envelope: result.envelope,
    letter: result.letter,
  });
});

app.post('/api/letters/:token/revoke', (req: Request, res: Response) => {
  setNoIndexHeaders(res);
  const token = String(req.params.token || '');
  const manageToken = extractBearerToken(req);
  const result = store.revokeLetter(token, manageToken);
  if (!result.ok) {
    const code = result.code === 'not_found' ? 404 : result.code === 'unauthorized' ? 401 : 400;
    res.status(code).json({ error: result.message });
    return;
  }
  res.json(result);
});

app.patch('/api/letters/:token', (req: Request, res: Response) => {
  setNoIndexHeaders(res);
  const token = String(req.params.token || '');
  const manageToken = extractBearerToken(req);
  const patch =
    req.body && typeof req.body === 'object'
      ? {
          openingAt: (req.body as Record<string, unknown>).openingAt as string | null | undefined,
          expiresAt: (req.body as Record<string, unknown>).expiresAt as string | null | undefined,
        }
      : {};
  const result = store.updateLetterLifecycle(token, manageToken, patch);
  if (!result.ok) {
    const code = result.code === 'not_found' ? 404 : result.code === 'unauthorized' ? 401 : 400;
    res.status(code).json({ error: result.message });
    return;
  }
  res.json(result);
});

app.post('/api/letters/:token/manage-status', (req: Request, res: Response) => {
  setNoIndexHeaders(res);
  const token = String(req.params.token || '');
  const manageToken = extractBearerToken(req);
  const result = store.getManageStatus(token, manageToken);
  if (!result.ok) {
    const code = result.code === 'not_found' ? 404 : 401;
    res.status(code).json({ error: result.message });
    return;
  }
  res.json(result);
});

async function startServer() {
  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'custom',
    });
    app.use(vite.middlewares);

    app.use('*', async (req: Request, res: Response, next: NextFunction) => {
      if (req.originalUrl.startsWith('/api/')) {
        next();
        return;
      }
      try {
        const url = req.originalUrl;
        const templatePath = path.resolve(ROOT_DIR, 'index.html');
        let html = fs.readFileSync(templatePath, 'utf-8');
        html = await vite.transformIndexHtml(url, html);
        if (url.startsWith('/l/')) {
          setNoIndexHeaders(res);
          html = injectRobotsNoIndex(html);
        }
        res.status(200).set({ 'Content-Type': 'text/html; charset=utf-8' }).end(html);
      } catch (err) {
        vite.ssrFixStacktrace(err as Error);
        next(err);
      }
    });
  } else {
    const distDir = path.resolve(ROOT_DIR, 'dist');
    app.use(express.static(distDir, { index: false }));
    app.get('*', (req: Request, res: Response) => {
      const indexPath = path.resolve(distDir, 'index.html');
      let html = fs.readFileSync(indexPath, 'utf-8');
      if (req.originalUrl.startsWith('/l/')) {
        setNoIndexHeaders(res);
        html = injectRobotsNoIndex(html);
      }
      res.status(200).set({ 'Content-Type': 'text/html; charset=utf-8' }).send(html);
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Risala server running on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
