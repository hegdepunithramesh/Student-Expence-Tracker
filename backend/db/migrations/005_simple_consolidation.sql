-- Consolidate and fix schema - simplified version
-- Disable foreign key checks temporarily to allow table reorganization
SET FOREIGN_KEY_CHECKS = 0;

-- Step 1: Drop old wallet table to use wallets + view
DROP TABLE IF EXISTS wallet;

-- Step 2: Recreate wallets table with all required columns
CREATE TABLE IF NOT EXISTS wallets (
    wallet_id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL UNIQUE,
    wallet_name VARCHAR(255) NOT NULL DEFAULT 'Default Wallet',
    balance DECIMAL(15, 2) DEFAULT 0,
    currency VARCHAR(10) DEFAULT 'INR',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
);

-- Step 3: Create compatibility view for legacy code that references 'wallet' table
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

-- Step 4: Re-enable foreign key checks
SET FOREIGN_KEY_CHECKS = 1;
