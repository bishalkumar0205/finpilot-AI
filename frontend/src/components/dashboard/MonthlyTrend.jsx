
import React from "react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend
} from "recharts";

const MonthlyTrend = ({ data }) => {
  return (
    
<div className="monthly-trend-section">
  <h2>Monthly Income vs Expenses</h2>

  <ResponsiveContainer width="100%" height={350}>
    <BarChart data={data}>

      <CartesianGrid strokeDasharray="3 3" />

      <XAxis dataKey="monthLabel" />

     <YAxis
  tickFormatter={(value) =>
    `₹${value.toLocaleString("en-IN")}`
  }
/>

     <Tooltip
  formatter={(value, name) => [
    `₹${Number(value).toLocaleString("en-IN")}`,
    name
  ]}
/>

      <Legend />

      <Bar
        dataKey="totalIncome"
        name="Income"
        fill="#16a34a"
      />

      <Bar
        dataKey="totalExpenses"
        name="Expenses"
        fill="#ef4444"
      />

    </BarChart>
  </ResponsiveContainer>
</div>

  );
};

export default MonthlyTrend;
