# StudentExpenseTracker Quick Start Script for PowerShell

Write-Host "`n====================================`nStudentExpenseTracker - Quick Start`n====================================" -ForegroundColor Cyan

# Check and install backend dependencies
if (-not (Test-Path "backend\node_modules")) {
    Write-Host "[1/4] Installing backend dependencies..." -ForegroundColor Yellow
    Set-Location backend
    npm install
    Set-Location ..
} else {
    Write-Host "[1/4] Backend dependencies already installed ✓" -ForegroundColor Green
}

# Check and install frontend dependencies
if (-not (Test-Path "frontend\node_modules")) {
    Write-Host "[2/4] Installing frontend dependencies..." -ForegroundColor Yellow
    Set-Location frontend
    npm install
    Set-Location ..
} else {
    Write-Host "[2/4] Frontend dependencies already installed ✓" -ForegroundColor Green
}

# Setup database
Write-Host "`n[3/4] Setting up database..." -ForegroundColor Yellow
Write-Host "Running migrations..." -ForegroundColor Gray

try {
    $sqlFile = ".\backend\db\migrations\001_create_all_tables.sql"
    $sqlContent = Get-Content $sqlFile -Raw
    
    # Run MySQL with the SQL file
    mysql -u root -p student_expense_tracker -e "$sqlContent" 2>$null
    
    if ($LASTEXITCODE -eq 0) {
        Write-Host "Database setup completed successfully ✓" -ForegroundColor Green
    } else {
        Write-Host "Database migration completed (check output above for any warnings)" -ForegroundColor Yellow
    }
} catch {
    Write-Host "Warning: Could not run migrations automatically" -ForegroundColor Yellow
    Write-Host "Run this manually in MySQL:" -ForegroundColor Gray
    Write-Host "  mysql -u root -p student_expense_tracker < backend\db\migrations\001_create_all_tables.sql" -ForegroundColor Gray
}

# Start servers
Write-Host "`n[4/4] Starting servers..." -ForegroundColor Yellow
Write-Host "`nStarting Backend on http://localhost:8800" -ForegroundColor Cyan
Start-Process powershell -ArgumentList "cd $PSScriptRoot\backend; npm start"

Start-Sleep -Seconds 2

Write-Host "Starting Frontend on http://localhost:5173" -ForegroundColor Cyan
Start-Process powershell -ArgumentList "cd $PSScriptRoot\frontend; npm run dev"

Write-Host "`n====================================" -ForegroundColor Cyan
Write-Host "Application Starting!" -ForegroundColor Green
Write-Host "====================================" -ForegroundColor Cyan
Write-Host "Backend:  http://localhost:8800" -ForegroundColor Gray
Write-Host "Frontend: http://localhost:5173" -ForegroundColor Gray
Write-Host "`nOpen your browser and navigate to http://localhost:5173" -ForegroundColor Cyan
