# Deployment Retry Runbook

This runbook describes how to perform a fresh build/deploy attempt on the current code revision without introducing product feature changes.

## Prerequisites

Before attempting a retry, ensure you have:

1. **Node.js** installed (version 18 or higher recommended)
2. **pnpm** package manager installed (`npm install -g pnpm`)
3. **DFX** (Internet Computer SDK) installed and running
4. A stable internet connection
5. Sufficient disk space for node_modules and build artifacts

## Clean Build Steps

### Option 1: Using the Retry Script (Recommended)

**On Linux/macOS:**
