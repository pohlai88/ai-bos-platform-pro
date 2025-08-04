import { Project, SyntaxKind } from 'ts-morph';

const project = new Project({
  tsConfigFilePath: 'tsconfig.json',
});

const files = project.getSourceFiles(['**/*.ts', '**/*.tsx']);

let fixedFiles = 0;

files.forEach((file) => {
  let hasChanges = false;

  // Fix logger references that weren't properly replaced
  file.getDescendantsOfKind(SyntaxKind.Identifier).forEach((id) => {
    if (id.getText() === 'logger') {
      const parent = id.getParent();
      if (parent && parent.getKind() === SyntaxKind.PropertyAccessExpression) {
        const pa = parent as any;
        const method = pa.getName();
        if (['error', 'info', 'warn', 'debug', 'log'].includes(method)) {
          pa.replaceWithText(`console.${method}`);
          hasChanges = true;
        }
      }
    }
  });

  // Fix variable references that were broken
  file.getDescendantsOfKind(SyntaxKind.Identifier).forEach((id) => {
    const text = id.getText();
    if (text === 'timestamp' || text === 'errorMessage' || text === 'stack') {
      const parent = id.getParent();
      if (parent && parent.getKind() === SyntaxKind.ObjectLiteralExpression) {
        // This is likely a shorthand property that needs fixing
        const grandParent = parent.getParent();
        if (grandParent && grandParent.getKind() === SyntaxKind.PropertyAssignment) {
          const pa = grandParent as any;
          const name = pa.getName();
          if (name === text) {
            pa.setInitializer(`"${text}"`);
            hasChanges = true;
          }
        }
      }
    }
  });

  // Fix _stack references to stack
  file.getDescendantsOfKind(SyntaxKind.PropertyAccessExpression).forEach((pa) => {
    const text = pa.getText();
    if (text.includes('._stack')) {
      pa.replaceWithText(text.replace('._stack', '.stack'));
      hasChanges = true;
    }
  });

  if (hasChanges) {
    fixedFiles++;
  }
});

project.saveSync();

console.log(`Fixed logger issues in ${fixedFiles} files!`);
