import db from '../utils/db.js';

export const createWallet = async ({ userId, initial_balance }) => {
  try {
    // Check if wallet already exists
    const existingWallet = await findWalletByUserId(userId);
    if (existingWallet) {
      return existingWallet;
    }

  
    // Ensure initial_balance is a number
    const initialBalanceValue = parseFloat(initial_balance) || 0;
    
    const [result] = await db.query(
      'INSERT INTO wallet (user_id, initial_balance, current_balance) VALUES (?, ?, ?)',
      [userId, initialBalanceValue, initialBalanceValue]
    );
    
    // Fetch the created wallet to ensure we get the actual database values
    const [createdWallet] = await db.query(
      'SELECT * FROM wallet WHERE wallet_id = ?',
      [result.insertId]
    );
    
    if (createdWallet && createdWallet.length > 0) {
      return {
        wallet_id: createdWallet[0].wallet_id,
        user_id: createdWallet[0].user_id,
        initial_balance: parseFloat(createdWallet[0].initial_balance) || initialBalanceValue,
        current_balance: parseFloat(createdWallet[0].current_balance) || initialBalanceValue,
        money_spent: parseFloat(createdWallet[0].money_spent) || 0
      };
    }
    
    // Fallback if fetch fails
    return {
      wallet_id: result.insertId,
      user_id: userId,
      initial_balance: initialBalanceValue,
      current_balance: initialBalanceValue,
      money_spent: 0
    };
  } catch (error) {
    console.error("Error creating wallet:", error);
    throw error;
  }
};

export const findWalletByUserId = async (userId) => {
  try {
 
    const [results] = await db.query(
      'SELECT * FROM wallet WHERE user_id = ?',
      [userId]
    );
    return results.length > 0 ? results[0] : null;
  } catch (error) {
    console.error("Error finding wallet:", error);
    throw error;
  }
};

export const updateWallet = async (userId, currentBalance) => {
  try {
    await db.query(
      'UPDATE wallet SET current_balance = ? WHERE user_id = ?',
      [currentBalance, userId]
    );
    // Return the updated wallet
    return await findWalletByUserId(userId);
  } catch (error) {
    console.error("Error updating wallet:", error);
    throw error;
  }
};