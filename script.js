const form = document.querySelector("#transaction-form");
const typeInput = document.querySelector("#transaction-type");
const categoryInput = document.querySelector("#category");
const dateInput = document.querySelector("#date");
const dateError = document.querySelector("#date-error");
const amountInput = document.querySelector("#amount");
const amountError = document.querySelector("#amount-error");
const formHeading = document.querySelector("#add-heading");
const submitButton = document.querySelector("#submit-transaction");
const cancelEditButton = document.querySelector("#cancel-edit");
const transactionStatus = document.querySelector("#transaction-status");
const monthInput = document.querySelector("#filter-month");
const clearFilterButton = document.querySelector("#clear-filter");
const overviewMonth = document.querySelector("#overview-month");
const overviewMonthError = document.querySelector("#overview-month-error");
const balanceDisplay = document.querySelector("#balance");
const openingBalanceDisplay = document.querySelector("#opening-balance");
const incomeDisplay = document.querySelector("#monthly-income");
const outflowsDisplay = document.querySelector("#monthly-outflows");
const spendingChart = document.querySelector("#spending-chart");
const spendingEmpty = document.querySelector("#spending-empty");
const spendingCaption = document.querySelector("#spending-caption");
const transactionList = document.querySelector("#transactions");
const emptyState = document.querySelector("#empty-state");
const storageError = document.querySelector("#storage-error");
const budgetForm = document.querySelector("#budget-form");
const budgetMonth = document.querySelector("#budget-month");
const budgetMonthError = document.querySelector("#budget-month-error");
const budgetCategory = document.querySelector("#budget-category");
const budgetLimit = document.querySelector("#budget-limit");
const budgetLimitError = document.querySelector("#budget-limit-error");
const budgetStatus = document.querySelector("#budget-status");
const budgetEmptyState = document.querySelector("#budget-empty-state");
const budgetList = document.querySelector("#budget-list");
const budgetStorageError = document.querySelector("#budget-storage-error");
const tithingTotal = document.querySelector("#tithing-total");

const storageKey = "student-finance-transactions";
const budgetStorageKey = "student-finance-budgets";
const categories = {
  income: ["Paycheck", "Scholarship", "Other income"],
  expense: ["Rent", "Groceries", "Tuition", "Transportation", "Car maintenance",
    "Subscriptions", "Entertainment", "Savings", "Tithing", "Insurance", "Other expense"],
};
const dollarFormatter = new Intl.NumberFormat("en-US");
const dateFormatter = new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeZone: "UTC" });
let transactions = [];
let budgets = [];
let editingId = null;
let selectedMonth = "";
let selectedOverviewMonth = today().slice(0, 7);

function readAmountInCents(value) {
  const amount = value.trim();

  // Accept whole dollars or a decimal with one or two digits after the point.
  if (!/^(?:\d+(?:\.\d{1,2})?|\.\d{1,2})$/.test(amount)) {
    return null;
  }

  // BigInt stores whole cents exactly, even for very large balances.
  const [dollars, cents = ""] = amount.split(".");
  return BigInt(dollars || "0") * 100n + BigInt(cents.padEnd(2, "0"));
}

function formatMoney(amountInCents) {
  const isNegative = amountInCents < 0n;
  const absoluteCents = isNegative ? -amountInCents : amountInCents;
  const dollars = dollarFormatter.format(absoluteCents / 100n);
  const cents = (absoluteCents % 100n).toString().padStart(2, "0");
  const sign = isNegative ? "−" : "";
  return `${sign}$${dollars}.${cents}`;
}

function formatAmountInput(cents) {
  return `${cents / 100n}.${String(cents % 100n).padStart(2, "0")}`;
}

function today() {
  const date = new Date();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

function isValidDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith("0000")) {
    return false;
  }

  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}

function updateCategories(selectedCategory) {
  categoryInput.replaceChildren();
  for (const category of categories[typeInput.value]) {
    categoryInput.add(new Option(category, category));
  }
  if (selectedCategory && categories[typeInput.value].includes(selectedCategory)) {
    categoryInput.value = selectedCategory;
  }
}

