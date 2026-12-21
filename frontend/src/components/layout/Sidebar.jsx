
import React from 'react'
import { NavLink } from 'react-router-dom'

const Sidebar = () => {
  return (
    <aside className="sidebar">
      <h2 className="sidebar-logo">FinPilot</h2>

      <nav>
        <NavLink to="/">Dashboard</NavLink>
        <NavLink to="/transactions">Transactions</NavLink>
        <NavLink to="/budgets">Budgets</NavLink>
        <NavLink to="/insights">AI Insights</NavLink>
      </nav>
    </aside>
  )
};

export default Sidebar;
