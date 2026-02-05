import db from "../utils/db.js";

// Helper function to format date for SQL queries
const formatDateForSQL = (dateValue) => {
  if (!dateValue) return null;

  let date;
  if (typeof dateValue === 'string') {
    date = new Date(dateValue);
  } else if (dateValue instanceof Date) {
    date = dateValue;
  } else {
    return null;
  }

  if (isNaN(date.getTime())) return null;

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
};

export const createTransaction = async ({
  userId,
  amount,
  transactionType,
  description,
  categoryId,
  budgetId,
  transactionDate,
}) => {
  try {
    // Start a transaction to ensure data consistency
    await db.query("START TRANSACTION");

    // Validate inputs
    if (!userId || !amount || !transactionType) {
      throw new Error("Required fields are missing");
    }

    // Validate amount
    if (isNaN(amount) || amount <= 0) {
      throw new Error("Amount must be a positive number");
    }

    // Get the user's wallet
    let walletId;
    let currentBalance;
    const [walletRows] = await db.query(
      "SELECT wallet_id, current_balance FROM wallet WHERE user_id = ? LIMIT 1",
      [userId]
    );

    if (!walletRows || walletRows.length === 0) {
      // If user doesn't have a wallet, create one
      const [result] = await db.query(
        "INSERT INTO wallet (user_id, initial_balance, current_balance) VALUES (?, 0, 0)",
        [userId]
      );
      walletId = result.insertId;
      currentBalance = 0;
    } else {
      // Use the existing wallet
      walletId = walletRows[0].wallet_id;
      currentBalance = walletRows[0].current_balance;
    }

    // Validate category if provided
    if (categoryId) {
      const [categoryRows] = await db.query(
        "SELECT * FROM categories WHERE category_id = ?",
        [categoryId]
      );

      if (!categoryRows || categoryRows.length === 0) {
        throw new Error("Invalid category");
      }
    }

    // Use current date if not provided
    const finalTransactionDate = transactionDate || new Date();

    let result;

    // Insert into appropriate table based on transaction type
    if (transactionType === "income") {
      [result] = await db.query(
        `INSERT INTO income (wallet_id, category_id, budget_id, amount, description, date) 
         VALUES (?, ?, ?, ?, ?, ?)`,
        [walletId, categoryId || null, budgetId || null, amount, description || null, finalTransactionDate]
      );
    } else if (transactionType === "expense") {
      [result] = await db.query(
        `INSERT INTO expenses (wallet_id, category_id, budget_id, amount, description, date) 
         VALUES (?, ?, ?, ?, ?, ?)`,
        [walletId, categoryId || null, budgetId || null, amount, description || null, finalTransactionDate]
      );
    } else {
      throw new Error("Invalid transaction type");
    }

    // Update wallet balance based on transaction type
    const newBalance =
      transactionType === "income"
        ? parseFloat(currentBalance) + parseFloat(amount)
        : parseFloat(currentBalance) - parseFloat(amount);

    await db.query(
      "UPDATE wallet SET current_balance = ? WHERE wallet_id = ?",
      [newBalance, walletId]
    );

    // Update money_spent if expense
    if (transactionType === "expense") {
      await db.query(
        "UPDATE wallet SET money_spent = money_spent + ? WHERE wallet_id = ?",
        [amount, walletId]
      );

      // Update budget remaining_amount if budgetId is provided
      if (budgetId) {
        // Check if budget exists and belongs to user
        const [budgetRows] = await db.query(
          "SELECT * FROM budget WHERE budget_id = ? AND user_id = ?",
          [budgetId, userId]
        );

        if (budgetRows && budgetRows.length > 0) {
          const budget = budgetRows[0];
          const currentRemaining = budget.remaining_amount !== undefined && budget.remaining_amount !== null
            ? parseFloat(budget.remaining_amount)
            : parseFloat(budget.amount);
          const newRemaining = Math.max(0, currentRemaining - parseFloat(amount)); // Ensure it doesn't go below 0

          await db.query(
            "UPDATE budget SET remaining_amount = ? WHERE budget_id = ? AND user_id = ?",
            [newRemaining, budgetId, userId]
          );

          console.log(`Budget ${budgetId} remaining amount updated from ${currentRemaining} to ${newRemaining}`);
        }
      }
    } 
    // Handle income being added back to budget (e.g., friends paying back)
    else if (transactionType === "income" && budgetId) {
      // Check if budget exists and belongs to user
      const [budgetRows] = await db.query(
        "SELECT * FROM budget WHERE budget_id = ? AND user_id = ?",
        [budgetId, userId]
      );

      if (budgetRows && budgetRows.length > 0) {
        const budget = budgetRows[0];
        const currentRemaining = budget.remaining_amount !== undefined && budget.remaining_amount !== null
          ? parseFloat(budget.remaining_amount)
          : parseFloat(budget.amount);
        // Add money back to budget, but don't exceed the original budget amount
        const newRemaining = Math.min(parseFloat(budget.amount), currentRemaining + parseFloat(amount));

        await db.query(
          "UPDATE budget SET remaining_amount = ? WHERE budget_id = ? AND user_id = ?",
          [newRemaining, budgetId, userId]
        );

        console.log(`Income added back to budget ${budgetId}: remaining amount updated from ${currentRemaining} to ${newRemaining}`);
      }
    }

    // Commit the transaction
    await db.query("COMMIT");

    return {
      transactionId: result.insertId,
      userId,
      amount,
      transactionType,
      description,
      categoryId,
      walletId,
      transactionDate: finalTransactionDate,
    };
  } catch (error) {
    // Rollback in case of error
    await db.query("ROLLBACK");
    console.error("Error in createTransaction:", error);
    throw error;
  }
};

