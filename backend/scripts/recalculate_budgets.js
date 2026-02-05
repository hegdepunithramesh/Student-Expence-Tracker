import db from '../utils/db.js';

const recalculateBudgets = async () => {
    try {
        console.log('Starting budget recalculation...');

        // Get all budgets
        const [budgets] = await db.query('SELECT * FROM budget');
        console.log(`Found ${budgets.length} budgets.`);

        for (const budget of budgets) {
            // Get total expenses for this budget based on category and date range
            // Note: budget.start_date and budget.end_date might be Date objects or strings depending on driver
            // We'll use SQL params to be safe

            const [result] = await db.query(
                `SELECT SUM(amount) as total_spent 
         FROM expenses 
         WHERE category_id = ? 
         AND date >= ? 
         AND date <= ?`,
                [budget.category_id, budget.start_date, budget.end_date]
            );

            const totalSpent = parseFloat(result[0].total_spent || 0);
            const originalAmount = parseFloat(budget.amount);
            const correctRemaining = Math.max(0, originalAmount - totalSpent);

            console.log(`Budget ${budget.budget_id} (Cat: ${budget.category_id}): Amount ${originalAmount}, Spent ${totalSpent}, New Remaining ${correctRemaining}`);

            // Update the budget
            await db.query(
                'UPDATE budget SET remaining_amount = ? WHERE budget_id = ?',
                [correctRemaining, budget.budget_id]
            );
        }

        console.log('Budget recalculation complete.');
        process.exit(0);
    } catch (error) {
        console.error('Error recalculating budgets:', error);
        process.exit(1);
    }
};

recalculateBudgets();
