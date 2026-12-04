'use strict';
const path = require('path');
const express = require('express');
const helmet = require('helmet');
const compression = require('compression');
const config = require('./config');
const { getSettings, ready } = require('./db');
const storage = require('./storage');
const auth = require('./auth');
const util = require('./util');
const repo = require('./repo');
const icons = require('./icons');
const fs = require('fs');
const crypto = require('crypto');

// Versioned asset URLs (/assets/js/chat.js?v=ab12cd34): the version changes whenever the file
// changes, so browsers never mix a new page with an old cached script or stylesheet.
const assetVersions = new Map();
function asset(rel) {
  let v = assetVersions.get(rel);
  if (!v || !config.isProd) {
    try {
      v = crypto.createHash('md5').update(fs.readFileSync(path.join(config.root, 'public', rel))).digest('hex').slice(0, 10);
    } catch {
      v = 'x';
    }
    assetVersions.set(rel, v);
  }
  return `/assets/${rel}?v=${v}`;
}

function createApp() {
  const app = express();
  app.set('view engine', 'ejs');
  app.set('views', path.join(config.root, 'views'));
  app.set('trust proxy', config.trustProxy ? 1 : false);
  app.disable('x-powered-by');
  if (config.isProd) app.set('view cache', true);

  const blobHosts = ['https://*.public.blob.vercel-storage.com'];
  const gaHosts = config.gaMeasurementId ? ['https://www.googletagmanager.com', 'https://www.google-analytics.com', 'https://*.google-analytics.com'] : [];
  app.use(
    helmet({
      contentSecurityPolicy: {
        useDefaults: false,
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'", ...gaHosts],
          styleSrc: ["'self'", "'unsafe-inline'"],
          imgSrc: ["'self'", 'data:', 'blob:', ...blobHosts, ...gaHosts],
          mediaSrc: ["'self'", 'blob:', ...blobHosts],
          fontSrc: ["'self'"],
          connectSrc: ["'self'", 'https://vercel.com', 'https://*.blob.vercel-storage.com', ...gaHosts],
          frameSrc: ['https://www.google.com', 'https://maps.google.com'],
          workerSrc: ["'self'"],
          manifestSrc: ["'self'"],
          objectSrc: ["'none'"],
          baseUri: ["'self'"],
          formAction: ["'self'"],
          frameAncestors: ["'self'"],
          ...(config.isProd ? { upgradeInsecureRequests: [] } : {}),
        },
      },
      crossOriginEmbedderPolicy: false,
      crossOriginResourcePolicy: { policy: 'same-site' },
      hsts: config.isProd,
    })
  );
  app.use(compression());

  // ---- static files ----
  const year = 365 * 24 * 3600 * 1000;
  app.use('/assets', (req, res, next) => {
    // versioned URLs never change content -> cache for a year; unversioned ones revalidate
    res.set('Cache-Control', req.query.v ? 'public, max-age=31536000, immutable' : 'public, max-age=0, must-revalidate');
    next();
  });
  app.use('/assets', express.static(path.join(config.root, 'public'), { cacheControl: false }));
  app.use('/media', express.static(config.mediaDir, { maxAge: year, immutable: true, index: false, dotfiles: 'deny' }));
  app.use('/vendor', express.static(path.join(config.root, 'public/vendor'), { maxAge: '30d' }));
  app.use('/fonts', express.static(path.join(config.root, 'public/fonts'), { maxAge: year, immutable: true }));
  // service worker must be served from the root scope
  app.get('/sw.js', (req, res) => {
    res.set('Cache-Control', 'no-cache');
    res.set('Service-Worker-Allowed', '/');
    res.sendFile(path.join(config.root, 'public/js/sw.js'));
  });

  // Health check: shows (yes/no only) whether the database and storage are connected.
  app.get('/healthz', async (req, res) => {
    const { settingsStatus } = require('./diagnostics');
    let database = 'ok';
    try {
      await ready;
      await require('./db').db.one('SELECT COUNT(*) FROM settings');
    } catch (e) {
      database = `error: ${String(e.message).slice(0, 200)}`;
    }
    res.set('Cache-Control', 'no-store').json({
      ok: database === 'ok',
      database,
      databaseType: process.env.TURSO_DATABASE_URL || process.env.LIBSQL_URL ? 'turso' : config.isVercel ? 'temporary (NOT saved — connect Turso)' : 'local file',
      storage: config.useBlob ? 'vercel-blob' : config.isVercel ? 'temporary (NOT saved — connect Blob)' : 'local disk',
      settings: Object.fromEntries(settingsStatus().map(([k, ok]) => [k, ok])),
      node: process.version,
    });
  });

  // wait for the database schema on cold start; show a setup page if it cannot be reached
  app.use((req, res, next) =>
    ready.then(
      () => next(),
      (e) => {
        console.error('[db] not ready:', e);
        res.status(503).set('Cache-Control', 'no-store').type('html').send(require('./diagnostics').setupPage('Database not reachable', e));
      }
    )
  );
  app.use(express.urlencoded({ extended: false, limit: '200kb' }));
  app.use(express.json({ limit: '200kb' }));
  app.use(auth.loadSession);

  // ---- template locals ----
  app.use(async (req, res, next) => {
    let settings;
    try {
      settings = await getSettings();
    } catch (e) {
      return next(e);
    }
    res.locals.s = settings;
    res.locals.config = config;
    res.locals.u = util;
    res.locals.icon = icons.icon;
    res.locals.asset = asset;
    res.locals.admin = req.admin || null;
    res.locals.csrf = req.csrfToken || '';
    res.locals.path = req.path;
    res.locals.baseUrl = config.baseUrl;
    res.locals.canonical = config.baseUrl + req.path;
    res.locals.waLink = (text) => util.waLink(settings.whatsapp || settings.phone, text || settings.whatsapp_message);
    res.locals.telLink = util.telHref(settings.phone);
    res.locals.mapsLink = util.mapsLink(settings);
    res.locals.media = storage.url;
    res.locals.title = '';
    res.locals.description = '';
    res.locals.ogImage = '';
    next();
  });

  // ---- visitor statistics (no personal data stored: just daily counters) ----
  const BOT = /bot|crawl|spider|slurp|facebookexternalhit|whatsapp|preview|lighthouse|headless/i;
  app.use(async (req, res, next) => {
    if (req.method !== 'GET' || req.admin || req.path.startsWith('/admin') || BOT.test(req.headers['user-agent'] || '')) return next();
    const accept = req.headers.accept || '';
    if (!accept.includes('text/html')) return next();
    const cookies = req.headers.cookie || '';
    const isApp = req.query.source === 'app' || cookies.includes('rkd_app=1');
    if (req.query.source === 'app') res.cookie('rkd_app', '1', { maxAge: year, sameSite: 'lax', path: '/' });
    if (!cookies.includes('rkd_visit=1')) {
      res.cookie('rkd_visit', '1', { maxAge: 30 * 60 * 1000, sameSite: 'lax', path: '/', httpOnly: true });
      await repo.recordVisit(isApp ? 'app' : 'web').catch(() => {}); // best effort
    }
    next();
  });

  app.use('/api/cron', require('./routes/cron'));
  app.use('/admin', require('./routes/admin'));
  app.use('/', require('./routes/public'));

  // ---- errors ----
  app.use((req, res) => {
    res.status(404);
    if (req.path.startsWith('/admin')) return res.render('admin/error', { title: 'Not found', message: 'This page does not exist.' });
    res.render('public/404', { title: 'Page not found' });
  });
  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    if (err.code === 'LIMIT_FILE_SIZE' || err.status === 413) {
      return res.status(413).json({ error: 'File is too large.' });
    }
    if (err.type === 'entity.too.large') return res.status(413).send('Request too large');
    console.error(err);
    res.status(500);
    if ((req.headers.accept || '').includes('application/json')) return res.json({ error: 'Something went wrong. Please try again.' });
    try {
      res.render(req.path.startsWith('/admin') ? 'admin/error' : 'public/404', {
        title: 'Something went wrong',
        message: 'Something went wrong. Please try again.',
        serverError: true,
      });
    } catch {
      res.send('Something went wrong.');
    }
  });

  return app;
}

module.exports = { createApp };
