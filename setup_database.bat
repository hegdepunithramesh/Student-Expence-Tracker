@echo off
REM Database Setup Script for StudentExpenseTracker

echo.
echo ========================================
echo   Setting up StudentExpenseTracker DB
echo ========================================
echo.

echo [1/3] Creating database...
mysql -u root -pPunith@875 -e "CREATE DATABASE IF NOT EXISTS student_expense_tracker;"

if %ERRORLEVEL% neq 0 (
    echo Error: Could not connect to MySQL
    echo Please check:
    echo   1. MySQL is running
    echo   2. Username is: root
    echo   3. Password is: Punith@875
    pause
    exit /b 1
)

echo [2/3] Creating tables...
mysql -u root -pPunith@875 student_expense_tracker < backend\db\migrations\001_create_all_tables.sql

if %ERRORLEVEL% neq 0 (
    echo Error: Could not run migrations
    pause
    exit /b 1
)

echo [3/3] Verifying setup...
mysql -u root -pPunith@875 student_expense_tracker -e "SHOW TABLES;"

echo.
echo ========================================
echo   Database setup complete!
echo ========================================
echo.
echo Tables created:
mysql -u root -pPunith@875 student_expense_tracker -e "SELECT TABLE_NAME FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_SCHEMA='student_expense_tracker';"

echo.
echo You can now run:
echo   .\start.ps1
echo.
pause
