import React, { useEffect, useState, useCallback } from "react";
import axios from "axios";
import "./App.css";

const API_URL = process.env.REACT_APP_API_URL || "http://127.0.0.1:5000";

// Category icons mapping
const categoryIcons = {
  Food: "🍔",
  Transport: "🚗",
  Shopping: "🛍️",
  Entertainment: "🎮",
  Bills: "📄",
  Health: "💊",
  Education: "📚",
  Other: "💰",
};

function App() {
  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState(null);
  const [form, setForm] = useState({
    title: "",
    amount: "",
    category: "Food",
    date: new Date().toISOString().split("T")[0],
  });

  // Show toast notification
  const showToast = (message, type = "success") => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  // Fetch expenses
  const fetchExpenses = useCallback(async () => {
    try {
      setLoading(true);
      const res = await axios.get(`${API_URL}/expenses`);
      setExpenses(res.data);
    } catch (err) {
      console.error("Failed to fetch expenses:", err);
      showToast("Failed to load expenses", "error");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchExpenses();
  }, [fetchExpenses]);

  // Add expense
  const addExpense = async (e) => {
    e.preventDefault();
    if (!form.title || !form.amount || !form.category || !form.date) {
      showToast("Please fill all fields", "error");
      return;
    }
    try {
      setSubmitting(true);
      await axios.post(`${API_URL}/add`, form);
      setForm({
        title: "",
        amount: "",
        category: "Food",
        date: new Date().toISOString().split("T")[0],
      });
      showToast("Expense added successfully! ✨");
      fetchExpenses();
    } catch (err) {
      console.error("Failed to add expense:", err);
      showToast("Failed to add expense", "error");
    } finally {
      setSubmitting(false);
    }
  };

  // Delete expense
  const deleteExpense = async (id) => {
    try {
      await axios.delete(`${API_URL}/delete/${id}`);
      showToast("Expense deleted 🗑️");
      fetchExpenses();
    } catch (err) {
      console.error("Failed to delete expense:", err);
      showToast("Failed to delete expense", "error");
    }
  };

  // Calculate stats
  const totalAmount = expenses.reduce((sum, e) => sum + Number(e.amount), 0);
  const avgAmount = expenses.length ? (totalAmount / expenses.length).toFixed(2) : "0.00";
  const categories = [...new Set(expenses.map((e) => e.category))].length;

  return (
    <div className="app">
      <div className="container">
        {/* Header */}
        <header className="header">
          <h1>Expense Tracker 💸</h1>
          <p>Track and manage your daily expenses</p>
        </header>

        {/* Add Expense Form */}
        <div className="form-card">
          <h2>➕ Add New Expense</h2>
          <form onSubmit={addExpense}>
            <div className="form-grid">
              <div className="input-group">
                <label>Title</label>
                <input
                  id="input-title"
                  type="text"
                  placeholder="e.g. Coffee at Starbucks"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                />
              </div>
              <div className="input-group">
                <label>Amount (₹)</label>
                <input
                  id="input-amount"
                  type="number"
                  placeholder="0.00"
                  min="0"
                  step="0.01"
                  value={form.amount}
                  onChange={(e) => setForm({ ...form, amount: e.target.value })}
                />
              </div>
              <div className="input-group">
                <label>Category</label>
                <select
                  id="input-category"
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                >
                  {Object.keys(categoryIcons).map((cat) => (
                    <option key={cat} value={cat}>
                      {categoryIcons[cat]} {cat}
                    </option>
                  ))}
                </select>
              </div>
              <div className="input-group">
                <label>Date</label>
                <input
                  id="input-date"
                  type="date"
                  value={form.date}
                  onChange={(e) => setForm({ ...form, date: e.target.value })}
                />
              </div>
            </div>
            <button id="btn-add-expense" className="btn-add" type="submit" disabled={submitting}>
              {submitting ? "Adding..." : "Add Expense"}
            </button>
          </form>
        </div>

        {/* Stats */}
        <div className="stats-bar">
          <div className="stat-card">
            <div className="stat-value">₹{totalAmount.toLocaleString("en-IN")}</div>
            <div className="stat-label">Total Spent</div>
          </div>
          <div className="stat-card">
            <div className="stat-value">{expenses.length}</div>
            <div className="stat-label">Transactions</div>
          </div>
          <div className="stat-card">
            <div className="stat-value">₹{Number(avgAmount).toLocaleString("en-IN")}</div>
            <div className="stat-label">Average</div>
          </div>
        </div>

        {/* Expense List */}
        <div className="expenses-section">
          <div className="section-header">
            <h2>Recent Expenses</h2>
            <span className="expense-count">{expenses.length} entries</span>
          </div>

          {loading ? (
            <div className="loading">
              <div className="spinner"></div>
            </div>
          ) : expenses.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon">📭</div>
              <h3>No expenses yet</h3>
              <p>Add your first expense above to get started!</p>
            </div>
          ) : (
            <div className="expense-list">
              {expenses.map((expense, index) => (
                <div
                  className="expense-item"
                  key={expense.id}
                  style={{ animationDelay: `${index * 0.05}s` }}
                >
                  <div className="expense-left">
                    <div className="expense-icon">
                      {categoryIcons[expense.category] || "💰"}
                    </div>
                    <div className="expense-info">
                      <div className="expense-title">{expense.title}</div>
                      <div className="expense-meta">
                        <span className="expense-category">{expense.category}</span>
                        <span>{expense.date}</span>
                      </div>
                    </div>
                  </div>
                  <div className="expense-right">
                    <span className="expense-amount">₹{Number(expense.amount).toLocaleString("en-IN")}</span>
                    <button
                      className="btn-delete"
                      onClick={() => deleteExpense(expense.id)}
                      title="Delete expense"
                    >
                      ×
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Toast Notification */}
      {toast && (
        <div className={`toast ${toast.type}`}>
          {toast.message}
        </div>
      )}
    </div>
  );
}

export default App;