// Update the updateTransaction function to work with actual schema
export const updateTransaction = async (transactionId, userId, updateData) => {
  try {
    // Start a transaction
    await db.query("START TRANSACTION");

    // Get the current transaction data (try expenses first, then income)
    let oldTransaction = null;
    let isExpense = false;

    let [rows] = await db.query(
      "SELECT * FROM expenses WHERE expense_id = ? AND wallet_id IN (SELECT wallet_id FROM wallet WHERE user_id = ?)",
      [transactionId, userId]
    );

    if (rows && rows.length > 0) {
      oldTransaction = rows[0];
      isExpense = true;
    } else {
      [rows] = await db.query(
        "SELECT * FROM income WHERE income_id = ? AND wallet_id IN (SELECT wallet_id FROM wallet WHERE user_id = ?)",
        [transactionId, userId]
      );
      if (rows && rows.length > 0) {
        oldTransaction = rows[0];
        isExpense = false;
      }
    }

    if (!oldTransaction) {
      throw new Error("Transaction not found");
    }

    const { amount: oldAmount } = oldTransaction;

    // Get user's wallet
    const [walletRows] = await db.query(
      "SELECT wallet_id, current_balance FROM wallet WHERE user_id = ? LIMIT 1",
      [userId]
    );

    if (!walletRows || walletRows.length === 0) {
      throw new Error("Wallet not found");
    }

    const wallet = walletRows[0];

    // Prepare update data
    const {
      amount = oldAmount,
      description = oldTransaction.description,
      categoryId = oldTransaction.category_id,
      transactionDate: newTransactionDate,
    } = updateData;

    // Format the transaction date for SQL if provided
    const finalNewTransactionDate = newTransactionDate
      ? formatDateForSQL(newTransactionDate)
      : null;

    // Update wallet balance - reverse old transaction effect
    let balanceAdjustment = 0;
    if (isExpense) {
      balanceAdjustment += parseFloat(oldAmount); // Add back the expense
    } else {
      balanceAdjustment -= parseFloat(oldAmount); // Subtract back the income
    }

    // Apply new transaction effect
    if (isExpense) {
      balanceAdjustment -= parseFloat(amount); // Subtract new expense
    } else {
      balanceAdjustment += parseFloat(amount); // Add new income
    }

    // Update wallet balance
    await db.query(
      "UPDATE wallet SET current_balance = current_balance + ? WHERE wallet_id = ?",
      [balanceAdjustment, wallet.wallet_id]
    );

    // Update money_spent if expense
    if (isExpense) {
      const spentAdjustment = parseFloat(amount) - parseFloat(oldAmount);
      await db.query(
        "UPDATE wallet SET money_spent = money_spent + ? WHERE wallet_id = ?",
        [spentAdjustment, wallet.wallet_id]
      );

      // Update the expense record (including date if provided)
      if (newTransactionDate) {
        await db.query(
          `UPDATE expenses 
           SET amount = ?, description = ?, category_id = ?, date = ? 
           WHERE expense_id = ?`,
          [amount, description, categoryId, finalNewTransactionDate, transactionId]
        );
      } else {
        await db.query(
          `UPDATE expenses 
           SET amount = ?, description = ?, category_id = ? 
           WHERE expense_id = ?`,
          [amount, description, categoryId, transactionId]
        );
      }
    } else {
      // Update the income record (including date if provided)
      if (newTransactionDate) {
        await db.query(
          `UPDATE income 
           SET amount = ?, description = ?, category_id = ?, date = ? 
           WHERE income_id = ?`,
          [amount, description, categoryId, finalNewTransactionDate, transactionId]
        );
      } else {
        await db.query(
          `UPDATE income 
           SET amount = ?, description = ?, category_id = ? 
           WHERE income_id = ?`,
          [amount, description, categoryId, transactionId]
        );
      }
    }

    // Update budget if it's an expense and linked to a budget
    if (isExpense && oldTransaction.budget_id) {
      const amountDifference = parseFloat(amount) - parseFloat(oldAmount);

      if (amountDifference !== 0) {
        await db.query(
          "UPDATE budget SET remaining_amount = remaining_amount - ? WHERE budget_id = ?",
          [amountDifference, oldTransaction.budget_id]
        );
      }
    }

    // Commit the transaction
    await db.query("COMMIT");

    return {
      transactionId,
      userId,
      amount,
      description,
      categoryId,
    };
  } catch (error) {
    await db.query("ROLLBACK");
    console.error("Error in updateTransaction:", error);
    throw error;
  }
};

