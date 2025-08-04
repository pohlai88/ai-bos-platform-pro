import { z } from 'zod';
import chalk from 'chalk';
import ora from 'ora';
import inquirer from 'inquirer';
import fs from 'fs-extra';
import path from 'path';
import {
  CLIOptions,
  CreateOptions,
  LintResult,
  TestResult,
  AuditResult,
  BuildResult,
  PublishResult,
  CLIOptionsSchema,
  CreateOptionsSchema,
  LintResultSchema,
  TestResultSchema,
  AuditResultSchema,
  BuildResultSchema,
  PublishResultSchema,
} from './types';
import { VersionChecker } from '@aibos/version-checker';
import { SecurityContext } from '@aibos/security-context';
import { AuditLogger } from '@aibos/audit-logger';
export class AibosCLI {
  private options: CLIOptions;
  private versionChecker: VersionChecker;

  constructor(options: CLIOptions) {
    this.options = CLIOptionsSchema.parse(options);
    // Logger removed - using console instead

    this.versionChecker = new VersionChecker({
      platformVersion: '2024.1.0',
      supportedApiVersions: ['2024.1.0', '2024.0.0'],
      deprecatedVersions: ['2023.1.0'],
      migrationEnabled: true,
      autoMigration: false,
      strictMode: false,
    });
  }

  async create(template: string, options: Partial<CreateOptions>): Promise<void> {
    const spinner = ora('Creating new AI-BOS app...').start();

    try {
      const createOptions = CreateOptionsSchema.parse({
        template,
        name: options.name || 'my-aibos-app',
        description: options.description,
        author: options.author,
        email: options.email,
        version: options.version || '1.0.0',
        apiVersion: options.apiVersion || '2024.1.0',
        permissions: options.permissions || [],
        dependencies: options.dependencies || {},
      });

      const generator = new AppGenerator(createOptions);
      await generator.generate();

      spinner.succeed('App created successfully!');

      console.log(chalk.green('\n✅ App created successfully!'));
      console.log(chalk.blue('\n📝 Next steps:'));
      console.log(chalk.white('  1. cd ' + createOptions.name));
      console.log(chalk.white('  2. pnpm aibos lint'));
      console.log(chalk.white('  3. pnpm aibos test'));
      console.log(chalk.white('  4. pnpm aibos audit'));
      console.log(chalk.white('  5. pnpm dev:preview'));
      console.log(chalk.white('  6. pnpm publish'));
    } catch (error) {
      spinner.fail('Failed to create app');
      this.logger.error('Create command failed:', error);
      throw error;
    }
  }

  async lint(manifestPath: string): Promise<LintResult> {
    const spinner = ora('Linting manifest...').start();

    try {
      const linter = new ManifestLinter();
      const result = await linter.lint(manifestPath);

      if (result.errors.length > 0) {
        spinner.fail('Linting errors found');
        console.error(chalk.red('\n❌ Linting errors found:'));
        result.errors.forEach((error) => {
          console.error(chalk.red(`  - ${error.message}`));
          if (error.line && error.column) {
            console.error(chalk.gray(`    at ${manifestPath}:${error.line}:${error.column}`));
          }
        });
        process.exit(1);
      }

      if (result.warnings.length > 0) {
        spinner.warn('Linting warnings found');
        console.warn(chalk.yellow('\n⚠️  Linting warnings:'));
        result.warnings.forEach((warning) => {
          console.warn(chalk.yellow(`  - ${warning.message}`));
        });
      } else {
        spinner.succeed('Manifest passes all linting checks!');
      }

      console.log(chalk.green('\n✅ Manifest passes all linting checks!'));
      return result;
    } catch (error) {
      spinner.fail('Linting failed');
      this.logger.error('Lint command failed:', error);
      throw error;
    }
  }

  async test(appPath: string): Promise<TestResult> {
    const spinner = ora('Running multi-dimensional tests...').start();

    try {
      const testRunner = new MultiDimensionalTestRunner();
      const result = await testRunner.runTests(appPath);

      if (result.failed > 0) {
        spinner.fail(`${result.failed} tests failed`);
        console.error(chalk.red(`\n❌ ${result.failed} tests failed`));
        result.results
          .filter((r) => r.status === 'failed')
          .forEach((test) => {
            console.error(chalk.red(`  - ${test.name}: ${test.error}`));
          });
        process.exit(1);
      }

      spinner.succeed(`All ${result.total} tests passed`);
      console.log(chalk.green(`\n🧪 Test Results: ${result.passed}/${result.total} passed`));
      console.log(chalk.blue(`Duration: ${result.duration}ms`));

      if (result.coverage) {
        console.log(chalk.blue('\n📊 Coverage:'));
        console.log(chalk.white(`  Statements: ${result.coverage.statements}%`));
        console.log(chalk.white(`  Branches: ${result.coverage.branches}%`));
        console.log(chalk.white(`  Functions: ${result.coverage.functions}%`));
        console.log(chalk.white(`  Lines: ${result.coverage.lines}%`));
      }

      return result;
    } catch (error) {
      spinner.fail('Testing failed');
      this.logger.error('Test command failed:', error);
      throw error;
    }
  }

