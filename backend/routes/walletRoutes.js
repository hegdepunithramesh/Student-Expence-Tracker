import express from 'express';
import { createWalletHandler, getWalletHandler, updateWalletHandler } from '../controllers/walletController.js';
import { authenticateToken } from '../middleware/auth.js';
import db from '../utils/db.js';

const router = express.Router();

// Get wallet balance
router.get('/balance', authenticateToken, async (req, res) => {
    try {
        const userId = req.user.id;
        const query = 'SELECT * FROM wallet WHERE user_id = ?';
        
        const [result] = await db.query(query, [userId]);
        
        if (!result || result.length === 0) {
            return res.json({
                success: true,
                data: [{
                    wallet_id: null,
                    user_id: userId,
                    current_balance: 0,
                    initial_balance: 0,
                    money_spent: 0
                }]
            });
        }

        // Return as array for consistency with other wallet endpoints
        res.json({
            success: true,
            data: [{
                wallet_id: result[0].wallet_id,
                user_id: result[0].user_id,
                current_balance: parseFloat(result[0].current_balance) || 0,
                initial_balance: parseFloat(result[0].initial_balance) || 0,
                money_spent: parseFloat(result[0].money_spent) || 0
            }]
        });
    } catch (error) {
        console.error('Error fetching wallet balance:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching wallet balance'
        });
    }
});

// Create wallet
router.post('/', authenticateToken, createWalletHandler);

// Get wallet details
router.get('/', authenticateToken, getWalletHandler);

// Update wallet
router.put('/', authenticateToken, updateWalletHandler);

export default router;
