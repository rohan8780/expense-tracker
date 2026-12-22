const express = require("express");
const mongoose = require("mongoose");
const Expense = require("../models/Expense");
const auth = require("../middleware/auth");

const router = express.Router();

// Validation helper
const validateExpense = ({ title, amount, type, category, date }) => {
  if (!title || !title.trim()) return "Title is required";
  if (amount === undefined || Number(amount) < 1) return "Amount must be at least 1";
  if (!["income", "expense"].includes(type)) return "Type must be income or expense";
  if (!category || !category.trim()) return "Category is required";
  if (date && new Date(date) > new Date()) return "Future date is not allowed";
  return null;
};

// GET /api/expenses/summary (Total income, expense, balance)
router.get("/summary", auth, async (req, res) => {
  try {
    const userId = new mongoose.Types.ObjectId(req.user.id);
    const result = await Expense.aggregate([
      { $match: { user: userId } },
      {
        $group: {
          _id: "$type",
          total: { $sum: "$amount" },
        },
      },
    ]);

    let income = 0;
    let expense = 0;
    result.forEach((r) => {
      if (r._id === "income") income = r.total;
      if (r._id === "expense") expense = r.total;
    });

    res.json({ income, expense, balance: income - expense });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/expenses/by-category (Category-wise totals for Pie Chart)
router.get("/by-category", auth, async (req, res) => {
  try {
    const userId = new mongoose.Types.ObjectId(req.user.id);
    const data = await Expense.aggregate([
      { $match: { user: userId, type: "expense" } },
      { $group: { _id: "$category", total: { $sum: "$amount" } } },
      { $sort: { total: -1 } },
    ]);
    res.json(data);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/expenses?month=12&year=2026&category=food
router.get("/", auth, async (req, res) => {
  try {
    const { month, year, category } = req.query;
    const filter = { user: req.user.id };

    if (category) {
      filter.category = category.toLowerCase();
    }

    if (month && year) {
      const m = Number(month);
      const y = Number(year);
      filter.date = {
        $gte: new Date(y, m - 1, 1),
        $lt: new Date(y, m, 1),
      };
    } else if (year) {
      const y = Number(year);
      filter.date = {
        $gte: new Date(y, 0, 1),
        $lt: new Date(y + 1, 0, 1),
      };
    }

    const expenses = await Expense.find(filter).sort({ date: -1 });
    res.json(expenses);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/expenses
router.post("/", auth, async (req, res) => {
  try {
    const error = validateExpense(req.body);
    if (error) return res.status(400).json({ message: error });

    const expense = await Expense.create({
      user: req.user.id,
      title: req.body.title.trim(),
      amount: Number(req.body.amount),
      type: req.body.type,
      category: req.body.category.trim().toLowerCase(),
      date: req.body.date || new Date(),
      note: req.body.note || "",
    });
    res.status(201).json(expense);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// PUT /api/expenses/:id
router.put("/:id", auth, async (req, res) => {
  try {
    const expense = await Expense.findById(req.params.id);
    if (!expense) return res.status(404).json({ message: "Expense not found" });
    if (expense.user.toString() !== req.user.id) {
      return res.status(403).json({ message: "Not allowed" });
    }

    const error = validateExpense({ ...expense.toObject(), ...req.body });
    if (error) return res.status(400).json({ message: error });

    const updated = await Expense.findByIdAndUpdate(
      req.params.id,
      {
        title: req.body.title?.trim() ?? expense.title,
        amount: req.body.amount !== undefined ? Number(req.body.amount) : expense.amount,
        type: req.body.type ?? expense.type,
        category: req.body.category?.trim().toLowerCase() ?? expense.category,
        date: req.body.date ?? expense.date,
        note: req.body.note ?? expense.note,
      },
      { new: true }
    );
    res.json(updated);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// DELETE /api/expenses/:id
router.delete("/:id", auth, async (req, res) => {
  try {
    const expense = await Expense.findById(req.params.id);
    if (!expense) return res.status(404).json({ message: "Expense not found" });
    if (expense.user.toString() !== req.user.id) {
      return res.status(403).json({ message: "Not allowed" });
    }
    await expense.deleteOne();
    res.json({ message: "Expense deleted" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;