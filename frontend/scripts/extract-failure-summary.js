#!/usr/bin/env node
/**
 * Extract Failure Summary Script
 * 
 * Reads a build log file and extracts a minimal summary of the failure,
 * including the failing step/command and the final error block.
 * 
 * Usage: node extract-failure-summary.js <log-file-path>
 */

const fs = require('fs');
const path = require('path');

function extractFailureSummary(logFilePath) {
  if (!fs.existsSync(logFilePath)) {
    console.error(`Error: Log file not found: ${logFilePath}`);
    process.exit(1);
  }

  const logContent = fs.readFileSync(logFilePath, 'utf-8');
  const lines = logContent.split('\n');

  console.log('========================================');
  console.log('Build Failure Summary');
  console.log('========================================\n');

  // Find the failing step
  let failingStep = 'Unknown';
  let failureLineIndex = -1;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (line.includes('✗ FAILED:')) {
      failingStep = line.replace(/.*✗ FAILED:\s*/, '').trim();
      failureLineIndex = i;
      break;
    }
  }

  console.log('Failing Step:');
  console.log(`  ${failingStep}\n`);

  // Extract the error block (last 30 lines before the failure marker, or last 30 lines of file)
  const errorStartIndex = Math.max(0, failureLineIndex > 0 ? failureLineIndex - 30 : lines.length - 30);
  const errorEndIndex = failureLineIndex > 0 ? failureLineIndex + 10 : lines.length;
  const errorBlock = lines.slice(errorStartIndex, errorEndIndex).join('\n');

  console.log('Error Context (last ~30 lines before failure):');
  console.log('----------------------------------------');
  console.log(errorBlock);
  console.log('----------------------------------------\n');

  // Look for common error patterns
  const errorPatterns = [
    /Error:\s*(.+)/i,
    /ERROR\s*(.+)/i,
    /Failed to\s*(.+)/i,
    /Cannot\s*(.+)/i,
    /ENOENT:\s*(.+)/i,
    /Module not found:\s*(.+)/i,
    /Syntax\s*[Ee]rror:\s*(.+)/i,
  ];

  const detectedErrors = [];
  for (const line of lines) {
    for (const pattern of errorPatterns) {
      const match = line.match(pattern);
      if (match) {
        detectedErrors.push(match[0].trim());
      }
    }
  }

  if (detectedErrors.length > 0) {
    console.log('Detected Error Messages:');
    const uniqueErrors = [...new Set(detectedErrors)].slice(0, 5); // Show up to 5 unique errors
    uniqueErrors.forEach((err, idx) => {
      console.log(`  ${idx + 1}. ${err}`);
    });
    console.log('');
  }

  console.log('========================================');
  console.log('Full log file: ' + path.resolve(logFilePath));
  console.log('========================================\n');
  console.log('NOTE: This is only a summary. Please attach the full log file');
  console.log('      to your failure report for complete diagnostics.\n');
}

// Main execution
const args = process.argv.slice(2);

if (args.length === 0) {
  console.error('Usage: node extract-failure-summary.js <log-file-path>');
  console.error('Example: node extract-failure-summary.js build-logs/build-2026-02-09-20-58-32.log');
  process.exit(1);
}

const logFilePath = args[0];
extractFailureSummary(logFilePath);
