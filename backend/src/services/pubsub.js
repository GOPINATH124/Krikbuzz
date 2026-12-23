import crypto from 'node:crypto';
import { createClient } from 'redis';
import { env } from '../config/env.js';

const CHANNEL = 'krikbuzz:ws-events';

/**
 * Optional Redis pub/sub bridge for fanning out WebSocket events across
 * multiple backend instances. Works as a no-op when REDIS_URL is unset.
 */
export class RedisPubSubBridge {
  constructor() {
    this.instanceId = crypto.randomUUID();
    this.pub = null;
    this.sub = null;
    this.onRemoteEvent = null;
  }

  async init(onRemoteEvent, url = env.redisUrl) {
    this.onRemoteEvent = onRemoteEvent;
    if (!url) return false;

    try {
      this.pub = createClient({ url });
      this.sub = this.pub.duplicate();

      this.pub.on('error', (err) => console.error('[redis:pub]', err.message));
      this.sub.on('error', (err) => console.error('[redis:sub]', err.message));

      await Promise.all([this.pub.connect(), this.sub.connect()]);
      await this.sub.subscribe(CHANNEL, (raw) => {
        try {
          const msg = JSON.parse(raw);
          if (msg.instanceId === this.instanceId) return;
          if (this.onRemoteEvent) {
            this.onRemoteEvent(msg.matchId, msg.payload);
          }
        } catch (err) {
          console.error('[redis] invalid pubsub message:', err.message);
        }
      });

      console.log('[redis] Pub/Sub connected');
      return true;
    } catch (err) {
      console.warn('[redis] Pub/Sub unavailable, continuing without Redis:', err.message);
      await this.close();
      return false;
    }
  }

  async publish(matchId, payload) {
    if (!this.pub?.isOpen) return;
    try {
      await this.pub.publish(
        CHANNEL,
        JSON.stringify({
          instanceId: this.instanceId,
          matchId,
          payload,
        })
      );
    } catch (err) {
      console.error('[redis] publish error:', err.message);
    }
  }

  async close() {
    if (this.sub?.isOpen) await this.sub.quit().catch(() => {});
    if (this.pub?.isOpen) await this.pub.quit().catch(() => {});
    this.sub = null;
    this.pub = null;
  }
}

export const redisPubSub = new RedisPubSubBridge();
