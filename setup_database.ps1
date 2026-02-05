# Database Setup Script for StudentExpenseTracker

Write-Host "`n========================================" -ForegroundColor Cyan
Write-Host "  Setting up StudentExpenseTracker DB" -ForegroundColor Cyan
Write-Host "========================================`n" -ForegroundColor Cyan

# Step 1: Create Database
Write-Host "[1/3] Creating database..." -ForegroundColor Yellow
try {
    $cmd = 'CREATE DATABASE IF NOT EXISTS student_expense_tracker;'
    mysql -u root -pPunith@875 -e $cmd
    Write-Host "✓ Database created" -ForegroundColor Green
} catch {
    Write-Host "✗ Error: Could not connect to MySQL" -ForegroundColor Red
    Write-Host "Please check:" -ForegroundColor Yellow
    Write-Host "  1. MySQL is running" -ForegroundColor Yellow
    Write-Host "  2. Username is: root" -ForegroundColor Yellow
    Write-Host "  3. Password is: Punith@875" -ForegroundColor Yellow
    exit 1
}

# Step 2: Run Migrations
Write-Host "[2/3] Creating tables..." -ForegroundColor Yellow
try {
    $sqlFile = ".\backend\db\migrations\001_create_all_tables.sql"
    $sqlContent = Get-Content $sqlFile -Raw
    mysql -u root -pPunith@875 student_expense_tracker -e $sqlContent
    Write-Host "✓ Tables created" -ForegroundColor Green
} catch {
    Write-Host "✗ Error: Could not run migrations" -ForegroundColor Red
    exit 1
}

# Step 3: Verify Setup
Write-Host "[3/3] Verifying setup..." -ForegroundColor Yellow
try {
    $tables = mysql -u root -pPunith@875 student_expense_tracker -e "SELECT TABLE_NAME FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_SCHEMA='student_expense_tracker';"
    Write-Host "✓ Database verified" -ForegroundColor Green
} catch {
    Write-Host "✗ Error: Could not verify database" -ForegroundColor Red
    exit 1
}

Write-Host "`n========================================" -ForegroundColor Cyan
Write-Host "  Database setup complete!" -ForegroundColor Cyan
Write-Host "========================================`n" -ForegroundColor Cyan

Write-Host "Tables created:" -ForegroundColor Green
mysql -u root -pPunith@875 student_expense_tracker -e "SELECT TABLE_NAME FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_SCHEMA='student_expense_tracker';"

Write-Host "`nYou can now run:" -ForegroundColor Cyan
Write-Host "  .\start.ps1" -ForegroundColor Yellow
