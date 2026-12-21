import React from "react";

const TrasactionList = ({
  transactions,
  onDeleteTransaction,
  onEditTransaction,
}) => {
  return (
    <section className="transaction-section">
      <h2>Recent Transactions</h2>
      <table className="transactions-table">
        <thead>
          <tr>
            <th>Transaction</th>
            <th>Category</th>
            <th>Date</th>
            <th>Amount</th>
            <th>Action</th>
          </tr>
        </thead>
        <tbody>
          {transactions.map((transaction) => {
            return (
              <tr key={transaction.id}>
                <td>{transaction.title}</td>
                <td>{transaction.category}</td>
                <td>{transaction.date}</td>
                <td
                  className={
                    transaction.type === "income"
                      ? "income-amount"
                      : "expense-amount"
                  }
                >
                  {transaction.type === "income" ? "+" : "-"}₹
                  {transaction.amount.toLocaleString("en-IN")}
                </td>
                <td>
                  <button
                    type="button"
                    onClick={() => onEditTransaction(transaction)}
                  >
                    Edit
                  </button>

                  <button
                    type="button"
                    onClick={() => onDeleteTransaction(transaction.id)}
                  >
                    Delete
                  </button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </section>
  );
};

export default TrasactionList;
