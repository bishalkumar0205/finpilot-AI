require("dotenv").config();
const express = require("express");
const cors = require("cors");
const db = require("./config/db");
const authRoutes = require("./routes/authRoutes");
const budgetRoutes = require("./routes/budgetRoutes");
const authenticateToken = require("./middleware/authMiddleware");
const {categorizeExpense, generateSpendingInsights} = require("./services/aiService")


const app = express();


const allowedOrigins = [
  "http://localhost:5173",
  process.env.FRONTEND_URL
].filter(Boolean);

app.use(cors({
  origin: allowedOrigins
}));


app.use(express.json());
app.use("/api/auth", authRoutes);

app.use("/api/budgets", budgetRoutes);

const PORT = process.env.PORT || 5000;



app.get("/", (req, res) => {
  res.send("welcome to my website");
});

app.get("/api/transactions", authenticateToken,(req, res) => {

  const userId= req.user.id;

  const sql = `SELECT
    id,
    title,
    category,
    amount,
    type,
    DATE_FORMAT(transaction_date, '%Y-%m-%d') AS dateISO
  FROM transactions WHERE user_id=?
  ORDER BY id DESC
`;

  db.query(sql,[userId] ,(error, results) => {
    if (error) {
      console.log("Error fetching transactions:", error.message);

      return res.status(500).json({
        message: "Failed to fetch transactions",
      });
    }
    res.json(results);
  });
});

app.post("/api/transactions", authenticateToken,(req, res) => {
  const userId = req.user.id;
  const { title, category, amount, type, transaction_date } = req.body;

  if (!title || !category || amount === undefined || !type || !transaction_date) {
    return res.status(400).json({
      message: "Please provide all transaction details",
    });
  }

  if (!Number.isFinite(Number(amount)) || Number(amount) <= 0) {
    return res.status(400).json({
      message: "Amount must be a positive number",
    });
  }

  if (!["income", "expense"].includes(type)) {
    return res.status(400).json({
      message: "Type must be income or expense",
    });
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(transaction_date)) {
    return res.status(400).json({
      message: "Date must be in YYYY-MM-DD format",
    });
  }

  const sql = `
    INSERT INTO transactions (title, category, amount, type, transaction_date, user_id)
    VALUES (?, ?, ?, ?, ?,?)
  `;

  
  const values = [title, category, Number(amount), type, transaction_date, userId];

  db.query(sql, values, (error, result) => {
    if (error) {
      console.error("Error adding transaction:", error.message);

      return res.status(500).json({
        message: "Failed to add transaction",
      });
    }

    res.status(201).json({
      message: "Transaction added successfully",
      transaction: {
        id: result.insertId,
        title:title.trim(),
        category:category.trim(),
        amount: Number(amount),
        type,
        dateISO:transaction_date,
        userId
      },
    });
  });
});

app.put("/api/transactions/:id",authenticateToken, (req, res) => {
  const userid= req.user.id;
  const transactionId = Number(req.params.id);

  const { title, category, amount, type, transaction_date } = req.body;
 
  if (!Number.isInteger(transactionId) || transactionId <= 0) {
    return res.status(400).json({
      message: "Invalid transaction ID",
    });
  }

  if (!title || !category || amount === undefined || !type || !transaction_date) {
    
    return res.status(400).json({
      message: "Please provide all transaction detail",
    });
  }
  if (!Number.isFinite(Number(amount)) || Number(amount) <= 0) {
    return res.status(400).json({
      message: "Amount must be a positive nuumber",
    });
  }

  if (!["income", "expense"].includes(type)) {
    return res.status(400).json({
      message: "Type must be income or expense",
    });
  }

   if (!/^\d{4}-\d{2}-\d{2}$/.test(transaction_date)) {
    return res.status(400).json({
      message: "Date must be in YYYY-MM-DD format",
    });
  }

  const sql = `
  UPDATE transactions
  SET title = ?,
      category = ?,
      amount = ?,
      type = ?,
      transaction_date = ?
  WHERE id = ? and user_id=?
`;

  const values = [title.trim(), category.trim(), Number(amount), type, transaction_date,transactionId,userid];

  db.query(sql, values, (error, result) => {
    if (error) {
      console.log("Error updating transaction:", error.message);

      return res.status(500).json({
        message: "Failed to update transaction",
      });
    }
    if (result.affectedRows === 0) {
      return res.status(404).json({
        message: "Transaction not found",
      });
    }
    res.json({
      message: "Transaction updated successfully",
      transaction: {
        id: transactionId,
        title:title.trim(),
        category:category.trim(),
        amount: Number(amount),
        type,
        dateISO: transaction_date,
      },
    });
  });
});

