import { useState, useEffect } from 'react';
import { useAuth } from '../../context/authContext';
import API from '../../services/axiosInstance';
import './DebtTracker.css';

const DebtTracker = () => {
  const { currentUser } = useAuth();
  const [debts, setDebts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [formData, setFormData] = useState({
    name: '',
    amount: '',
    date: new Date().toISOString().split('T')[0],
    type: 'giving'
  });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [debtBudgets, setDebtBudgets] = useState([]);
  const [selectedBudgetId, setSelectedBudgetId] = useState('');

  useEffect(() => {
    fetchDebts();
    fetchDebtBudgets();
  }, [currentUser]);

  const fetchDebts = async () => {
    try {
      setLoading(true);
      const response = await API.get('api/debts', { withCredentials: true });
      if (response.data.success) {
        setDebts(response.data.data);
      }
      setLoading(false);
    } catch (err) {
      console.error('Error fetching debts:', err);
      setError('Failed to load debts. Please try again.');
      setLoading(false);
    }
  };

  const fetchDebtBudgets = async () => {
    try {
      const response = await API.get('api/budget', { withCredentials: true });
      if (response.data?.success && Array.isArray(response.data.data)) {
        const today = new Date();
        const activeBudgets = response.data.data.filter((budget) => {
          if (!budget?.category_name) return false;
          if (String(budget.category_name).toLowerCase() !== 'debt payment') {
            return false;
          }
          const startDate = new Date(budget.start_date);
          const endDate = new Date(budget.end_date);
          return startDate <= today && endDate >= today;
        });

        setDebtBudgets(activeBudgets);

        if (activeBudgets.length === 1) {
          setSelectedBudgetId(activeBudgets[0].budget_id);
        }
      } else {
        setDebtBudgets([]);
        setSelectedBudgetId('');
      }
    } catch (err) {
      console.error('Error fetching debt budgets:', err);
      setDebtBudgets([]);
      setSelectedBudgetId('');
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));

    if (name === 'type') {
      if (value !== 'giving') {
        setSelectedBudgetId('');
      } else if (debtBudgets.length === 1) {
        setSelectedBudgetId(debtBudgets[0].budget_id);
      }
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    
    if (!formData.name || !formData.amount) {
      setError('Please fill in all required fields');
      return;
    }
    
    try {
      const payload = {
        name: formData.name,
        amount: parseFloat(formData.amount),
        date: formData.date,
        type: formData.type
      };

      if (formData.type === 'giving') {
        if (debtBudgets.length > 0 && !selectedBudgetId) {
          setError('Please select a budget for this debt payment.');
          return;
        }
        payload.budgetId = selectedBudgetId || null;
      }
      
      const response = await API.post('api/debts', payload, { withCredentials: true });
      if (response.data.success) {
        setSuccess('Debt recorded successfully!');
        setFormData({
          name: '',
          amount: '',
          date: new Date().toISOString().split('T')[0],
          type: 'giving'
        });
        if (debtBudgets.length === 1) {
          setSelectedBudgetId(debtBudgets[0].budget_id);
        } else {
          setSelectedBudgetId('');
        }
        fetchDebts();
        fetchDebtBudgets();
      }
    } catch (err) {
      console.error('Error creating debt record:', err);
      setError(err.response?.data?.message || 'Failed to record debt. Please try again.');
    }
  };

  const handleDelete = async (debtId) => {
    if (!window.confirm('Are you sure you want to delete this debt record?')) {
      return;
    }
    
    try {
      const response = await API.delete(`api/debts/${debtId}`, { withCredentials: true });
      if (response.data.success) {
        setSuccess('Debt deleted successfully!');
        fetchDebts();
        fetchDebtBudgets();
      }
    } catch (err) {
      console.error('Error deleting debt:', err);
      setError('Failed to delete debt. Please try again.');
    }
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString();
  };

  return (
    <div className="debt-loans-container">
      <div className="debt-form-container">
        <h2>Record New Debt/Loan</h2>
        {error && <div className="error-message">{error}</div>}
        {success && <div className="success-message">{success}</div>}
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="name">Creditor/Debtor Name *</label>
            <input
              type="text"
              id="name"
              name="name"
              value={formData.name}
              onChange={handleChange}
              placeholder="Person or organization name"
              required
            />
          </div>
          
          <div className="form-group">
            <label htmlFor="amount">Amount (₹) *</label>
            <input
              type="number"
              id="amount"
              name="amount"
              value={formData.amount}
              onChange={handleChange}
              placeholder="Amount"
              step="0.01"
              min="0"
              required
            />
          </div>
          
          <div className="form-group">
            <label htmlFor="type">Type *</label>
            <select
              id="type"
              name="type"
              value={formData.type}
              onChange={handleChange}
              required
            >
              <option value="giving">I am giving (I owe money)</option>
              <option value="taking">I am taking (They owe me)</option>
            </select>
          </div>

          {formData.type === 'giving' && debtBudgets.length > 0 && (
            <div className="form-group">
              <label htmlFor="budget">Budget</label>
              <select
                id="budget"
                name="budget"
                value={selectedBudgetId}
                onChange={(e) => setSelectedBudgetId(e.target.value)}
                required
              >
                <option value="">
                  Select a budget to apply this payment
                </option>
                {debtBudgets.map((budget) => {
                  const remaining =
                    parseFloat(budget.remaining_amount ?? budget.amount) || 0;
                  return (
                    <option key={budget.budget_id} value={budget.budget_id}>
                      {budget.category_name} - ₹
                      {remaining.toLocaleString()} remaining
                    </option>
                  );
                })}
              </select>
            </div>
          )}
          
          <div className="form-group">
            <label htmlFor="date">Date</label>
            <input
              type="date"
              id="date"
              name="date"
              value={formData.date}
              onChange={handleChange}
            />
          </div>
          
          <button type="submit" className="submit-button">
            Record Debt
          </button>
        </form>
      </div>

      <div 
        className="debt-list-container"
      >
        <h2>Debt/Loan Records</h2>
        {loading ? (
          <div className="loading-spinner">Loading...</div>
        ) : debts.length === 0 ? (
          <p className="no-records">No debt/loan records found.</p>
        ) : (
          <div className="debt-records">
            {debts.map((debt) => (
              <div 
                key={debt.debt_id} 
                className="debt-card"
              >
                <div className="debt-header">
                  <h4>{debt.name}</h4>
                  <div className="debt-actions">
                    <span className={`type-badge ${debt.type}`}>
                      {debt.type === 'giving' ? '📤 Giving' : '📥 Taking'}
                    </span>
                    <button
                      className="delete-button"
                      onClick={() => handleDelete(debt.debt_id)}
                      title="Delete debt record"
                    >
                      ✕
                    </button>
                  </div>
                </div>
                <div className="debt-amount">₹{parseFloat(debt.amount).toFixed(2)}</div>
                <div className="debt-details">
                  <p><strong>Date:</strong> {formatDate(debt.date)}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default DebtTracker;