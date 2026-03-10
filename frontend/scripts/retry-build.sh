#!/bin/sh
# Retry Build Script (POSIX-compliant)
# Performs a clean frontend build with full logging for diagnostics

set -e  # Exit on error

# Create logs directory if it doesn't exist
mkdir -p build-logs

# Generate timestamp for log file
TIMESTAMP=$(date +"%Y-%m-%d-%H-%M-%S")
LOG_FILE="build-logs/build-${TIMESTAMP}.log"

echo "========================================" | tee "$LOG_FILE"
echo "Frontend Build Retry - $(date)" | tee -a "$LOG_FILE"
echo "========================================" | tee -a "$LOG_FILE"
echo "" | tee -a "$LOG_FILE"

# Capture environment information
echo "Environment Information:" | tee -a "$LOG_FILE"
echo "  OS: $(uname -s)" | tee -a "$LOG_FILE"
echo "  Node: $(node --version 2>&1 || echo 'Not found')" | tee -a "$LOG_FILE"
echo "  pnpm: $(pnpm --version 2>&1 || echo 'Not found')" | tee -a "$LOG_FILE"
echo "  DFX: $(dfx --version 2>&1 || echo 'Not found')" | tee -a "$LOG_FILE"
echo "" | tee -a "$LOG_FILE"

# Step 1: Clean previous build artifacts
echo "[Step 1/4] Cleaning previous build artifacts..." | tee -a "$LOG_FILE"
rm -rf dist node_modules .vite 2>&1 | tee -a "$LOG_FILE" || true
echo "  ✓ Clean complete" | tee -a "$LOG_FILE"
echo "" | tee -a "$LOG_FILE"

# Step 2: Install dependencies
echo "[Step 2/4] Installing dependencies..." | tee -a "$LOG_FILE"
if ! pnpm install 2>&1 | tee -a "$LOG_FILE"; then
    echo "  ✗ FAILED: pnpm install" | tee -a "$LOG_FILE"
    echo "" | tee -a "$LOG_FILE"
    echo "Build failed. Log saved to: $LOG_FILE" | tee -a "$LOG_FILE"
    exit 1
fi
echo "  ✓ Dependencies installed" | tee -a "$LOG_FILE"
echo "" | tee -a "$LOG_FILE"

# Step 3: Generate backend bindings
echo "[Step 3/4] Generating backend bindings..." | tee -a "$LOG_FILE"
if ! dfx generate backend 2>&1 | tee -a "$LOG_FILE"; then
    echo "  ✗ FAILED: dfx generate backend" | tee -a "$LOG_FILE"
    echo "" | tee -a "$LOG_FILE"
    echo "Build failed. Log saved to: $LOG_FILE" | tee -a "$LOG_FILE"
    exit 1
fi
echo "  ✓ Backend bindings generated" | tee -a "$LOG_FILE"
echo "" | tee -a "$LOG_FILE"

# Step 4: Build frontend
echo "[Step 4/4] Building frontend..." | tee -a "$LOG_FILE"
if ! pnpm run build:skip-bindings 2>&1 | tee -a "$LOG_FILE"; then
    echo "  ✗ FAILED: pnpm run build:skip-bindings" | tee -a "$LOG_FILE"
    echo "" | tee -a "$LOG_FILE"
    echo "Build failed. Log saved to: $LOG_FILE" | tee -a "$LOG_FILE"
    exit 1
fi
echo "  ✓ Frontend build complete" | tee -a "$LOG_FILE"
echo "" | tee -a "$LOG_FILE"

# Success
echo "========================================" | tee -a "$LOG_FILE"
echo "Build completed successfully!" | tee -a "$LOG_FILE"
echo "Log saved to: $LOG_FILE" | tee -a "$LOG_FILE"
echo "========================================" | tee -a "$LOG_FILE"