app.delete("/api/transactions/:id",authenticateToken, (req, res) => {
  const userId = req.user.id;
  const transactionId = Number(req.params.id);

  if (!Number.isInteger(transactionId) || transactionId <= 0) {
    return res.status(400).json({
      message: "Invalid transaction ID",
    });
  }
  const sql = "DELETE FROM transactions WHERE id = ? and user_id=?";

  db.query(sql, [transactionId,userId], (error, result) => {
    if (error) {
      console.error("Error deleting transaction:", error.message);

      return res.status(500).json({
        message: "Failed to delete transaction",
      });
    }
    if (result.affectedRows === 0) {
      return res.status(404).json({
        message: "Transaction not found",
      });
    }
    res.json({
      message: "Transaction deleted successfully",
      id: transactionId,
    });
  });
});

app.post("/api/ai/categorize",  authenticateToken,async(req,res)=>{
  try{
    const {description}= req.body;

    if(typeof description!=="string" || !description.trim()){
      return res.status(400).json({
        success:false,
        message:"please provide a valid transaction description.",
      });
    }
    const category= await categorizeExpense(description.trim());

    return res.status(200).json({
      success:true,category:category,
    });
  }
  catch(error){
    console.error("AI categorization error:", error);

    return res.status(500).json({
      success:false,
      message:"Unable to categorize transaction right now.",
    })
  }
});



app.get("/api/ai/monthly-summary", authenticateToken, async (req, res) => {
  try {
   
    const userId = req.user.id;

    
    const sql = `
      SELECT
        COALESCE(
          SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END),
          0
        ) AS totalIncome,

        COALESCE(
          SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END),
          0
        ) AS totalExpenses

      FROM transactions

      WHERE user_id = ?
      AND transaction_date >= DATE_FORMAT(CURDATE(), '%Y-%m-01')
      AND transaction_date < DATE_ADD(
        DATE_FORMAT(CURDATE(), '%Y-%m-01'),
        INTERVAL 1 MONTH
      )
    `;

    const [rows] = await db.promise().execute(sql, [userId]);

    const summary = {
      totalIncome: Number(rows[0].totalIncome),
      totalExpenses: Number(rows[0].totalExpenses)
    };

    
    summary.balance = summary.totalIncome - summary.totalExpenses;

    
    res.status(200).json({
      success: true,
      summary
    });

  } catch (error) {
    console.error("Monthly summary error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to generate monthly financial summary."
    });
  }
});

app.get("/api/ai/category-spending",authenticateToken,async(req,res)=>{
  try{
    const userId=req.user.id;
    const sql=`Select category,SUM(amount) AS totalSpent
    FROM transactions where user_id=?
    and type='expense'
    and transaction_date>=Date_format(curdate(),'%Y-%m-01')
    AND transaction_date< DATE_ADD(
          DATE_FORMAT(CURDATE(), '%Y-%m-01'),
          INTERVAL 1 MONTH
        )
      GROUP BY category
      ORDER BY totalSpent DESC`;

      const[rows]=await db.promise().execute(sql,[userId]);

      const categorySpending = rows.map((row) => ({
      category: row.category,
      totalSpent: Number(row.totalSpent),
  }
));
res.status(200).json({
  success:true,
  categorySpending,
});
  } catch(error){
    console.error("category spending error:",error);

    res.status(500).json({
      success:false,
      message:"unable to fetch category spending.",
    });
  }
});

