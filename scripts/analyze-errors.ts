import { execSync } from 'child_process';
import fs from 'fs';

try {
  // Run TypeScript compiler and capture output
  const output = execSync('pnpm exec tsc --noEmit --pretty', { 
    encoding: 'utf8',
    stdio: ['pipe', 'pipe', 'pipe']
  });

  // Parse errors
  const lines = output.split('\n');
  const errors: Array<{file: string, line: number, message: string, code: string}> = [];
  
  for (const line of lines) {
    const match = line.match(/(.+):(\d+):(\d+)\s*-\s*error\s+(TS\d+):\s*(.+)/);
    if (match) {
      errors.push({
        file: match[1],
        line: parseInt(match[2]),
        message: match[5],
        code: match[4]
      });
    }
  }

  // Group by error code
  const errorCounts: Record<string, number> = {};
  const fileCounts: Record<string, number> = {};
  
  for (const error of errors) {
    errorCounts[error.code] = (errorCounts[error.code] || 0) + 1;
    fileCounts[error.file] = (fileCounts[error.file] || 0) + 1;
  }

  // Sort by frequency
  const sortedErrorCodes = Object.entries(errorCounts)
    .sort(([,a], [,b]) => b - a)
    .slice(0, 10);

  const sortedFiles = Object.entries(fileCounts)
    .sort(([,a], [,b]) => b - a)
    .slice(0, 10);

  console.log(`\n📊 TypeScript Error Analysis`);
  console.log(`Total Errors: ${errors.length}`);
  console.log(`Files with Errors: ${Object.keys(fileCounts).length}\n`);

  console.log(`🔍 Top 10 Error Types:`);
  sortedErrorCodes.forEach(([code, count]) => {
    console.log(`  ${code}: ${count} errors`);
  });

  console.log(`\n📁 Top 10 Files with Most Errors:`);
  sortedFiles.forEach(([file, count]) => {
    console.log(`  ${file}: ${count} errors`);
  });

  // Save detailed report
  const report = {
    summary: {
      totalErrors: errors.length,
      filesWithErrors: Object.keys(fileCounts).length,
      topErrorCodes: sortedErrorCodes,
      topFiles: sortedFiles
    },
    allErrors: errors
  };

  fs.writeFileSync('error-analysis.json', JSON.stringify(report, null, 2));
  console.log(`\n📄 Detailed report saved to error-analysis.json`);

} catch (error) {
  console.error('Failed to analyze errors:', error);
} 