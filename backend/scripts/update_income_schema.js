import db from '../utils/db.js';

const addCategoryToIncome = async () => {
    try {
        console.log('Adding category_id column to income table...');

        // Check if column exists first to avoid errors
        const [columns] = await db.query(`
      SELECT COLUMN_NAME 
      FROM INFORMATION_SCHEMA.COLUMNS 
      WHERE TABLE_SCHEMA = DATABASE() 
      AND TABLE_NAME = 'income' 
      AND COLUMN_NAME = 'category_id'
    `);

        if (columns.length > 0) {
            console.log('category_id column already exists in income table.');
        } else {
            await db.query(`
        ALTER TABLE income
        ADD COLUMN category_id INT,
        ADD CONSTRAINT fk_income_category
        FOREIGN KEY (category_id) REFERENCES categories(category_id)
        ON DELETE SET NULL
      `);
            console.log('Successfully added category_id column to income table.');
        }

        process.exit(0);
    } catch (error) {
        console.error('Error updating schema:', error);
        process.exit(1);
    }
};

addCategoryToIncome();
