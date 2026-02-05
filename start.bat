@echo off
REM StudentExpenseTracker Quick Start Script for Windows

echo.
echo ====================================
echo StudentExpenseTracker - Quick Start
echo ====================================
echo.

REM Check if node_modules exist
if not exist "backend\node_modules" (
    echo [1/4] Installing backend dependencies...
    cd backend
    call npm install
    cd ..
) else (
    echo [1/4] Backend dependencies already installed ✓
)

if not exist "frontend\node_modules" (
    echo [2/4] Installing frontend dependencies...
    cd frontend
    call npm install
    cd ..
) else (
    echo [2/4] Frontend dependencies already installed ✓
)

echo.
echo [3/4] Setting up database...
echo Please enter your MySQL password when prompted
echo (If you haven't created the database, run this command in MySQL first:)
echo CREATE DATABASE IF NOT EXISTS dbmsproject;
echo.

mysql -u root -p dbmsproject < backend\db\migrations\001_create_all_tables.sql

if %errorlevel% neq 0 (
    echo.
    echo Warning: Database migration may have failed. Check the error above.
    echo You can manually run the migration with:
    echo   mysql -u root -p student_expense_tracker ^< backend\db\migrations\001_create_all_tables.sql
)

echo.
echo [4/4] Starting the application...
echo.
echo Starting Backend on http://localhost:8800
start "Backend Server" cmd /k "cd backend && npm start"

echo.
timeout /t 2
echo Starting Frontend on http://localhost:5173
start "Frontend Server" cmd /k "cd frontend && npm run dev"

echo.
echo ====================================
echo Application Starting!
echo ====================================
echo Backend:  http://localhost:8800
echo Frontend: http://localhost:5173
echo.
echo Press any key to close this window...
pause
