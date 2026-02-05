-- =========================================
-- ADD BUDGET_ID TO INCOME TABLE
-- Allow income to be linked to budgets (for money being returned)
-- =========================================

USE expense_tracker_db;

-- Add budget_id column to income table
ALTER TABLE income
ADD COLUMN budget_id INT DEFAULT NULL AFTER category_id,
ADD FOREIGN KEY (budget_id) REFERENCES budget(budget_id) ON DELETE SET NULL;

-- Add budget_id column to expenses table if it doesn't exist
ALTER TABLE expenses
ADD COLUMN IF NOT EXISTS budget_id INT DEFAULT NULL AFTER category_id,
ADD FOREIGN KEY IF NOT EXISTS (budget_id) REFERENCES budget(budget_id) ON DELETE SET NULL;

-- Update existing income records to NULL (no budget link by default)
UPDATE income SET budget_id = NULL WHERE budget_id IS NULL;

SELECT 'Budget ID columns added to income and expenses tables successfully!' as Status;