  async audit(appPath: string): Promise<AuditResult> {
    const spinner = ora('Running security audit...').start();

    try {
      const auditor = new SecurityAuditor();
      const result = await auditor.audit(appPath);

      spinner.succeed('Security audit completed');

      console.log(chalk.blue('\n🔐 Security Audit Results:'));
      console.log(chalk.white(`  Overall Score: ${result.score}/100`));
      console.log(chalk.white(`  Permissions: ${result.permissions.score}/10`));
      console.log(chalk.white(`  Quotas: ${result.quotas.score}/10`));
      console.log(chalk.white(`  Isolation: ${result.isolation.score}/10`));

      console.log(chalk.blue('\n📋 Issues Summary:'));
      console.log(chalk.white(`  Total: ${result.summary.total}`));
      console.log(chalk.red(`  Critical: ${result.summary.critical}`));
      console.log(chalk.yellow(`  High: ${result.summary.high}`));
      console.log(chalk.blue(`  Medium: ${result.summary.medium}`));
      console.log(chalk.gray(`  Low: ${result.summary.low}`));

      if (result.issues.length > 0) {
        console.log(chalk.blue('\n🚨 Issues Found:'));
        result.issues.forEach((issue) => {
          const color =
            issue.severity === 'critical'
              ? chalk.red
              : issue.severity === 'high'
                ? chalk.yellow
                : issue.severity === 'medium'
                  ? chalk.blue
                  : chalk.gray;

          console.log(color(`  [${issue.severity.toUpperCase()}] ${issue.title}`));
          console.log(chalk.white(`      ${issue.description}`));
          console.log(chalk.gray(`      Recommendation: ${issue.recommendation}`));
        });
      }

      if (result.score < 70) {
        console.error(
          chalk.red('\n❌ Security score too low. Please address issues before publishing.')
        );
        process.exit(1);
      }

      return result;
    } catch (error) {
      spinner.fail('Security audit failed');
      this.logger.error('Audit command failed:', error);
      throw error;
    }
  }

  async build(appPath: string): Promise<BuildResult> {
    const spinner = ora('Building app...').start();

    try {
      const builder = new AppBuilder();
      const result = await builder.build(appPath);

      if (!result.success) {
        spinner.fail('Build failed');
        console.error(chalk.red('\n❌ Build failed:'));
        result.errors.forEach((error) => {
          console.error(chalk.red(`  - ${error}`));
        });
        process.exit(1);
      }

      spinner.succeed('Build completed successfully');
      console.log(chalk.green('\n✅ Build completed successfully!'));
      console.log(chalk.blue(`Output: ${result.output}`));
      console.log(chalk.blue(`Size: ${(result.size / 1024).toFixed(2)} KB`));
      console.log(chalk.blue(`Duration: ${result.duration}ms`));

      if (result.warnings.length > 0) {
        console.warn(chalk.yellow('\n⚠️  Build warnings:'));
        result.warnings.forEach((warning) => {
          console.warn(chalk.yellow(`  - ${warning}`));
        });
      }

      return result;
    } catch (error) {
      spinner.fail('Build failed');
      this.logger.error('Build command failed:', error);
      throw error;
    }
  }

  async publish(appPath: string): Promise<PublishResult> {
    const spinner = ora('Publishing app...').start();

    try {
      // First run all checks
      await this.lint(path.join(appPath, 'manifest.json'));
      await this.test(appPath);
      await this.audit(appPath);
      await this.build(appPath);

      const publisher = new AppPublisher();
      const result = await publisher.publish(appPath);

      if (!result.success) {
        spinner.fail('Publish failed');
        console.error(chalk.red(`\n❌ Publish failed: ${result.message}`));
        process.exit(1);
      }

      spinner.succeed('App published successfully');
      console.log(chalk.green('\n✅ App published successfully!'));
      console.log(chalk.blue(`App ID: ${result.appId}`));
      console.log(chalk.blue(`Version: ${result.version}`));
      if (result.url) {
        console.log(chalk.blue(`URL: ${result.url}`));
      }

      return result;
    } catch (error) {
      spinner.fail('Publish failed');
      this.logger.error('Publish command failed:', error);
      throw error;
    }
  }

