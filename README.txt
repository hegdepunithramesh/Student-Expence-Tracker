===============================================
  StudentExpenseTracker - Quick Start Guide
===============================================

⚡ START IN 3 STEPS:

1. CREATE DATABASE
   mysql -u root -p expense_tracker_db < backend/db/migrations/COMPLETE_FRESH_INSTALL.sql
   (Password: Punith@875)

2. RUN BACKEND & FRONTEND
   .\start.ps1

3. OPEN BROWSER
   http://localhost:5173

📖 For detailed setup, see: QUICKSTART.md

===============================================
  KEY INFORMATION
===============================================

PORTS:
  Backend:  http://localhost:5000
  Frontend: http://localhost:5173
  Database: localhost:3306

DATABASE:
  Name: expense_tracker_db
  User: root
  Pass: Punith@875

FEATURES:
  ✓ User Registration & Login
  ✓ Wallet Management
  ✓ Transaction Tracking
  ✓ Budget Planning
  ✓ Saving Goals
  ✓ Debt Tracking
  ✓ Dashboard Analytics

===============================================
  TROUBLESHOOTING
===============================================

Register/Login not working?
  → Make sure backend is running on port 5000
  → Check if MySQL database is set up
  → Run migrations: 
    mysql -u root -p dbmsproject < backend/db/migrations/001_create_all_tables.sql

Port already in use?
  → taskkill /PID <PID> /F

Need more help?
  → See QUICKSTART.md

===============================================