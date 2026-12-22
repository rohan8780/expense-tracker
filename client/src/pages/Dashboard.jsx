import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api";
import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Legend,
} from "recharts";

const COLORS = ["#0088FE", "#00C49F", "#FFBB28", "#FF8042", "#A28CFF", "#FF6699"];

export default function Dashboard() {
  const navigate = useNavigate();

  const [summary, setSummary] = useState({ income: 0, expense: 0, balance: 0 });
  const [byCategory, setByCategory] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [monthlyData, setMonthlyData] = useState([]);

  // Filters
  const [month, setMonth] = useState("");
  const [year, setYear] = useState(new Date().getFullYear());
  const [categoryFilter, setCategoryFilter] = useState("");

  // Form state
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({
    title: "",
    amount: "",
    type: "expense",
    category: "food",
    date: new Date().toISOString().split("T")[0],
    note: "",
  });
  const [error, setError] = useState("");

  const fetchDashboardData = async () => {
    try {
      const params = {};
      if (month) params.month = month;
      if (year) params.year = year;
      if (categoryFilter) params.category = categoryFilter;

      const [sumRes, catRes, expRes, allYearRes] = await Promise.all([
        api.get("/expenses/summary"),
        api.get("/expenses/by-category"),
        api.get("/expenses", { params }),
        api.get("/expenses", { params: { year } }),
      ]);

      setSummary(sumRes.data);
      setByCategory(catRes.data);
      setExpenses(expRes.data);

      // Build monthly bar chart data from current year's expenses
      const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
      const grouped = months.map((name) => ({ name, expense: 0 }));
      allYearRes.data.forEach((item) => {
        if (item.type === "expense") {
          const mIdx = new Date(item.date).getMonth();
          grouped[mIdx].expense += item.amount;
        }
      });
      setMonthlyData(grouped);
    } catch (err) {
      if (err.response?.status === 401) {
        localStorage.removeItem("token");
        navigate("/login");
      }
      console.error(err);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, [month, year, categoryFilter]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!form.title.trim()) return setError("Title cannot be empty");
    if (Number(form.amount) < 1) return setError("Amount must be at least 1");
    if (new Date(form.date) > new Date()) return setError("Future date is not allowed");

    try {
      if (editingId) {
        await api.put(`/expenses/${editingId}`, form);
        setEditingId(null);
      } else {
        await api.post("/expenses", form);
      }

      setForm({
        title: "",
        amount: "",
        type: "expense",
        category: "food",
        date: new Date().toISOString().split("T")[0],
        note: "",
      });
      fetchDashboardData();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to save expense");
    }
  };

  const handleEdit = (item) => {
    setEditingId(item._id);
    setForm({
      title: item.title,
      amount: item.amount,
      type: item.type,
      category: item.category,
      date: item.date.split("T")[0],
      note: item.note || "",
    });
    setError("");
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this entry?")) return;
    try {
      await api.delete(`/expenses/${id}`);
      fetchDashboardData();
    } catch (err) {
      console.error(err);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    navigate("/login");
  };

  return (
    <div style={{ maxWidth: "1100px", margin: "0 auto", padding: "20px", fontFamily: "sans-serif" }}>
      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
        <h1>Expense Tracker Dashboard</h1>
        <button onClick={handleLogout} style={{ padding: "8px 16px", cursor: "pointer" }}>
          Logout
        </button>
      </div>

      {/* Summary Cards */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "15px", marginBottom: "25px" }}>
        <div style={{ background: "#e8f5e9", padding: "20px", borderRadius: "8px" }}>
          <h3>Total Income</h3>
          <p style={{ fontSize: "24px", fontWeight: "bold", color: "#2e7d32" }}>₹{summary.income}</p>
        </div>
        <div style={{ background: "#ffebee", padding: "20px", borderRadius: "8px" }}>
          <h3>Total Expense</h3>
          <p style={{ fontSize: "24px", fontWeight: "bold", color: "#c62828" }}>₹{summary.expense}</p>
        </div>
        <div style={{ background: "#e3f2fd", padding: "20px", borderRadius: "8px" }}>
          <h3>Balance</h3>
          <p style={{ fontSize: "24px", fontWeight: "bold", color: "#1565c0" }}>₹{summary.balance}</p>
        </div>
      </div>

      {/* Charts */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: "20px", marginBottom: "30px" }}>
        <div style={{ border: "1px solid #ddd", borderRadius: "8px", padding: "15px" }}>
          <h3>Expenses by Category</h3>
          {byCategory.length === 0 ? (
            <p>No expense data yet.</p>
          ) : (
            <ResponsiveContainer width="100%" height={260}>
              <PieChart>
                <Pie data={byCategory} dataKey="total" nameKey="_id" cx="50%" cy="50%" outerRadius={90} label>
                  {byCategory.map((_, index) => (
                    <Cell key={index} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>

        <div style={{ border: "1px solid #ddd", borderRadius: "8px", padding: "15px" }}>
          <h3>Monthly Expenses ({year})</h3>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={monthlyData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Bar dataKey="expense" fill="#8884d8" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Add / Edit Form */}
      <div style={{ border: "1px solid #ddd", borderRadius: "8px", padding: "20px", marginBottom: "25px" }}>
        <h3>{editingId ? "Edit Entry" : "Add Income / Expense"}</h3>
        {error && <p style={{ color: "red" }}>{error}</p>}
        <form onSubmit={handleSubmit} style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: "10px" }}>
          <input
            type="text"
            placeholder="Title"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            required
          />
          <input
            type="number"
            placeholder="Amount"
            value={form.amount}
            onChange={(e) => setForm({ ...form, amount: e.target.value })}
            required
          />
          <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
            <option value="expense">Expense</option>
            <option value="income">Income</option>
          </select>
          <input
            type="text"
            placeholder="Category (e.g. food, travel)"
            value={form.category}
            onChange={(e) => setForm({ ...form, category: e.target.value })}
            required
          />
          <input
            type="date"
            value={form.date}
            onChange={(e) => setForm({ ...form, date: e.target.value })}
            required
          />
          <input
            type="text"
            placeholder="Note (optional)"
            value={form.note}
            onChange={(e) => setForm({ ...form, note: e.target.value })}
          />
          <button type="submit" style={{ padding: "8px 16px", cursor: "pointer" }}>
            {editingId ? "Update" : "Add"}
          </button>
          {editingId && (
            <button
              type="button"
              onClick={() => {
                setEditingId(null);
                setForm({ title: "", amount: "", type: "expense", category: "food", date: new Date().toISOString().split("T")[0], note: "" });
              }}
            >
              Cancel
            </button>
          )}
        </form>
      </div>

      {/* Filters */}
      <div style={{ display: "flex", gap: "10px", flexWrap: "wrap", marginBottom: "15px" }}>
        <select value={month} onChange={(e) => setMonth(e.target.value)}>
          <option value="">All Months</option>
          {[...Array(12)].map((_, i) => (
            <option key={i + 1} value={i + 1}>
              Month {i + 1}
            </option>
          ))}
        </select>
        <input
          type="number"
          value={year}
          onChange={(e) => setYear(Number(e.target.value))}
          style={{ width: "90px" }}
        />
        <input
          type="text"
          placeholder="Filter by category..."
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
        />
      </div>

      {/* Expense Table */}
      <div style={{ overflowX: "auto" }}>
        <table width="100%" border="1" cellPadding="10" style={{ borderCollapse: "collapse", textAlign: "left" }}>
          <thead>
            <tr>
              <th>Date</th>
              <th>Title</th>
              <th>Category</th>
              <th>Type</th>
              <th>Amount</th>
              <th>Note</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {expenses.length === 0 ? (
              <tr>
                <td colSpan="7" style={{ textAlign: "center" }}>No records found.</td>
              </tr>
            ) : (
              expenses.map((item) => (
                <tr key={item._id}>
                  <td>{new Date(item.date).toLocaleDateString()}</td>
                  <td>{item.title}</td>
                  <td>{item.category}</td>
                  <td style={{ color: item.type === "income" ? "green" : "red" }}>{item.type}</td>
                  <td>₹{item.amount}</td>
                  <td>{item.note || "-"}</td>
                  <td>
                    <button onClick={() => handleEdit(item)} style={{ marginRight: "6px" }}>Edit</button>
                    <button onClick={() => handleDelete(item._id)}>Delete</button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}