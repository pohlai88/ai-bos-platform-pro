import { execSync } from 'child_process';
import fs from 'fs';

interface ErrorInfo {
  file: string;
  line: number;
  column: number;
  code: string;
  message: string;
}

interface ErrorAnalysis {
  totalErrors: number;
  filesWithErrors: number;
  errorCodeFrequency: Record<string, number>;
  fileErrorFrequency: Record<string, number>;
  topErrorCodes: Array<[string, number]>;
  topFiles: Array<[string, number]>;
  errorsByCode: Record<string, ErrorInfo[]>;
}

function analyzeTypeScriptErrors(): ErrorAnalysis {
  try {
    // Run TypeScript compiler
    const output = execSync('pnpm exec tsc --noEmit --pretty', { 
      encoding: 'utf8',
      stdio: ['pipe', 'pipe', 'pipe']
    });

    const errors: ErrorInfo[] = [];
    const lines = output.split('\n');

    // Parse error lines
    for (const line of lines) {
      const match = line.match(/(.+):(\d+):(\d+)\s*-\s*error\s+(TS\d+):\s*(.+)/);
      if (match) {
        errors.push({
          file: match[1],
          line: parseInt(match[2]),
          column: parseInt(match[3]),
          code: match[4],
          message: match[5]
        });
      }
    }

    // Analyze errors
    const errorCodeFrequency: Record<string, number> = {};
    const fileErrorFrequency: Record<string, number> = {};
    const errorsByCode: Record<string, ErrorInfo[]> = {};

    for (const error of errors) {
      // Count by error code
      errorCodeFrequency[error.code] = (errorCodeFrequency[error.code] || 0) + 1;
      
      // Count by file
      fileErrorFrequency[error.file] = (fileErrorFrequency[error.file] || 0) + 1;
      
      // Group by error code
      if (!errorsByCode[error.code]) {
        errorsByCode[error.code] = [];
      }
      errorsByCode[error.code].push(error);
    }

    // Sort by frequency
    const topErrorCodes = Object.entries(errorCodeFrequency)
      .sort(([,a], [,b]) => b - a)
      .slice(0, 10);

    const topFiles = Object.entries(fileErrorFrequency)
      .sort(([,a], [,b]) => b - a)
      .slice(0, 10);

    return {
      totalErrors: errors.length,
      filesWithErrors: Object.keys(fileErrorFrequency).length,
      errorCodeFrequency,
      fileErrorFrequency,
      topErrorCodes,
      topFiles,
      errorsByCode
    };

  } catch (error) {
    console.error('Failed to analyze TypeScript errors:', error);
    return {
      totalErrors: 0,
      filesWithErrors: 0,
      errorCodeFrequency: {},
      fileErrorFrequency: {},
      topErrorCodes: [],
      topFiles: [],
      errorsByCode: {}
    };
  }
}

function printAnalysis(analysis: ErrorAnalysis): void {
  console.log('\n🚀 **AI-Era TypeScript Error Analysis**\n');
  
  console.log(`📊 **Summary**`);
  console.log(`Total Errors: ${analysis.totalErrors}`);
  console.log(`Files with Errors: ${analysis.filesWithErrors}\n`);

  console.log(`🔍 **Top 10 Error Types (Most Common)**`);
  analysis.topErrorCodes.forEach(([code, count], index) => {
    const percentage = ((count / analysis.totalErrors) * 100).toFixed(1);
    console.log(`  ${index + 1}. ${code}: ${count} errors (${percentage}%)`);
  });

  console.log(`\n📁 **Top 10 Files with Most Errors**`);
  analysis.topFiles.forEach(([file, count], index) => {
    const percentage = ((count / analysis.totalErrors) * 100).toFixed(1);
    console.log(`  ${index + 1}. ${file}: ${count} errors (${percentage}%)`);
  });

  // Show sample errors for top error codes
  console.log(`\n🔧 **Sample Errors by Type**`);
  analysis.topErrorCodes.slice(0, 5).forEach(([code, count]) => {
    console.log(`\n**${code}** (${count} errors):`);
    const samples = analysis.errorsByCode[code].slice(0, 3);
    samples.forEach(error => {
      console.log(`  - ${error.file}:${error.line}: ${error.message}`);
    });
  });

  // Save detailed report
  const report = {
    timestamp: new Date().toISOString(),
    analysis,
    recommendations: generateRecommendations(analysis)
  };

  fs.writeFileSync('error-analysis-detailed.json', JSON.stringify(report, null, 2));
  console.log(`\n📄 Detailed report saved to error-analysis-detailed.json`);
}

function generateRecommendations(analysis: ErrorAnalysis): string[] {
  const recommendations: string[] = [];

  // Analyze error patterns and provide recommendations
  if (analysis.errorCodeFrequency['TS2304']) {
    recommendations.push('🔧 TS2304 (Cannot find name): Likely missing imports or undefined variables - focus on import statements');
  }

  if (analysis.errorCodeFrequency['TS2339']) {
    recommendations.push('🔧 TS2339 (Property does not exist): Likely missing properties or wrong object types - check interface definitions');
  }

  if (analysis.errorCodeFrequency['TS2322']) {
    recommendations.push('🔧 TS2322 (Type assignment): Likely type mismatches - check return types and assignments');
  }

  if (analysis.errorCodeFrequency['TS2345']) {
    recommendations.push('🔧 TS2345 (Argument type): Likely wrong parameter types - check function signatures');
  }

  // File-specific recommendations
  const testFiles = analysis.topFiles.filter(([file]) => file.includes('.test.'));
  if (testFiles.length > 0) {
    recommendations.push('🧪 Test files have many errors - consider fixing test utilities and mocks');
  }

  const vscodeFiles = analysis.topFiles.filter(([file]) => file.includes('vscode-extension'));
  if (vscodeFiles.length > 0) {
    recommendations.push('🔌 VSCode extension has errors - check VS Code API imports and types');
  }

  return recommendations;
}

// Run the analysis
const analysis = analyzeTypeScriptErrors();
printAnalysis(analysis);

// Print recommendations
console.log(`\n💡 **AI-Era Recommendations**`);
const recommendations = generateRecommendations(analysis);
recommendations.forEach((rec, index) => {
  console.log(`  ${index + 1}. ${rec}`);
});

console.log(`\n🎯 **Next Steps**`);
console.log(`1. Focus on the top 3 error types (${analysis.topErrorCodes.slice(0, 3).map(([code]) => code).join(', ')})`);
console.log(`2. Target the top 5 files with most errors`);
console.log(`3. Use pattern-based fixes for common error types`);
console.log(`4. Run automated tools (ts-morph, Prettier) for bulk fixes`); 