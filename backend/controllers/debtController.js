import { createDebt, findDebtsByUserId, updateDebt, findDebtById, deleteDebt } from '../models/Debt.js';
import { findWalletByUserId } from '../models/Wallet.js';
import { createTransaction } from '../models/Transaction.js';
import { createCategory } from '../models/Category.js';
import db from '../utils/db.js';

const ensureDebtCategoryForUser = async (userId, categoryName) => {
  const [existing] = await db.query(
    `SELECT category_id 
     FROM categories 
     WHERE user_id = ? AND LOWER(category_name) = LOWER(?) 
     LIMIT 1`,
    [userId, categoryName]
  );

  if (existing && existing.length > 0) {
    return existing[0].category_id;
  }

  try {
    return await createCategory({ userId, categoryName });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      const [retry] = await db.query(
        `SELECT category_id 
         FROM categories 
         WHERE user_id = ? AND LOWER(category_name) = LOWER(?) 
         LIMIT 1`,
        [userId, categoryName]
      );
      if (retry && retry.length > 0) {
        return retry[0].category_id;
      }
    }
    throw error;
  }
};

const recordDebtTransaction = async ({ userId, amount, type, name, date, budgetId = null }) => {
  const normalizedAmount = Math.abs(parseFloat(amount));
  if (!normalizedAmount || normalizedAmount <= 0) {
    return;
  }

  const isGiving = type === 'giving';

  const categoryId = isGiving
    ? await ensureDebtCategoryForUser(userId, 'Debt Payment')
    : null;

  await createTransaction({
    userId,
    amount: normalizedAmount,
    transactionType: isGiving ? 'expense' : 'income',
    description: isGiving
      ? `Debt payment to ${name}`
      : `Debt received from ${name}`,
    categoryId,
    budgetId: budgetId || null,
    transactionDate: date ? new Date(date) : new Date(),
  });
};

export const getDebtsHandler = async (req, res) => {
  try {
    const userId = req.user.id;
    const debts = await findDebtsByUserId(userId);
    return res.status(200).json({
      success: true,
      data: debts
    });
  } catch (error) {
    console.error("Error fetching debts:", error);
    return res.status(500).json({ 
      success: false,
      message: "Internal server error" 
    });
  }
};

export const createDebtHandler = async (req, res) => {
  try {
    const userId = req.user.id;
    const { name, amount, date, type = 'giving', budgetId } = req.body;
   
    // Validate required fields
    if (!name || !amount) {
      return res.status(400).json({ 
        success: false,
        message: "Missing required fields: name, amount" 
      });
    }

    if (isNaN(amount) || parseFloat(amount) <= 0) {
      return res.status(400).json({ 
        success: false,
        message: "Amount must be a positive number" 
      });
    }

    if (!['giving', 'taking'].includes(type)) {
      return res.status(400).json({ 
        success: false,
        message: "Type must be either 'giving' or 'taking'" 
      });
    }
    
    const wallet = await findWalletByUserId(userId);

    if (!wallet) {
      return res.status(404).json({
        success: false,
        message: "Wallet not found"
      });
    }

    const wallet_id = wallet.wallet_id;
    const amountValue = parseFloat(amount);

    if (type === 'giving') {
      const currentBalance = parseFloat(wallet.current_balance);
      if (isNaN(currentBalance) || currentBalance < amountValue) {
        return res.status(400).json({
          success: false,
          message: "Insufficient wallet balance to record this debt"
        });
      }
    }

    // Create debt
    let newDebt = await createDebt({
      wallet_id,
      name,
      amount: amountValue,
      date: date || new Date(),
      type
    });

    try {
      await recordDebtTransaction({
        userId,
        amount: amountValue,
        type,
        name,
        date,
        budgetId: type === 'giving' ? budgetId || null : null,
      });
    } catch (error) {
      if (newDebt?.transaction_id) {
        await deleteDebt(newDebt.transaction_id);
      }
      const status =
        error.code === 'WALLET_NOT_FOUND'
          ? 404
          : error.code === 'INSUFFICIENT_FUNDS'
          ? 400
          : 500;
      return res.status(status).json({
        success: false,
        message: error.message || 'Unable to record debt transaction',
      });
    }
    
    return res.status(201).json({
      success: true,
      data: newDebt
    });
  } catch (error) {
    console.error("Error creating debt:", error);
    return res.status(500).json({ 
      success: false,
      message: "Internal server error" 
    });
  }
};

export const updateDebtHandler = async (req, res) => {
  try {
    const userId = req.user.id;
    const debtId = req.params.debtId;
    const { name, amount, date, type } = req.body;
    
    // Validate type if provided
    if (type && !['giving', 'taking'].includes(type)) {
      return res.status(400).json({ 
        success: false,
        message: "Type must be either 'giving' or 'taking'" 
      });
    }
    
    // Get the debt to verify ownership
    const currentDebt = await findDebtById(debtId);
    
    if (!currentDebt) {
      return res.status(404).json({ 
        success: false,
        message: "Debt not found" 
      });
    }

    // Verify wallet belongs to user
    const [wallet] = await db.query(
      'SELECT user_id FROM wallet WHERE wallet_id = ?',
      [currentDebt.wallet_id]
    );

    if (!wallet || wallet[0].user_id !== userId) {
      return res.status(403).json({ 
        success: false,
        message: "Unauthorized" 
      });
    }

    // Update debt
    const updated = await updateDebt(debtId, { name, amount, date, type });
    
    if (!updated) {
      return res.status(500).json({ 
        success: false,
        message: "Failed to update debt" 
      });
    }

    const updatedDebt = await findDebtById(debtId);
    return res.status(200).json({
      success: true,
      data: updatedDebt
    });
  } catch (error) {
    console.error("Error updating debt:", error);
    return res.status(500).json({ 
      success: false,
      message: "Internal server error" 
    });
  }
};

export const deleteDebtHandler = async (req, res) => {
  try {
    const userId = req.user.id;
    const debtId = req.params.debtId;
    
    // Get the debt to verify ownership
    const currentDebt = await findDebtById(debtId);
    
    if (!currentDebt) {
      return res.status(404).json({ 
        success: false,
        message: "Debt not found" 
      });
    }

    // Verify wallet belongs to user
    const [wallet] = await db.query(
      'SELECT user_id FROM wallet WHERE wallet_id = ?',
      [currentDebt.wallet_id]
    );

    if (!wallet || wallet[0].user_id !== userId) {
      return res.status(403).json({ 
        success: false,
        message: "Unauthorized" 
      });
    }

    // Delete debt
    const deleted = await deleteDebt(debtId);
    
    if (!deleted) {
      return res.status(500).json({ 
        success: false,
        message: "Failed to delete debt" 
      });
    }

    return res.status(200).json({
      success: true,
      message: "Debt deleted successfully"
    });
  } catch (error) {
    console.error("Error deleting debt:", error);
    return res.status(500).json({ 
      success: false,
      message: "Internal server error" 
    });
  }
};