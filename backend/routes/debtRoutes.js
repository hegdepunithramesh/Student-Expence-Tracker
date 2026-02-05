import express from 'express';
import { getDebtsHandler, createDebtHandler, updateDebtHandler, deleteDebtHandler } from '../controllers/debtController.js';
import { authenticateToken } from '../middleware/auth.js';
import db from '../utils/db.js';

const router = express.Router();

// Get all debts for authenticated user
router.get('/', authenticateToken, getDebtsHandler);

// Create new debt
router.post('/', authenticateToken, createDebtHandler);

// Update a debt
router.put('/:debtId', authenticateToken, updateDebtHandler);

// Delete a debt
router.delete('/:debtId', authenticateToken, deleteDebtHandler);

// Get debts summary for dashboard
router.get('/summary', authenticateToken, async (req, res) => {
    try {
        const userId = req.user.id;
        
        const [results] = await db.query(`
            SELECT 
                COUNT(*) as total_debts,
                SUM(dl.amount) as total_amount,
                COUNT(*) as pending_count
            FROM debts_loans dl
            WHERE dl.wallet_id IN (SELECT wallet_id FROM wallet WHERE user_id = ?)
        `, [userId]);

        res.json({
            success: true,
            data: results[0] || { total_debts: 0, total_amount: 0, pending_count: 0 }
        });
    } catch (error) {
        console.error('Error fetching debt summary:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching debt summary'
        });
    }
});

export default router;