app.get("/api/ai/monthly-trend", authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id;
    const sql = `
      SELECT
        DATE_FORMAT(MIN(transaction_date), '%b %Y') AS monthLabel,
        YEAR(transaction_date) AS year,
        MONTH(transaction_date) AS month,
        COALESCE(
          SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END),
          0
        ) AS totalIncome,
        COALESCE(
          SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END),
          0
        ) AS totalExpenses
      FROM transactions
      WHERE user_id = ?
      AND transaction_date >= DATE_SUB(
        DATE_FORMAT(CURDATE(), '%Y-%m-01'),
        INTERVAL 5 MONTH
      )
      AND transaction_date < DATE_ADD(
        DATE_FORMAT(CURDATE(), '%Y-%m-01'),
        INTERVAL 1 MONTH)
     GROUP BY
    YEAR(transaction_date),
    MONTH(transaction_date)

ORDER BY year ASC, month ASC`;
    const [rows] = await db.promise().execute(sql, [userId]);
    const monthlyTrend = rows.map((row) => ({
      monthLabel: row.monthLabel,
      year: Number(row.year),
      month: Number(row.month),
      totalIncome: Number(row.totalIncome),
      totalExpenses: Number(row.totalExpenses)
    }));
    res.status(200).json({
      success: true,
      monthlyTrend
    });

  } catch (error) {
    console.error("Monthly trend error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to fetch monthly financial trend."
    });
  }
});

app.get("/api/ai/spending-insights",authenticateToken,async(req,res)=>{
  try{
    const userId=req.user.id;
    const categorySQL=`SELECT
        category,
        SUM(amount) AS totalSpent
      FROM transactions
      WHERE user_id = ?
        AND type = 'expense'
        AND transaction_date >= DATE_FORMAT(CURDATE(), '%Y-%m-01')
        AND transaction_date < DATE_ADD(
          DATE_FORMAT(CURDATE(), '%Y-%m-01'),
          INTERVAL 1 MONTH
        )
      GROUP BY category
      ORDER BY totalSpent DESC
    `
    const summarySQL=`SELECT
        COALESCE(SUM(CASE
          WHEN type = 'income' THEN amount ELSE 0
        END), 0) AS totalIncome,

        COALESCE(SUM(CASE
          WHEN type = 'expense' THEN amount ELSE 0
        END), 0) AS totalExpenses

      FROM transactions
      WHERE user_id = ?
        AND transaction_date >= DATE_FORMAT(CURDATE(), '%Y-%m-01')
        AND transaction_date < DATE_ADD(
          DATE_FORMAT(CURDATE(), '%Y-%m-01'),
          INTERVAL 1 MONTH
        )
    `;
    const [categoryRows,summaryRows]=await Promise.all([
      db.promise().execute(categorySQL,[userId]),
      db.promise().execute(summarySQL,[userId])
    ]);

    const categorySpending=categoryRows[0].map((row)=>({
      category:row.category,
      totalSpent:Number(row.totalSpent)
    }))
    const monthlySummary={
      totalIncome:Number(summaryRows[0][0].totalIncome),
      totalExpenses:Number(summaryRows[0][0].totalExpenses)
    };
    monthlySummary.balance=monthlySummary.totalIncome-monthlySummary.totalExpenses;

    const insights=await generateSpendingInsights(
      categorySpending,
      monthlySummary
    );
    res.status(200).json({
      success:true,
      insights
    });
  }
  catch(error){
    console.error("Spending insights error:",error);
    res.status(500).json({
      success:false,
      message:"Unable to generate spending insights right now."
    });
  }
})

app.listen(PORT, () => {
  console.log(`server is running on port ${PORT}`);
});
