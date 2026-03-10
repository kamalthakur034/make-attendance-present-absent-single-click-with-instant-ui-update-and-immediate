# Retry Build Script (PowerShell)
# Performs a clean frontend build with full logging for diagnostics

$ErrorActionPreference = "Stop"

# Create logs directory if it doesn't exist
New-Item -ItemType Directory -Force -Path "build-logs" | Out-Null

# Generate timestamp for log file
$timestamp = Get-Date -Format "yyyy-MM-dd-HH-mm-ss"
$logFile = "build-logs/build-$timestamp.log"

function Write-Log {
    param([string]$message)
    Write-Host $message
    Add-Content -Path $logFile -Value $message
}

Write-Log "========================================"
Write-Log "Frontend Build Retry - $(Get-Date)"
Write-Log "========================================"
Write-Log ""

# Capture environment information
Write-Log "Environment Information:"
Write-Log "  OS: $([System.Environment]::OSVersion.VersionString)"
try { Write-Log "  Node: $(node --version)" } catch { Write-Log "  Node: Not found" }
try { Write-Log "  pnpm: $(pnpm --version)" } catch { Write-Log "  pnpm: Not found" }
try { Write-Log "  DFX: $(dfx --version)" } catch { Write-Log "  DFX: Not found" }
Write-Log ""

# Step 1: Clean previous build artifacts
Write-Log "[Step 1/4] Cleaning previous build artifacts..."
try {
    Remove-Item -Path "dist" -Recurse -Force -ErrorAction SilentlyContinue
    Remove-Item -Path "node_modules" -Recurse -Force -ErrorAction SilentlyContinue
    Remove-Item -Path ".vite" -Recurse -Force -ErrorAction SilentlyContinue
    Write-Log "  ✓ Clean complete"
} catch {
    Write-Log "  ! Warning: Some files could not be cleaned"
}
Write-Log ""

# Step 2: Install dependencies
Write-Log "[Step 2/4] Installing dependencies..."
try {
    $output = pnpm install 2>&1 | Out-String
    Add-Content -Path $logFile -Value $output
    Write-Host $output
    Write-Log "  ✓ Dependencies installed"
} catch {
    Write-Log "  ✗ FAILED: pnpm install"
    Write-Log ""
    Write-Log "Build failed. Log saved to: $logFile"
    exit 1
}
Write-Log ""

# Step 3: Generate backend bindings
Write-Log "[Step 3/4] Generating backend bindings..."
try {
    $output = dfx generate backend 2>&1 | Out-String
    Add-Content -Path $logFile -Value $output
    Write-Host $output
    Write-Log "  ✓ Backend bindings generated"
} catch {
    Write-Log "  ✗ FAILED: dfx generate backend"
    Write-Log ""
    Write-Log "Build failed. Log saved to: $logFile"
    exit 1
}
Write-Log ""

# Step 4: Build frontend
Write-Log "[Step 4/4] Building frontend..."
try {
    $output = pnpm run build:skip-bindings 2>&1 | Out-String
    Add-Content -Path $logFile -Value $output
    Write-Host $output
    Write-Log "  ✓ Frontend build complete"
} catch {
    Write-Log "  ✗ FAILED: pnpm run build:skip-bindings"
    Write-Log ""
    Write-Log "Build failed. Log saved to: $logFile"
    exit 1
}
Write-Log ""

# Success
Write-Log "========================================"
Write-Log "Build completed successfully!"
Write-Log "Log saved to: $logFile"
Write-Log "========================================"
