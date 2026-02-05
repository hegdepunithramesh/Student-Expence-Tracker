import db from '../utils/db.js';

// Find debts for a user (via wallet_id relationship)
export const findDebtsByUserId = async (userId) => {
  try {
    const [results] = await db.query(
      `SELECT dl.transaction_id as debt_id, dl.wallet_id, dl.name, dl.amount, dl.date, dl.type
       FROM debts_loans dl
       WHERE dl.wallet_id IN (SELECT wallet_id FROM wallet WHERE user_id = ?)
       ORDER BY dl.date DESC`,
      [userId]
    );
    
    return results || [];
  } catch (error) {
    console.error("Error finding debts:", error);
    throw error;
  }
};

// Create a new debt record
export const createDebt = async (debtData) => {
  try {
    const { wallet_id, name, amount, date, type = 'giving' } = debtData;
    
    // Validate required fields
    if (!wallet_id || !name || !amount) {
      throw new Error("Missing required fields: wallet_id, name, amount");
    }

    const [result] = await db.query(
      `INSERT INTO debts_loans (wallet_id, name, amount, date, type) 
       VALUES (?, ?, ?, ?, ?)`,
      [wallet_id, name, amount, date || new Date(), type]
    );
    
    return {
      transaction_id: result.insertId,
      wallet_id,
      name,
      amount,
      date: date || new Date(),
      type
    };
  } catch (error) {
    console.error("Error creating debt record:", error);
    throw error;
  }
};

// Update a debt record (amount or name)
export const updateDebt = async (debtId, updateData) => {
  try {
    const { name, amount, date, type } = updateData;
    
    let query = 'UPDATE debts_loans SET ';
    const params = [];
    const updates = [];
    
    if (name !== undefined) {
      updates.push('name = ?');
      params.push(name);
    }
    if (amount !== undefined) {
      updates.push('amount = ?');
      params.push(amount);
    }
    if (date !== undefined) {
      updates.push('date = ?');
      params.push(date);
    }
    if (type !== undefined) {
      updates.push('type = ?');
      params.push(type);
    }
    
    if (updates.length === 0) {
      throw new Error("No fields to update");
    }
    
    query += updates.join(', ') + ' WHERE transaction_id = ?';
    params.push(debtId);
    
    const [result] = await db.query(query, params);
    return result.affectedRows > 0;
  } catch (error) {
    console.error("Error updating debt:", error);
    throw error;
  }
};

export const updateDebtStatus = async (debtId, status) => {
  // Removed: debts_loans table does not have a status column. This function is misleading and should not be used.
  throw new Error("updateDebtStatus is not implemented: debts_loans table has no status field.");
};

export const findDebtById = async (debtId) => {
  try {
    const [results] = await db.query(
      `SELECT transaction_id as debt_id, wallet_id, name, amount, date, type
       FROM debts_loans 
       WHERE transaction_id = ?`,
      [debtId]
    );
    
    return results.length > 0 ? results[0] : null;
  } catch (error) {
    console.error("Error finding debt by ID:", error);
    throw error;
  }
};

// Delete a debt record
export const deleteDebt = async (debtId) => {
  try {
    const [result] = await db.query(
      'DELETE FROM debts_loans WHERE transaction_id = ?',
      [debtId]
    );
    
    return result.affectedRows > 0;
  } catch (error) {
    console.error("Error deleting debt:", error);
    throw error;
  }
};

export const updateWalletBalance = async (userId, amount, isIncoming) => {
  try {
    const adjustedAmount = isIncoming ? amount : -amount;
    // Using 'wallet' (singular) table
    const [result] = await db.query(
      'UPDATE wallet SET current_balance = current_balance + ? WHERE user_id = ?',
      [adjustedAmount, userId]
    );
    return result.affectedRows > 0;
  } catch (error) {
    console.error("Error updating wallet balance:", error);
    throw error;
  }
};