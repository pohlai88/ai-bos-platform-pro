import { Project, SyntaxKind, SourceFile } from 'ts-morph';

const project = new Project({
  tsConfigFilePath: 'tsconfig.json',
});

const files = project.getSourceFiles(['packages/**/*.ts', 'scripts/**/*.ts']);

files.forEach((file) => {
  // Remove all @aibos/logger imports
  file.getImportDeclarations().forEach((imp) => {
    if (imp.getModuleSpecifierValue().includes('@aibos/logger')) {
      imp.remove();
    }
  });

  // Replace logger property declarations with console
  file.getVariableDeclarations().forEach((v) => {
    if (v.getName() === 'logger') {
      v.remove();
    }
  });

  // Only process class declarations if present
  if (file instanceof SourceFile) {
    file.getClasses().forEach((cls) => {
      cls.getInstanceProperties().forEach((prop) => {
        if (prop.getName() === 'logger') {
          prop.remove();
        }
      });
    });
  }

  // Replace logger.method(...) with console.method(...)
  file.getDescendantsOfKind(SyntaxKind.PropertyAccessExpression).forEach((pa) => {
    const text = pa.getText();
    if (text.startsWith('logger.')) {
      const method = pa.getName();
      pa.replaceWithText('console.' + method);
    }
  });
});

project.saveSync();

console.log('Logger refactor complete!');
