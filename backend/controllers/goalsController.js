// src/controllers/savingGoalController.js
import { SavingGoalModel } from '../models/goalsModel.js';
import { createTransaction } from '../models/Transaction.js';
import { findWalletByUserId } from '../models/Wallet.js';
import { createCategory } from '../models/Category.js';
import db from '../utils/db.js';

const ensureCategoryForUser = async (userId, categoryName) => {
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

const ensureWalletHasFunds = async (userId, amount) => {
  const wallet = await findWalletByUserId(userId);
  if (!wallet) {
    const error = new Error('Wallet not found. Please set up your wallet before saving funds.');
    error.code = 'WALLET_NOT_FOUND';
    throw error;
  }

  const currentBalance = parseFloat(wallet.current_balance);
  if (isNaN(currentBalance) || currentBalance < amount) {
    const error = new Error('Insufficient wallet balance for this savings contribution.');
    error.code = 'INSUFFICIENT_FUNDS';
    throw error;
  }
};

const recordSavingsTransaction = async ({
  userId,
  amount,
  isContribution,
  goalName,
  transactionDate,
  budgetId = null,
}) => {
  const normalizedAmount = parseFloat(amount);
  if (!normalizedAmount || normalizedAmount <= 0) {
    return;
  }

  if (isContribution) {
    await ensureWalletHasFunds(userId, normalizedAmount);
  }

  const categoryId = await ensureCategoryForUser(userId, 'Savings');

  await createTransaction({
    userId,
    amount: normalizedAmount,
    transactionType: isContribution ? 'expense' : 'income',
    description: `${isContribution ? 'Savings contribution to' : 'Savings withdrawal from'} "${goalName}"`,
    categoryId,
    budgetId: budgetId || null,
    transactionDate: transactionDate ? new Date(transactionDate) : new Date(),
  });
};

// Create a new saving goal
export const createSavingGoal = async (req, res) => {
  try {
    const userId = req.user.id;
    const {
      goal_name,
      target_amount,
      saved_amount,
      monthly_contribution,
      deadline,
      priority,
      budgetId,
    } = req.body;
    
    // Validation
    if (!goal_name || target_amount === undefined || saved_amount === undefined || !deadline || !priority) {
      return res.status(400).json({ 
        success: false,
        message: 'Please provide all required fields'
      });
    }

    const targetAmountValue = parseFloat(target_amount);
    const savedAmountValue = parseFloat(saved_amount);
    const monthlyContributionValue = monthly_contribution !== undefined && monthly_contribution !== null
      ? parseFloat(monthly_contribution)
      : 0;

    if (isNaN(targetAmountValue) || targetAmountValue <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Target amount must be a positive number',
      });
    }

    if (isNaN(savedAmountValue) || savedAmountValue < 0) {
      return res.status(400).json({
        success: false,
        message: 'Saved amount must be zero or a positive number',
      });
    }

    if (savedAmountValue > targetAmountValue) {
      return res.status(400).json({
        success: false,
        message: 'Saved amount cannot exceed the target amount',
      });
    }

    if (savedAmountValue > 0) {
      try {
        await ensureWalletHasFunds(userId, savedAmountValue);
      } catch (error) {
        const status = error.code === 'WALLET_NOT_FOUND' ? 404 : 400;
        return res.status(status).json({
          success: false,
          message: error.message,
        });
      }
    }
    
    // Create goal with model
    const goalData = {
      user_id: userId,
      goal_name,
      target_amount: targetAmountValue,
      saved_amount: savedAmountValue,
      monthly_contribution: monthlyContributionValue || 0,
      deadline,
      priority
    };
    
    let newGoal = await SavingGoalModel.create(goalData);

    if (savedAmountValue > 0) {
      try {
        await recordSavingsTransaction({
          userId,
          amount: savedAmountValue,
          isContribution: true,
          goalName: goal_name,
          transactionDate: new Date(),
          budgetId: budgetId || null,
        });
      } catch (error) {
        if (newGoal?.goal_id) {
          await SavingGoalModel.delete(newGoal.goal_id, userId);
        }
        throw error;
      }
    }
    
    return res.status(201).json({
      success: true,
      data: newGoal,
    });
  } catch (error) {
    console.error('Error creating saving goal:', error);
    return res.status(500).json({ 
      success: false,
      message: 'Server error while creating saving goal'
    });
  }
};

