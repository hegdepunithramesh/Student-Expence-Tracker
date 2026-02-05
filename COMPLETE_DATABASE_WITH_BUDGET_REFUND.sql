-- =========================================
-- COMPLETE DATABASE SETUP WITH BUDGET REFUND
-- Fresh installation with all features
-- Database: expense_tracker_db
-- Updated: February 2026
-- =========================================

-- CREATE AND USE DATABASE
DROP DATABASE IF EXISTS expense_tracker_db;
CREATE DATABASE expense_tracker_db;
USE expense_tracker_db;

-- =========================================
-- CORE TABLES
-- =========================================

-- USER TABLE
CREATE TABLE users (
    user_id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    phone_no VARCHAR(15),
    profile_pic VARCHAR(255),
    bio TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- CATEGORIES TABLE
CREATE TABLE categories (
    category_id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    category_name VARCHAR(100) NOT NULL,
    color VARCHAR(7),
    icon VARCHAR(50),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE,
    UNIQUE KEY unique_category_per_user (user_id, category_name)
);

-- WALLET TABLE
CREATE TABLE wallet (
    wallet_id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL UNIQUE,
    initial_balance DECIMAL(12,2) DEFAULT 0,
    current_balance DECIMAL(12,2) DEFAULT 0,
    money_spent DECIMAL(12,2) DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
);

-- BUDGET TABLE (Must be created before income/expenses)
CREATE TABLE budget (
    budget_id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    category_id INT,
    amount DECIMAL(12,2) NOT NULL,
    remaining_amount DECIMAL(12,2) DEFAULT 0,
    start_date DATE,
    end_date DATE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE,
    FOREIGN KEY (category_id) REFERENCES categories(category_id) ON DELETE SET NULL
);

-- INCOME TABLE (WITH BUDGET REFUND SUPPORT)
CREATE TABLE income (
    income_id INT AUTO_INCREMENT PRIMARY KEY,
    wallet_id INT NOT NULL,
    category_id INT,
    budget_id INT,
    amount DECIMAL(12,2) NOT NULL,
    date DATE DEFAULT (CURRENT_DATE),
    description TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (wallet_id) REFERENCES wallet(wallet_id) ON DELETE CASCADE,
    FOREIGN KEY (category_id) REFERENCES categories(category_id) ON DELETE SET NULL,
    FOREIGN KEY (budget_id) REFERENCES budget(budget_id) ON DELETE SET NULL
);

-- EXPENSES TABLE (WITH BUDGET TRACKING)
CREATE TABLE expenses (
    expense_id INT AUTO_INCREMENT PRIMARY KEY,
    wallet_id INT NOT NULL,
    category_id INT,
    budget_id INT,
    amount DECIMAL(12,2) NOT NULL,
    date DATE DEFAULT (CURRENT_DATE),
    description TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (wallet_id) REFERENCES wallet(wallet_id) ON DELETE CASCADE,
    FOREIGN KEY (category_id) REFERENCES categories(category_id) ON DELETE SET NULL,
    FOREIGN KEY (budget_id) REFERENCES budget(budget_id) ON DELETE SET NULL
);

-- DEBT/LOAN TABLE
CREATE TABLE debts_loans (
    transaction_id INT AUTO_INCREMENT PRIMARY KEY,
    wallet_id INT NOT NULL,
    name VARCHAR(100),
    amount DECIMAL(12,2) NOT NULL,
    date DATE DEFAULT (CURRENT_DATE),
    type ENUM('giving', 'taking') DEFAULT 'giving',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (wallet_id) REFERENCES wallet(wallet_id) ON DELETE CASCADE
);

-- SAVING GOALS TABLE
CREATE TABLE saving_goals (
    goal_id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    goal_name VARCHAR(255) NOT NULL,
    target_amount DECIMAL(15,2) NOT NULL,
    saved_amount DECIMAL(15,2) DEFAULT 0,
    monthly_contribution DECIMAL(15,2) DEFAULT 0,
    deadline DATE,
    priority ENUM('High', 'Medium', 'Low') DEFAULT 'Medium',
    status ENUM('active', 'completed') DEFAULT 'active',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
);

-- TRANSACTIONS TABLE (UNIFIED VIEW - OPTIONAL)
CREATE TABLE transactions (
    transaction_id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    wallet_id INT,
    category_id INT,
    budget_id INT,
    amount DECIMAL(15,2) NOT NULL,
    type ENUM('income', 'expense') NOT NULL,
    description TEXT,
    transaction_date DATE NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE,
    FOREIGN KEY (wallet_id) REFERENCES wallet(wallet_id) ON DELETE SET NULL,
    FOREIGN KEY (category_id) REFERENCES categories(category_id) ON DELETE SET NULL,
    FOREIGN KEY (budget_id) REFERENCES budget(budget_id) ON DELETE SET NULL
);

-- =========================================
-- ENHANCED TABLES (NEW FEATURES)
-- =========================================

-- RECURRING TRANSACTIONS TABLE
CREATE TABLE recurring_transactions (
    recurring_id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    wallet_id INT NOT NULL,
    category_id INT,
    budget_id INT,
    amount DECIMAL(15,2) NOT NULL,
    type ENUM('income', 'expense') NOT NULL,
    description TEXT,
    frequency ENUM('daily', 'weekly', 'biweekly', 'monthly', 'yearly') NOT NULL,
    start_date DATE NOT NULL,
    end_date DATE,
    next_execution_date DATE NOT NULL,
    is_active BOOLEAN DEFAULT TRUE,
    last_executed_at TIMESTAMP NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE,
    FOREIGN KEY (wallet_id) REFERENCES wallet(wallet_id) ON DELETE CASCADE,
    FOREIGN KEY (category_id) REFERENCES categories(category_id) ON DELETE SET NULL,
    FOREIGN KEY (budget_id) REFERENCES budget(budget_id) ON DELETE SET NULL
);

-- NOTIFICATIONS TABLE
CREATE TABLE notifications (
    notification_id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    title VARCHAR(255) NOT NULL,
    message TEXT NOT NULL,
    type ENUM('info', 'success', 'warning', 'error', 'budget_alert', 'goal_milestone') DEFAULT 'info',
    is_read BOOLEAN DEFAULT FALSE,
    related_entity_type ENUM('transaction', 'budget', 'goal', 'debt', 'wallet') NULL,
    related_entity_id INT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
);

-- TAGS TABLE
CREATE TABLE tags (
    tag_id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    tag_name VARCHAR(50) NOT NULL,
    color VARCHAR(7) DEFAULT '#6B7280',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE,
    UNIQUE KEY unique_tag_per_user (user_id, tag_name)
);

-- TRANSACTION TAGS TABLE (Many-to-Many)
CREATE TABLE transaction_tags (
    transaction_id INT NOT NULL,
    tag_id INT NOT NULL,
    PRIMARY KEY (transaction_id, tag_id),
    FOREIGN KEY (transaction_id) REFERENCES transactions(transaction_id) ON DELETE CASCADE,
    FOREIGN KEY (tag_id) REFERENCES tags(tag_id) ON DELETE CASCADE
);

-- AUDIT LOGS TABLE
CREATE TABLE audit_logs (
    audit_id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    action VARCHAR(50) NOT NULL,
    entity_type VARCHAR(50) NOT NULL,
    entity_id INT NOT NULL,
    old_value JSON,
    new_value JSON,
    ip_address VARCHAR(45),
    user_agent TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
);

-- BUDGET ALERTS TABLE
CREATE TABLE budget_alerts (
    alert_id INT AUTO_INCREMENT PRIMARY KEY,
    budget_id INT NOT NULL,
    user_id INT NOT NULL,
    threshold_percentage INT NOT NULL DEFAULT 80,
    is_triggered BOOLEAN DEFAULT FALSE,
    triggered_at TIMESTAMP NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (budget_id) REFERENCES budget(budget_id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
);

-- =========================================
-- INDEXES FOR PERFORMANCE
-- =========================================

CREATE INDEX idx_user_categories ON categories(user_id);
CREATE INDEX idx_user_budget ON budget(user_id);
CREATE INDEX idx_user_savings ON saving_goals(user_id);
CREATE INDEX idx_wallet_user ON wallet(user_id);
CREATE INDEX idx_income_wallet ON income(wallet_id);
CREATE INDEX idx_income_budget ON income(budget_id);
CREATE INDEX idx_expenses_wallet ON expenses(wallet_id);
CREATE INDEX idx_expenses_budget ON expenses(budget_id);
CREATE INDEX idx_debts_wallet ON debts_loans(wallet_id);
CREATE INDEX idx_transactions_user ON transactions(user_id);
CREATE INDEX idx_transactions_wallet ON transactions(wallet_id);
CREATE INDEX idx_transactions_budget ON transactions(budget_id);
CREATE INDEX idx_transaction_date ON transactions(transaction_date);
CREATE INDEX idx_recurring_user ON recurring_transactions(user_id);
CREATE INDEX idx_recurring_active ON recurring_transactions(is_active, next_execution_date);
CREATE INDEX idx_notifications_user ON notifications(user_id, is_read);
CREATE INDEX idx_notifications_created ON notifications(created_at);
CREATE INDEX idx_tags_user ON tags(user_id);
CREATE INDEX idx_audit_user ON audit_logs(user_id);
CREATE INDEX idx_audit_entity ON audit_logs(entity_type, entity_id);
CREATE INDEX idx_audit_created ON audit_logs(created_at);
CREATE INDEX idx_budget_alerts_user ON budget_alerts(user_id);
CREATE INDEX idx_budget_alerts_triggered ON budget_alerts(is_triggered);

-- =========================================
-- CONSTRAINTS FOR DATA INTEGRITY
-- =========================================

ALTER TABLE transactions 
    ADD CONSTRAINT chk_transaction_amount_positive 
    CHECK (amount > 0);

ALTER TABLE budget 
    ADD CONSTRAINT chk_budget_amount_positive 
    CHECK (amount > 0);

ALTER TABLE saving_goals 
    ADD CONSTRAINT chk_goal_target_positive 
    CHECK (target_amount > 0),
    ADD CONSTRAINT chk_goal_saved_non_negative 
    CHECK (saved_amount >= 0);

ALTER TABLE budget 
    ADD CONSTRAINT chk_budget_dates 
    CHECK (end_date >= start_date);

-- =========================================
-- TRIGGERS (AUTOMATIC WALLET UPDATES)
-- =========================================

DELIMITER //

-- Trigger: Auto-update wallet on transaction insert
CREATE TRIGGER after_transaction_insert
AFTER INSERT ON transactions
FOR EACH ROW
BEGIN
    IF NEW.type = 'income' THEN
        UPDATE wallet 
        SET current_balance = current_balance + NEW.amount
        WHERE wallet_id = NEW.wallet_id;
    ELSE
        UPDATE wallet 
        SET current_balance = current_balance - NEW.amount,
            money_spent = money_spent + NEW.amount
        WHERE wallet_id = NEW.wallet_id;
    END IF;
END//

-- Trigger: Auto-update wallet on transaction update
CREATE TRIGGER after_transaction_update
AFTER UPDATE ON transactions
FOR EACH ROW
BEGIN
    -- Reverse old transaction
    IF OLD.type = 'income' THEN
        UPDATE wallet 
        SET current_balance = current_balance - OLD.amount
        WHERE wallet_id = OLD.wallet_id;
    ELSE
        UPDATE wallet 
        SET current_balance = current_balance + OLD.amount,
            money_spent = money_spent - OLD.amount
        WHERE wallet_id = OLD.wallet_id;
    END IF;
    
    -- Apply new transaction
    IF NEW.type = 'income' THEN
        UPDATE wallet 
        SET current_balance = current_balance + NEW.amount
        WHERE wallet_id = NEW.wallet_id;
    ELSE
        UPDATE wallet 
        SET current_balance = current_balance - NEW.amount,
            money_spent = money_spent + NEW.amount
        WHERE wallet_id = NEW.wallet_id;
    END IF;
END//

-- Trigger: Auto-update wallet on transaction delete
CREATE TRIGGER after_transaction_delete
AFTER DELETE ON transactions
FOR EACH ROW
BEGIN
    IF OLD.type = 'income' THEN
        UPDATE wallet 
        SET current_balance = current_balance - OLD.amount
        WHERE wallet_id = OLD.wallet_id;
    ELSE
        UPDATE wallet 
        SET current_balance = current_balance + OLD.amount,
            money_spent = money_spent - OLD.amount
        WHERE wallet_id = OLD.wallet_id;
    END IF;
END//

DELIMITER ;

-- =========================================
-- STORED PROCEDURES
-- =========================================

DELIMITER //

-- Procedure: Get spending summary for date range
CREATE PROCEDURE get_spending_summary(
    IN p_user_id INT,
    IN p_start_date DATE,
    IN p_end_date DATE
)
BEGIN
    SELECT 
        c.category_name,
        c.color,
        SUM(t.amount) as total_spent,
        COUNT(t.transaction_id) as transaction_count,
        AVG(t.amount) as avg_amount
    FROM transactions t
    JOIN categories c ON t.category_id = c.category_id
    WHERE t.user_id = p_user_id 
        AND t.type = 'expense'
        AND t.transaction_date BETWEEN p_start_date AND p_end_date
    GROUP BY c.category_id, c.category_name, c.color
    ORDER BY total_spent DESC;
END//

-- Procedure: Check and trigger budget alerts
CREATE PROCEDURE check_budget_alerts(IN p_user_id INT)
BEGIN
    DECLARE done INT DEFAULT FALSE;
    DECLARE v_budget_id INT;
    DECLARE v_budget_amount DECIMAL(15,2);
    DECLARE v_spent_amount DECIMAL(15,2);
    DECLARE v_threshold INT;
    DECLARE v_percentage DECIMAL(5,2);
    
    DECLARE budget_cursor CURSOR FOR 
        SELECT b.budget_id, b.amount, 
               (b.amount - b.remaining_amount) as spent,
               IFNULL(ba.threshold_percentage, 80) as threshold
        FROM budget b
        LEFT JOIN budget_alerts ba ON b.budget_id = ba.budget_id
        WHERE b.user_id = p_user_id
            AND b.end_date >= CURDATE();
    
    DECLARE CONTINUE HANDLER FOR NOT FOUND SET done = TRUE;
    
    OPEN budget_cursor;
    
    read_loop: LOOP
        FETCH budget_cursor INTO v_budget_id, v_budget_amount, v_spent_amount, v_threshold;
        IF done THEN
            LEAVE read_loop;
        END IF;
        
        SET v_percentage = (v_spent_amount / v_budget_amount) * 100;
        
        IF v_percentage >= v_threshold THEN
            INSERT INTO notifications (user_id, title, message, type, related_entity_type, related_entity_id)
            VALUES (
                p_user_id,
                'Budget Alert',
                CONCAT('You have used ', ROUND(v_percentage, 0), '% of your budget!'),
                'budget_alert',
                'budget',
                v_budget_id
            );
            
            UPDATE budget_alerts 
            SET is_triggered = TRUE, triggered_at = NOW()
            WHERE budget_id = v_budget_id;
        END IF;
    END LOOP;
    
    CLOSE budget_cursor;
END//

DELIMITER ;

-- =========================================
-- VIEWS FOR QUICK QUERIES
-- =========================================

-- View: Recent transactions with full details
CREATE VIEW vw_recent_transactions AS
SELECT 
    t.transaction_id,
    t.user_id,
    t.amount,
    t.type,
    t.description,
    t.transaction_date,
    t.created_at,
    c.category_name,
    c.color as category_color,
    c.icon as category_icon,
    w.current_balance as wallet_balance,
    b.budget_id,
    b.amount as budget_amount,
    b.remaining_amount as budget_remaining,
    GROUP_CONCAT(tg.tag_name) as tags
FROM transactions t
LEFT JOIN categories c ON t.category_id = c.category_id
LEFT JOIN wallet w ON t.wallet_id = w.wallet_id
LEFT JOIN budget b ON t.budget_id = b.budget_id
LEFT JOIN transaction_tags tt ON t.transaction_id = tt.transaction_id
LEFT JOIN tags tg ON tt.tag_id = tg.tag_id
GROUP BY t.transaction_id
ORDER BY t.transaction_date DESC, t.created_at DESC;

-- View: Budget status with spending percentage
CREATE VIEW vw_budget_status AS
SELECT 
    b.budget_id,
    b.user_id,
    b.amount as budget_amount,
    b.remaining_amount,
    (b.amount - b.remaining_amount) as spent_amount,
    ROUND(((b.amount - b.remaining_amount) / b.amount) * 100, 2) as spent_percentage,
    b.start_date,
    b.end_date,
    c.category_name,
    c.color as category_color,
    CASE 
        WHEN ((b.amount - b.remaining_amount) / b.amount) * 100 >= 100 THEN 'exceeded'
        WHEN ((b.amount - b.remaining_amount) / b.amount) * 100 >= 80 THEN 'warning'
        ELSE 'healthy'
    END as status
FROM budget b
LEFT JOIN categories c ON b.category_id = c.category_id
WHERE b.end_date >= CURDATE();

-- =========================================
-- SUCCESS MESSAGE
-- =========================================

SELECT '✅ DATABASE CREATED SUCCESSFULLY!' as Status,
       'expense_tracker_db' as DatabaseName,
       '15 Core Tables' as TablesCreated,
       'Budget Refund Feature ENABLED' as SpecialFeature,
       'Triggers, Views, Procedures Installed' as Extras;

-- =========================================
-- FEATURE SUMMARY
-- =========================================

SELECT 'BUDGET REFUND FEATURE' as Feature,
       'ENABLED' as Status,
       'income.budget_id column added' as Detail1,
       'expenses.budget_id column added' as Detail2,
       'Add money back to budgets when friends pay you!' as UseCase;
