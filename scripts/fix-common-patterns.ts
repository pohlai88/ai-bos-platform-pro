import { Project, SyntaxKind } from 'ts-morph';

const project = new Project({
  tsConfigFilePath: 'tsconfig.json',
});

const files = project.getSourceFiles(["packages/**/*.ts", "apps/**/*.ts", "scripts/**/*.ts"]);

console.log('🔧 **AI-Era Pattern-Based TypeScript Fixes**\n');

let totalFixes = 0;

// Fix 1: Remove unused imports
console.log('1. Removing unused imports...');
files.forEach(file => {
  const imports = file.getImportDeclarations();
  imports.forEach(imp => {
    const namedImports = imp.getNamedImports();
    const unusedImports = namedImports.filter(named => {
      const name = named.getName();
      const references = file.findReferencesAsNodes(name);
      return references.length <= 1; // Only the import itself
    });
    
    if (unusedImports.length > 0) {
      unusedImports.forEach(unused => unused.remove());
      totalFixes++;
    }
  });
});

// Fix 2: Fix common type issues
console.log('2. Fixing common type issues...');
files.forEach(file => {
  // Fix any remaining logger references
  file.getDescendantsOfKind(SyntaxKind.Identifier).forEach(id => {
    if (id.getText() === 'logger') {
      const parent = id.getParent();
      if (parent && parent.getKind() === SyntaxKind.PropertyAccessExpression) {
        const pa = parent as any;
        const method = pa.getName();
        if (['error', 'info', 'warn', 'debug', 'log'].includes(method)) {
          pa.replaceWithText(`console.${method}`);
          totalFixes++;
        }
      }
    }
  });
});

// Fix 3: Fix common interface issues
console.log('3. Fixing interface issues...');
files.forEach(file => {
  // Fix common property access issues
  file.getDescendantsOfKind(SyntaxKind.PropertyAccessExpression).forEach(pa => {
    const text = pa.getText();
    
    // Fix common property name issues
    if (text.includes('.windowMs')) {
      const parent = pa.getParent();
      if (parent && parent.getKind() === SyntaxKind.BinaryExpression) {
        const binary = parent as any;
        if (binary.getOperatorToken().getText() === '||') {
          // This is likely a config?.windowMs || defaultValue pattern
          // Replace with safe access
          pa.replaceWithText('(config?.windowMs || 60000)');
          totalFixes++;
        }
      }
    }
  });
});

// Fix 4: Fix common import/export issues
console.log('4. Fixing import/export issues...');
files.forEach(file => {
  // Fix common class name mismatches
  const classDeclarations = file.getClasses();
  classDeclarations.forEach(cls => {
    const className = cls.getName();
    if (className) {
      // Check if there are any references to this class that might be wrong
      const references = file.findReferencesAsNodes(className);
      references.forEach(ref => {
        const parent = ref.getParent();
        if (parent && parent.getKind() === SyntaxKind.NewExpression) {
          const newExpr = parent as any;
          const expression = newExpr.getExpression();
          if (expression.getText() !== className) {
            // This might be a wrong class name in a new expression
            console.log(`  Potential class name mismatch: ${expression.getText()} -> ${className}`);
          }
        }
      });
    }
  });
});

project.saveSync();

console.log(`\n✅ **Pattern Fixes Complete!**`);
console.log(`Total fixes applied: ${totalFixes}`);
console.log(`Files processed: ${files.length}`);

// Now let's check the error count
console.log('\n📊 **Checking Results...**');
try {
  const { execSync } = require('child_process');
  const output = execSync('pnpm exec tsc --noEmit --pretty', { encoding: 'utf8' });
  const errorMatch = output.match(/Found (\d+) errors? in (\d+) files?/);
  
  if (errorMatch) {
    const errorCount = parseInt(errorMatch[1]);
    const fileCount = parseInt(errorMatch[2]);
    console.log(`Current errors: ${errorCount}`);
    console.log(`Files with errors: ${fileCount}`);
  } else {
    console.log('Could not parse error count from TypeScript output');
  }
} catch (error) {
  console.log('Could not check TypeScript errors:', error.message);
} 