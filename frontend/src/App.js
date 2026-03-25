import React, { useEffect, useState } from "react";
import axios from "axios";

function App() {
  const [expenses, setExpenses] = useState([]);
  const [form, setForm] = useState({
    title: "",
    amount: "",
    category: "",
    date: ""
  });

  // Fetch expenses
  const fetchExpenses = async () => {
    const res = await axios.get("http://127.0.0.1:5000/expenses");
    setExpenses(res.data);
  };

  useEffect(() => {
    fetchExpenses();
  }, []);

  // Add expense
  const addExpense = async () => {
    await axios.post("http://127.0.0.1:5000/add", form);
    fetchExpenses();
  };

  return (
    <div style={{ padding: "20px" }}>
      <h1>Expense Tracker 💸</h1>

      <input placeholder="Title" onChange={e => setForm({...form, title: e.target.value})} />
      <input placeholder="Amount" onChange={e => setForm({...form, amount: e.target.value})} />
      <input placeholder="Category" onChange={e => setForm({...form, category: e.target.value})} />
      <input type="date" onChange={e => setForm({...form, date: e.target.value})} />

      <br /><br />
      <button onClick={addExpense}>Add Expense</button>

      <h2>All Expenses</h2>

      <ul>
        {expenses.map(e => (
          <li key={e.id}>
            {e.title} - ₹{e.amount} ({e.category})
          </li>
        ))}
      </ul>
    </div>
  );
}

export default App;