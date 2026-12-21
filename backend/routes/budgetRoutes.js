const express = require("express");
const router = express.Router();

const authenticationToken = require("../middleware/authMiddleware");
const db = require("../config/db");

router.post("/", authenticationToken, (req, res) => {
  const { category, amount, month, year } = req.body;

  if (!category || !amount || !month || !year) {
    return res.status(400).json({
      success: false,
      message: "All budget fields are required.",
    });
  }
  if (
    !Number.isFinite(Number(amount)) ||
    Number(amount) <= 0 ||
    !Number.isInteger(Number(month)) ||
    Number(month) < 1 ||
    Number(month) > 12 ||
    !Number.isInteger(Number(year)) ||
    Number(year) < 2000
  ) {
    return res.status(400).json({
      success: false,
      message: "Please provide valid budget details.",
    });
  }
  const userId = req.user.id;
  const sql = `
        INSERT INTO budgets
        (user_id, category, amount, month, year)
        VALUES (?, ?, ?, ?, ?)
    `;
  const values = [
    userId,
    category,
    Number(amount),
    Number(month),
    Number(year),
  ];
  db.query(sql, values, (error, result) => {
    if (error) {
      console.error("CREATE BUDGET ERROR:", error);

      if (error.code === "ER_DUP_ENTRY") {
        return res.status(409).json({
          success: false,
          message: "Budget already exists for this category and month.",
        });
      }

      return res.status(500).json({
        success: false,
        message: "Unable to create budget.",
      });
    }

    return res.status(201).json({
      success: true,
      message: "Budget created successfully.",
      budgetId: result.insertId,
    });
  });
});

router.get("/", authenticationToken, (req, res) => {
  const userId = req.user.id;
  const sql = `
        SELECT * FROM budgets WHERE user_id = ? ORDER BY year DESC, month DESC `;
  db.query(sql, [userId], (error, results) => {
    if (error) {
      console.error("FETCH BUDGETS ERROR:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to fetch budgets.",
      });
    }

    return res.status(200).json({
      success: true,
      budgets: results,
    });
  });
});

router.get("/performance", authenticationToken, (req, res) => {
  const userId = req.user.id;
  const sql = `
        SELECT b.id,
            b.category,
            b.amount AS budgetAmount,
            b.month,
            b.year,
            COALESCE((
                SELECT SUM(t.amount)
                FROM transactions t
                WHERE t.user_id = b.user_id
                  AND t.category = b.category
                  AND t.type = 'expense'
                  AND MONTH(t.transaction_date) = b.month
                  AND YEAR(t.transaction_date) = b.year
            ), 0) AS actualSpent FROM budgets b
        WHERE b.user_id = ?
        ORDER BY b.year DESC, b.month DESC
    `;

  db.query(sql, [userId], (error, results) => {
    if (error) {
      console.error("BUDGET PERFORMANCE ERROR:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to fetch budget performance.",
      });
    }
    const performance = results.map((budget) => {
      const budgetAmount = Number(budget.budgetAmount);
      const actualSpent = Number(budget.actualSpent);

      const remaining = budgetAmount - actualSpent;

      const percentageUsed = (actualSpent / budgetAmount) * 100;
      const today = new Date();

      const daysInMonth = new Date(budget.year, budget.month, 0).getDate();
      const isCurrentMonth =
        Number(budget.month) === today.getMonth() + 1 &&
        Number(budget.year) === today.getFullYear();

      const projectedSpent =
  isCurrentMonth && actualSpent > 0
    ? (actualSpent / today.getDate()) * daysInMonth
    : actualSpent;
      const predictedOverBudget =
        isCurrentMonth && projectedSpent > budgetAmount;
        const predictedOverage = Math.max(
    projectedSpent - budgetAmount,
    0
    
);
const averageDailySpending = actualSpent / today.getDate();
const remainingDays = daysInMonth - today.getDate();
const safeDailySpending =
    isCurrentMonth && remainingDays > 0
        ? Math.max(budgetAmount - actualSpent, 0) / remainingDays
        : 0;
      return {
        id: budget.id,
        category: budget.category,
        budgetAmount,
        actualSpent,
        remaining,
        percentageUsed: Number(percentageUsed.toFixed(2)),
        isOverBudget: actualSpent > budgetAmount,
        projectedSpent: Number(projectedSpent.toFixed(2)),
        predictedOverBudget,
        predictedOverage: Number(predictedOverage.toFixed(2)),
        safeDailySpending: Number(safeDailySpending.toFixed(2)),
        averageDailySpending: Number(averageDailySpending.toFixed(2)),
        month: budget.month,
        year: budget.year,
        
      };
    });

    return res.status(200).json({
      success: true,
      performance,
    });
  });
});

router.put("/:id", authenticationToken, (req, res) => {
  const budgetId = req.params.id;
  const { amount } = req.body;

  if (!Number.isFinite(Number(amount)) || Number(amount) <= 0) {
    return res.status(400).json({
      success: false,
      message: "Please provide a valid budget amount.",
    });
  }
  const userId = req.user.id;
  const sql = `
        UPDATE budgets  SET amount = ? WHERE id = ? AND user_id = ?`;

  db.query(sql, [Number(amount), budgetId, userId], (error, result) => {
    if (error) {
      console.error("UPDATE BUDGET ERROR:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to update budget.",
      });
    }

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: "Budget not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Budget updated successfully.",
    });
  });
});

router.delete("/:id", authenticationToken, (req, res) => {
  const budgetId = req.params.id;
  const userId = req.user.id;

  const sql = `DELETE FROM budgets WHERE id = ? AND user_id = ?`;
  db.query(sql, [budgetId, userId], (error, result) => {
    if (error) {
      console.error("DELETE BUDGET ERROR:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to delete budget.",
      });
    }

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: "Budget not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Budget deleted successfully.",
    });
  });
});

module.exports = router;
