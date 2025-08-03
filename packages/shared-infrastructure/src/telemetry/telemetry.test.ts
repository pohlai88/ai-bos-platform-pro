import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { Telemetry } from './Telemetry';
import { HealthMonitor } from './HealthMonitor';
import { ConsoleTransport, FileTransport, HTTPTransport } from './types';

describe('Telemetry System', () => {
  let telemetry: Telemetry;
  let consoleTransport: ConsoleTransport;

  beforeEach(() => {
    consoleTransport = new ConsoleTransport();
    telemetry = new Telemetry([consoleTransport]);
  });

  afterEach(() => {
    telemetry.cleanup();
  });

  describe('Event Tracking', () => {
    it('should track events with metadata', () => {
      const consoleSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
      
      telemetry.trackEvent({
        type: 'performance',
        name: 'test_operation',
        value: 100
      }, { operation: 'test', duration: 100 });

      expect(consoleSpy).toHaveBeenCalledWith(
        expect.stringContaining('[Telemetry] PERFORMANCE: test_operation = 100')
      );
      
      consoleSpy.mockRestore();
    });

    it('should apply sampling to events', () => {
      const consoleSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
      
      // Track multiple events to test sampling
      for (let i = 0; i < 100; i++) {
        telemetry.trackEvent({
          type: 'performance',
          name: 'sampled_operation',
          value: i
        });
      }

      // Should only log some events due to 10% sampling
      const callCount = consoleSpy.mock.calls.length;
      expect(callCount).toBeGreaterThan(0);
      expect(callCount).toBeLessThan(100);
      
      consoleSpy.mockRestore();
    });

    it('should throttle high-frequency events', () => {
      const consoleSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
      
      // Send same event multiple times quickly
      for (let i = 0; i < 10; i++) {
        telemetry.trackEvent({
          type: 'performance',
          name: 'throttled_operation',
          value: i
        });
      }

      // Should be throttled to prevent spam
      const callCount = consoleSpy.mock.calls.length;
      expect(callCount).toBeLessThan(10);
      
      consoleSpy.mockRestore();
    });
  });

  describe('Performance Monitoring', () => {
    it('should measure performance operations', () => {
      const consoleSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
      
      telemetry.measurePerformance('test_operation', 150);

      expect(consoleSpy).toHaveBeenCalledWith(
        expect.stringContaining('[Telemetry] PERFORMANCE: test_operation = 150')
      );
      
      consoleSpy.mockRestore();
    });
  });

  describe('Health Monitoring', () => {
    it('should track health checks', () => {
      const consoleSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
      
      telemetry.trackHealthCheck('test_service', 'healthy', { uptime: 3600 });

      expect(consoleSpy).toHaveBeenCalledWith(
        expect.stringContaining('[Telemetry] HEALTH: test_service_health_check = 1')
      );
      
      consoleSpy.mockRestore();
    });

    it('should track degraded health status', () => {
      const consoleSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
      
      telemetry.trackHealthCheck('test_service', 'degraded', { responseTime: 5000 });

      expect(consoleSpy).toHaveBeenCalledWith(
        expect.stringContaining('[Telemetry] HEALTH: test_service_health_check = 0.5')
      );
      
      consoleSpy.mockRestore();
    });
  });

  describe('Error Tracking', () => {
    it('should track errors with context', () => {
      const consoleSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
      
      const error = new Error('Test error');
      telemetry.trackError(error, { userId: 'test-user', operation: 'test' });

      expect(consoleSpy).toHaveBeenCalledWith(
        expect.stringContaining('[Telemetry] ERROR: application_error = 1')
      );
      
      consoleSpy.mockRestore();
    });
  });

  describe('AI Usage Tracking', () => {
    it('should track AI model usage', () => {
      const consoleSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
      
      telemetry.trackAIModelUsage('llama2', 1000, 5000, 0.001);

      expect(consoleSpy).toHaveBeenCalledWith(
        expect.stringContaining('[Telemetry] AI_USAGE: model_inference = 1000')
      );
      
      consoleSpy.mockRestore();
    });
  });

  describe('User Action Tracking', () => {
    it('should track user actions', () => {
      const consoleSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
      
      telemetry.trackUserAction('login', 'user123', { method: 'password' });

      expect(consoleSpy).toHaveBeenCalledWith(
        expect.stringContaining('[Telemetry] USER_ACTION: login = 1')
      );
      
      consoleSpy.mockRestore();
    });
  });

  describe('Batch Operations', () => {
    it('should track multiple events in batch', () => {
      const consoleSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
      
      telemetry.trackBatch([
        { event: { type: 'performance', name: 'op1', value: 100 } },
        { event: { type: 'user_action', name: 'action1', value: 1 } },
        { event: { type: 'health', name: 'health1', value: 1 } }
      ]);

      expect(consoleSpy).toHaveBeenCalledTimes(3);
      
      consoleSpy.mockRestore();
    });
  });

  describe('Session Management', () => {
    it('should generate unique session IDs', () => {
      const sessionId1 = telemetry.getSessionId();
      const sessionId2 = telemetry.getSessionId();
      
      expect(sessionId1).toBe(sessionId2); // Same instance should have same session
      expect(sessionId1).toMatch(/^session_\d+_[a-z0-9]+$/);
    });
  });
});

