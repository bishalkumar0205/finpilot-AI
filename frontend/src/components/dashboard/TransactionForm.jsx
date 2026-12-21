import { useState, useEffect } from "react";
import { categorizeTransaction } from "../../services/api";

const TransactionForm = ({
  onAddTransaction,
  editingTransaction,
  onEditTransaction,
  onCancelEdit,
}) => {
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [type, setType] = useState("expense");
  const [category, setCategory] = useState("");
  const [issaving, setIsSaving] = useState(false);
  const [isCategorizing, setIsCategorizing] = useState(false);

  useEffect(() => {
    if (editingTransaction) {
      setTitle(editingTransaction.title);
      setAmount(String(editingTransaction.amount));
      setType(editingTransaction.type);
      setCategory(editingTransaction.category);
    } else {
      setTitle("");
      setAmount("");
      setType("expense");
      setCategory("");
    }
  }, [editingTransaction]);

  async function handleSuggestCategory() {
    if (!title.trim()) {
      alert("please enter a transaction name first.");
      return;
    }

    setIsCategorizing(true);

    try {
      const response = await categorizeTransaction(title.trim());
      if (response.data.success && response.data.category) {
        setCategory(response.data.category);
      } else {
        alert("unable to suggest a Category");
      }
    } catch (error) {
      console.error("AI CATEGORY ERROR:", error);

      const errorMessage = error.response
    ? error.response.data?.message
    : "Cannot connect to the backend. Please check whether the server is running.";


      alert(
        errorMessage ||
          "AI categorization failed. Please try again.",
      );
    } finally {
      setIsCategorizing(false);
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (!title.trim() || !amount || Number(amount) <= 0 || !category.trim()) {
      alert("Please enter valid transaction details.");
      return;
    }

    const today = new Date();

    const localDate = [
      today.getFullYear(),
      String(today.getMonth() + 1).padStart(2, "0"),
      String(today.getDate()).padStart(2, "0"),
    ].join("-");

    const transactionDate = editingTransaction
      ? editingTransaction.dateISO
      : localDate;

    const newTransaction = {
      ...(editingTransaction ? { id: editingTransaction.id } : {}),
      title: title.trim(),
      category: category.trim(),
      amount: Number(amount),
      type,
      transaction_date: transactionDate,
      dateISO: transactionDate,
      date: new Date(`${transactionDate}T00:00:00`).toLocaleDateString(
        "en-IN",
        {
          day: "2-digit",
          month: "short",
          year: "numeric",
        },
      ),
    };

    if (editingTransaction) {
      const wasUpdated = await onEditTransaction(newTransaction);
      if (!wasUpdated) {
        return;
      }
    } else {
      setIsSaving(true);
      try {
        const wasSaved = await onAddTransaction(newTransaction);
        if (!wasSaved) {
          return;
        }
      } finally {
        setIsSaving(false);
      }
    }

    setTitle("");
    setAmount("");
    setType("expense");
    setCategory("");
  }

  return (
    <section className="transaction-form-section">
      <h2>{editingTransaction ? "Edit Transaction" : "Add New Transaction"}</h2>
      <form onSubmit={handleSubmit}>
        <input
          type="text"
          placeholder="transaction name"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
        />
        <input
          type="number"
          placeholder="Amount"
          min="0.01"
          step="0.01"
          value={amount}
          onChange={(event) => setAmount(event.target.value)}
        />

        <select value={type} onChange={(event) => setType(event.target.value)}>
          <option value="income">Income</option>
          <option value="expense">Expense</option>
        </select>

        <div className="category-input-group">
          <input
            type="text"
            placeholder="Category"
            value={category}
            onChange={(event) => setCategory(event.target.value)}
          />
          
          <button style={{marginLeft:5}}
            type="button"
            onClick={handleSuggestCategory}
            disabled={isCategorizing || !title.trim()}
          >
            {isCategorizing ? "Thinking..." : "✨ Suggest with AI"}
          </button>
        </div>
        <button type="submit" disabled={issaving}>
          {issaving
            ? "Saving..."
            : editingTransaction
              ? "Update Transaction"
              : "Add transaction"}
        </button>
        {editingTransaction && (
          <button type="button" onClick={onCancelEdit}>
            Cancel
          </button>
        )}
      </form>
    </section>
  );
};

export default TransactionForm;
