import { Routes, Route, useNavigate, useLocation } from "react-router-dom";
import BalanceCard from "./components/dashboard/BalanceCard";
import Sidebar from "./components/layout/Sidebar";
import MonthlyTrend from "./components/dashboard/MonthlyTrend";
import TrasactionList from "./components/dashboard/TrasactionList";
import TransactionForm from "./components/dashboard/TransactionForm";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Budgets from "./pages/Budgets";
import "./App.css";

import { useState, useEffect } from "react";

import {
  loginUser,
  getUserProfile,
  getTransactions,
  getMonthlySummary,
  getCategorySpending,
  addTransaction,
  updateTransaction,
  deleteTransaction,
  getSpendingInsights,
  getBudgets,
  getMonthlyTrend,
} from "./services/api";

const App = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [spendingInsights, setSpendingInsights] = useState("");
  const [insightsLoading, setInsightsLoading] = useState(false);
  const [insightsError, setInsightsError] = useState("");
  const [monthlySummary, setMonthlySummary] = useState({
    totalIncome: 0,
    totalExpenses: 0,
    balance: 0,
  });
  const [summaryLoading, setSummaryLoading] = useState(false);
  const [monthlyTrend, setMonthlyTrend] = useState([]);
  const [categorySpending, setCategorySpending] = useState([]);
  const [categoryLoading, setCategoryLoading] = useState(false);
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [editingTransaction, setEditingTransaction] = useState(null);
  const [searchTerm, setSearchTerms] = useState("");
  const [filterType, setFilterType] = useState("all");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [showRegister, setShowRegister] = useState(false);
  const [budgets, setBudgets] = useState([]);
  const [filterCategory, setFilterCategory] = useState("all");

  const fetchSpendingInsights = async () => {
    try {
      setInsightsLoading(true);
      setInsightsError("");
      const response = await getSpendingInsights();
      setSpendingInsights(response.data.insights);
    } catch (error) {
      console.error("Error fetching spending insights:", error);
      setInsightsError(
        error.response?.data?.message ||
          "Unable to generate spending insights.",
      );
    } finally {
      setInsightsLoading(false);
    }
  };
  useEffect(() => {
    if (location.pathname === "/insights" && user) {
      fetchSpendingInsights();
    }
  }, [location.pathname, user]);
  useEffect(() => {
    const checkLogin = async () => {
      const token = localStorage.getItem("finpilot_token");

      if (!token) {
        setAuthLoading(false);
        return;
      }

      try {
        const response = await getUserProfile();

        if (response.data.success) {
          setUser(response.data.user);
        }
      } catch (error) {
        console.log("AUTHENTICSTING ERROR:", error);

        localStorage.removeItem("finpilot_token");
        localStorage.removeItem("finpilot_user");

        setUser(null);
      } finally {
        setAuthLoading(false);
      }
    };
    checkLogin();
  }, []);

  const fetchMonthlySummary = async () => {
    try {
      setSummaryLoading(true);

      const response = await getMonthlySummary();

      setMonthlySummary(response.data.summary);
    } catch (error) {
      console.error(
        "mMonthly summary error:",
        error.response?.data || error.message,
      );
    } finally {
      setSummaryLoading(false);
    }
  };

  const fetchMonthlyTrend = async () => {
    try {
      const response = await getMonthlyTrend();
      setMonthlyTrend(response.data.monthlyTrend);
      console.log("MONTHLY TREND:", response.data);
    } catch (error) {
      console.error(
        "Monthly trend error:",
        error.response?.data || error.message,
      );
    }
  };

  const fetchCategorySpending = async () => {
    try {
      setCategoryLoading(true);
      const response = await getCategorySpending();
      console.log("Category Spending Response:", response.data);
      setCategorySpending(response.data.categorySpending);
    } catch (error) {
      console.error(
        "Category spending error:",
        error.response?.data || error.message,
      );
    } finally {
      setCategoryLoading(false);
    }
  };

  const fetchBudgets = async () => {
    try {
      const response = await getBudgets();
      console.log("BUDGETS RESPONSE:", response.data);
      if (response.data.success) {
        setBudgets(response.data.budgets);
      }
    } catch (error) {
      console.error(
        "FETCH BUDGETS ERROR:",
        error.response?.data || error.message,
      );
    }
  };

  useEffect(() => {
    if (!user) {
      return;
    }

    const fetchTransactions = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await getTransactions();

        const formattedTransactions = response.data.map((transaction) => {
          const dateISO = transaction.dateISO || "";

          return {
            ...transaction,
            amount: Number(transaction.amount),
            dateISO: dateISO,
            date: dateISO
              ? new Date(`${dateISO}T00:00:00`).toLocaleDateString("en-IN", {
                  day: "2-digit",
                  month: "short",
                  year: "numeric",
                })
              : "",
          };
        });

        setTransactions(formattedTransactions);
      } catch (error) {
        console.error("Error fetching transactions:", error);

        setError("Unable to load transactions. Please try again.");
      } finally {
        setLoading(false);
      }
    };

    fetchTransactions();
    fetchMonthlySummary();
    fetchCategorySpending();
    fetchBudgets();
    fetchMonthlyTrend();
  }, [user]);

  const totalIncome = transactions
    .filter((transaction) => transaction.type === "income")
    .reduce((total, transaction) => total + transaction.amount, 0);

  const totalExpenses = transactions
    .filter((transaction) => transaction.type === "expense")
    .reduce((total, transaction) => total + transaction.amount, 0);

  const totalBalance = totalIncome - totalExpenses;

  const categories = [
    ...new Set(transactions.map((transaction) => transaction.category)),
  ];
  const isInvalidDateRange = startDate && endDate && startDate > endDate;

  const filteredTransactions = isInvalidDateRange
    ? []
    : transactions.filter((transaction) => {
        const matchesSearch = transaction.title
          .toLowerCase()
          .includes(searchTerm.toLowerCase());

        const matchesType =
          filterType === "all" || transaction.type === filterType;

        const matchCategory =
          filterCategory === "all" ||
          transaction.category.toLowerCase() ===
            filterCategory.toLocaleLowerCase();
        const transactionDate =
          transaction.dateISO ||
          new Date(transaction.date).toISOString().split("T")[0];
        const matchesDate =
          (!startDate || transactionDate >= startDate) &&
          (!endDate || transactionDate <= endDate);

        return matchesSearch && matchesType && matchCategory && matchesDate;
      });

  const handleAddTransaction = async (newTransaction) => {
    try {
      const response = await addTransaction({
        title: newTransaction.title,
        category: newTransaction.category,
        amount: newTransaction.amount,
        type: newTransaction.type,
        transaction_date: newTransaction.transaction_date,
      });
      const savedTransaction = response.data.transaction;

      const dateISO = savedTransaction.dateISO || "";

      const formattedTransaction = {
        ...savedTransaction,
        amount: Number(savedTransaction.amount),
        dateISO: dateISO,
        date: dateISO
          ? new Date(`${dateISO}T00:00:00`).toLocaleDateString("en-IN", {
              day: "2-digit",
              month: "short",
              year: "numeric",
            })
          : "",
      };
      setTransactions((prevTransactions) => [
        formattedTransaction,
        ...prevTransactions,
      ]);
      await fetchMonthlySummary();
      await fetchCategorySpending();
      await fetchMonthlyTrend();

      if (location.pathname === "/insights") {
        await fetchSpendingInsights();
      }

      return true;
    } catch (error) {
      console.error("error adding transaction:", error);

      alert(
        error.response?.data?.message ||
          "Unable to save transaction. please try again",
      );
      return false;
    }
  };

  const handleLoginSuccess = (loggedInUser) => {
    setUser(loggedInUser);
  };

  const handleLogout = () => {
    localStorage.removeItem("finpilot_token");
    localStorage.removeItem("finpilot_user");

    setUser(null);
    setTransactions([]);
    setError("");
    setEditingTransaction(null);
    setShowRegister(false);
  };

  const handleStartEditTransaction = (transaction) => {
    setEditingTransaction(transaction);
  };
  const handleEditFromTransactions = (transaction) => {
    setEditingTransaction(transaction);
    navigate("/");
  };

  const handleEditTransaction = async (updatedTransaction) => {
    try {
      const response = await updateTransaction(updatedTransaction.id, {
        title: updatedTransaction.title,
        category: updatedTransaction.category,
        amount: updatedTransaction.amount,
        type: updatedTransaction.type,
        transaction_date: updatedTransaction.transaction_date,
      });
      console.log("PUT RESPONSE:", response.data);

      const savedTransaction = response.data.transaction;

      const dateISO = savedTransaction.dateISO || "";

      const formattedTransaction = {
        ...savedTransaction,
        amount: Number(savedTransaction.amount),
        dateISO: dateISO,
        date: dateISO
          ? new Date(`${dateISO}T00:00:00`).toLocaleDateString("en-IN", {
              day: "2-digit",
              month: "short",
              year: "numeric",
            })
          : "",
      };

      setTransactions((prevTransactions) =>
        prevTransactions.map((transaction) =>
          transaction.id === formattedTransaction.id
            ? formattedTransaction
            : transaction,
        ),
      );
      await fetchMonthlySummary();
      await fetchCategorySpending();
      await fetchMonthlyTrend();

      if (location.pathname === "/insights") {
        await fetchSpendingInsights();
      }
      setEditingTransaction(null);

      return true;
    } catch (error) {
      console.error("Error updating transaction:", error);
      console.error("SERVER RESPONSE:", error.response?.data);

      alert(
        error.response?.data?.message ||
          "unable to update transaction. Please try again.",
      );
      return false;
    }
  };

  const handleCancelEdit = () => {
    setEditingTransaction(null);
  };
  const handleDeleteTransaction = async (id) => {
    const confirmDelete = window.confirm(
      "Are you sure you want to delete this transaction?",
    );

    if (!confirmDelete) {
      return;
    }
    try {
      await deleteTransaction(id);

      setTransactions((prevTransactions) =>
        prevTransactions.filter((transaction) => transaction.id !== id),
      );
      await fetchMonthlySummary();
      await fetchCategorySpending();
      await fetchMonthlyTrend();
      if (location.pathname === "/insights") {
        await fetchSpendingInsights();
      }
      alert("transaction deleted successfully");
    } catch (error) {
      console.error("DELETE ERROR:", error);

      console.log("ERROR STATUS:", error.response?.status);

      console.log("SERVER RESPONSE:", error.response?.data);

      console.log("REQUEST URL:", error.config?.url);

      alert(
        error.response?.data?.message ||
          "Unable to delete transaction. Please try again.",
      );
    }
  };
  const handleClearFilters = () => {
    setSearchTerms("");
    setFilterType("all");
    setFilterCategory("all");
    setStartDate("");
    setEndDate("");
  };
  if (authLoading) {
    return <p>Checking login...</p>;
  }

  if (!user) {
    return showRegister ? (
      <Register onSwitchToLogin={() => setShowRegister(false)} />
    ) : (
      <Login
        onLoginSuccess={handleLoginSuccess}
        onSwitchToRegister={() => setShowRegister(true)}
      />
    );
  }

  const completeMonthlyTrend = Array.from({ length: 6 }, (_, index) => {
    const date = new Date();

    date.setDate(1);
    date.setMonth(date.getMonth() - (5 - index));

    const year = date.getFullYear();
    const month = date.getMonth() + 1;

    const existingData = monthlyTrend.find(
      (item) => item.year === year && item.month === month,
    );

    return {
      monthLabel: date.toLocaleDateString("en-IN", {
        month: "short",
        year: "numeric",
      }),
      totalIncome: existingData ? existingData.totalIncome : 0,
      totalExpenses: existingData ? existingData.totalExpenses : 0,
    };
  });

  const monthlySavings =
    monthlySummary.totalIncome - monthlySummary.totalExpenses;

  const isSavingsNegative = monthlySavings < 0;
  return (
    <div className="app-layout">
      <Sidebar />

      <main className="main-content">
        <Routes>
          <Route
            path="/"
            element={
              <div className="dashboard">
                <h1>Welcome to FinPilot AI</h1>
                <p>Track your income, expenses, and savings.</p>
                <p>Welcome, {user.name}!</p>

                <button onClick={handleLogout}>Logout</button>

                <div className="filters-container">
                  <input
                    type="text"
                    className="search-input"
                    placeholder="Search transactions..."
                    value={searchTerm}
                    onChange={(event) => setSearchTerms(event.target.value)}
                  />
                  <select
                    className="filter-select"
                    value={filterType}
                    onChange={(event) => setFilterType(event.target.value)}
                  >
                    <option value="all">All Transactions</option>
                    <option value="income">Income Only</option>
                    <option value="expense">Expenses</option>
                  </select>
                  <select
                    className="filter-select"
                    value={filterCategory}
                    onChange={(event) => setFilterCategory(event.target.value)}
                  >
                    <option value="all">All Categories</option>

                    {categories.map((category) => (
                      <option key={category} value={category}>
                        {category}
                      </option>
                    ))}
                  </select>
                  <div className="date-filter">
                    <label>Start Date</label>
                    <input
                      type="date"
                      value={startDate}
                      onChange={(e) => setStartDate(e.target.value)}
                    />
                  </div>
                  <div className="date-filter">
                    <label>End Date</label>
                    <input
                      type="date"
                      value={endDate}
                      onChange={(event) => setEndDate(event.target.value)}
                    />
                  </div>
                  {isInvalidDateRange && (
                    <p className="date-error">
                      Start date cannot be later than end date.
                    </p>
                  )}
                  <button
                    type="button"
                    className="clear-filters-btn"
                    onClick={handleClearFilters}
                  >
                    Clear Filters
                  </button>
                </div>
                <div className="cards-container">
                  <BalanceCard
                    type="balance"
                    title="Total Balance"
                    amount={
                      summaryLoading
                        ? "Loading..."
                        : `₹${monthlySummary.balance.toLocaleString("en-IN")}`
                    }
                    change="+12.8% compared to last month"
                  />
                  <BalanceCard
                    type="income"
                    title="Monthly Income"
                    amount={
                      summaryLoading
                        ? "Loading..."
                        : `₹${monthlySummary.totalIncome.toLocaleString("en-IN")}`
                    }
                    change="Your total income this month"
                  />
                  <BalanceCard
                    type="expenses"
                    title="Monthly Expenses"
                    amount={
                      summaryLoading
                        ? "Loading..."
                        : `₹${monthlySummary.totalExpenses.toLocaleString("en-IN")}`
                    }
                    change="Your total expenses this month"
                  />
                  <BalanceCard
                    type={isSavingsNegative ? "negative-savings" : "savings"}
                    title={
                      isSavingsNegative ? "Monthly Deficit" : "Monthly Savings"
                    }
                    amount={
                      summaryLoading
                        ? "Loading..."
                        : `₹${monthlySavings.toLocaleString("en-IN")}`
                    }
                    change={
                      isSavingsNegative
                        ? "You spent more than you earned"
                        : "Your remaining money this month"
                    }
                  />
                  <BalanceCard
                    type="budgets"
                    title="Active Budgets"
                    amount={summaryLoading ? "Loading..." : budgets.length}
                    change="Your created spending budgets"
                  />
                </div>

                <div className="category-spending-section">
                  <h2>Category-wise Spending</h2>

                  {categoryLoading ? (
                    <p>Loading category spending...</p>
                  ) : categorySpending.length === 0 ? (
                    <p>No category spending available this month.</p>
                  ) : (
                    <div className="category-list">
                      {categorySpending.map((item) => (
                        <div className="category-item" key={item.category}>
                          <div className="category-info">
                            <span className="category-name">
                              {item.category}
                            </span>

                            <span className="category-amount">
                              ₹{item.totalSpent.toLocaleString("en-IN")}
                            </span>
                          </div>

                          <div className="category-progress">
                            <div
                              className="category-progress-fill"
                              style={{
                                width: `${
                                  (item.totalSpent /
                                    Math.max(
                                      ...categorySpending.map(
                                        (category) => category.totalSpent,
                                      ),
                                    )) *
                                  100
                                }%`,
                              }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
                <MonthlyTrend data={completeMonthlyTrend} />
                <TransactionForm
                  onAddTransaction={handleAddTransaction}
                  editingTransaction={editingTransaction}
                  onEditTransaction={handleEditTransaction}
                  onCancelEdit={handleCancelEdit}
                />

                {loading ? (
                  <p>Loading transactions...</p>
                ) : error ? (
                  <p className="error-message">{error}</p>
                ) : (
                  <TrasactionList
                    transactions={filteredTransactions}
                    onDeleteTransaction={handleDeleteTransaction}
                    onEditTransaction={handleStartEditTransaction}
                  />
                )}
              </div>
            }
          />
          <Route
            path="/transactions"
            element={
              <div className="dashboard">
                <h1>Transactions</h1>
                <p>View and manage all your transactions.</p>

                {loading ? (
                  <p>Loading transactions...</p>
                ) : error ? (
                  <p className="error-message">{error}</p>
                ) : (
                  <TrasactionList
                    transactions={filteredTransactions}
                    onDeleteTransaction={handleDeleteTransaction}
                    onEditTransaction={handleEditFromTransactions}
                  />
                )}
              </div>
            }
          />
          <Route path="/budgets" element={<Budgets />} />
          <Route
            path="/insights"
            element={
              <div className="dashboard">
                <h1>AI Spending Insights</h1>
                <p>Understand your spending habits with Gemini AI.</p>
                <button
                  onClick={fetchSpendingInsights}
                  disabled={insightsLoading}
                >
                  {insightsLoading ? "Generating..." : "↻ Refresh Insights"}
                </button>
                {insightsLoading ? (
                  <p>Generating your spending insights...</p>
                ) : insightsError ? (
                  <p className="error-message">{insightsError}</p>
                ) : spendingInsights ? (
                  <div className="insights-grid">
                    <div className="insight-card">
                      <h2>🏆 Highest Spending Category</h2>
                      <p>
                        {spendingInsights
                          .split("SPENDING HABITS:")[0]
                          .replace("HIGHEST SPENDING CATEGORY:", "")
                          .trim()}
                      </p>
                    </div>

                    <div className="insight-card">
                      <h2>📊 Spending Habits</h2>
                      <p>
                        {spendingInsights
                          .split("SPENDING HABITS:")[1]
                          ?.split("MONEY-SAVING SUGGESTIONS:")[0]
                          ?.trim()}
                      </p>
                    </div>

                    <div className="insight-card">
                      <h2>💡 Money-Saving Suggestions</h2>
                      <p>
                        {spendingInsights
                          .split("MONEY-SAVING SUGGESTIONS:")[1]
                          ?.trim()}
                      </p>
                    </div>
                  </div>
                ) : (
                  <p>No spending insights available.</p>
                )}
              </div>
            }
          />
        </Routes>
      </main>
    </div>
  );
};

export default App;