function readTransactions() {
  const saved = JSON.parse(localStorage.getItem(storageKey) ?? "[]");
  if (!Array.isArray(saved) || !saved.every(isStoredTransaction) ||
      new Set(saved.map((item) => item.id)).size !== saved.length) {
    throw new Error("Invalid transaction data");
  }
  return saved;
}

function isStoredTransaction(item) {
  return item && typeof item.id === "string" && Object.hasOwn(categories, item.type) &&
    categories[item.type].includes(item.category) && typeof item.date === "string" &&
    isValidDate(item.date) && typeof item.amountInCents === "string" &&
    /^[1-9]\d*$/.test(item.amountInCents);
}

function loadTransactions() {
  try {
    transactions = readTransactions();
    storageError.hidden = true;
    renderTransactions();
    renderDashboard();
    renderBudgets();
  } catch {
    storageError.textContent = "Your saved transactions couldn’t be loaded. Check this browser’s local storage settings.";
    storageError.hidden = false;
  }
}

function saveTransactions(update) {
  try {
    // Read the latest saved entries before changing them, including changes in another tab.
    const previous = readTransactions();
    const updated = update(previous);
    if (updated === null) {
      transactions = previous;
      renderTransactions();
      renderDashboard();
      renderBudgets();
      return false;
    }

    // JSON stores the exact cent amounts as strings. Arithmetic uses BigInt.
    localStorage.setItem(storageKey, JSON.stringify(updated));
    transactions = updated;
    storageError.hidden = true;
    renderTransactions();
    renderDashboard();
    renderBudgets();
    return true;
  } catch {
    storageError.textContent = "This change couldn’t be saved. Check this browser’s local storage settings and try again.";
    storageError.hidden = false;
    return false;
  }
}

function signedAmount(transaction) {
  const cents = BigInt(transaction.amountInCents);
  return transaction.type === "income" ? cents : -cents;
}

function paycheckTithing(transaction) {
  if (transaction.type !== "income" || transaction.category !== "Paycheck") {
    return 0n;
  }

  // Dividing cents by 10 gives 10%. Adding 5 rounds half a cent up.
  return (BigInt(transaction.amountInCents) + 5n) / 10n;
}

function transactionRow(transaction) {
  const row = document.createElement("li");
  row.className = "transaction";

  const details = document.createElement("div");
  const category = document.createElement("strong");
  category.textContent = transaction.category;
  const metadata = document.createElement("div");
  metadata.className = "transaction-description";
  const isIncome = transaction.type === "income";
  const date = document.createElement("time");
  date.dateTime = transaction.date;
  date.textContent = dateFormatter.format(new Date(`${transaction.date}T00:00:00Z`));
  metadata.append(isIncome ? "Income · " : "Expense · ", date);
  const setAside = paycheckTithing(transaction);
  if (setAside > 0n) {
    metadata.append(` · ${formatMoney(setAside)} set aside for tithing`);
  }
  details.append(category, metadata);

  const amount = document.createElement("span");
  amount.className = `transaction-amount ${transaction.type}`;
  amount.textContent = (isIncome ? "+" : "") + formatMoney(signedAmount(transaction));

  const actions = document.createElement("div");
  actions.className = "transaction-actions";
  const edit = transactionButton("Edit", transaction, () => startEditing(transaction));
  const remove = transactionButton("Delete", transaction, () => deleteTransaction(transaction));
  actions.append(edit, remove);
  row.append(details, amount, actions);
  return row;
}

function transactionButton(label, transaction, onClick) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "secondary-button";
  button.textContent = label;
  button.setAttribute("aria-label", `${label} ${transaction.category}, ${transaction.date}`);
  button.addEventListener("click", onClick);
  return button;
}

function renderTransactions() {
  const visibleTransactions = transactions.filter((transaction) =>
    !selectedMonth || transaction.date.startsWith(`${selectedMonth}-`));
  visibleTransactions.sort((first, second) => second.date.localeCompare(first.date));
  transactionList.replaceChildren(...visibleTransactions.map(transactionRow));
  emptyState.hidden = visibleTransactions.length > 0;
  emptyState.textContent = selectedMonth
    ? "No transactions for this month."
    : "Add an income or expense to get started.";
}

