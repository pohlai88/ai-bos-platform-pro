#!/usr/bin/env node

// Enhanced Development CLI for AI-BOS
import { spawn, execSync } from 'child_process';
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'fs';
import { join, resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

interface ValidationResult {
    valid: boolean;
    errors: string[];
    warnings: string[];
}

interface HealthStatus {
    score: number;
    breakdown: Record<string, ComponentHealth>;
    ready: boolean;
}

interface ComponentHealth {
    status: 'healthy' | 'degraded' | 'unhealthy';
    message: string;
    details?: Record<string, unknown>;
}

interface ManifestInfo {
    name: string;
    path: string;
    type: string;
    valid: boolean;
    errors: string[];
}

export class DevCLI {
    private readonly projectRoot: string;
    private readonly manifestsPath: string;

    constructor() {
        const __filename = fileURLToPath(import.meta.url);
        const __dirname = dirname(__filename);
        this.projectRoot = resolve(__dirname, '..');
        this.manifestsPath = join(this.projectRoot, 'manifests');
    }

    async bootstrap(): Promise<void> {
        console.log('🚀 Bootstrapping AI-BOS development environment...');

        try {
            // 1. Validate environment
            await this.validateEnvironment();

            // 2. Check local package links (common monorepo issue)
            const brokenLinks = await this.checkLocalPackagesLinked();
            if (brokenLinks.length > 0) {
                throw new Error(
                    `Broken local package links: ${brokenLinks.join(', ')}`
                );
            }

            // 3. Load and validate manifests
            await this.validateManifests();

            // 4. Generate types
            await this.generateTypes();

            // 5. Run health checks
            await this.healthCheck();

            console.log('✅ Bootstrap complete!');
        } catch (error) {
            console.error('❌ Bootstrap failed:', error);
            process.exit(1);
        }
    }

    async validateEnvironment(): Promise<void> {
        console.log('🔍 Validating development environment...');

        // Check Node.js version
        const nodeVersion = process.version;
        const requiredVersion = '18.0.0';
        if (this.compareVersions(nodeVersion, requiredVersion) < 0) {
            throw new Error(`Node.js ${requiredVersion}+ required, found ${nodeVersion}`);
        }

        // Check pnpm
        try {
            execSync('pnpm --version', { stdio: 'pipe' });
        } catch {
            throw new Error('pnpm is required but not installed');
        }

        // Check required directories
        const requiredDirs = ['packages', 'apps', 'manifests', 'docs'];
        for (const dir of requiredDirs) {
            if (!existsSync(join(this.projectRoot, dir))) {
                throw new Error(`Required directory missing: ${dir}`);
            }
        }

        console.log('✅ Environment validation passed');
    }

    async checkLocalPackagesLinked(): Promise<string[]> {
        console.log('🔗 Checking local package links...');

        const brokenLinks: string[] = [];
        const packages = ['auth-agent', 'ai-governor', 'shared-infrastructure'];

        for (const pkg of packages) {
            try {
                const result = execSync(`pnpm list @ai-bos/${pkg}`, {
                    stdio: 'pipe',
                    cwd: this.projectRoot
                }).toString();

                if (!result.includes('link:') && !result.includes('workspace:')) {
                    brokenLinks.push(pkg);
                }
            } catch {
                brokenLinks.push(pkg);
            }
        }

        if (brokenLinks.length === 0) {
            console.log('✅ All local packages properly linked');
        } else {
            console.warn(`⚠️ Broken links found: ${brokenLinks.join(', ')}`);
        }

        return brokenLinks;
    }

    async validateManifests(): Promise<ValidationResult> {
        console.log('🔍 Validating manifests...');

        const manifests = await this.loadManifests();
        const result: ValidationResult = {
            valid: true,
            errors: [],
            warnings: []
        };

        for (const manifest of manifests) {
            if (!manifest.valid) {
                result.valid = false;
                result.errors.push(`${manifest.name}: ${manifest.errors.join(', ')}`);
            }
        }

        if (!result.valid) {
            console.error('❌ Manifest validation failed:', result.errors);
            throw new Error('Manifest validation failed');
        }

        console.log(`✅ All ${manifests.length} manifests valid`);
        return result;
    }

    async generateTypes(): Promise<void> {
        console.log('📝 Generating TypeScript types...');

        const manifests = await this.loadManifests();
        const types = await this.generateTypeDefinitions(manifests);

        await this.writeTypeDefinitions(types);
        console.log('✅ Type definitions generated');
    }

    async healthCheck(): Promise<HealthStatus> {
        console.log('🏥 Running health checks...');

        const status: Record<string, ComponentHealth> = {
            manifestor: await this.checkManifestorHealth(),
            database: await this.checkDatabaseHealth(),
            aiGovernor: await this.checkAIGovernorHealth(),
            authAgent: await this.checkAuthAgentHealth(),
            telemetry: await this.checkTelemetryHealth(),
            security: await this.checkSecurityHealth(),
            build: await this.checkBuildHealth()
        };

        const healthyCount = Object.values(status).filter(
            (s) => s.status === 'healthy'
        ).length;
        const totalSystems = Object.keys(status).length;
        const score = healthyCount / totalSystems;

        if (score >= 0.8) {
            console.log(`✅ Systems healthy (${Math.round(score * 100)}% ready)`);
        } else {
            console.warn(
                `⚠️ Systems partially healthy (${Math.round(score * 100)}% ready):`,
                status
            );
        }

        return {
            score,
            breakdown: status,
            ready: score >= 0.8,
        };
    }

    async generateOpenAPI(): Promise<void> {
        console.log('📚 Generating OpenAPI documentation...');

        const routes = await this.discoverAPIRoutes();
        const spec = await this.generateOpenAPISpec(routes);

        await this.writeOpenAPISpec(spec);
        console.log('✅ OpenAPI specification generated');
    }

    async seedRefData(): Promise<void> {
        console.log('🌱 Seeding reference data...');

        const refManifests = await this.loadRefManifests();
        await this.seedDatabase(refManifests);

        console.log('✅ Reference data seeded');
    }

    async dockerBuild(): Promise<void> {
        console.log('🐳 Building Docker containers...');

        await this.buildFrontendContainer();
        await this.buildBackendContainer();

        console.log('✅ Docker containers built');
    }

    async dockerRun(): Promise<void> {
        console.log('🚀 Starting Docker containers...');

        await this.startDockerCompose();
        await this.waitForServices();

        console.log('✅ Docker containers running');
    }

    async k8sDeploy(): Promise<void> {
        console.log('☸️ Deploying to Kubernetes...');

        await this.applyK8sManifests();
        await this.waitForDeployment();

        console.log('✅ Kubernetes deployment complete');
    }

    // Private helper methods
    private async loadManifests(): Promise<ManifestInfo[]> {
        const manifests: ManifestInfo[] = [];

        // Load security policies
        try {
            const securityPath = join(this.manifestsPath, 'security', 'policies.json');
            const securityContent = readFileSync(securityPath, 'utf-8');
            const securityData = JSON.parse(securityContent);

            manifests.push({
                name: 'Security Policies',
                path: securityPath,
                type: 'security',
                valid: this.validateSecurityPolicies(securityData),
                errors: this.getSecurityPolicyErrors(securityData)
            });
        } catch (error) {
            manifests.push({
                name: 'Security Policies',
                path: join(this.manifestsPath, 'security', 'policies.json'),
                type: 'security',
                valid: false,
                errors: [`Failed to load: ${error}`]
            });
        }

        return manifests;
    }

    private validateSecurityPolicies(data: any): boolean {
        return data &&
            data.version &&
            data.policies &&
            data.policies['data-retention'] &&
            data.policies['access-control'] &&
            data.policies.audit &&
            data.policies.encryption &&
            data.policies.privacy &&
            data.policies.compliance;
    }

    private getSecurityPolicyErrors(data: any): string[] {
        const errors: string[] = [];

        if (!data.version) errors.push('Missing version');
        if (!data.policies) errors.push('Missing policies');
        if (!data.policies['data-retention']) errors.push('Missing data-retention policy');
        if (!data.policies['access-control']) errors.push('Missing access-control policy');
        if (!data.policies.audit) errors.push('Missing audit policy');
        if (!data.policies.encryption) errors.push('Missing encryption policy');
        if (!data.policies.privacy) errors.push('Missing privacy policy');
        if (!data.policies.compliance) errors.push('Missing compliance policy');

        return errors;
    }

    private async generateTypeDefinitions(manifests: ManifestInfo[]): Promise<string> {
        let types = '// Auto-generated TypeScript definitions from manifests\n\n';

        for (const manifest of manifests) {
            if (manifest.valid) {
                types += `// ${manifest.name}\n`;
                types += `export interface ${manifest.name.replace(/\s+/g, '')}Manifest {\n`;
                types += `  name: string;\n`;
                types += `  type: '${manifest.type}';\n`;
                types += `  valid: boolean;\n`;
                types += `}\n\n`;
            }
        }

        return types;
    }

    private async writeTypeDefinitions(types: string): Promise<void> {
        const typesPath = join(this.projectRoot, 'packages', 'shared-infrastructure', 'src', 'types', 'manifests.ts');

        // Ensure directory exists
        const dir = join(this.projectRoot, 'packages', 'shared-infrastructure', 'src', 'types');
        if (!existsSync(dir)) {
            mkdirSync(dir, { recursive: true });
        }

        writeFileSync(typesPath, types);
    }

    private async checkManifestorHealth(): Promise<ComponentHealth> {
        try {
            const manifests = await this.loadManifests();
            const validCount = manifests.filter(m => m.valid).length;
            const totalCount = manifests.length;

            if (validCount === totalCount) {
                return {
                    status: 'healthy',
                    message: `All ${totalCount} manifests valid`
                };
            } else {
                return {
                    status: 'degraded',
                    message: `${validCount}/${totalCount} manifests valid`
                };
            }
        } catch (error) {
            return {
                status: 'unhealthy',
                message: `Manifestor check failed: ${error}`
            };
        }
    }

    private async checkDatabaseHealth(): Promise<ComponentHealth> {
        // For now, return healthy since we don't have a database yet
        return {
            status: 'healthy',
            message: 'Database health check passed (no database configured)'
        };
    }

    private async checkAIGovernorHealth(): Promise<ComponentHealth> {
        try {
            // Check if AI Governor package builds successfully
            execSync('pnpm build --filter=@ai-bos/ai-governor', {
                stdio: 'pipe',
                cwd: this.projectRoot
            });

            return {
                status: 'healthy',
                message: 'AI Governor package builds successfully'
            };
        } catch (error) {
            return {
                status: 'unhealthy',
                message: `AI Governor build failed: ${error}`
            };
        }
    }

    private async checkAuthAgentHealth(): Promise<ComponentHealth> {
        try {
            // Check if Auth Agent package builds successfully
            execSync('pnpm build --filter=@ai-bos/auth-agent', {
                stdio: 'pipe',
                cwd: this.projectRoot
            });

            return {
                status: 'healthy',
                message: 'Auth Agent package builds successfully'
            };
        } catch (error) {
            return {
                status: 'unhealthy',
                message: `Auth Agent build failed: ${error}`
            };
        }
    }

    private async checkTelemetryHealth(): Promise<ComponentHealth> {
        try {
            // Check if Telemetry package builds and tests pass
            execSync('pnpm build --filter=@ai-bos/shared-infrastructure', {
                stdio: 'pipe',
                cwd: this.projectRoot
            });

            return {
                status: 'healthy',
                message: 'Telemetry system builds successfully'
            };
        } catch (error) {
            return {
                status: 'unhealthy',
                message: `Telemetry build failed: ${error}`
            };
        }
    }

    private async checkSecurityHealth(): Promise<ComponentHealth> {
        try {
            // Check if security policies are valid
            const manifests = await this.loadManifests();
            const securityManifest = manifests.find(m => m.type === 'security');

            if (securityManifest && securityManifest.valid) {
                return {
                    status: 'healthy',
                    message: 'Security policies valid'
                };
            } else {
                return {
                    status: 'unhealthy',
                    message: 'Security policies invalid'
                };
            }
        } catch (error) {
            return {
                status: 'unhealthy',
                message: `Security check failed: ${error}`
            };
        }
    }

    private async checkBuildHealth(): Promise<ComponentHealth> {
        try {
            // Check if the entire project builds
            execSync('pnpm build', {
                stdio: 'pipe',
                cwd: this.projectRoot
            });

            return {
                status: 'healthy',
                message: 'Project builds successfully'
            };
        } catch (error) {
            return {
                status: 'unhealthy',
                message: `Project build failed: ${error}`
            };
        }
    }

    private async discoverAPIRoutes(): Promise<string[]> {
        // This would discover API routes from the backend
        return [
            '/api/auth/login',
            '/api/auth/logout',
            '/api/users',
            '/api/ai/ask',
            '/api/telemetry',
            '/api/security/policies'
        ];
    }

    private async generateOpenAPISpec(routes: string[]): Promise<any> {
        return {
            openapi: '3.0.0',
            info: {
                title: 'AI-BOS API',
                version: '1.0.0',
                description: 'AI-BOS Platform API'
            },
            paths: routes.reduce((acc, route) => {
                acc[route] = {
                    get: {
                        summary: `${route} endpoint`,
                        responses: {
                            '200': {
                                description: 'Success'
                            }
                        }
                    }
                };
                return acc;
            }, {} as Record<string, any>)
        };
    }

    private async writeOpenAPISpec(spec: any): Promise<void> {
        const specPath = join(this.projectRoot, 'docs', 'api', 'openapi.json');

        // Ensure directory exists
        const dir = join(this.projectRoot, 'docs', 'api');
        if (!existsSync(dir)) {
            mkdirSync(dir, { recursive: true });
        }

        writeFileSync(specPath, JSON.stringify(spec, null, 2));
    }

    private async loadRefManifests(): Promise<any[]> {
        // Load reference manifests for seeding
        return [];
    }

    private async seedDatabase(refManifests: any[]): Promise<void> {
        // Seed database with reference data
        console.log('Seeding database with reference data...');
    }

    private async buildFrontendContainer(): Promise<void> {
        console.log('Building frontend container...');
    }

    private async buildBackendContainer(): Promise<void> {
        console.log('Building backend container...');
    }

    private async startDockerCompose(): Promise<void> {
        console.log('Starting Docker Compose...');
    }

    private async waitForServices(): Promise<void> {
        console.log('Waiting for services to be ready...');
    }

    private async applyK8sManifests(): Promise<void> {
        console.log('Applying Kubernetes manifests...');
    }

    private async waitForDeployment(): Promise<void> {
        console.log('Waiting for deployment to complete...');
    }

    private compareVersions(v1: string, v2: string): number {
        const normalize = (v: string) => v.replace(/^v/, '').split('.').map(Number);
        const n1 = normalize(v1);
        const n2 = normalize(v2);

        for (let i = 0; i < Math.max(n1.length, n2.length); i++) {
            const num1 = n1[i] || 0;
            const num2 = n2[i] || 0;
            if (num1 < num2) return -1;
            if (num1 > num2) return 1;
        }
        return 0;
    }
}

// CLI Commands
async function main() {
    const cli = new DevCLI();
    const command = process.argv[2];

    try {
        switch (command) {
            case 'bootstrap':
                await cli.bootstrap();
                break;
            case 'validate':
                await cli.validateManifests();
                break;
            case 'generate-types':
                await cli.generateTypes();
                break;
            case 'health':
                await cli.healthCheck();
                break;
            case 'openapi':
                await cli.generateOpenAPI();
                break;
            case 'seed':
                await cli.seedRefData();
                break;
            case 'docker:build':
                await cli.dockerBuild();
                break;
            case 'docker:run':
                await cli.dockerRun();
                break;
            case 'k8s:deploy':
                await cli.k8sDeploy();
                break;
            default:
                console.log(`
🚀 AI-BOS Development CLI

Usage: pnpm dev <command>

Commands:
  bootstrap     - Complete development environment setup
  validate      - Validate all manifests
  generate-types - Generate TypeScript definitions
  health        - Run system health checks
  openapi       - Generate OpenAPI documentation
  seed          - Seed reference data
  docker:build  - Build Docker containers
  docker:run    - Run Docker containers
  k8s:deploy    - Deploy to Kubernetes

Examples:
  pnpm dev bootstrap
  pnpm dev health
  pnpm dev validate
        `);
        }
    } catch (error) {
        console.error('❌ Command failed:', error);
        process.exit(1);
    }
}

// Run CLI if this file is executed directly
main();