// Add the deleteTransaction function
export const deleteTransaction = async (transactionId, userId) => {
  try {
    // Start a transaction
    await db.query("START TRANSACTION");

    // Get the transaction to be deleted (try expenses first)
    let transaction = null;
    let isExpense = false;

    let [rows] = await db.query(
      "SELECT * FROM expenses WHERE expense_id = ? AND wallet_id IN (SELECT wallet_id FROM wallet WHERE user_id = ?)",
      [transactionId, userId]
    );

    if (rows && rows.length > 0) {
      transaction = rows[0];
      isExpense = true;
    } else {
      [rows] = await db.query(
        "SELECT * FROM income WHERE income_id = ? AND wallet_id IN (SELECT wallet_id FROM wallet WHERE user_id = ?)",
        [transactionId, userId]
      );
      if (rows && rows.length > 0) {
        transaction = rows[0];
        isExpense = false;
      }
    }

    if (!transaction) {
      throw new Error("Transaction not found");
    }

    // Update wallet balance
    if (isExpense) {
      // If deleting expense, add the amount back to wallet
      await db.query(
        "UPDATE wallet SET current_balance = current_balance + ? WHERE wallet_id = ?",
        [transaction.amount, transaction.wallet_id]
      );
      // Also update money_spent
      await db.query(
        "UPDATE wallet SET money_spent = money_spent - ? WHERE wallet_id = ?",
        [transaction.amount, transaction.wallet_id]
      );
    } else {
      // If deleting income, subtract from wallet balance
      await db.query(
        "UPDATE wallet SET current_balance = current_balance - ? WHERE wallet_id = ?",
        [transaction.amount, transaction.wallet_id]
      );
    }

    // Delete the transaction
    if (isExpense) {
      await db.query(
        "DELETE FROM expenses WHERE expense_id = ?",
        [transactionId]
      );
    } else {
      await db.query(
        "DELETE FROM income WHERE income_id = ?",
        [transactionId]
      );
    }

    // Update budget if linked to a budget
    if (transaction.budget_id) {
      if (isExpense) {
        // If deleting expense, add money back to budget
        await db.query(
          "UPDATE budget SET remaining_amount = remaining_amount + ? WHERE budget_id = ?",
          [transaction.amount, transaction.budget_id]
        );
      } else {
        // If deleting income that was added back to budget, subtract from budget
        await db.query(
          "UPDATE budget SET remaining_amount = remaining_amount - ? WHERE budget_id = ?",
          [transaction.amount, transaction.budget_id]
        );
      }
    }

    // Commit the transaction
    await db.query("COMMIT");

    return { success: true, message: "Transaction deleted successfully" };
  } catch (error) {
    await db.query("ROLLBACK");
    console.error("Error in deleteTransaction:", error);
    throw error;
  }
};
// Add this function to the file (if it doesn't exist already)
export const getBudgetSummary = async (userId) => {
  try {
    const [rows] = await db.query(
      `SELECT b.budget_id, b.category_id, c.category_name, 
              b.amount as budget_amount, 
              b.remaining_amount,
              DATE_FORMAT(b.start_date, '%Y-%m-%d') as start_date,
              DATE_FORMAT(b.end_date, '%Y-%m-%d') as end_date
       FROM budget b
       JOIN categories c ON b.category_id = c.category_id
       WHERE b.user_id = ? AND b.end_date >= CURDATE()
       ORDER BY b.end_date ASC`,
      [userId]
    );

    return rows || [];
  } catch (error) {
    console.error("Error in getBudgetSummary:", error);
    throw error;
  }
};
export const getTransactionById = async (transactionId, userId) => {
  try {
    if (!transactionId || !userId) {
      throw new Error("Transaction ID and User ID are required");
    }

    // Try to find in expenses table
    let [rows] = await db.query(
      `SELECT 
        expense_id as transaction_id,
        'expense' as transaction_type,
        amount,
        description,
        date as transaction_date,
        category_id,
        c.category_name,
        DATE_FORMAT(date, '%Y-%m-%d') as formatted_date
       FROM expenses e
       LEFT JOIN categories c ON e.category_id = c.category_id
       WHERE e.expense_id = ? AND e.wallet_id IN (SELECT wallet_id FROM wallet WHERE user_id = ?)`,
      [transactionId, userId]
    );

    if (rows && rows.length > 0) {
      return rows[0];
    }

    // Try to find in income table
    [rows] = await db.query(
      `SELECT 
        income_id as transaction_id,
        'income' as transaction_type,
        amount,
        description,
        date as transaction_date,
        NULL as category_id,
        NULL as category_name,
        DATE_FORMAT(date, '%Y-%m-%d') as formatted_date
       FROM income
       WHERE income_id = ? AND wallet_id IN (SELECT wallet_id FROM wallet WHERE user_id = ?)`,
      [transactionId, userId]
    );

    if (!rows || rows.length === 0) {
      throw new Error("Transaction not found");
    }

    return rows[0];
  } catch (error) {
    console.error("Error in getTransactionById:", error);
    throw error;
  }
};