  async preview(appPath: string): Promise<void> {
    const spinner = ora('Starting preview server...').start();

    try {
      const previewer = new AppPreviewer();
      await previewer.start(appPath);

      spinner.succeed('Preview server started');
      console.log(chalk.green('\n✅ Preview server started!'));
      console.log(chalk.blue('URL: http://localhost:3000'));
      console.log(chalk.gray('Press Ctrl+C to stop'));

      // Keep the process running
      process.on('SIGINT', async () => {
        console.log(chalk.gray('\nStopping preview server...'));
        await previewer.stop();
        process.exit(0);
      });
    } catch (error) {
      spinner.fail('Preview failed');
      this.logger.error('Preview command failed:', error);
      throw error;
    }
  }

  async validate(appPath: string): Promise<void> {
    const spinner = ora('Validating app...').start();

    try {
      const manifestPath = path.join(appPath, 'manifest.json');
      const manifest = await fs.readJson(manifestPath);

      // Validate with version checker
      const validation = await this.versionChecker.validateCompatibility(manifest);

      if (!validation.valid) {
        spinner.fail('Validation failed');
        console.error(chalk.red('\n❌ Validation errors:'));
        validation.errors.forEach((error) => {
          console.error(chalk.red(`  - ${error}`));
        });
        process.exit(1);
      }

      if (validation.warnings.length > 0) {
        spinner.warn('Validation warnings found');
        console.warn(chalk.yellow('\n⚠️  Validation warnings:'));
        validation.warnings.forEach((warning) => {
          console.warn(chalk.yellow(`  - ${warning}`));
        });
      } else {
        spinner.succeed('App validation passed');
      }

      console.log(chalk.green('\n✅ App validation passed!'));
      console.log(chalk.blue('Compatibility:'));
      console.log(
        chalk.white(`  API Version: ${validation.compatibility.apiVersion ? '✅' : '❌'}`)
      );
      console.log(
        chalk.white(`  Platform Version: ${validation.compatibility.platformVersion ? '✅' : '❌'}`)
      );
      console.log(
        chalk.white(`  Dependencies: ${validation.compatibility.dependencies ? '✅' : '❌'}`)
      );
      console.log(
        chalk.white(`  Permissions: ${validation.compatibility.permissions ? '✅' : '❌'}`)
      );
    } catch (error) {
      spinner.fail('Validation failed');
      this.logger.error('Validate command failed:', error);
      throw error;
    }
  }
}

// Helper classes (simplified implementations)
class AppGenerator {
  constructor(private options: CreateOptions) {}

  async generate(): Promise<void> {
    // Implementation would create app structure
  }
}

class ManifestLinter {
  async lint(manifestPath: string): Promise<LintResult> {
    // Implementation would validate manifest
    return LintResultSchema.parse({
      valid: true,
      errors: [],
      warnings: [],
      summary: { total: 0, errors: 0, warnings: 0, info: 0 },
    });
  }
}

class MultiDimensionalTestRunner {
  async runTests(appPath: string): Promise<TestResult> {
    // Implementation would run tests
    return TestResultSchema.parse({
      passed: 10,
      failed: 0,
      total: 10,
      duration: 1000,
      results: [],
    });
  }
}

class SecurityAuditor {
  async audit(appPath: string): Promise<AuditResult> {
    // Implementation would run security audit
    return AuditResultSchema.parse({
      score: 85,
      issues: [],
      summary: { total: 0, critical: 0, high: 0, medium: 0, low: 0 },
      permissions: { score: 8, issues: [] },
      quotas: { score: 9, issues: [] },
      isolation: { score: 8, issues: [] },
    });
  }
}

class AppBuilder {
  async build(appPath: string): Promise<BuildResult> {
    // Implementation would build app
    return BuildResultSchema.parse({
      success: true,
      output: 'dist/app.js',
      size: 1024,
      duration: 500,
      warnings: [],
      errors: [],
    });
  }
}

class AppPublisher {
  async publish(appPath: string): Promise<PublishResult> {
    // Implementation would publish app
    return PublishResultSchema.parse({
      success: true,
      appId: 'app-123',
      version: '1.0.0',
      url: 'https://platform.aibos.com/apps/app-123',
      message: 'App published successfully',
    });
  }
}

class AppPreviewer {
  async start(appPath: string): Promise<void> {
    // Implementation would start preview server
  }

  async stop(): Promise<void> {
    // Implementation would stop preview server
  }
}
