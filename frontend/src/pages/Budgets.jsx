import React, { useState, useEffect } from "react";
import {
  getBudgets,
  addBudget,
  updateBudget,
  deleteBudget,
  getBudgetPerformance,
} from "../services/api";

const Budgets = () => {
  const [budgets, setBudgets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [budgetPerformance, setBudgetPerformance] = useState([]);
  const [error, setError] = useState("");
  const [category, setCategory] = useState("Food");
  const [amount, setAmount] = useState("");
  const [month, setMonth] = useState(new Date().getMonth() + 1);
  const [year, setYear] = useState(new Date().getFullYear());
  const [editingBudgetId, setEditingBudgetId] = useState(null);
  const [editAmount, setEditAmount] = useState("");

  const fetchBudgetPerformance = async () => {
    try {
      const response = await getBudgetPerformance();
      setBudgetPerformance(response.data.performance);
      console.log("BUDGET PERFORMANCE:", response.data.performance);
    } catch (error) {
      console.error(
        "FETCH BUDGET PERFORMANCE ERROR:",
        error.response?.data || error.message,
      );
    }
  };
  useEffect(() => {
    const fetchBudgets = async () => {
      try {
        setLoading(true);
        setError("");
        const response = await getBudgets();
        setBudgets(response.data.budgets);
      } catch (error) {
        console.error("FETCH BUDGETS ERROR:", error);
        setError(error.response?.data?.message || "Unable to fetch budgets.");
      } finally {
        setLoading(false);
      }
    };
    fetchBudgets();
    fetchBudgetPerformance();
  }, []);

  const handleAddBudget = async () => {
    const numericAmount = Number(amount);
    const numericMonth = Number(month);
    const numericYear = Number(year);
    if (!category.trim()) {
      alert("Please select a category.");
      return;
    }
    if (
      !amount.trim() ||
      !Number.isFinite(numericAmount) ||
      numericAmount <= 0
    ) {
      alert("Please enter a valid budget amount.");
      return;
    }
    if (
      !Number.isInteger(numericMonth) ||
      numericMonth < 1 ||
      numericMonth > 12
    ) {
      alert("Please select a valid month.");
      return;
    }
    if (!Number.isInteger(numericYear) || numericYear < 2000) {
      alert("Please enter a valid year.");
      return;
    }
    try {
      const budgetData = {
        category,
        amount: numericAmount,
        month: numericMonth,
        year: numericYear,
      };

      const response = await addBudget(budgetData);
      if (response.data.success) {
        alert("Budget created successfully!");
        setAmount("");
        const updatedResponse = await getBudgets();
        setBudgets(updatedResponse.data.budgets);
        await fetchBudgetPerformance();
      }
    } catch (error) {
      console.error("ADD BUDGET ERROR:", error);
      if (error.response?.status === 409) {
        alert("A budget already exists for this category and month.");
      } else {
        alert(error.response?.data?.message || "Unable to create budget.");
      }
    }
  };

  const handleUpdateBudget = async (id) => {
    const numericAmount = Number(editAmount);

    if (
      !editAmount.trim() ||
      !Number.isFinite(numericAmount) ||
      numericAmount <= 0
    ) {
      alert("Please enter a valid budget amount.");
      return;
    }

    try {
      const budgetData = { amount: numericAmount };
      const response = await updateBudget(id, budgetData);
      if (response.data.success) {
        alert("Budget updated successfully!");
        setEditingBudgetId(null);
        setEditAmount("");
        const updatedResponse = await getBudgets();

        setBudgets(updatedResponse.data.budgets);
        await fetchBudgetPerformance();
      }
    } catch (error) {
      console.error("UPDATE BUDGET ERROR:", error);

      alert(error.response?.data?.message || "Unable to update budget.");
    }
  };
  const handleDeleteBudget = async (id) => {
    const confirmDelete = window.confirm(
      "Are you sure you want to delete this budget?",
    );
    if (!confirmDelete) {
      return;
    }

    try {
      const response = await deleteBudget(id);
      if (response.data.success) {
        alert("Budget deleted successfully!");
        const updatedResponse = await getBudgets();
        setBudgets(updatedResponse.data.budgets);
        await fetchBudgetPerformance();
      }
    } catch (error) {
      console.error("DELETE BUDGET ERROR:", error);
      alert(error.response?.data?.message || "Unable to delete budget.");
    }
  };

  const handleRefresh = async () => {
    try {
      await fetchBudgetPerformance();
    } catch (error) {
      console.error("REFRESH TRANSACTIONS ERROR:", error);

      alert("Unable to refresh budget spending.");
    }
  };
  return (
    <div className="dashboard">
      <h1>Budget Management</h1>
      <p>Create and manage your monthly spending budgets.</p>
      <button type="button" onClick={handleRefresh}>
        Refresh Spending
      </button>
      <div className="budget-form">
        <h2>Create New Budget</h2>
        <div className="form-group">
          <label>Category</label>

          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          >
            <option value="Food">Food</option>
            <option value="Travel">Travel</option>
            <option value="Shopping">Shopping</option>
            <option value="Entertainment">Entertainment</option>
            <option value="Bills">Bills</option>
            <option value="Healthcare">Healthcare</option>
            <option value="Education">Education</option>
            <option value="Other">Other</option>
          </select>
        </div>
        <div className="form-group">
          <label>Budget Amount (₹)</label>

          <input
            type="number"
            placeholder="Enter budget amount"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
          />
        </div>
        <div className="form-group">
          <label>Month</label>

          <select value={month} onChange={(e) => setMonth(e.target.value)}>
            {Array.from({ length: 12 }, (_, index) => (
              <option key={index} value={index + 1}>
                {new Date(2000, index).toLocaleString("en-IN", {
                  month: "long",
                })}
              </option>
            ))}
          </select>
        </div>
        <div className="form-group">
          <label>Year</label>

          <input
            type="number"
            value={year}
            onChange={(e) => setYear(e.target.value)}
          />
        </div>

        <button type="button" onClick={handleAddBudget}>
          Create Budget
        </button>
      </div>

      {loading ? (
        <p>Loading budgets...</p>
      ) : error ? (
        <p className="error-message">{error}</p>
      ) : budgets.length === 0 ? (
        <p>No budgets created yet.</p>
      ) : (
        <div className="budget-list">
          {budgets.map((budget) => {
            const performanceData = budgetPerformance.find(
              (item) => Number(item.id) === Number(budget.id),
            );
            const projectedSpent = performanceData
              ? performanceData.projectedSpent
              : 0;

            const predictedOverBudget = performanceData
              ? performanceData.predictedOverBudget
              : false;

            const predictedOverage = performanceData
              ? performanceData.predictedOverage
              : 0;

            const averageDailySpending = performanceData
              ? performanceData.averageDailySpending
              : 0;
            const safeDailySpending = performanceData
              ? performanceData.safeDailySpending
              : 0;

            const spent = performanceData ? performanceData.actualSpent : 0;

            const budgetAmount = Number(budget.amount);
            const remaining = performanceData
              ? performanceData.remaining
              : budgetAmount - spent;
            const percentage = performanceData
              ? performanceData.percentageUsed
              : 0;
            const progress = Math.min(percentage, 100);
            const progressColor =
              percentage > 100
                ? "over-budget"
                : percentage >= 80
                  ? "near-budget"
                  : "within-budget";
            let status = "Within Budget";

            if (percentage > 100) {
              status = "Over Budget";
            } else if (percentage >= 80) {
              status = "Approaching Limit";
            }
            {
              Number(budget.month) === new Date().getMonth() + 1 &&
                Number(budget.year) === new Date().getFullYear() && (
                  <div className="budget-prediction">
                    <h4>Monthly Spending Prediction</h4>

                    <p>
                      Predicted Spending: ₹
                      {projectedSpent.toLocaleString("en-IN", {
                        maximumFractionDigits: 2,
                      })}
                    </p>

                    {predictedOverBudget ? (
                      <p className="budget-danger">
                        You may exceed your budget by ₹
                        {predictedOverage.toLocaleString("en-IN", {
                          maximumFractionDigits: 2,
                        })}
                      </p>
                    ) : (
                      <p className="budget-success">
                        ✓ You are currently predicted to stay within budget.
                      </p>
                    )}
                    <p>
                      Average Daily Spending: ₹
                      {averageDailySpending.toLocaleString("en-IN", {
                        maximumFractionDigits: 2,
                      })}
                    </p>
                    <p>
                      Safe Daily Spending: ₹
                      {safeDailySpending.toLocaleString("en-IN", {
                        maximumFractionDigits: 2,
                      })}
                    </p>

                    {safeDailySpending === 0 && (
                      <p className="budget-danger">
                        {remaining > 0
                          ? " No remaining days for the daily allowance calculation."
                          : " Your budget has been fully used."}
                      </p>
                    )}
                  </div>
                );
            }
            return (
              <div className="budget-card" key={budget.id}>
                <h3>{budget.category}</h3>
                {editingBudgetId === budget.id ? (
                  <div className="form-group">
                    <label>New Budget Amount (₹)</label>

                    <input
                      type="number"
                      value={editAmount}
                      onChange={(e) => setEditAmount(e.target.value)}
                    />
                  </div>
                ) : (
                  <p>Budget: ₹{budgetAmount.toLocaleString("en-IN")}</p>
                )}
                <p>Spent: ₹{spent.toLocaleString("en-IN")}</p>
                <p>
                  {remaining >= 0
                    ? `Remaining: ₹${remaining.toLocaleString("en-IN")}`
                    : `Overspent: ₹${Math.abs(remaining).toLocaleString("en-IN")}`}
                </p>
                <p>{percentage.toFixed(2)}% used</p>
                <p
                  className={
                    percentage > 100
                      ? "budget-danger"
                      : percentage >= 80
                        ? "budget-warning"
                        : "budget-success"
                  }
                >
                  {status}
                </p>
                {percentage > 100 ? (
                  <p className="budget-alert budget-alert-danger">
                    You have exceeded your {budget.category} budget!
                  </p>
                ) : percentage >= 80 ? (
                  <p className="budget-alert budget-alert-warning">
                    You have used {percentage.toFixed(1)}% of your{" "}
                    {budget.category} budget.
                  </p>
                ) : (
                  <p className="budget-alert budget-alert-success">
                    ✓ Your spending is within the budget limit.
                  </p>
                )}

                {editingBudgetId === budget.id ? (
                  <div className="budget-actions">
                    <button
                      type="button"
                      onClick={() => handleUpdateBudget(budget.id)}
                    >
                      Save
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setEditingBudgetId(null);
                        setEditAmount("");
                      }}
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingBudgetId(budget.id);
                      setEditAmount(budget.amount);
                    }}
                  >
                    Edit
                  </button>
                )}

                <button
                  type="button"
                  className="delete-budget-btn"
                  onClick={() => handleDeleteBudget(budget.id)}
                >
                  Delete
                </button>

                <div className="budget-progress">
                  <div
                    className={`budget-progress-fill ${progressColor}`}
                    style={{ width: `${progress}%` }}
                  ></div>
                </div>
                <p>
                  Month: {budget.month} / {budget.year}
                </p>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default Budgets;