// Get all saving goals for a user
export const getAllSavingGoals = async (req, res) => {
  try {
    const user_id = req.user.id;
    
    const goals = await SavingGoalModel.getAllByUserId(user_id);
    
    return res.status(200).json(goals);
  } catch (error) {
    console.error('Error fetching saving goals:', error);
    return res.status(500).json({ 
      success: false,
      message: 'Server error while fetching saving goals'
    });
  }
};

// Get a specific saving goal by ID
export const getSavingGoalById = async (req, res) => {
  try {
    const { goalId } = req.params;
    const userId = req.user.id; // Get user ID from the authenticated request
    
    if (!goalId || !userId) {
      return res.status(400).json({
        success: false,
        message: 'Goal ID and User ID are required'
      });
    }
    
    const goal = await SavingGoalModel.getById(goalId, userId);
    
    if (!goal) {
      return res.status(404).json({ 
        success: false, 
        message: 'Saving goal not found'
      });
    }
    
    return res.status(200).json(goal);
  } catch (error) {
    console.error('Error fetching saving goal:', error);
    return res.status(500).json({ 
      success: false,
      message: 'Server error while fetching saving goal'
    });
  }
};

// Update a saving goal
export const updateSavingGoal = async (req, res) => {
  try {
    const { goalId } = req.params;
    const userId = req.user.id; // Get user ID from the authenticated request
    
    if (!goalId || !userId) {
      return res.status(400).json({ 
        success: false,
        message: 'Goal ID and User ID are required'
      });
    }

    // Get the existing goal to use as defaults
    const existingGoal = await SavingGoalModel.getById(goalId, userId);

    if (!existingGoal) {
      return res.status(404).json({ 
        success: false, 
        message: 'Saving goal not found'
      });
    }

    // For partial updates, only include the fields that are being updated
    const {
      budgetId,
      refundBudgetId,
    } = req.body;

    const goalData = {};
    
    // Only include fields that are present in the request
    if (req.body.saved_amount !== undefined) {
      goalData.saved_amount = parseFloat(req.body.saved_amount);
      if (isNaN(goalData.saved_amount) || goalData.saved_amount < 0) {
        return res.status(400).json({
          success: false,
          message: 'Saved amount must be zero or a positive number',
        });
      }
    }
    if (req.body.status !== undefined) {
      goalData.status = req.body.status;
    }
    if (req.body.goal_name !== undefined) {
      goalData.goal_name = req.body.goal_name;
    }
    if (req.body.target_amount !== undefined) {
      goalData.target_amount = parseFloat(req.body.target_amount);
      if (isNaN(goalData.target_amount) || goalData.target_amount <= 0) {
        return res.status(400).json({
          success: false,
          message: 'Target amount must be a positive number',
        });
      }
    }
    if (req.body.monthly_contribution !== undefined) {
      goalData.monthly_contribution = parseFloat(req.body.monthly_contribution);
      if (isNaN(goalData.monthly_contribution) || goalData.monthly_contribution < 0) {
        return res.status(400).json({
          success: false,
          message: 'Monthly contribution must be zero or a positive number',
        });
      }
    }
    if (req.body.deadline !== undefined) {
      goalData.deadline = req.body.deadline;
    }
    if (req.body.priority !== undefined) {
      goalData.priority = req.body.priority;
    }
    
    // If no fields to update, return the existing goal
    if (Object.keys(goalData).length === 0) {
      return res.status(200).json({
        success: true,
        data: existingGoal,
      });
    }

    if (goalData.saved_amount !== undefined && goalData.target_amount === undefined) {
      const targetAmount = parseFloat(existingGoal.target_amount);
      if (goalData.saved_amount > targetAmount) {
        return res.status(400).json({
          success: false,
          message: 'Saved amount cannot exceed the target amount',
        });
      }
    }
    
    let difference = 0;
    if (goalData.saved_amount !== undefined) {
      const newSavedAmount = goalData.saved_amount;
      const existingSavedAmount = parseFloat(existingGoal.saved_amount);
      difference = newSavedAmount - existingSavedAmount;

      if (difference > 0) {
        try {
          await recordSavingsTransaction({
            userId,
            amount: difference,
            isContribution: true,
            goalName: existingGoal.goal_name,
            transactionDate: new Date(),
            budgetId: budgetId || null,
          });
        } catch (error) {
          const status = error.code === 'WALLET_NOT_FOUND' ? 404 : 400;
          return res.status(status).json({
            success: false,
            message: error.message || 'Unable to record savings contribution',
          });
        }
      } else if (difference < 0) {
        try {
          await recordSavingsTransaction({
            userId,
            amount: Math.abs(difference),
            isContribution: false,
            goalName: existingGoal.goal_name,
            transactionDate: new Date(),
            budgetId: refundBudgetId || null,
          });
        } catch (error) {
          return res.status(500).json({
            success: false,
            message: error.message || 'Unable to record savings withdrawal',
          });
        }
      }
    }

    const updatedGoal = await SavingGoalModel.update(goalId, goalData, userId);
    
    if (!updatedGoal) {
      return res.status(404).json({ 
        success: false, 
        message: 'Saving goal not found or not authorized to update'
      });
    }
    
    return res.status(200).json({
      success: true,
      data: updatedGoal,
    });
  } catch (error) {
    console.error('Error updating saving goal:', error);
    return res.status(500).json({ 
      success: false,
      message: 'Server error while updating saving goal'
    });
  }
};

