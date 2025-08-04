import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { DevCLI } from './dev';
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'fs';
import { join } from 'path';

// Mock fs operations
vi.mock('fs', () => ({
  readFileSync: vi.fn(),
  writeFileSync: vi.fn(),
  existsSync: vi.fn(),
  mkdirSync: vi.fn(),
}));

// Mock child_process
const mockExecSync = vi.fn();
const mockSpawn = vi.fn();

vi.mock('child_process', () => ({
  execSync: mockExecSync,
  spawn: mockSpawn,
}));

describe('Enhanced Development CLI', () => {
  let cli: DevCLI;
  let mockReadFileSync: any;
  let mockWriteFileSync: any;
  let mockExistsSync: any;
  let mockMkdirSync: any;
  beforeEach(() => {
    cli = new DevCLI();

    // Get mocked functions
    mockReadFileSync = vi.mocked(readFileSync);
    mockWriteFileSync = vi.mocked(writeFileSync);
    mockExistsSync = vi.mocked(existsSync);
    mockMkdirSync = vi.mocked(mkdirSync);

    // Reset mocks
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('Environment Validation', () => {
    it('should validate Node.js version', async () => {
      // Mock process.version
      Object.defineProperty(process, 'version', {
        value: 'v18.0.0',
        configurable: true,
      });

      mockExecSync.mockReturnValue(Buffer.from('8.0.0')); // pnpm version
      mockExistsSync.mockReturnValue(true); // All directories exist

      await expect(cli['validateEnvironment']()).resolves.not.toThrow();
    });

    it('should reject old Node.js version', async () => {
      Object.defineProperty(process, 'version', {
        value: 'v16.0.0',
        configurable: true,
      });

      await expect(cli['validateEnvironment']()).rejects.toThrow('Node.js 18.0.0+ required');
    });

    it('should check for required directories', async () => {
      Object.defineProperty(process, 'version', {
        value: 'v18.0.0',
        configurable: true,
      });

      mockExecSync.mockReturnValue(Buffer.from('8.0.0'));
      mockExistsSync.mockImplementation((path: string) => {
        return !path.includes('missing-dir');
      });

      await expect(cli['validateEnvironment']()).rejects.toThrow('Required directory missing');
    });
  });

  describe('Local Package Links', () => {
    it('should detect broken package links', async () => {
      mockExecSync.mockImplementation((command: string) => {
        if (command.includes('@ai-bos/auth-agent')) {
          throw new Error('Package not found');
        }
        return Buffer.from('workspace:');
      });

      const brokenLinks = await cli['checkLocalPackagesLinked']();
      expect(brokenLinks).toContain('auth-agent');
    });

    it('should pass when all packages are linked', async () => {
      mockExecSync.mockReturnValue(Buffer.from('workspace:'));

      const brokenLinks = await cli['checkLocalPackagesLinked']();
      expect(brokenLinks).toHaveLength(0);
    });
  });

  describe('Manifest Validation', () => {
    it('should validate security policies', () => {
      const validPolicies = {
        version: '1.0.0',
        policies: {
          'data-retention': { id: 'test' },
          'access-control': { id: 'test' },
          audit: { id: 'test' },
          encryption: { id: 'test' },
          privacy: { id: 'test' },
          compliance: { id: 'test' },
        },
      };

      const result = cli['validateSecurityPolicies'](validPolicies);
      expect(result).toBe(true);
    });

    it('should reject invalid security policies', () => {
      const invalidPolicies = {
        version: '1.0.0',
        // Missing policies
      };

      const result = cli['validateSecurityPolicies'](invalidPolicies);
      expect(result).toBe(false);
    });

    it('should generate security policy errors', () => {
      const invalidPolicies = {
        version: '1.0.0',
        // Missing policies
      };

      const errors = cli['getSecurityPolicyErrors'](invalidPolicies);
      expect(errors).toContain('Missing policies');
      expect(errors).toContain('Missing data-retention policy');
    });
  });

  describe('Type Generation', () => {
    it('should generate TypeScript definitions', async () => {
      const manifests = [
        {
          name: 'Security Policies',
          path: '/test/path',
          type: 'security',
          valid: true,
          errors: [],
        },
      ];

      const types = await cli['generateTypeDefinitions'](manifests);
      expect(types).toContain('// Auto-generated TypeScript definitions');
      expect(types).toContain('export interface SecurityPoliciesManifest');
    });

    it('should write type definitions to file', async () => {
      mockExistsSync.mockReturnValue(false); // Directory doesn't exist
      mockMkdirSync.mockImplementation(() => {});

      await cli['writeTypeDefinitions']('test types');

      expect(mockMkdirSync).toHaveBeenCalled();
      expect(mockWriteFileSync).toHaveBeenCalled();
    });
  });

  describe('Health Checks', () => {
    it('should check manifestor health', async () => {
      // Mock loadManifests to return valid manifests
      vi.spyOn(cli as any, 'loadManifests').mockResolvedValue([
        {
          name: 'Security Policies',
          path: '/test/path',
          type: 'security',
          valid: true,
          errors: [],
        },
      ]);

      const health = await cli['checkManifestorHealth']();
      expect(health.status).toBe('healthy');
      expect(health.message).toContain('All 1 manifests valid');
    });

    it('should check AI Governor health', async () => {
      mockExecSync.mockReturnValue(Buffer.from('Build successful'));

      const health = await cli['checkAIGovernorHealth']();
      expect(health.status).toBe('healthy');
      expect(health.message).toContain('AI Governor package builds successfully');
    });

    it('should detect AI Governor build failures', async () => {
      mockExecSync.mockImplementation(() => {
        throw new Error('Build failed');
      });

      const health = await cli['checkAIGovernorHealth']();
      expect(health.status).toBe('unhealthy');
      expect(health.message).toContain('AI Governor build failed');
    });

    it('should check Auth Agent health', async () => {
      mockExecSync.mockReturnValue(Buffer.from('Build successful'));

      const health = await cli['checkAuthAgentHealth']();
      expect(health.status).toBe('healthy');
      expect(health.message).toContain('Auth Agent package builds successfully');
    });

    it('should check Telemetry health', async () => {
      mockExecSync.mockReturnValue(Buffer.from('Build successful'));

      const health = await cli['checkTelemetryHealth']();
      expect(health.status).toBe('healthy');
      expect(health.message).toContain('Telemetry system builds successfully');
    });

    it('should check Security health', async () => {
      vi.spyOn(cli as any, 'loadManifests').mockResolvedValue([
        {
          name: 'Security Policies',
          path: '/test/path',
          type: 'security',
          valid: true,
          errors: [],
        },
      ]);

      const health = await cli['checkSecurityHealth']();
      expect(health.status).toBe('healthy');
      expect(health.message).toContain('Security policies valid');
    });

    it('should check Build health', async () => {
      mockExecSync.mockReturnValue(Buffer.from('Build successful'));

      const health = await cli['checkBuildHealth']();
      expect(health.status).toBe('healthy');
      expect(health.message).toContain('Project builds successfully');
    });
  });

  describe('OpenAPI Generation', () => {
    it('should discover API routes', async () => {
      const routes = await cli['discoverAPIRoutes']();
      expect(routes).toContain('/api/auth/login');
      expect(routes).toContain('/api/ai/ask');
      expect(routes).toContain('/api/telemetry');
    });

    it('should generate OpenAPI specification', async () => {
      const routes = ['/api/test'];
      const spec = await cli['generateOpenAPISpec'](routes);

      expect(spec.openapi).toBe('3.0.0');
      expect(spec.info.title).toBe('AI-BOS API');
      expect(spec.paths['/api/test']).toBeDefined();
    });

    it('should write OpenAPI spec to file', async () => {
      mockExistsSync.mockReturnValue(false);
      mockMkdirSync.mockImplementation(() => {});

      const spec = { openapi: '3.0.0', info: { title: 'Test' } };
      await cli['writeOpenAPISpec'](spec);

      expect(mockMkdirSync).toHaveBeenCalled();
      expect(mockWriteFileSync).toHaveBeenCalled();
    });
  });

  describe('Version Comparison', () => {
    it('should compare versions correctly', () => {
      const compareVersions = cli['compareVersions'];

      expect(compareVersions('v18.0.0', 'v18.0.0')).toBe(0);
      expect(compareVersions('v18.1.0', 'v18.0.0')).toBe(1);
      expect(compareVersions('v17.9.0', 'v18.0.0')).toBe(-1);
      expect(compareVersions('18.0.0', '18.0.0')).toBe(0);
    });
  });

  describe('Bootstrap Process', () => {
    it('should run complete bootstrap process', async () => {
      // Mock all dependencies
      Object.defineProperty(process, 'version', { value: 'v18.0.0', configurable: true });
      mockExecSync.mockReturnValue(Buffer.from('8.0.0'));
      mockExistsSync.mockReturnValue(true);

      // Mock all health checks to return healthy
      vi.spyOn(cli as any, 'checkLocalPackagesLinked').mockResolvedValue([]);
      vi.spyOn(cli as any, 'loadManifests').mockResolvedValue([
        {
          name: 'Security Policies',
          path: '/test/path',
          type: 'security',
          valid: true,
          errors: [],
        },
      ]);
      vi.spyOn(cli as any, 'generateTypeDefinitions').mockResolvedValue('test types');
      vi.spyOn(cli as any, 'writeTypeDefinitions').mockResolvedValue();
      vi.spyOn(cli as any, 'checkManifestorHealth').mockResolvedValue({
        status: 'healthy',
        message: 'All manifests valid',
      });
      vi.spyOn(cli as any, 'checkDatabaseHealth').mockResolvedValue({
        status: 'healthy',
        message: 'Database healthy',
      });
      vi.spyOn(cli as any, 'checkAIGovernorHealth').mockResolvedValue({
        status: 'healthy',
        message: 'AI Governor healthy',
      });
      vi.spyOn(cli as any, 'checkAuthAgentHealth').mockResolvedValue({
        status: 'healthy',
        message: 'Auth Agent healthy',
      });
      vi.spyOn(cli as any, 'checkTelemetryHealth').mockResolvedValue({
        status: 'healthy',
        message: 'Telemetry healthy',
      });
      vi.spyOn(cli as any, 'checkSecurityHealth').mockResolvedValue({
        status: 'healthy',
        message: 'Security healthy',
      });
      vi.spyOn(cli as any, 'checkBuildHealth').mockResolvedValue({
        status: 'healthy',
        message: 'Build healthy',
      });

      const consoleSpy = vi.spyOn(console, 'log').mockImplementation(() => {});

      await cli.bootstrap();

      expect(consoleSpy).toHaveBeenCalledWith('✅ Bootstrap complete!');
      consoleSpy.mockRestore();
    });

    it('should handle bootstrap failures', async () => {
      // Mock environment validation to fail
      vi.spyOn(cli as any, 'validateEnvironment').mockRejectedValue(
        new Error('Environment check failed')
      );

      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

      await expect(cli.bootstrap()).rejects.toThrow();

      expect(consoleSpy).toHaveBeenCalledWith('❌ Bootstrap failed:', expect.any(Error));
      consoleSpy.mockRestore();
    });
  });

  describe('Health Check Scoring', () => {
    it('should calculate health score correctly', async () => {
      // Mock all health checks
      const mockHealthChecks = [
        'checkManifestorHealth',
        'checkDatabaseHealth',
        'checkAIGovernorHealth',
        'checkAuthAgentHealth',
        'checkTelemetryHealth',
        'checkSecurityHealth',
        'checkBuildHealth',
      ];

      // Mock 6 out of 7 healthy (85.7% - should be ready)
      for (let i = 0; i < mockHealthChecks.length; i++) {
        const method = mockHealthChecks[i];
        const status = i < 6 ? 'healthy' : 'unhealthy';
        vi.spyOn(cli as any, method).mockResolvedValue({
          status,
          message: `${method} ${status}`,
        });
      }

      const health = await cli.healthCheck();

      expect(health.score).toBeCloseTo(6 / 7, 2);
      expect(health.ready).toBe(true);
    });

    it('should mark system as not ready when score is low', async () => {
      // Mock only 3 out of 7 healthy (42.9% - should not be ready)
      const mockHealthChecks = [
        'checkManifestorHealth',
        'checkDatabaseHealth',
        'checkAIGovernorHealth',
        'checkAuthAgentHealth',
        'checkTelemetryHealth',
        'checkSecurityHealth',
        'checkBuildHealth',
      ];

      for (let i = 0; i < mockHealthChecks.length; i++) {
        const method = mockHealthChecks[i];
        const status = i < 3 ? 'healthy' : 'unhealthy';
        vi.spyOn(cli as any, method).mockResolvedValue({
          status,
          message: `${method} ${status}`,
        });
      }

      const health = await cli.healthCheck();

      expect(health.score).toBeCloseTo(3 / 7, 2);
      expect(health.ready).toBe(false);
    });
  });
});
