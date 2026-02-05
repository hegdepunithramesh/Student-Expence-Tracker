import React, { useState, useEffect } from 'react';
import { 
  Card, 
  CardContent, 
  Typography, 
  Grid, 
  Box, 
  CircularProgress, 
  Alert, 
  Button,
  Paper,
  LinearProgress,
  Stack,
  Divider
} from '@mui/material';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend, PieChart, Pie, Cell } from 'recharts';
import { CircularProgressbar } from 'react-circular-progressbar';
import { useNavigate } from 'react-router-dom';
import API from '../../services/axiosInstance';
import { format } from 'date-fns';
import 'react-circular-progressbar/dist/styles.css';
import './Dashboard.css';
import { useAuth } from '../../context/authContext';
import AddIcon from '@mui/icons-material/Add';
import AccountBalanceWalletIcon from '@mui/icons-material/AccountBalanceWallet';
import SavingsIcon from '@mui/icons-material/Savings';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import TrendingDownIcon from '@mui/icons-material/TrendingDown';
import AttachMoneyIcon from '@mui/icons-material/AttachMoney';
import WarningIcon from '@mui/icons-material/Warning';

const Dashboard = () => {
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [dashboardData, setDashboardData] = useState({
    wallet: { current_balance: 0, initial_balance: 0 },
    spendingTrends: [],
    budget: { total: 0, spent: 0, remaining: 0, progress: 0 },
    savings: { target: 0, saved: 0, progress: 0 },
    recentTransactions: [],
    monthlyExpense: 0,
    monthlyIncome: 0
  });

  // Fetch dashboard data - runs once on mount
  useEffect(() => {
    if (!currentUser) {
      navigate('/login');
      return;
    }

    const fetchDashboardData = async () => {
      try {
        setLoading(true);
        setError(null);

        // Fetch wallet data
        let wallet = null;
        try {
          const walletRes = await API.get('/api/wallet', {
            withCredentials: true
          });

          if (walletRes.data?.success && walletRes.data?.data && walletRes.data.data.length > 0) {
            wallet = walletRes.data.data[0];
          }
        } catch (walletError) {
          console.warn('Wallet fetch failed:', walletError);
          // Continue without wallet data - will show default values
        }

        // If still no wallet after trying, use default structure
        if (!wallet) {
          wallet = {
            current_balance: 0,
            initial_balance: 0,
            money_spent: 0
          };
        }

        // Fetch transactions for analytics
        let transactionList = [];
        try {
          const transRes = await API.get('/api/transactions', {
            withCredentials: true
          });

          if (transRes.data?.success && Array.isArray(transRes.data.data)) {
            transactionList = transRes.data.data;
          }
        } catch (transError) {
          console.warn('Transactions fetch failed:', transError);
          // Continue with empty transactions - dashboard will show no data
        }

        // Calculate monthly stats
        const now = new Date();
        const currentMonth = now.toISOString().slice(0, 7); // YYYY-MM format
        
        let monthlyExpense = 0;
        let monthlyIncome = 0;
        const recentTransactions = [];

        if (Array.isArray(transactionList)) {
          transactionList.slice(0, 10).forEach(trans => {
            // Normalize transaction fields to expected shape for the dashboard
            const tType = trans.transaction_type || trans.type || trans.transactionType || '';
            const tDateRaw = trans.transaction_date || trans.date || trans.transactionDate || '';
            const tMonth = tDateRaw.slice(0, 7);
            const amountVal = parseFloat(trans.amount ?? trans.AMT ?? trans.amount_value ?? 0) || 0;

            recentTransactions.push({
              ...trans,
              transaction_type: tType,
              transaction_date: tDateRaw,
              amount: amountVal,
            });

            if (tMonth === currentMonth) {
              if (tType === 'expense') {
                monthlyExpense += amountVal;
              } else if (tType === 'income') {
                monthlyIncome += amountVal;
              }
            }
          });
        }

        setDashboardData(prevData => ({
          ...prevData,
          wallet: {
            // Accept multiple possible field names from backend (compatibility)
            current_balance: parseFloat(
              wallet?.current_balance ?? wallet?.balance ?? wallet?.currentBalance ?? 0
            ),
            initial_balance: parseFloat(
              wallet?.initial_balance ?? wallet?.initialBalance ?? wallet?.balance ?? 0
            )
          },
          monthlyExpense,
          monthlyIncome,
          recentTransactions,
          spendingTrends: generateTrendData(transactionList || [])
        }));

      } catch (error) {
        console.error('Error fetching dashboard:', error);
        if (error.response?.status === 401 || error.response?.status === 403) {
          navigate('/login');
          return;
        }
        setError('Failed to load dashboard. Please try refreshing.');
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, [currentUser, navigate]);

  // Generate trend data for chart (tolerant to different backend key names)
  const generateTrendData = (transactions) => {
    const monthlyData = {};

    transactions.forEach(trans => {
      const month = (trans.transaction_date || trans.date || trans.transactionDate || '').slice(0, 7);
      if (!month) return;

      if (!monthlyData[month]) {
        monthlyData[month] = { month, expense: 0, income: 0 };
      }

      const amount = parseFloat(trans.amount ?? trans.AMT ?? trans.amount_value ?? 0) || 0;
      const tType = trans.transaction_type || trans.type || trans.transactionType;
      if (tType === 'expense') {
        monthlyData[month].expense += amount;
      } else if (tType === 'income') {
        monthlyData[month].income += amount;
      }
    });

    return Object.values(monthlyData).slice(-6);
  };

  const formatCurrency = (value) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(value || 0);
  };

  const getSpendingStatus = (expense, income) => {
    const ratio = income > 0 ? (expense / income) * 100 : 0;
    if (ratio < 50) return { color: '#4caf50', label: 'Excellent' };
    if (ratio < 75) return { color: '#2196f3', label: 'Good' };
    if (ratio < 90) return { color: '#ff9800', label: 'Warning' };
    return { color: '#f44336', label: 'Critical' };
  };

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="80vh">
        <CircularProgress size={60} />
      </Box>
    );
  }

  if (error) {
    return (
      <Box p={3}>
        <Alert severity="error" onClose={() => setError(null)}>
          {error}
        </Alert>
      </Box>
    );
  }

  const spendingStatus = getSpendingStatus(dashboardData.monthlyExpense, dashboardData.monthlyIncome);

  return (
    <Box className="dashboard">
      {/* Header */}
      <Box mb={4}>
        <Typography variant="h4" gutterBottom>
          👋 Welcome, {currentUser?.name || 'User'}!
        </Typography>
        <Typography variant="body1" color="textSecondary">
          {format(new Date(), 'EEEE, MMMM d, yyyy')}
        </Typography>
      </Box>

      {/* Top Stats Grid */}
      <Grid container spacing={2} mb={4}>
        {/* Wallet Balance */}
        <Grid item xs={12} sm={6} md={3}>
          <Card className="stat-card wallet-card">
            <CardContent>
              <Box display="flex" alignItems="center" justifyContent="space-between">
                <Box>
                  <Typography color="textSecondary" variant="body2">
                    Total Balance
                  </Typography>
                  <Typography className="stat-value" variant="h5">
                    {formatCurrency(dashboardData.wallet.current_balance)}
                  </Typography>
                </Box>
                <AccountBalanceWalletIcon className="stat-icon" />
              </Box>
            </CardContent>
          </Card>
        </Grid>

        {/* Monthly Income */}
        <Grid item xs={12} sm={6} md={3}>
          <Card className="stat-card income-card">
            <CardContent>
              <Box display="flex" alignItems="center" justifyContent="space-between">
                <Box>
                  <Typography color="textSecondary" variant="body2">
                    Monthly Income
                  </Typography>
                  <Typography className="stat-value income" variant="h5">
                    {formatCurrency(dashboardData.monthlyIncome)}
                  </Typography>
                </Box>
                <TrendingUpIcon className="stat-icon" />
              </Box>
            </CardContent>
          </Card>
        </Grid>

        {/* Monthly Expense */}
        <Grid item xs={12} sm={6} md={3}>
          <Card className="stat-card expense-card">
            <CardContent>
              <Box display="flex" alignItems="center" justifyContent="space-between">
                <Box>
                  <Typography color="textSecondary" variant="body2">
                    Monthly Expense
                  </Typography>
                  <Typography className="stat-value expense" variant="h5">
                    {formatCurrency(dashboardData.monthlyExpense)}
                  </Typography>
                </Box>
                <TrendingDownIcon className="stat-icon" />
              </Box>
            </CardContent>
          </Card>
        </Grid>

        {/* Spending Status */}
        <Grid item xs={12} sm={6} md={3}>
          <Card className="stat-card status-card">
            <CardContent>
              <Box display="flex" alignItems="center" justifyContent="space-between">
                <Box>
                  <Typography color="textSecondary" variant="body2">
                    Status
                  </Typography>
                  <Typography className="stat-value" variant="h5" sx={{ color: spendingStatus.color }}>
                    {spendingStatus.label}
                  </Typography>
                </Box>
                {spendingStatus.label === 'Critical' ? (
                  <WarningIcon className="stat-icon" sx={{ color: spendingStatus.color }} />
                ) : (
                  <AttachMoneyIcon className="stat-icon" />
                )}
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Charts and Details */}
      <Grid container spacing={2} mb={4}>
        {/* Spending Trends Chart */}
        <Grid item xs={12} md={8}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                📊 Spending Trends
              </Typography>
              {dashboardData.spendingTrends.length > 0 ? (
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={dashboardData.spendingTrends}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="month" />
                    <YAxis />
                    <Tooltip formatter={(value) => formatCurrency(value)} />
                    <Legend />
                    <Bar dataKey="income" fill="#4caf50" radius={[8, 8, 0, 0]} />
                    <Bar dataKey="expense" fill="#f44336" radius={[8, 8, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <Typography color="textSecondary">No transaction data available</Typography>
              )}
            </CardContent>
          </Card>
        </Grid>

        {/* Quick Actions */}
        <Grid item xs={12} md={4}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                ⚡ Quick Actions
              </Typography>
              <Stack spacing={2}>
                <Button 
                  variant="contained" 
                  startIcon={<AddIcon />}
                  fullWidth
                  onClick={() => navigate('/transaction')}
                  sx={{ bgcolor: '#4caf50' }}
                >
                  Add Transaction
                </Button>
                <Button 
                  variant="outlined" 
                  fullWidth
                  onClick={() => navigate('/wallet')}
                >
                  Manage Wallet
                </Button>
                <Button 
                  variant="outlined" 
                  fullWidth
                  onClick={() => navigate('/budget')}
                >
                  Set Budget
                </Button>
                <Button 
                  variant="outlined" 
                  fullWidth
                  onClick={() => navigate('/savings')}
                >
                  Savings Goals
                </Button>
              </Stack>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Recent Transactions */}
      <Grid item xs={12}>
        <Card>
          <CardContent>
            <Typography variant="h6" gutterBottom>
              💳 Recent Transactions
            </Typography>
            {dashboardData.recentTransactions.length > 0 ? (
              <Stack spacing={1}>
                {dashboardData.recentTransactions.slice(0, 5).map((trans, idx) => (
                  <Box 
                    key={idx}
                    display="flex" 
                    justifyContent="space-between" 
                    alignItems="center"
                    p={1.5}
                    sx={{
                      backgroundColor: trans.transaction_type === 'income' ? '#e8f5e9' : '#ffebee',
                      borderRadius: 1,
                      '&:hover': {
                        backgroundColor: trans.transaction_type === 'income' ? '#c8e6c9' : '#ffcdd2'
                      }
                    }}
                  >
                    <Box>
                      <Typography variant="body2" fontWeight="600">
                        {trans.description || 'Transaction'}
                      </Typography>
                      <Typography variant="caption" color="textSecondary">
                        {trans.transaction_date}
                      </Typography>
                    </Box>
                    <Typography 
                      variant="body2" 
                      fontWeight="600"
                      sx={{ color: trans.transaction_type === 'income' ? '#4caf50' : '#f44336' }}
                    >
                      {trans.transaction_type === 'income' ? '+' : '-'}{formatCurrency(trans.amount)}
                    </Typography>
                  </Box>
                ))}
              </Stack>
            ) : (
              <Typography color="textSecondary">No transactions yet</Typography>
            )}
          </CardContent>
        </Card>
      </Grid>
    </Box>
  );
};

export default Dashboard;