// Delete a saving goal
export const deleteSavingGoal = async (req, res) => {
  try {
    const { goalId } = req.params;
    const userId = req.user.id; // Get user ID from the authenticated request
    
    if (!goalId || !userId) {
      return res.status(400).json({
        success: false,
        message: 'Goal ID and User ID are required'
      });
    }
    const { refundBudgetId } = req.body || {};

    const existingGoal = await SavingGoalModel.getById(goalId, userId);

    if (!existingGoal) {
      return res.status(404).json({ 
        success: false, 
        message: 'Saving goal not found or not authorized to delete'
      });
    }

    const savedAmount = parseFloat(existingGoal.saved_amount);
    if (!isNaN(savedAmount) && savedAmount > 0) {
      await recordSavingsTransaction({
        userId,
        amount: savedAmount,
        isContribution: false,
        goalName: existingGoal.goal_name,
        transactionDate: new Date(),
        budgetId: refundBudgetId || null,
      });
    }
    
    const result = await SavingGoalModel.delete(goalId, userId);
    
    if (!result) {
      return res.status(404).json({ 
        success: false, 
        message: 'Saving goal not found or not authorized to delete'
      });
    }
    
    return res.status(200).json({ 
      success: true, 
      message: 'Saving goal deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting saving goal:', error);
    return res.status(500).json({ 
      success: false,
      message: 'Server error while deleting saving goal'
    });
  }
};

// Get summary statistics for user's goals
export const getSavingGoalsSummary = async (req, res) => {
  try {
    const user_id = req.query.userId;
    
    if (!user_id) {
      return res.status(400).json({
        success: false,
        message: 'User ID is required'
      });
    }
    
    const summary = await SavingGoalModel.getSummary(user_id);
    
    return res.status(200).json(summary);
  } catch (error) {
    console.error('Error fetching saving goals summary:', error);
    return res.status(500).json({ 
      success: false,
      message: 'Server error while fetching saving goals summary'
    });
  }
};