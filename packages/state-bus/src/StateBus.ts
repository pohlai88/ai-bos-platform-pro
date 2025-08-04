import { EventEmitter } from 'events';
import { createClient } from 'redis';
import {
  StateBusConfig,
  StateEvent,
  SharedState,
  StateSubscription,
  StateBusConfigSchema,
} from './types';
import { Store } from './Store';
import { AuditLogger } from '@aibos/audit-logger';

export class StateBus {
  private static instance: StateBus;
  private stores: Map<string, Store> = new Map();
  private eventBus: EventEmitter;
  private redis: ReturnType<typeof createClient>;
  private config: StateBusConfig;
  private auditLogger: AuditLogger;
  private subscriptions: Map<string, StateSubscription> = new Map();

  private constructor(config: StateBusConfig) {
    this.config = StateBusConfigSchema.parse(config);
    this.eventBus = new EventEmitter();
    this.redis = createClient({ url: this.config.redisUrl });
    this.auditLogger = new AuditLogger('state-bus', 'system');

    this.redis.connect().catch(console.error);
    this.setupEventHandlers();
  }

  static getInstance(config?: StateBusConfig): StateBus {
    if (!StateBus.instance) {
      if (!config) {
        throw new Error('StateBus configuration required for initialization');
      }
      StateBus.instance = new StateBus(config);
    }
    return StateBus.instance;
  }

  async createStore(appId: string, initialState: unknown): Promise<Store> {
    if (this.stores.has(appId)) {
      throw new Error(`Store already exists for app: ${appId}`);
    }

    const store = new Store(appId, initialState);
    this.stores.set(appId, store);

    await this.auditLogger.log('store_created', {
      appId,
      timestamp: new Date(),
    });

    return store;
  }

  getStore(appId: string): Store | undefined {
    return this.stores.get(appId);
  }

  async shareState(
    appId: string,
    key: string,
    data: unknown,
    options: {
      permissions?: string[];
      expiresAt?: Date;
      isPublic?: boolean;
    } = {}
  ): Promise<void> {
    const store = this.stores.get(appId);
    if (!store) {
      throw new Error(`Store not found for app: ${appId}`);
    }

    const sharedState: SharedState = {
      key,
      data: {
        value: data,
        metadata: {
          version: store.getVersion(),
          timestamp: new Date(),
          appId,
        },
      },
      permissions: options.permissions || [],
      expiresAt: options.expiresAt,
      isPublic: options.isPublic || false,
    };

    // Store in Redis for cross-instance sharing
    const redisKey = `shared_state:${appId}:${key}`;
    await this.redis.set(redisKey, JSON.stringify(sharedState));

    if (options.expiresAt) {
      const ttl = Math.floor((options.expiresAt.getTime() - Date.now()) / 1000);
      if (ttl > 0) {
        await this.redis.expire(redisKey, ttl);
      }
    }

    const event: StateEvent = {
      type: 'state_shared',
      appId,
      key,
      data: sharedState.data,
      timestamp: new Date(),
    };

    this.eventBus.emit('state_shared', event);

    await this.auditLogger.log('state_shared', {
      appId,
      key,
      permissions: options.permissions,
      isPublic: options.isPublic,
      timestamp: new Date(),
    });

    // State shared for app: ${appId}, key: ${key}
  }

  async getSharedState(appId: string, key: string): Promise<SharedState | null> {
    const redisKey = `shared_state:${appId}:${key}`;
    const data = await this.redis.get(redisKey);

    if (!data) {
      return null;
    }

    const sharedState = JSON.parse(data) as SharedState;

    // Check if expired
    if (sharedState.expiresAt && new Date() > sharedState.expiresAt) {
      await this.redis.del(redisKey);
      return null;
    }

    await this.auditLogger.log('state_accessed', {
      appId,
      key,
      timestamp: new Date(),
    });

    return sharedState;
  }

  async subscribeToState(
    appId: string,
    key: string,
    callback: (event: StateEvent) => void,
    filter?: (event: StateEvent) => boolean
  ): Promise<string> {
    const subscriptionId = `${appId}:${key}:${Date.now()}`;

    const subscription: StateSubscription = {
      appId,
      key,
      callback,
      ...(filter && { filter }),
    };

    this.subscriptions.set(subscriptionId, subscription);

    const wrappedCallback = (event: StateEvent) => {
      if (filter && !filter(event)) {
        return;
      }
      callback(event);
    };

    this.eventBus.on('state_changed', wrappedCallback);
    this.eventBus.on('state_shared', wrappedCallback);

    await this.auditLogger.log('state_subscription', {
      subscriptionId,
      appId,
      key,
      timestamp: new Date(),
    });

    // Subscription created: ${subscriptionId}
    return subscriptionId;
  }

  async unsubscribeFromState(subscriptionId: string): Promise<void> {
    const subscription = this.subscriptions.get(subscriptionId);
    if (!subscription) {
      throw new Error(`Subscription not found: ${subscriptionId}`);
    }

    this.eventBus.off('state_changed', subscription.callback);
    this.eventBus.off('state_shared', subscription.callback);
    this.subscriptions.delete(subscriptionId);

    await this.auditLogger.log('state_unsubscription', {
      subscriptionId,
      appId: subscription.appId,
      key: subscription.key,
      timestamp: new Date(),
    });

    // Subscription removed: ${subscriptionId}
  }

  async persistState(appId: string): Promise<void> {
    const store = this.stores.get(appId);
    if (!store) {
      throw new Error(`Store not found for app: ${appId}`);
    }

    await store.persist();

    await this.auditLogger.log('state_persisted', {
      appId,
      timestamp: new Date(),
    });
  }

  async restoreState(appId: string): Promise<void> {
    const store = this.stores.get(appId);
    if (!store) {
      throw new Error(`Store not found for app: ${appId}`);
    }

    await store.restore();

    await this.auditLogger.log('state_restored', {
      appId,
      timestamp: new Date(),
    });
  }

  async destroyStore(appId: string): Promise<void> {
    const store = this.stores.get(appId);
    if (!store) {
      throw new Error(`Store not found for app: ${appId}`);
    }

    await store.destroy();
    this.stores.delete(appId);

    await this.auditLogger.log('store_destroyed', {
      appId,
      timestamp: new Date(),
    });

    // Store destroyed
  }

  getStores(): Map<string, Store> {
    return new Map(this.stores);
  }

  getSubscriptions(): Map<string, StateSubscription> {
    return new Map(this.subscriptions);
  }

  async cleanup(): Promise<void> {
    // Clean up expired shared states
    const keys = await this.redis.keys('shared_state:*');
    for (const key of keys) {
      const data = await this.redis.get(key);
      if (data) {
        const sharedState = JSON.parse(data) as SharedState;
        if (sharedState.expiresAt && new Date() > sharedState.expiresAt) {
          await this.redis.del(key);
        }
      }
    }

    await this.auditLogger.log('cleanup_completed', {
      timestamp: new Date(),
    });

    // Cleanup completed
  }

  private setupEventHandlers(): void {
    this.eventBus.on('error', (error) => {
      console.error('EventBus error:', error);
    });
  }

  async destroy(): Promise<void> {
    // Destroy all stores
    for (const [_appId, store] of this.stores) {
      await store.destroy();
    }
    this.stores.clear();

    // Clear all subscriptions
    this.subscriptions.clear();
    this.eventBus.removeAllListeners();

    // Disconnect Redis
    await this.redis.disconnect();

    await this.auditLogger.log('state_bus_destroyed', {
      timestamp: new Date(),
    });

    // StateBus destroyed
  }
}