function summarizeMonth(month) {
  let openingBalance = 0n;
  let income = 0n;
  let outflows = 0n;
  let tithing = 0n;
  const spendingByCategory = new Map();

  for (const transaction of transactions) {
    const transactionMonth = transaction.date.slice(0, 7);
    if (transactionMonth > month) {
      continue;
    }

    const amount = signedAmount(transaction);
    const setAside = paycheckTithing(transaction);
    if (transactionMonth < month) {
      // All earlier activity carries forward, even across months with no entries.
      openingBalance += amount - setAside;
      continue;
    }

    const isIncome = transaction.type === "income";
    if (isIncome) {
      income += amount;
    }
    tithing += setAside;

    const outflow = isIncome ? setAside : -amount;
    if (outflow > 0n) {
      const category = isIncome ? "Tithing" : transaction.category;
      const spent = spendingByCategory.get(category) ?? 0n;
      outflows += outflow;
      spendingByCategory.set(category, spent + outflow);
    }
  }

  return { openingBalance, income, outflows, spendingByCategory, tithing };
}

function percentOf(amount, total) {
  // Keep the calculation in whole cents and convert only the display percentage.
  return amount >= total ? 100 : Number(amount * 10_000n / total) / 100;
}

function spendingRow(category, spent, outflows) {
  const row = document.createElement("li");
  const label = document.createElement("div");
  label.className = "spending-label";
  const name = document.createElement("span");
  name.textContent = category;
  const amount = document.createElement("strong");
  amount.textContent = formatMoney(spent);
  label.append(name, amount);

  const track = document.createElement("div");
  track.className = "spending-track";
  track.setAttribute("aria-hidden", "true");
  const bar = document.createElement("div");
  bar.className = "spending-bar";
  bar.style.width = `${percentOf(spent, outflows)}%`;
  track.append(bar);
  row.append(label, track);
  return row;
}

function renderDashboard() {
  const { openingBalance, income, outflows, spendingByCategory } = summarizeMonth(selectedOverviewMonth);
  openingBalanceDisplay.textContent = formatMoney(openingBalance);
  incomeDisplay.textContent = formatMoney(income);
  outflowsDisplay.textContent = formatMoney(outflows);
  balanceDisplay.textContent = formatMoney(openingBalance + income - outflows);

  const spending = [...spendingByCategory];
  spending.sort(([, first], [, second]) => {
    if (first > second) {
      return -1;
    }
    return first < second ? 1 : 0;
  });
  spendingChart.replaceChildren(...spending.map(([category, spent]) => spendingRow(category, spent, outflows)));
  spendingEmpty.hidden = spending.length > 0;
  spendingCaption.hidden = spending.length === 0;
}

function clearError(input, message) {
  input.removeAttribute("aria-invalid");
  message.textContent = "";
}

function showError(input, message, text) {
  input.setAttribute("aria-invalid", "true");
  message.textContent = text;
  input.focus();
}

function startEditing(transaction) {
  clearError(amountInput, amountError);
  clearError(dateInput, dateError);
  editingId = transaction.id;
  formHeading.textContent = "Edit transaction";
  submitButton.textContent = "Save changes";
  cancelEditButton.hidden = false;
  typeInput.value = transaction.type;
  updateCategories(transaction.category);
  dateInput.value = transaction.date;
  amountInput.value = formatAmountInput(BigInt(transaction.amountInCents));
  amountInput.focus();
  transactionStatus.textContent = "";
}

function finishEditing() {
  editingId = null;
  formHeading.textContent = "Add a transaction";
  submitButton.textContent = "Add transaction";
  cancelEditButton.hidden = true;
  amountInput.value = "";
  clearError(amountInput, amountError);
  clearError(dateInput, dateError);
}

function deleteTransaction(transaction) {
  if (!window.confirm(`Delete this ${transaction.category.toLowerCase()} transaction?`)) {
    return;
  }

  const saved = saveTransactions((previous) => previous.filter((item) => item.id !== transaction.id));
  if (saved) {
    if (editingId === transaction.id) {
      finishEditing();
    }
    transactionStatus.textContent = "Transaction deleted.";
    monthInput.focus();
  }
}