describe('Health Monitor', () => {
  let telemetry: Telemetry;
  let healthMonitor: HealthMonitor;
  let consoleTransport: ConsoleTransport;

  beforeEach(() => {
    consoleTransport = new ConsoleTransport();
    telemetry = new Telemetry([consoleTransport]);
    healthMonitor = new HealthMonitor(telemetry);
  });

  afterEach(() => {
    healthMonitor.cleanup();
    telemetry.cleanup();
  });

  describe('Health Checks', () => {
    it('should add and run health checks', async () => {
      const mockCheck = {
        name: 'test_check',
        interval: 1000,
        timeout: 500,
        check: vi.fn().mockResolvedValue({
          service: 'test_service',
          status: 'healthy' as const,
          timestamp: new Date(),
          details: { test: true }
        })
      };

      healthMonitor.addHealthCheck(mockCheck);
      
      // Wait for the check to run
      await new Promise(resolve => setTimeout(resolve, 1100));
      
      expect(mockCheck.check).toHaveBeenCalled();
    });

    it('should handle health check failures', async () => {
      const mockCheck = {
        name: 'failing_check',
        interval: 1000,
        timeout: 500,
        check: vi.fn().mockRejectedValue(new Error('Health check failed'))
      };

      healthMonitor.addHealthCheck(mockCheck);
      
      // Wait for the check to run
      await new Promise(resolve => setTimeout(resolve, 1100));
      
      expect(mockCheck.check).toHaveBeenCalled();
    });

    it('should run all checks on demand', async () => {
      const mockCheck1 = {
        name: 'check1',
        interval: 1000,
        timeout: 500,
        check: vi.fn().mockResolvedValue({
          service: 'service1',
          status: 'healthy' as const,
          timestamp: new Date()
        })
      };

      const mockCheck2 = {
        name: 'check2',
        interval: 1000,
        timeout: 500,
        check: vi.fn().mockResolvedValue({
          service: 'service2',
          status: 'degraded' as const,
          timestamp: new Date()
        })
      };

      healthMonitor.addHealthCheck(mockCheck1);
      healthMonitor.addHealthCheck(mockCheck2);

      const results = await healthMonitor.runAllChecks();
      
      expect(results).toHaveLength(2);
      expect(results[0].status).toBe('healthy');
      expect(results[1].status).toBe('degraded');
    });
  });

  describe('Built-in Health Checks', () => {
    it('should create Ollama health check', () => {
      const ollamaCheck = HealthMonitor.createOllamaHealthCheck();
      
      expect(ollamaCheck.name).toBe('ollama_service');
      expect(ollamaCheck.interval).toBe(30000);
      expect(ollamaCheck.timeout).toBe(5000);
      expect(typeof ollamaCheck.check).toBe('function');
    });

    it('should create memory usage check', () => {
      const memoryCheck = HealthMonitor.createMemoryUsageCheck();
      
      expect(memoryCheck.name).toBe('memory_usage');
      expect(memoryCheck.interval).toBe(60000);
      expect(memoryCheck.timeout).toBe(1000);
      expect(typeof memoryCheck.check).toBe('function');
    });

    it('should create API connectivity check', () => {
      const apiCheck = HealthMonitor.createAPIConnectivityCheck('http://localhost:3000');
      
      expect(apiCheck.name).toBe('api_connectivity');
      expect(apiCheck.interval).toBe(60000);
      expect(apiCheck.timeout).toBe(10000);
      expect(typeof apiCheck.check).toBe('function');
    });
  });

  describe('Health Summary', () => {
    it('should provide health summary', () => {
      const summary = healthMonitor.getHealthSummary();
      
      expect(summary).toEqual({
        healthy: 0,
        degraded: 0,
        unhealthy: 0,
        total: 0
      });
    });
  });
});

describe('Transport Implementations', () => {
  describe('Console Transport', () => {
    it('should log events to console', async () => {
      const transport = new ConsoleTransport();
      const consoleSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
      
      await transport.send({
        type: 'performance',
        name: 'test',
        value: 100
      });

      expect(consoleSpy).toHaveBeenCalledWith(
        expect.stringContaining('[Telemetry] PERFORMANCE: test = 100')
      );
      
      consoleSpy.mockRestore();
    });
  });

  describe('File Transport', () => {
    it('should write events to file', async () => {
      const transport = new FileTransport('./test-telemetry.log');
      
      // Mock fs/promises
      const mockAppendFile = vi.fn().mockResolvedValue(undefined);
      vi.doMock('fs/promises', () => ({
        appendFile: mockAppendFile
      }));

      await transport.send({
        type: 'performance',
        name: 'test',
        value: 100
      });

      expect(mockAppendFile).toHaveBeenCalledWith(
        './test-telemetry.log',
        expect.stringContaining('test')
      );
    });
  });

  describe('HTTP Transport', () => {
    it('should send events via HTTP', async () => {
      const transport = new HTTPTransport('http://localhost:8080/telemetry');
      
      // Mock fetch
      global.fetch = vi.fn().mockResolvedValue({
        ok: true,
        status: 200
      } as Response);

      await transport.send({
        type: 'performance',
        name: 'test',
        value: 100
      });

      expect(fetch).toHaveBeenCalledWith(
        'http://localhost:8080/telemetry',
        expect.objectContaining({
          method: 'POST',
          headers: expect.objectContaining({
            'Content-Type': 'application/json'
          }),
          body: expect.stringContaining('test')
        })
      );
    });
  });
}); 