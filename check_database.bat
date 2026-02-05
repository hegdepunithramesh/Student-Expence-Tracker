@echo off
REM Diagnostic Script - Check Database Setup

echo.
echo ========================================
echo   Diagnostics: Checking Database
echo ========================================
echo.

echo [1] Checking MySQL Connection...
mysql -u root -pPunith@875 -e "SELECT 'MySQL Connected' as status;"
if %ERRORLEVEL% neq 0 (
    echo ERROR: Cannot connect to MySQL!
    echo Make sure MySQL is running and credentials are correct.
    pause
    exit /b 1
)
echo OK: MySQL is running

echo.
echo [2] Checking if student_expense_tracker database exists...
mysql -u root -pPunith@875 -e "USE student_expense_tracker; SELECT 'Database exists' as status;"
if %ERRORLEVEL% neq 0 (
    echo ERROR: Database 'student_expense_tracker' does not exist!
    echo Run: setup_database.bat
    pause
    exit /b 1
)
echo OK: Database exists

echo.
echo [3] Checking tables...
mysql -u root -pPunith@875 student_expense_tracker -e "SHOW TABLES;"
echo.

echo [4] Checking users table structure...
mysql -u root -pPunith@875 student_expense_tracker -e "DESCRIBE users;"
echo.

echo [5] Checking users table data...
mysql -u root -pPunith@875 student_expense_tracker -e "SELECT COUNT(*) as user_count FROM users;"
echo.

echo ========================================
echo   Diagnostic complete!
echo ========================================
echo.
echo If you see errors above, run:
echo   setup_database.bat
echo.
pause
