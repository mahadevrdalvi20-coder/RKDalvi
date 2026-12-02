'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const Module = require('module');

const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'rkd-chat-'));
process.env.DATA_DIR = dataDir;
process.env.NODE_ENV = 'test';
delete process.env.ANTHROPIC_API_KEY;

// Stand-in for the Anthropic SDK: records requests, returns scripted replies.
const calls = [];
let nextResponse = null;
class FakeAnthropic {
  constructor(opts) {
    this.opts = opts;
    this.beta = {
      messages: {
        create: async (params) => {
          calls.push(params);
          if (nextResponse instanceof Error) throw nextResponse;
          return nextResponse;
        },
      },
    };
  }
}
const origLoad = Module._load;
Module._load = function (req, ...rest) {
  if (req === '@anthropic-ai/sdk') return { default: FakeAnthropic };
  return origLoad.call(this, req, ...rest);
};

const { createApp } = require('../src/app');
const { db, ready, getSettings, close } = require('../src/db');
const chat = require('../src/chat');

let server, base;
before(async () => {
  await ready;
  server = createApp().listen(0);
  await new Promise((r) => server.once('listening', r));
  base = `http://127.0.0.1:${server.address().port}`;
});
after(async () => {
  server.close();
  await close();
  fs.rmSync(dataDir, { recursive: true, force: true });
});

const post = (p, body) => fetch(base + p, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(body) }).then(async (r) => ({ status: r.status, json: await r.json() }));
const ask = (text) => post('/api/chat', { messages: [{ role: 'user', content: text }] });

test('built-in answers cover the common questions', async () => {
  const g = await ask('Hello');
  assert.match(g.json.reply, /Namaste/);
  assert.ok(g.json.quick.includes('Request a call back'));

  const svc = await ask('What services do you offer?');
  assert.match(svc.json.reply, /Hotel Room Furniture/);

  const kitchen = await ask('Do you make modular kitchens?');
  assert.match(kitchen.json.reply, /Modular Kitchens/);
  assert.ok(kitchen.json.actions.some((a) => a.href === '/contact?service=modular-kitchens'));

  const price = await ask('How much does a hotel room cost?');
  assert.match(price.json.reply, /quotation/);
  assert.ok(price.json.actions.some((a) => a.href === '/contact'));

  const contact = await ask('What are your timings and address?');
  assert.match(contact.json.reply, /📞/);

  const cb = await ask('Please call me back');
  assert.equal(cb.json.form, 'callback');

  assert.equal(svc.json.ai, false);
  assert.equal(calls.length, 0, 'no Claude call without an API key');
});

test('not mistaken for a greeting', () => {
  const r = chat.ruleReply('Can I hire you for a resort?', { s: { name: 'X', highlightsList: [], phone: '1', whatsapp: '919', address: 'a', hours: 'h' }, services: [], projects: [], categories: [] });
  assert.doesNotMatch(r.reply, /Namaste/);
});

test('call back request becomes an enquiry; bad numbers rejected', async () => {
  const bad = await post('/api/chat/callback', { name: 'Ravi', mobile: '123' });
  assert.equal(bad.status, 422);
  const ok = await post('/api/chat/callback', { name: 'Ravi Naik', mobile: '98200 11111', city: 'Panaji', transcript: [{ role: 'user', content: 'Need lobby furniture' }] });
  assert.equal(ok.status, 200);
  assert.match(ok.json.reply, /9820011111/);
  const e = await db.get('SELECT * FROM enquiries ORDER BY id DESC LIMIT 1');
  assert.equal(e.name, 'Ravi Naik');
  assert.equal(e.mobile, '9820011111');
  assert.match(e.message, /Need lobby furniture/);
});

test('with an API key, free-form questions go to Claude (correct request shape)', async () => {
  process.env.ANTHROPIC_API_KEY = 'sk-test';
  nextResponse = { stop_reason: 'end_turn', content: [{ type: 'text', text: 'Yes, we can do teak finishes. See /services/wall-panelling or get a quote at /contact.' }] };
  const r = await ask('Can you match an existing teak finish in our hotel corridors?');
  assert.equal(r.json.ai, true);
  assert.match(r.json.reply, /teak/);
  assert.ok(r.json.actions.some((a) => a.href === '/services/wall-panelling' && a.label === 'Wall Panelling'));
  const p = calls.at(-1);
  assert.equal(p.model, 'claude-opus-5-5');
  assert.equal(p.fallbacks, 'default');
  assert.deepEqual(p.betas, ['server-side-fallback-2026-07-01']);
  assert.equal(p.output_config.effort, 'low');
  assert.equal(p.thinking, undefined);
  assert.equal(p.messages.at(-1).role, 'user');
  assert.match(p.system, /Never invent prices/);
});

test('Claude refusal or error falls back to built-in answers', async () => {
  nextResponse = { stop_reason: 'refusal', content: [] };
  const r1 = await ask('Tell me about your work for offices and timelines');
  assert.equal(r1.json.ai, false);
  assert.ok(r1.json.reply.length > 10);
  nextResponse = Object.assign(new Error('overloaded'), { status: 529 });
  const r2 = await ask('Something unusual about veneer types?');
  assert.equal(r2.json.ai, false);
  delete process.env.ANTHROPIC_API_KEY;
});

test('chat can be switched off in settings', async () => {
  await db.run("UPDATE settings SET value = '0' WHERE key = 'chat_enabled'");
  const r = await ask('hello');
  assert.equal(r.status, 404);
  const page = await fetch(base + '/').then((x) => x.text());
  assert.doesNotMatch(page, /rkd-chat/);
  await db.run("UPDATE settings SET value = '1' WHERE key = 'chat_enabled'");
  assert.match(await fetch(base + '/').then((x) => x.text()), /rkd-chat/);
  void getSettings;
});
