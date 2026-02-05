@echo off
echo ============================================
echo   Adding Budget Support to Income Table
echo ============================================
echo.

REM Change to the script directory
cd /d "%~dp0"

echo Running migration: 007_add_budget_to_income.sql
echo.
echo Please open MySQL Workbench and:
echo 1. Connect to your database
echo 2. Open file: backend\db\migrations\007_add_budget_to_income.sql
echo 3. Click Execute (lightning bolt icon)
echo.
echo OR run this command in MySQL:
echo mysql -u root -p expense_tracker_db ^< backend\db\migrations\007_add_budget_to_income.sql
echo.

pause
