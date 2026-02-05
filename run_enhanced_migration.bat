@echo off
echo ===============================================
echo   Running Enhanced Database Migration
echo ===============================================
echo.

mysql -u root -pPunith@875 expense_tracker_db < "%~dp0backend\db\migrations\COMPLETE_FRESH_INSTALL.sql"

if %ERRORLEVEL% == 0 (
    echo.
    echo ===============================================
    echo   Migration completed successfully!
    echo ===============================================
    echo.
    echo New Features Added:
    echo  - Recurring Transactions
    echo  - Notifications System
    echo  - Transaction Tags
    echo  - Audit Logs
    echo  - Budget Alerts
    echo  - Automatic Wallet Triggers
    echo  - Performance Views
    echo.
) else (
    echo.
    echo ===============================================
    echo   Migration failed! Please check the error.
    echo ===============================================
    echo.
)

pause
