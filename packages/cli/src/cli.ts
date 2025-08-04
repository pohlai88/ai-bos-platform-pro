#!/usr/bin/env node

import { Command } from 'commander';
import chalk from 'chalk';
import { AibosCLI } from './AibosCLI';

const program = new Command();

program
  .name('aibos')
  .description('AI-BOS Platform CLI - Build, test, and deploy apps')
  .version('1.0.0');

// Global options
program
  .option('-v, --verbose', 'Enable verbose output')
  .option('-q, --quiet', 'Suppress output')
  .option('-c, --config <path>', 'Path to config file')
  .option('-o, --output <path>', 'Output path')
  .option('-f, --format <format>', 'Output format (json, text, table)', 'text');

// Create command
program
  .command('create')
  .description('Create a new AI-BOS app')
  .argument('<template>', 'Template to use (editor, calculator, dashboard, etc.)')
  .option('-n, --name <name>', 'App name')
  .option('-d, --description <description>', 'App description')
  .option('-a, --author <author>', 'Author name')
  .option('-e, --email <email>', 'Author email')
  .option('--version <version>', 'App version', '1.0.0')
  .option('--api-version <version>', 'API version', '2024.1.0')
  .option('--permissions <permissions>', 'Comma-separated permissions')
  .action(async (template, options) => {
    try {
      const cli = new AibosCLI(program.opts());
      await cli.create(template, {
        name: options.name,
        description: options.description,
        author: options.author,
        email: options.email,
        version: options.version,
        apiVersion: options.apiVersion,
        permissions: options.permissions ? options.permissions.split(',') : [],
      });
    } catch (error) {
      console.error(chalk.red('Error:'), error);
      process.exit(1);
    }
  });

// Lint command
program
  .command('lint')
  .description('Lint app manifest and code')
  .argument('[path]', 'Path to app directory', '.')
  .action(async (path) => {
    try {
      const cli = new AibosCLI(program.opts());
      await cli.lint(`${path}/manifest.json`);
    } catch (error) {
      console.error(chalk.red('Error:'), error);
      process.exit(1);
    }
  });

// Test command
program
  .command('test')
  .description('Run multi-dimensional tests')
  .argument('[path]', 'Path to app directory', '.')
  .option('--coverage', 'Generate coverage report')
  .option('--watch', 'Watch mode')
  .action(async (path, options) => {
    try {
      const cli = new AibosCLI(program.opts());
      await cli.test(path);
    } catch (error) {
      console.error(chalk.red('Error:'), error);
      process.exit(1);
    }
  });

// Audit command
program
  .command('audit')
  .description('Run security audit')
  .argument('[path]', 'Path to app directory', '.')
  .option('--fix', 'Automatically fix issues')
  .option('--report <format>', 'Report format (json, html, pdf)', 'text')
  .action(async (path, options) => {
    try {
      const cli = new AibosCLI(program.opts());
      await cli.audit(path);
    } catch (error) {
      console.error(chalk.red('Error:'), error);
      process.exit(1);
    }
  });

// Build command
program
  .command('build')
  .description('Build app for production')
  .argument('[path]', 'Path to app directory', '.')
  .option('--optimize', 'Enable optimizations')
  .option('--analyze', 'Generate bundle analysis')
  .action(async (path, options) => {
    try {
      const cli = new AibosCLI(program.opts());
      await cli.build(path);
    } catch (error) {
      console.error(chalk.red('Error:'), error);
      process.exit(1);
    }
  });

// Publish command
program
  .command('publish')
  .description('Publish app to AI-BOS platform')
  .argument('[path]', 'Path to app directory', '.')
  .option('--dry-run', 'Dry run without publishing')
  .option('--force', 'Force publish even with warnings')
  .action(async (path, options) => {
    try {
      const cli = new AibosCLI(program.opts());
      await cli.publish(path);
    } catch (error) {
      console.error(chalk.red('Error:'), error);
      process.exit(1);
    }
  });

// Preview command
program
  .command('preview')
  .description('Start preview server')
  .argument('[path]', 'Path to app directory', '.')
  .option('-p, --port <port>', 'Port number', '3000')
  .option('--host <host>', 'Host address', 'localhost')
  .action(async (path, options) => {
    try {
      const cli = new AibosCLI(program.opts());
      await cli.preview(path);
    } catch (error) {
      console.error(chalk.red('Error:'), error);
      process.exit(1);
    }
  });

// Validate command
program
  .command('validate')
  .description('Validate app compatibility')
  .argument('[path]', 'Path to app directory', '.')
  .option('--strict', 'Strict validation mode')
  .action(async (path, options) => {
    try {
      const cli = new AibosCLI(program.opts());
      await cli.validate(path);
    } catch (error) {
      console.error(chalk.red('Error:'), error);
      process.exit(1);
    }
  });

// Info command
program
  .command('info')
  .description('Show platform information')
  .action(() => {
    console.log(chalk.blue('AI-BOS Platform Information:'));
    console.log(chalk.white('  Version: 2024.1.0'));
    console.log(chalk.white('  API Versions: 2024.1.0, 2024.0.0'));
    console.log(chalk.white('  Supported Templates: editor, calculator, dashboard, chart, form'));
    console.log(chalk.white('  Documentation: https://docs.aibos.com'));
  });

// Help command
program
  .command('help')
  .description('Show help information')
  .action(() => {
    console.log(chalk.blue('AI-BOS CLI Help:'));
    console.log(chalk.white('\nAvailable commands:'));
    console.log(chalk.white('  create     Create a new app'));
    console.log(chalk.white('  lint       Lint app manifest and code'));
    console.log(chalk.white('  test       Run multi-dimensional tests'));
    console.log(chalk.white('  audit      Run security audit'));
    console.log(chalk.white('  build      Build app for production'));
    console.log(chalk.white('  publish    Publish app to platform'));
    console.log(chalk.white('  preview    Start preview server'));
    console.log(chalk.white('  validate   Validate app compatibility'));
    console.log(chalk.white('  info       Show platform information'));
    console.log(chalk.white('  help       Show this help'));
  });

// Error handling
program.exitOverride();

try {
  program.parse();
} catch (error) {
  if (error.code === 'commander.help') {
    program.help();
  } else {
    console.error(chalk.red('Error:'), error.message);
    process.exit(1);
  }
}