typeInput.addEventListener("change", () => updateCategories());
amountInput.addEventListener("input", () => clearError(amountInput, amountError));
dateInput.addEventListener("input", () => clearError(dateInput, dateError));

overviewMonth.addEventListener("change", () => {
  if (!isValidDate(`${overviewMonth.value}-01`)) {
    overviewMonth.value = selectedOverviewMonth;
    showError(overviewMonth, overviewMonthError, "Enter a valid month, such as 2027-01.");
    return;
  }
  clearError(overviewMonth, overviewMonthError);
  selectedOverviewMonth = overviewMonth.value;
  renderDashboard();
});

cancelEditButton.addEventListener("click", () => {
  finishEditing();
  dateInput.value = today();
  transactionStatus.textContent = "Edit canceled.";
  amountInput.focus();
});

monthInput.addEventListener("change", () => {
  const month = monthInput.value;
  if (month && !isValidDate(`${month}-01`)) {
    monthInput.setCustomValidity("Enter a month in YYYY-MM format, such as 2027-01.");
    monthInput.reportValidity();
    return;
  }
  monthInput.setCustomValidity("");
  selectedMonth = month;
  renderTransactions();
});

clearFilterButton.addEventListener("click", () => {
  monthInput.value = "";
  monthInput.setCustomValidity("");
  selectedMonth = "";
  renderTransactions();
  monthInput.focus();
});

form.addEventListener("submit", (event) => {
  event.preventDefault();
  transactionStatus.textContent = "";

  if (!isValidDate(dateInput.value)) {
    showError(dateInput, dateError, "Enter a valid transaction date.");
    return;
  }

  const amountInCents = readAmountInCents(amountInput.value);
  if (amountInCents === null || amountInCents === 0n) {
    showError(amountInput, amountError, "Enter an amount above $0 with up to two decimal places, such as 12.50.");
    return;
  }

  const transaction = {
    id: editingId ?? crypto.getRandomValues(new Uint32Array(4)).join("-"),
    type: typeInput.value,
    category: categoryInput.value,
    date: dateInput.value,
    amountInCents: amountInCents.toString(),
  };

  const wasEditing = editingId !== null;
  const saved = saveTransactions((previous) => {
    if (!wasEditing) {
      return [transaction, ...previous];
    }
    if (!previous.some((item) => item.id === editingId)) {
      finishEditing();
      transactionStatus.textContent = "This transaction was deleted in another tab.";
      return null;
    }
    return previous.map((item) => item.id === editingId ? transaction : item);
  });
  if (saved) {
    finishEditing();
    transactionStatus.textContent = wasEditing ? "Transaction updated." : "Transaction added.";
    if (selectedMonth && !transaction.date.startsWith(`${selectedMonth}-`)) {
      transactionStatus.textContent += " It is outside the selected month.";
    }
    amountInput.focus();
  }
});

// Budgets use their own storage key so saved transactions keep the same format.
function readBudgets() {
  const saved = JSON.parse(localStorage.getItem(budgetStorageKey) ?? "[]");
  if (!Array.isArray(saved) || !saved.every(isStoredBudget)) {
    throw new Error("Invalid budget data");
  }
  return saved;
}

function isStoredBudget(item) {
  return item && isValidDate(`${item.month}-01`) && categories.expense.includes(item.category) &&
    typeof item.limitInCents === "string" && /^[1-9]\d*$/.test(item.limitInCents);
}

function loadBudgets() {
  try {
    budgets = readBudgets();
    budgetStorageError.hidden = true;
    updateBudgetLimitInput();
    renderBudgets();
  } catch {
    budgetStorageError.textContent = "Your saved budgets couldn’t be loaded. Check this browser’s local storage settings.";
    budgetStorageError.hidden = false;
  }
}

function updateBudgetLimitInput() {
  const budget = budgets.find((item) =>
    item.month === budgetMonth.value && item.category === budgetCategory.value);
  budgetLimit.value = budget ? formatAmountInput(BigInt(budget.limitInCents)) : "";
}

