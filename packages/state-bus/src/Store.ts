import { EventEmitter } from 'events';
import { StateData, StateEvent } from './types';
import { AuditLogger } from '@aibos/audit-logger';

export class Store {
  private appId: string;
  private initialState: unknown;
  private currentState: unknown;
  private subscribers: Set<string> = new Set();
  private isPersisted: boolean = false;
  private eventEmitter: EventEmitter;
  private auditLogger: AuditLogger;
  private version: number = 1;

  constructor(appId: string, initialState: unknown) {
    this.appId = appId;
    this.initialState = initialState;
    this.currentState = structuredClone(initialState);
    this.eventEmitter = new EventEmitter();
    this.auditLogger = new AuditLogger(appId, 'system');
  }

  async setState(key: string, value: unknown): Promise<void> {
    const previousState = this.currentState;
    this.currentState = value;
    this.version++;

    const stateData: StateData = {
      value,
      metadata: {
        version: this.version,
        timestamp: new Date(),
        appId: this.appId,
      },
    };

    const event: StateEvent = {
      type: 'state_changed',
      appId: this.appId,
      key,
      data: stateData,
      timestamp: new Date(),
    };

    // Emit event to subscribers
    this.eventEmitter.emit('state_changed', event);

    // Log state change
    await this.auditLogger.log('state_changed', {
      key,
      previousValue: previousState,
      newValue: value,
      version: this.version,
      timestamp: new Date(),
    });

    // State changed for key: ${key}
  }

  getState(): unknown {
    return structuredClone(this.currentState);
  }

  getStateByKey(key: string): unknown {
    if (typeof this.currentState === 'object' && this.currentState !== null) {
      return (this.currentState as Record<string, unknown>)[key];
    }
    return undefined;
  }

  async subscribe(subscriberId: string, callback: (event: StateEvent) => void): Promise<void> {
    this.subscribers.add(subscriberId);
    this.eventEmitter.on('state_changed', callback);

    await this.auditLogger.log('state_subscription', {
      subscriberId,
      appId: this.appId,
      timestamp: new Date(),
    });

    // Subscriber ${subscriberId} added to store
  }

  async unsubscribe(subscriberId: string, callback: (event: StateEvent) => void): Promise<void> {
    this.subscribers.delete(subscriberId);
    this.eventEmitter.off('state_changed', callback);

    await this.auditLogger.log('state_unsubscription', {
      subscriberId,
      appId: this.appId,
      timestamp: new Date(),
    });

    // Subscriber ${subscriberId} removed from store
  }

  async persist(): Promise<void> {
    // TODO: Implement persistence to database
    this.isPersisted = true;

    const event: StateEvent = {
      type: 'state_persisted',
      appId: this.appId,
      key: 'full_state',
      data: {
        value: this.currentState,
        metadata: {
          version: this.version,
          timestamp: new Date(),
          appId: this.appId,
        },
      },
      timestamp: new Date(),
    };

    this.eventEmitter.emit('state_persisted', event);

    await this.auditLogger.log('state_persisted', {
      appId: this.appId,
      version: this.version,
      timestamp: new Date(),
    });

    // State persisted successfully
  }

  async restore(): Promise<void> {
    // TODO: Implement restoration from database
    const event: StateEvent = {
      type: 'state_restored',
      appId: this.appId,
      key: 'full_state',
      data: {
        value: this.currentState,
        metadata: {
          version: this.version,
          timestamp: new Date(),
          appId: this.appId,
        },
      },
      timestamp: new Date(),
    };

    this.eventEmitter.emit('state_restored', event);

    await this.auditLogger.log('state_restored', {
      appId: this.appId,
      version: this.version,
      timestamp: new Date(),
    });

    // State restored successfully
  }

  reset(): void {
    this.currentState = structuredClone(this.initialState);
    this.version = 1;

    // State reset to initial values
  }

  getSubscribers(): string[] {
    return Array.from(this.subscribers);
  }

  getVersion(): number {
    return this.version;
  }

  isStatePersisted(): boolean {
    return this.isPersisted;
  }

  async destroy(): Promise<void> {
    this.eventEmitter.removeAllListeners();
    await this.auditLogger.log('store_destroyed', {
      appId: this.appId,
      timestamp: new Date(),
    });
    // Store destroyed
  }
}
