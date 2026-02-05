import express from "express";
import {
  createTransactionHandler,
  getTransactionsHandler,
  getTransactionHandler,
  updateTransactionHandler,
  deleteTransactionHandler,
  getBudgetSummaryHandler,
  getRecentTransactionsHandler
} from "../controllers/transactionController.js";
import { authenticateToken } from '../middleware/auth.js';
import db from '../utils/db.js';

const router = express.Router();

// Create transaction
router.post('/', authenticateToken, createTransactionHandler);

// Get all transactions for user
router.get('/', authenticateToken, getTransactionsHandler);

// Get specific transaction
router.get('/:transactionId', authenticateToken, getTransactionHandler);

// Update transaction
router.put('/:transactionId', authenticateToken, updateTransactionHandler);

// Delete transaction
router.delete('/:transactionId', authenticateToken, deleteTransactionHandler);

// Get budget summary
router.get('/budget/summary', authenticateToken, getBudgetSummaryHandler);

// Get monthly transactions summary
router.get('/monthly', authenticateToken, async (req, res) => {
    try {
        const userId = req.user.id;
        
        // Get monthly expenses
        const [expenseResults] = await db.query(`
            SELECT 
                DATE_FORMAT(e.date, '%Y-%m') as month,
                SUM(e.amount) as expenses
            FROM expenses e
            WHERE e.wallet_id IN (SELECT wallet_id FROM wallet WHERE user_id = ?)
            AND e.date >= DATE_SUB(CURRENT_DATE, INTERVAL 6 MONTH)
            GROUP BY DATE_FORMAT(e.date, '%Y-%m')
        `, [userId]);

        // Get monthly income
        const [incomeResults] = await db.query(`
            SELECT 
                DATE_FORMAT(i.date, '%Y-%m') as month,
                SUM(i.amount) as income
            FROM income i
            WHERE i.wallet_id IN (SELECT wallet_id FROM wallet WHERE user_id = ?)
            AND i.date >= DATE_SUB(CURRENT_DATE, INTERVAL 6 MONTH)
            GROUP BY DATE_FORMAT(i.date, '%Y-%m')
        `, [userId]);

        // Merge results
        const monthlyMap = {};
        
        (expenseResults || []).forEach(row => {
            if (!monthlyMap[row.month]) monthlyMap[row.month] = { month: row.month, income: 0, expenses: 0 };
            monthlyMap[row.month].expenses = row.expenses;
        });

        (incomeResults || []).forEach(row => {
            if (!monthlyMap[row.month]) monthlyMap[row.month] = { month: row.month, income: 0, expenses: 0 };
            monthlyMap[row.month].income = row.income;
        });

        const results = Object.values(monthlyMap).sort((a, b) => a.month.localeCompare(b.month));
        
        res.json({
            success: true,
            data: results
        });
    } catch (error) {
        console.error('Error fetching monthly transactions:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching monthly transactions'
        });
    }
});

// Get recent transactions
router.get('/recent', authenticateToken, getRecentTransactionsHandler);

export default router;