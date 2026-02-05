-- =========================================
-- ENHANCED DATABASE MIGRATION
-- Adds: Triggers, Recurring Transactions, Notifications, Tags, Audit Logs
-- =========================================

USE student_expense_tracker;

-- =========================================
-- 1. RECURRING TRANSACTIONS TABLE
-- =========================================
CREATE TABLE IF NOT EXISTS recurring_transactions (
    recurring_id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    wallet_id INT NOT NULL,
    category_id INT,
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
    INDEX idx_recurring_user (user_id),
    INDEX idx_recurring_active (is_active, next_execution_date)
);

-- =========================================
-- 2. NOTIFICATIONS TABLE
-- =========================================
CREATE TABLE IF NOT EXISTS notifications (
    notification_id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    title VARCHAR(255) NOT NULL,
    message TEXT NOT NULL,
    type ENUM('info', 'success', 'warning', 'error', 'budget_alert', 'goal_milestone') DEFAULT 'info',
    is_read BOOLEAN DEFAULT FALSE,
    related_entity_type ENUM('transaction', 'budget', 'goal', 'debt', 'wallet') NULL,
    related_entity_id INT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE,
    INDEX idx_notifications_user (user_id, is_read),
    INDEX idx_notifications_created (created_at)
);

-- =========================================
-- 3. TRANSACTION TAGS TABLE
-- =========================================
CREATE TABLE IF NOT EXISTS tags (
    tag_id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    tag_name VARCHAR(50) NOT NULL,
    color VARCHAR(7) DEFAULT '#6B7280',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE,
    UNIQUE KEY unique_tag_per_user (user_id, tag_name),
    INDEX idx_tags_user (user_id)
);

CREATE TABLE IF NOT EXISTS transaction_tags (
    transaction_id INT NOT NULL,
    tag_id INT NOT NULL,
    PRIMARY KEY (transaction_id, tag_id),
    FOREIGN KEY (transaction_id) REFERENCES transactions(transaction_id) ON DELETE CASCADE,
    FOREIGN KEY (tag_id) REFERENCES tags(tag_id) ON DELETE CASCADE
);

-- =========================================
-- 4. AUDIT LOG TABLE (For tracking changes)
-- =========================================
CREATE TABLE IF NOT EXISTS audit_logs (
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
    FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE,
    INDEX idx_audit_user (user_id),
    INDEX idx_audit_entity (entity_type, entity_id),
    INDEX idx_audit_created (created_at)
);

-- =========================================
-- 5. BUDGET ALERTS TABLE
-- =========================================
CREATE TABLE IF NOT EXISTS budget_alerts (
    alert_id INT AUTO_INCREMENT PRIMARY KEY,
    budget_id INT NOT NULL,
    user_id INT NOT NULL,
    threshold_percentage INT NOT NULL DEFAULT 80,
    is_triggered BOOLEAN DEFAULT FALSE,
    triggered_at TIMESTAMP NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (budget_id) REFERENCES budget(budget_id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE,
    INDEX idx_budget_alerts_user (user_id),
    INDEX idx_budget_alerts_triggered (is_triggered)
);

-- =========================================
-- 6. TRIGGERS FOR AUTOMATIC WALLET UPDATES
-- =========================================

-- Drop existing triggers if they exist
DROP TRIGGER IF EXISTS after_transaction_insert;
DROP TRIGGER IF EXISTS after_transaction_update;
DROP TRIGGER IF EXISTS after_transaction_delete;
DROP TRIGGER IF EXISTS after_income_insert;
DROP TRIGGER IF EXISTS after_expense_insert;

-- Trigger: Auto-update wallet on transaction insert
DELIMITER //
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
DELIMITER ;

-- Trigger: Auto-update wallet on transaction update
DELIMITER //
CREATE TRIGGER after_transaction_update
AFTER UPDATE ON transactions
FOR EACH ROW
BEGIN
    DECLARE amount_diff DECIMAL(15,2);
    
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
DELIMITER ;

-- Trigger: Auto-update wallet on transaction delete
DELIMITER //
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
-- 7. STORED PROCEDURES
-- =========================================

-- Procedure: Get spending summary for date range
DROP PROCEDURE IF EXISTS get_spending_summary;
DELIMITER //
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
DELIMITER ;

-- Procedure: Check and trigger budget alerts
DROP PROCEDURE IF EXISTS check_budget_alerts;
DELIMITER //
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
-- 8. ADD CONSTRAINTS FOR DATA INTEGRITY
-- =========================================

-- Ensure amounts are positive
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

-- Ensure dates are logical
ALTER TABLE budget 
    ADD CONSTRAINT chk_budget_dates 
    CHECK (end_date >= start_date);

-- =========================================
-- 9. CREATE VIEWS FOR COMMON QUERIES
-- =========================================

-- View: Recent transactions with full details
CREATE OR REPLACE VIEW vw_recent_transactions AS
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
    GROUP_CONCAT(tg.tag_name) as tags
FROM transactions t
LEFT JOIN categories c ON t.category_id = c.category_id
LEFT JOIN wallet w ON t.wallet_id = w.wallet_id
LEFT JOIN transaction_tags tt ON t.transaction_id = tt.transaction_id
LEFT JOIN tags tg ON tt.tag_id = tg.tag_id
GROUP BY t.transaction_id
ORDER BY t.transaction_date DESC, t.created_at DESC;

-- View: Budget status with spending percentage
CREATE OR REPLACE VIEW vw_budget_status AS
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
-- MIGRATION COMPLETE
-- =========================================
SELECT 'Enhanced database migration completed successfully!' as status;