function budgetRow(budget, spent) {
  const limit = BigInt(budget.limitInCents);
  const remaining = limit - spent;
  const overBudget = remaining < 0n;
  const row = document.createElement("li");
  row.className = overBudget ? "budget-row over-budget" : "budget-row";

  const summary = document.createElement("div");
  summary.className = "budget-summary";
  const category = document.createElement("strong");
  category.textContent = budget.category;
  const spending = document.createElement("span");
  spending.textContent = `${formatMoney(spent)} spent of ${formatMoney(limit)}`;
  summary.append(category, spending);

  const progress = document.createElement("progress");
  progress.max = 100;
  progress.value = percentOf(spent, limit);
  progress.setAttribute("aria-label", `${budget.category} budget used`);

  const status = document.createElement("p");
  status.className = "budget-remaining";
  status.textContent = overBudget
    ? `${formatMoney(-remaining)} over budget`
    : `${formatMoney(remaining)} left`;
  row.append(summary, progress, status);
  return row;
}

function renderBudgets() {
  const month = budgetMonth.value;
  const { spendingByCategory, tithing } = summarizeMonth(month);
  const hasValidMonth = isValidDate(`${month}-01`);
  tithingTotal.textContent = hasValidMonth ? formatMoney(tithing) : "—";

  const monthlyBudgets = budgets.filter((budget) => budget.month === month);
  monthlyBudgets.sort((first, second) => first.category.localeCompare(second.category));
  budgetList.replaceChildren(...monthlyBudgets.map((budget) =>
    budgetRow(budget, spendingByCategory.get(budget.category) ?? 0n)));
  budgetEmptyState.hidden = monthlyBudgets.length > 0;
  budgetEmptyState.textContent = hasValidMonth
    ? "Set a spending limit to start tracking a category."
    : "Choose a month to see its spending limits.";
}

budgetMonth.addEventListener("change", () => {
  clearError(budgetMonth, budgetMonthError);
  clearError(budgetLimit, budgetLimitError);
  budgetStatus.textContent = "";
  updateBudgetLimitInput();
  renderBudgets();
});

budgetCategory.addEventListener("change", () => {
  clearError(budgetLimit, budgetLimitError);
  budgetStatus.textContent = "";
  updateBudgetLimitInput();
});

budgetLimit.addEventListener("input", () => clearError(budgetLimit, budgetLimitError));

budgetForm.addEventListener("submit", (event) => {
  event.preventDefault();
  budgetStatus.textContent = "";
  const month = budgetMonth.value;
  if (!isValidDate(`${month}-01`)) {
    showError(budgetMonth, budgetMonthError, "Enter a valid month, such as 2027-01.");
    return;
  }

  const limit = readAmountInCents(budgetLimit.value);
  if (limit === null || limit === 0n) {
    showError(budgetLimit, budgetLimitError, "Enter a limit above $0 with up to two decimal places.");
    return;
  }

  const category = budgetCategory.value;
  try {
    const previous = readBudgets();
    const otherBudgets = previous.filter((item) => item.month !== month || item.category !== category);
    const updated = [...otherBudgets, { month, category, limitInCents: limit.toString() }];
    localStorage.setItem(budgetStorageKey, JSON.stringify(updated));
    budgets = updated;
    budgetStorageError.hidden = true;
    budgetLimit.value = formatAmountInput(limit);
    budgetStatus.textContent = `${category} limit saved.`;
    renderBudgets();
  } catch {
    budgetStorageError.textContent = "This limit couldn’t be saved. Check this browser’s local storage settings and try again.";
    budgetStorageError.hidden = false;
  }
});

window.addEventListener("storage", (event) => {
  if (event.key === storageKey || event.key === null) {
    loadTransactions();
  }
  if (event.key === budgetStorageKey || event.key === null) {
    loadBudgets();
  }
});

dateInput.value = today();
overviewMonth.value = selectedOverviewMonth;
budgetMonth.value = dateInput.value.slice(0, 7);
for (const category of categories.expense) {
  budgetCategory.add(new Option(category, category));
}
updateCategories();
loadTransactions();
loadBudgets();
