import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import request from 'supertest';
import { WebSocket } from 'ws';

process.env.NODE_ENV = 'test';

import { createApp } from '../src/app.js';
import { chatRateLimiter } from '../src/routes/matches.js';
import { matchStore, resetMemoryMatches } from '../src/services/matchStore.js';
import { resetMemoryUsers } from '../src/services/userStore.js';
import { chatStore, resetMemoryChat } from '../src/services/chatStore.js';
import { wsHub } from '../src/ws/hub.js';

const app = createApp();

async function signupUser(email, name) {
  const res = await request(app).post('/api/auth/signup').send({
    email,
    password: 'password123',
    name,
  });
  return res.body.token;
}

describe('Match Chat, Rate Limit & Moderation', () => {
  beforeEach(async () => {
    chatRateLimiter.reset();
    resetMemoryMatches();
    resetMemoryUsers();
    resetMemoryChat();
    await matchStore.ensureDemoMatch();
  });

  afterEach(() => {
    wsHub.close();
  });

  it('clean text returns 201, sanitizes text, stores, and broadcasts {"type":"chat"} over WS', async () => {
    const server = http.createServer(app);
    wsHub.attach(server, { heartbeatMs: 60000 });
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));

    const ws = new WebSocket(`ws://127.0.0.1:${server.address().port}/ws?matchId=demo&since=0`);
    const messages = [];
    await new Promise((resolve) => {
      ws.on('message', (raw) => messages.push(JSON.parse(raw.toString())));
      ws.on('open', resolve);
    });

    const token = await signupUser('chat1@example.com', 'Chat Fan');
    const res = await request(app)
      .post('/api/matches/demo/chat')
      .set('Authorization', `Bearer ${token}`)
      .send({ text: '  <b>What</b> a sixer!  ' });

    assert.equal(res.status, 201);
    assert.equal(res.body.message.text, 'What a sixer!');

    await new Promise((r) => setTimeout(r, 30));
    const chatEvent = messages.find((m) => m.type === 'chat');
    assert.ok(chatEvent);
    assert.equal(chatEvent.text, 'What a sixer!');
    assert.equal(chatEvent.userName, 'Chat Fan');

    ws.close();
    wsHub.close();
    await new Promise((resolve) => server.close(resolve));
  });

  it('abusive text returns 422 and is NOT stored', async () => {
    const token = await signupUser('chat2@example.com', 'Abusive Fan');

    const res = await request(app)
      .post('/api/matches/demo/chat')
      .set('Authorization', `Bearer ${token}`)
      .send({ text: 'You are an idiot!' });

    assert.equal(res.status, 422);
    assert.equal(res.body.error.code, 'MODERATION_REJECTED');

    const stored = await chatStore.getRecentMessages('demo');
    assert.equal(stored.length, 0);
  });

  it('6th message in 10 seconds returns 429 with Retry-After header', async () => {
    const token = await signupUser('chat3@example.com', 'Fast Typer');

    for (let i = 1; i <= 5; i += 1) {
      const ok = await request(app)
        .post('/api/matches/demo/chat')
        .set('Authorization', `Bearer ${token}`)
        .send({ text: `Message ${i}` });
      assert.equal(ok.status, 201);
    }

    const sixth = await request(app)
      .post('/api/matches/demo/chat')
      .set('Authorization', `Bearer ${token}`)
      .send({ text: 'Message 6' });

    assert.equal(sixth.status, 429);
    assert.equal(sixth.body.error.code, 'RATE_LIMITED');
    assert.ok(Number(sixth.headers['retry-after']) >= 1);
  });
});