export const getTransactionsByUserId = async (userId) => {
  try {
    if (!userId) {
      throw new Error("User ID is required");
    }

    // Get expenses
    const [expenses] = await db.query(
      `SELECT 
        expense_id as transaction_id,
        'expense' as transaction_type,
        amount,
        description,
        date as transaction_date,
        e.category_id,
        e.budget_id,
        c.category_name,
        DATE_FORMAT(date, '%Y-%m-%d') as formatted_date
       FROM expenses e
       LEFT JOIN categories c ON e.category_id = c.category_id
       WHERE e.wallet_id IN (SELECT wallet_id FROM wallet WHERE user_id = ?)
       ORDER BY date DESC`,
      [userId]
    );

    // Get income
    const [income] = await db.query(
      `SELECT 
        income_id as transaction_id,
        'income' as transaction_type,
        amount,
        description,
        date as transaction_date,
        i.category_id,
        i.budget_id,
        c.category_name,
        DATE_FORMAT(date, '%Y-%m-%d') as formatted_date
       FROM income i
       LEFT JOIN categories c ON i.category_id = c.category_id
       WHERE i.wallet_id IN (SELECT wallet_id FROM wallet WHERE user_id = ?)
       ORDER BY date DESC`,
      [userId]
    );

    // Combine and sort by date
    const allTransactions = [...(expenses || []), ...(income || [])].sort(
      (a, b) => new Date(b.transaction_date) - new Date(a.transaction_date)
    );

    return allTransactions || [];
  } catch (error) {
    console.error("Error in getTransactionsByUserId:", error);
    throw error;
  }
};

export const getRecentTransactions = async (userId) => {
  try {
    // Get recent expenses
    const [expenses] = await db.query(
      `SELECT 
        expense_id as id,
        amount,
        'expense' as type,
        description,
        DATE_FORMAT(date, '%Y-%m-%d') as date,
        c.category_name as category
       FROM expenses e
       LEFT JOIN categories c ON e.category_id = c.category_id
       WHERE e.wallet_id IN (SELECT wallet_id FROM wallet WHERE user_id = ?)
       ORDER BY date DESC
       LIMIT 3`,
      [userId]
    );

    // Get recent income
    const [income] = await db.query(
      `SELECT 
        income_id as id,
        amount,
        'income' as type,
        description,
        DATE_FORMAT(date, '%Y-%m-%d') as date,
        'Income' as category
       FROM income
       WHERE wallet_id IN (SELECT wallet_id FROM wallet WHERE user_id = ?)
       ORDER BY date DESC
       LIMIT 2`,
      [userId]
    );

    // Combine and get top 5 most recent
    const allTransactions = [...(expenses || []), ...(income || [])]
      .sort((a, b) => new Date(b.date) - new Date(a.date))
      .slice(0, 5);

    // Format the response
    return allTransactions.map(row => ({
      id: row.id,
      amount: parseFloat(row.amount),
      type: row.type,
      description: row.description,
      date: row.date,
      category: row.category
    }));
  } catch (error) {
    console.error('Error in getRecentTransactions:', error);
    throw error;
  }
};
