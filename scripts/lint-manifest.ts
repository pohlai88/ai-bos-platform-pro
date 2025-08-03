#!/usr/bin/env node

import fs from 'fs';
import path from 'path';

console.log('🔍 AI-BOS Manifest Linter');
console.log('==========================\n');

interface LintResult {
    success: boolean;
    errors: string[];
    warnings: string[];
    filesChecked: number;
}



function validateManifestFile(filePath: string): string[] {
    const errors: string[] = [];

    try {
        const content = fs.readFileSync(filePath, 'utf-8');
        const manifest = JSON.parse(content);

        // Basic structure validation
        if (typeof manifest !== 'object' || manifest === null) {
            errors.push('Manifest must be a valid JSON object');
            return errors;
        }

        // Check for required top-level properties
        const requiredProps = ['version', 'type', 'metadata'];
        for (const prop of requiredProps) {
            if (!(prop in manifest)) {
                errors.push(`Missing required property: ${prop}`);
            }
        }

        // Validate version format
        if (manifest.version && typeof manifest.version !== 'string') {
            errors.push('Version must be a string');
        }

        // Validate type
        if (manifest.type && !['ui', 'db', 'logic', 'security', 'ref'].includes(manifest.type)) {
            errors.push('Type must be one of: ui, db, logic, security, ref');
        }

        // Validate metadata structure
        if (manifest.metadata && typeof manifest.metadata !== 'object') {
            errors.push('Metadata must be an object');
        }

        // Check for circular references (basic check)
        const jsonString = JSON.stringify(manifest);
        if (jsonString.length > 1000000) { // 1MB limit
            errors.push('Manifest file too large (potential circular reference)');
        }

    } catch (error) {
        if (error instanceof SyntaxError) {
            errors.push(`Invalid JSON: ${error.message}`);
        } else {
            errors.push(`File read error: ${error instanceof Error ? error.message : 'Unknown error'}`);
        }
    }

    return errors;
}

function findManifestFiles(dir: string): string[] {
    const manifestFiles: string[] = [];

    function scanDirectory(currentDir: string) {
        const items = fs.readdirSync(currentDir);

        for (const item of items) {
            const fullPath = path.join(currentDir, item);
            const stat = fs.statSync(fullPath);

            if (stat.isDirectory()) {
                scanDirectory(fullPath);
            } else if (item.endsWith('.json') && (item.includes('manifest') || item.includes('schema'))) {
                manifestFiles.push(fullPath);
            }
        }
    }

    scanDirectory(dir);
    return manifestFiles;
}

async function lintManifests(): Promise<LintResult> {
    const result: LintResult = {
        success: true,
        errors: [],
        warnings: [],
        filesChecked: 0
    };

    try {
        const manifestsDir = path.join(process.cwd(), 'manifests');

        if (!fs.existsSync(manifestsDir)) {
            result.errors.push('Manifests directory not found');
            return result;
        }

        console.log('📁 Scanning manifest files...\n');

        const manifestFiles = findManifestFiles(manifestsDir);
        result.filesChecked = manifestFiles.length;

        if (manifestFiles.length === 0) {
            result.warnings.push('No manifest files found');
            return result;
        }

        console.log(`Found ${manifestFiles.length} manifest files\n`);

        for (const filePath of manifestFiles) {
            const relativePath = path.relative(process.cwd(), filePath);
            console.log(`🔍 Checking: ${relativePath}`);

            const errors = validateManifestFile(filePath);

            if (errors.length > 0) {
                console.log(`❌ ${errors.length} error(s) found:`);
                errors.forEach(error => console.log(`   - ${error}`));
                result.errors.push(...errors.map(error => `${relativePath}: ${error}`));
                result.success = false;
            } else {
                console.log('✅ Valid');
            }
            console.log('');
        }

        // Check for missing required manifests
        const requiredManifests = [
            'manifests/ui/app.manifest.json',
            'manifests/ui/app.manifest.schema.json',
            'manifests/security/policies.json'
        ];

        for (const required of requiredManifests) {
            if (!fs.existsSync(required)) {
                result.warnings.push(`Missing recommended manifest: ${required}`);
            }
        }

        console.log('📊 Lint Summary');
        console.log('==============');
        console.log(`Files checked: ${result.filesChecked}`);
        console.log(`Errors: ${result.errors.length}`);
        console.log(`Warnings: ${result.warnings.length}`);

        if (result.success) {
            console.log('✅ All manifests are valid!');
        } else {
            console.log('❌ Manifest validation failed');
        }

        if (result.warnings.length > 0) {
            console.log('\n⚠️  Warnings:');
            result.warnings.forEach(warning => console.log(`  - ${warning}`));
        }

    } catch (error) {
        console.error('💥 Lint script failed:', error);
        result.success = false;
        result.errors.push(`Script error: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }

    return result;
}

// Run lint if called directly
if (require.main === module) {
    lintManifests().then(result => {
        process.exit(result.success ? 0 : 1);
    }).catch(error => {
        console.error('💥 Fatal error:', error);
        process.exit(1);
    });
}

export { lintManifests, validateManifestFile };
export type { LintResult };
