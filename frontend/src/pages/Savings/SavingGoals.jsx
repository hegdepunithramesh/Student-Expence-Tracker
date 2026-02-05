import React, { useState, useEffect, useContext } from 'react';
import { AuthContext } from '../../context/authContext';
import axiosInstance from '../../services/axiosInstance';
import Confetti from 'react-confetti';
import { motion as Motion } from 'framer-motion';
import './SavingGoals.css';

const SavingGoals = () => {
  const { currentUser } = useContext(AuthContext);
  const [goals, setGoals] = useState([]);
  const [completedGoals, setCompletedGoals] = useState([]);
  const [showConfetti, setShowConfetti] = useState(false);
  const [formData, setFormData] = useState({
    goal_name: '',
    target_amount: '',
    saved_amount: '',
    monthly_contribution: '',
    deadline: '',
    priority: 'Medium'
  });
  const [editingGoal, setEditingGoal] = useState(null);
  const [isFormVisible, setIsFormVisible] = useState(false);
  const [walletInfo, setWalletInfo] = useState(null);
  const [savingsBudgets, setSavingsBudgets] = useState([]);

  // Fetch all goals and wallet info on component mount
  useEffect(() => {
    if (currentUser && currentUser.user_id) {
      fetchGoals();
      fetchWalletInfo();
      fetchGoals();
      fetchWalletInfo();
      fetchActiveBudgets();
    }
  }, [currentUser]);

  const fetchWalletInfo = async () => {
    try {
      const response = await axiosInstance.get('/api/wallet/balance');
      if (response.data?.success && response.data?.data) {
        // Backend returns data as an array, so access first element
        const walletData = Array.isArray(response.data.data)
          ? response.data.data[0]
          : response.data.data;
        const currentBalance = parseFloat(walletData?.current_balance ?? 0);
        setWalletInfo({
          balance: isNaN(currentBalance) ? 0 : currentBalance
        });
      } else {
        setWalletInfo({ balance: 0 });
      }
    } catch (error) {
      console.error('Error fetching wallet info:', error);
      setWalletInfo({ balance: 0 });
    }
  };

  const fetchGoals = async () => {
    try {
      const response = await axiosInstance.get('/api/savings');

      // Separate active and completed goals
      const activeGoals = response.data.filter(goal => goal.status !== 'completed');
      const completed = response.data.filter(goal => goal.status === 'completed');

      setGoals(activeGoals);
      setCompletedGoals(completed);
    } catch (error) {
      console.error('Error fetching goals:', error);
    }
  };

  const fetchActiveBudgets = async () => {
    try {
      const response = await axiosInstance.get('/api/budget');
      if (response.data?.success && Array.isArray(response.data.data)) {
        const today = new Date();
        today.setHours(0, 0, 0, 0); // Reset time to start of day for accurate comparison

        const activeBudgets = response.data.data.filter((budget) => {
          // Check if dates exist
          if (!budget.start_date || !budget.end_date) {
            return false;
          }

          // Parse dates and reset time to start of day for comparison
          const startDate = new Date(budget.start_date);
          startDate.setHours(0, 0, 0, 0);
          const endDate = new Date(budget.end_date);
          endDate.setHours(23, 59, 59, 999); // Include the entire end date

          // Budget is active if today is between start and end date (inclusive)
          return startDate <= today && endDate >= today;
        });

        console.log('Found active budgets:', activeBudgets.length, activeBudgets);
        setSavingsBudgets(activeBudgets);
        return activeBudgets; // Return the budgets
      } else {
        console.log('Budget API response structure:', response.data);
        setSavingsBudgets([]);
        return [];
      }
    } catch (error) {
      console.error('Error fetching active budgets:', error);
      setSavingsBudgets([]);
      return [];
    }
  };

  const chooseBudget = (actionLabel, budgetsToUse = null) => {
    const budgets = budgetsToUse || savingsBudgets;

    if (budgets.length === 0) {
      return null;
    }

    if (budgets.length === 1) {
      return budgets[0].budget_id;
    }

    const options = budgets
      .map((budget, index) => {
        const remaining =
          parseFloat(budget.remaining_amount ?? budget.amount) || 0;
        return `${index + 1}. ${budget.category_name} - ₹${remaining.toLocaleString()} remaining (Budget ID: ${budget.budget_id})`;
      })
      .join('\n');

    const input = window.prompt(
      `${actionLabel}\n${options}\nEnter the number of the budget to use:`
    );

    if (input === null) {
      return undefined;
    }

    const selection = parseInt(input, 10);
    if (
      Number.isNaN(selection) ||
      selection < 1 ||
      selection > budgets.length
    ) {
      alert('Invalid selection. Please try again.');
      return undefined;
    }

    return budgets[selection - 1].budget_id;
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      const initialSavedAmount = parseFloat(formData.saved_amount) || 0;

      if (initialSavedAmount < 0) {
        alert("Saved amount cannot be negative.");
        return;
      }

      let contributionBudgetId = null;
      let refundBudgetId = null;

      if (!editingGoal && initialSavedAmount > 0) {
        const selected = chooseBudget(
          'Select which budget should cover this savings contribution.'
        );
        if (selected === undefined) return;
        contributionBudgetId = selected;
      }

      if (editingGoal) {
        const newSavedAmount = parseFloat(formData.saved_amount) || 0;
        const existingSavedAmount =
          parseFloat(editingGoal.saved_amount) || 0;

        if (newSavedAmount > existingSavedAmount) {
          const selected = chooseBudget(
            'Select which budget should cover the additional savings.'
          );
          if (selected === undefined) return;
          contributionBudgetId = selected;
        } else if (newSavedAmount < existingSavedAmount) {
          const selected = chooseBudget(
            'Select which budget should receive the withdrawn savings.'
          );
          if (selected === undefined) return;
          refundBudgetId = selected;
        }
      }

      const dataToSubmit = {
        ...formData,
        budgetId: contributionBudgetId,
        refundBudgetId,
      };

      let response;
      if (editingGoal) {
        response = await axiosInstance.put(
          `/api/savings/${editingGoal.goal_id}`,
          dataToSubmit
        );
      } else {
        response = await axiosInstance.post('/api/savings', dataToSubmit);
      }

      if (response.data?.success === false) {
        throw new Error(response.data?.message || 'Unable to save goal.');
      }

      resetForm();
      await Promise.all([
        fetchGoals(),
        fetchWalletInfo(),
        fetchGoals(),
        fetchWalletInfo(),
        fetchActiveBudgets(),
      ]);
    } catch (error) {
      console.error('Error saving goal:', error);
      const message =
        error.response?.data?.message ||
        error.message ||
        'Error saving goal. Please try again.';
      alert(message);
    }
  };

  const handleEdit = (goal) => {
    setEditingGoal(goal);
    setFormData({
      goal_name: goal.goal_name,
      target_amount: goal.target_amount,
      saved_amount: goal.saved_amount,
      monthly_contribution: goal.monthly_contribution || '',
      deadline: new Date(goal.deadline).toISOString().split('T')[0],
      priority: goal.priority
    });
    setIsFormVisible(true);
  };

  const handleDelete = async (goal) => {
    try {
      let refundBudgetId = null;
      const savedAmount = parseFloat(goal.saved_amount) || 0;
      if (savedAmount > 0) {
        const selected = chooseBudget(
          'Select which budget should receive the refunded savings.'
        );
        if (selected === undefined) return;
        refundBudgetId = selected;
      }

      await axiosInstance.delete(`/api/savings/${goal.goal_id}`, {
        data: { refundBudgetId },
      });
      await Promise.all([
        fetchGoals(),
        fetchWalletInfo(),
        fetchGoals(),
        fetchWalletInfo(),
        fetchActiveBudgets(),
      ]);
    } catch (error) {
      console.error('Error deleting goal:', error);
      alert(error.response?.data?.message || 'Error deleting goal. Please try again.');
    }
  };

  const handleUpdateAmount = async (goal, amountChange) => {
    try {
      const newAmount = parseFloat(goal.saved_amount) + amountChange;

      // Prevent negative saved amounts
      if (newAmount < 0) {
        alert("Saved amount cannot be negative!");
        return;
      }

      // Quick client-side check to avoid unnecessary requests
      if (amountChange > 0) {
        const walletResponse = await axiosInstance.get('/api/wallet/balance');
        // Backend returns data as an array, so access first element
        const walletData = Array.isArray(walletResponse.data?.data)
          ? walletResponse.data.data[0]
          : walletResponse.data?.data;
        const currentBalance = parseFloat(walletData?.current_balance ?? 0);
        if (isNaN(currentBalance) || currentBalance < amountChange) {
          alert('Insufficient wallet balance. Please add funds to your wallet first.');
          return;
        }
      }

      let contributionBudgetId = null;
      let refundBudgetId = null;

      if (amountChange > 0) {
        // Refresh budgets before checking to ensure we have the latest data
        let budgets = savingsBudgets;
        if (budgets.length === 0) {
          budgets = await fetchActiveBudgets();
        }

        const selected = chooseBudget(
          'Select which budget should cover this savings contribution.',
          budgets
        );
        if (selected === undefined || selected === null) {
          if (selected === null) {
            alert('No active budgets available. Please create a budget first.');
          }
          return;
        }
        contributionBudgetId = selected;
      } else if (amountChange < 0) {
        // Refresh budgets before checking to ensure we have the latest data
        let budgets = savingsBudgets;
        if (budgets.length === 0) {
          budgets = await fetchActiveBudgets();
        }

        const selected = chooseBudget(
          'Select which budget should receive the withdrawn savings.',
          budgets
        );
        if (selected === undefined || selected === null) {
          if (selected === null) {
            alert('No active budgets available. Please create a budget first.');
          }
          return;
        }
        refundBudgetId = selected;
      }

      const updateData = {
        saved_amount: newAmount,
        budgetId: contributionBudgetId,
        refundBudgetId,
      };

      const isNowComplete = newAmount >= parseFloat(goal.target_amount);
      if (isNowComplete && goal.status !== 'completed') {
        updateData.status = 'completed';
        setShowConfetti(true);
        setTimeout(() => setShowConfetti(false), 5000);
      }

      const goalUpdateResponse = await axiosInstance.put(
        `/api/savings/${goal.goal_id}`,
        updateData
      );

      if (goalUpdateResponse.data?.success === false) {
        throw new Error(goalUpdateResponse.data?.message || 'Failed to update savings goal');
      }

      // Refresh both wallet and goals data
      await Promise.all([
        fetchWalletInfo(),
        fetchGoals(),
        fetchGoals(),
        fetchActiveBudgets(),
      ]);
    } catch (error) {
      console.error('Error updating amount:', error);
      const message =
        error.response?.data?.message ||
        error.message ||
        'Error updating amount. Please try again.';
      alert(message);
    }
  };

  const resetForm = () => {
    setFormData({
      goal_name: '',
      target_amount: '',
      saved_amount: '',
      monthly_contribution: '',
      deadline: '',
      priority: 'Medium'
    });
    setEditingGoal(null);
    setIsFormVisible(false);
  };

  const calculateProgress = (saved, target) => {
    const progress = (parseFloat(saved) / parseFloat(target)) * 100;
    return Math.min(progress, 100).toFixed(0);
  };

  const renderPriorityBadge = (priority) => {
    let className = 'priority-badge';

    switch (priority) {
      case 'High':
        className += ' high';
        break;
      case 'Medium':
        className += ' medium';
        break;
      case 'Low':
        className += ' low';
        break;
      default:
        break;
    }

    return <span className={className}>{priority}</span>;
  };

  // Check if user is logged in
  if (!currentUser || !currentUser.user_id) {
    return (
      <div className="saving-goals-container">
        <p className="no-goals-message">Please log in to view and manage your saving goals.</p>
      </div>
    );
  }

  return (
    <div className="saving-goals-container">
      {showConfetti && <Confetti recycle={false} numberOfPieces={500} />}

      <div className="saving-goals-header">
        <h1>Savings Goals</h1>
        <button
          className="add-goal-btn"
          onClick={() => setIsFormVisible(!isFormVisible)}
        >
          {isFormVisible ? 'Cancel' : '+ Add New Goal'}
        </button>
      </div>

      {walletInfo && (
        <div className="wallet-info">
          <p>Current Wallet Balance: ${parseFloat(walletInfo.balance || 0).toFixed(2)}</p>
        </div>
      )}

      <Motion.div
        className={`goal-form-container ${isFormVisible ? 'visible' : ''}`}
        initial={{ height: 0, opacity: 0 }}
        animate={{ height: isFormVisible ? 'auto' : 0, opacity: isFormVisible ? 1 : 0 }}
        transition={{ duration: 0.3 }}
      >
        <form onSubmit={handleSubmit} className="goal-form">
          <h2>{editingGoal ? 'Edit Goal' : 'Add New Goal'}</h2>

          <div className="form-group">
            <label htmlFor="goal_name">Goal Name</label>
            <input
              type="text"
              id="goal_name"
              name="goal_name"
              value={formData.goal_name}
              onChange={handleInputChange}
              placeholder="e.g., Buy a Laptop"
              required
            />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="target_amount">Target Amount (₹)</label>
              <input
                type="number"
                id="target_amount"
                name="target_amount"
                value={formData.target_amount}
                onChange={handleInputChange}
                placeholder="50000"
                min="1"
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="saved_amount">Initial Saved Amount (₹)</label>
              <input
                type="number"
                id="saved_amount"
                name="saved_amount"
                value={formData.saved_amount}
                onChange={handleInputChange}
                placeholder="0"
                min="0"
                required
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="monthly_contribution">Monthly Contribution (₹)</label>
              <input
                type="number"
                id="monthly_contribution"
                name="monthly_contribution"
                value={formData.monthly_contribution}
                onChange={handleInputChange}
                placeholder="e.g., 1000"
                min="0"
              />
            </div>

            <div className="form-group">
              <label htmlFor="deadline">Target Date</label>
              <input
                type="date"
                id="deadline"
                name="deadline"
                value={formData.deadline}
                onChange={handleInputChange}
                required
              />
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="priority">Priority Level</label>
            <select
              id="priority"
              name="priority"
              value={formData.priority}
              onChange={handleInputChange}
              required
            >
              <option value="Low">Low</option>
              <option value="Medium">Medium</option>
              <option value="High">High</option>
            </select>
          </div>

          <div className="form-actions">
            <button type="submit" className="submit-btn">
              {editingGoal ? 'Update Goal' : 'Save Goal'}
            </button>
            <button type="button" className="cancel-btn" onClick={resetForm}>
              Cancel
            </button>
          </div>
        </form>
      </Motion.div>

      <div className="goals-section">
        <h2>Active Goals</h2>
        {goals.length === 0 ? (
          <p className="no-goals-message">No active goals. Create one to get started!</p>
        ) : (
          <div className="goals-grid">
            {goals.map(goal => (
              <Motion.div
                key={goal.goal_id}
                className="goal-card"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3 }}
              >
                <div className="goal-header">
                  <h3>{goal.goal_name}</h3>
                  {renderPriorityBadge(goal.priority)}
                </div>

                <div className="goal-amounts">
                  <p className="saved-amount">
                    ₹{parseFloat(goal.saved_amount).toLocaleString()}
                    <span className="amount-label">saved</span>
                  </p>
                  <p className="target-amount">
                    of ₹{parseFloat(goal.target_amount).toLocaleString()}
                    <span className="amount-label">target</span>
                  </p>
                </div>

                <div className="progress-container">
                  <div
                    className="progress-bar"
                    style={{ width: `${calculateProgress(goal.saved_amount, goal.target_amount)}%` }}
                  ></div>
                  <span className="progress-text">
                    {calculateProgress(goal.saved_amount, goal.target_amount)}%
                  </span>
                </div>

                <p className="deadline">
                  Target date: {new Date(goal.deadline).toLocaleDateString()}
                </p>

                {goal.monthly_contribution > 0 && (
                  <p className="monthly-contribution">
                    Monthly contribution: ₹{parseFloat(goal.monthly_contribution).toLocaleString()}
                  </p>
                )}

                <div className="quick-update">
                  {goal.monthly_contribution > 0 ? (
                    <>
                      <button
                        onClick={() => handleUpdateAmount(goal, parseFloat(goal.monthly_contribution))}
                        className="quick-add-btn"
                      >
                        +₹{parseFloat(goal.monthly_contribution).toLocaleString()}
                      </button>
                      <button
                        onClick={() => handleUpdateAmount(goal, -parseFloat(goal.monthly_contribution))}
                        className="quick-subtract-btn"
                      >
                        -₹{parseFloat(goal.monthly_contribution).toLocaleString()}
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        onClick={() => handleUpdateAmount(goal, 1000)}
                        className="quick-add-btn"
                      >
                        +₹1000
                      </button>
                      <button
                        onClick={() => handleUpdateAmount(goal, -1000)}
                        className="quick-subtract-btn"
                      >
                        -₹1000
                      </button>
                    </>
                  )}
                </div>

                <div className="goal-actions">
                  <button
                    className="edit-btn"
                    onClick={() => handleEdit(goal)}
                  >
                    <i className="fas fa-edit"></i> Edit
                  </button>
                  <button
                    className="delete-btn"
                    onClick={() => handleDelete(goal)}
                  >
                    <i className="fas fa-trash"></i> Delete
                  </button>
                </div>
              </Motion.div>
            ))}
          </div>
        )}
      </div>

      {completedGoals.length > 0 && (
        <div className="completed-goals-section">
          <h2>Completed Goals</h2>
          <div className="goals-grid">
            {completedGoals.map(goal => (
              <Motion.div
                key={goal.goal_id}
                className="goal-card completed"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3 }}
              >
                <div className="goal-header">
                  <h3>{goal.goal_name}</h3>
                  <span className="completion-badge">
                    <i className="fas fa-check-circle"></i> Completed
                  </span>
                </div>

                <div className="goal-amounts">
                  <p className="saved-amount">
                    ₹{parseFloat(goal.saved_amount).toLocaleString()}
                    <span className="amount-label">saved</span>
                  </p>
                  <p className="target-amount">
                    of ₹{parseFloat(goal.target_amount).toLocaleString()}
                    <span className="amount-label">target</span>
                  </p>
                </div>

                <div className="progress-container">
                  <div
                    className="progress-bar"
                    style={{ width: '100%' }}
                  ></div>
                  <span className="progress-text">100%</span>
                </div>

                <p className="deadline">
                  Completed on: {new Date(goal.updated_at).toLocaleDateString()}
                </p>

                <div className="goal-actions">
                  <button
                    className="delete-btn"
                    onClick={() => handleDelete(goal)}
                  >
                    <i className="fas fa-trash"></i> Remove
                  </button>
                </div>
              </Motion.div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default SavingGoals;