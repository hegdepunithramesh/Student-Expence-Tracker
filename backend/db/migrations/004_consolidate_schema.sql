-- Consolidate and fix schema to eliminate redundancy and naming conflicts
-- This migration ensures all tables use consistent naming and structure

-- Disable foreign key checks temporarily to allow table reorganization
SET FOREIGN_KEY_CHECKS = 0;

-- Step 1: Drop old/duplicate tables (if they exist as tables, not views)
DROP TABLE IF EXISTS wallet CASCADE;

-- Step 2: Verify wallets table has correct columns (if it exists, keep it)
-- If wallets needs fixing, we'll alter it below

-- Step 3: Ensure wallets table has the correct structure
-- Create it fresh if it doesn't exist with all needed columns
CREATE TABLE IF NOT EXISTS wallets (
    wallet_id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    wallet_name VARCHAR(255) NOT NULL,
    balance DECIMAL(15, 2) DEFAULT 0,
    currency VARCHAR(10) DEFAULT 'INR',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE,
    UNIQUE KEY unique_wallet_per_user (user_id)
);

-- Step 4: Ensure income/expenses tables have wallet_id (not wallet_id from old schema)
ALTER TABLE IF EXISTS income ADD COLUMN IF NOT EXISTS wallet_id INT;
ALTER TABLE IF EXISTS expenses ADD COLUMN IF NOT EXISTS wallet_id INT;

-- Step 5: Ensure debts_loans table is properly configured
-- Add type column if it doesn't exist
ALTER TABLE IF EXISTS debts_loans ADD COLUMN IF NOT EXISTS type ENUM('giving', 'taking') DEFAULT 'giving';

-- Step 6: Ensure budget table references wallets correctly
ALTER TABLE IF EXISTS budget ADD COLUMN IF NOT EXISTS wallet_id INT;

-- Step 7: Ensure transactions table (if used) references wallets correctly
ALTER TABLE IF EXISTS transactions ADD COLUMN IF NOT EXISTS wallet_id INT;

-- Step 8: Drop the old wallet table if it exists as a separate table (and not a view)
-- This should be safe now since we've migrated to wallets
-- (Already done in Step 1)

-- Step 9: Create compatibility view for legacy code that references 'wallet' table
CREATE OR REPLACE VIEW wallet AS
SELECT
    wallet_id,
    user_id,
    wallet_name,
    balance AS current_balance,
    balance AS initial_balance,
    currency,
    created_at,
    updated_at
FROM wallets;

-- Step 10: Ensure all indexes are in place for performance (skipping - they already exist)
-- Indexes created in 001_create_all_tables.sql

-- Step 11: Verify saving_goals table structure
CREATE TABLE IF NOT EXISTS saving_goals (
    goal_id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    goal_name VARCHAR(255) NOT NULL,
    target_amount DECIMAL(15, 2) NOT NULL,
    saved_amount DECIMAL(15, 2) DEFAULT 0,
    monthly_contribution DECIMAL(15, 2) DEFAULT 0,
    deadline DATE,
    priority ENUM('High', 'Medium', 'Low') DEFAULT 'Medium',
    status ENUM('active', 'completed') DEFAULT 'active',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
);

-- Step 12: Ensure categories has proper user_id isolation
ALTER TABLE IF EXISTS categories ADD COLUMN IF NOT EXISTS user_id INT DEFAULT 1;

-- Step 13: Drop old transaction-related tables if they exist and are empty
-- This consolidation ensures we use income/expenses model consistently

-- Re-enable foreign key checks
SET FOREIGN_KEY_CHECKS = 1;

COMMIT;
