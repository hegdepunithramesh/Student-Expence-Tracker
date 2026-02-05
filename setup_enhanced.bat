@echo off
cls
echo.
echo ===============================================
echo    StudentExpenseTracker - Enhanced Setup
echo ===============================================
echo.
echo This script will:
echo  1. Run the enhanced database migration
echo  2. Restart backend and frontend servers
echo  3. Open the application in your browser
echo.
pause

echo.
echo [1/3] Running enhanced database migration...
echo.
mysql -u root -pPunith@875 expense_tracker_db < "%~dp0backend\db\migrations\COMPLETE_FRESH_INSTALL.sql"

if %ERRORLEVEL% NEQ 0 (
    echo.
    echo ERROR: Migration failed!
    echo Please check your MySQL connection.
    echo.
    pause
    exit /b 1
)

echo.
echo ✓ Migration completed successfully!
echo.

echo [2/3] Starting backend server...
echo.
cd backend
start "Backend Server" cmd /k "npm start"
cd ..

timeout /t 3 /nobreak > nul

echo [3/3] Starting frontend server...
echo.
cd frontend
start "Frontend Server" cmd /k "npm run dev"
cd ..

timeout /t 5 /nobreak > nul

echo.
echo ===============================================
echo    Setup Complete!
echo ===============================================
echo.
echo ✓ Database enhanced with new features
echo ✓ Backend running on http://localhost:5000
echo ✓ Frontend running on http://localhost:5173+
echo.
echo New Features Added:
echo  - Toast Notifications
echo  - Loading Skeletons
echo  - Enhanced Stat Cards
echo  - Recurring Transactions (DB)
echo  - Notifications System (DB)
echo  - Transaction Tags (DB)
echo  - Audit Logs (DB)
echo  - Automatic Triggers
echo.
echo Opening browser in 5 seconds...
echo.

timeout /t 5 /nobreak > nul
start http://localhost:5174

echo.
echo To view the enhancement guide, open:
echo  ENHANCEMENT_GUIDE.md
echo.
pause
