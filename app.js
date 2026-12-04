// State stored locally on the device
let state = JSON.parse(localStorage.getItem("moneyManagerData")) || {
    accounts: [
      { id: "acc_1", name: "Primary Bank" },
      { id: "acc_2", name: "Cash" }
    ],
    transactions: []
  };
  
  // Predefined Categories
  const CATEGORIES = {
    expense: [
      "Groceries",
      "Food & Dining",
      "Transport & Fuel",
      "Bills & Utilities",
      "Rent & Housing",
      "Shopping",
      "Health & Medical",
      "Entertainment",
      "Other Expense"
    ],
    income: [
      "Salary",
      "Freelance / Business",
      "Investments & Dividends",
      "Gift / Refund",
      "Other Income"
    ]
  };
  
  // DOM Elements
  const monthFilter = document.getElementById("monthFilter");
  const accountForm = document.getElementById("accountForm");
  const accountNameInput = document.getElementById("accountName");
  const accountsList = document.getElementById("accountsList");
  const txForm = document.getElementById("txForm");
  const txAccountSelect = document.getElementById("txAccount");
  const txTypeSelect = document.getElementById("txType");
  const txCategorySelect = document.getElementById("txCategory");
  const filterAccountSelect = document.getElementById("filterAccount");
  const txDateInput = document.getElementById("txDate");
  const txList = document.getElementById("txList");
  
  // Set default month and date to today
  const today = new Date();
  const yyyy = today.getFullYear();
  const mm = String(today.getMonth() + 1).padStart(2, "0");
  const dd = String(today.getDate()).padStart(2, "0");
  
  monthFilter.value = `${yyyy}-${mm}`;
  txDateInput.value = `${yyyy}-${mm}-${dd}`;
  
  // Populate Category Dropdown based on Expense vs Income
  function updateCategoryDropdown() {
    const type = txTypeSelect.value;
    txCategorySelect.innerHTML = CATEGORIES[type]
      .map((cat) => `<option value="${cat}">${cat}</option>`)
      .join("");
  }
  
  txTypeSelect.addEventListener("change", updateCategoryDropdown);
  
  function saveState() {
    localStorage.setItem("moneyManagerData", JSON.stringify(state));
  }
  
  function formatMoney(num) {
    return "₹" + num.toLocaleString("en-IN", { maximumFractionDigits: 2 });
  }
  
  // Add a new bank account
  accountForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const name = accountNameInput.value.trim();
    if (!name) return;
  
    state.accounts.push({
      id: "acc_" + Date.now(),
      name
    });
  
    accountNameInput.value = "";
    saveState();
    render();
  });
  
  // Delete an account (and its transactions)
  function deleteAccount(id) {
    if (!confirm("Delete this bank account and its transactions?")) return;
    state.accounts = state.accounts.filter((a) => a.id !== id);
    state.transactions = state.transactions.filter((t) => t.accountId !== id);
    saveState();
    render();
  }
  
  // Add a transaction
  txForm.addEventListener("submit", (e) => {
    e.preventDefault();
    if (state.accounts.length === 0) {
      alert("Please add at least one bank account first.");
      return;
    }
  
    const newTx = {
      id: "tx_" + Date.now(),
      accountId: txAccountSelect.value,
      type: txTypeSelect.value,
      category: txCategorySelect.value,
      amount: parseFloat(document.getElementById("txAmount").value),
      date: txDateInput.value,
      note: document.getElementById("txNote").value.trim()
    };
  
    state.transactions.push(newTx);
    document.getElementById("txAmount").value = "";
    document.getElementById("txNote").value = "";
    saveState();
    render();
  });
  
  function deleteTransaction(id) {
    state.transactions = state.transactions.filter((t) => t.id !== id);
    saveState();
    render();
  }
  
  monthFilter.addEventListener("change", render);
  filterAccountSelect.addEventListener("change", render);
  
  // Render the entire UI
  function render() {
    const selectedMonth = monthFilter.value; // Format: "YYYY-MM"
    const selectedFilterAcc = filterAccountSelect.value;
  
    // Filter transactions for the chosen month
    const monthlyTx = state.transactions.filter((t) =>
      t.date.startsWith(selectedMonth)
    );
  
    // 1. Overall Monthly Totals
    let overallIncome = 0;
    let overallExpense = 0;
  
    monthlyTx.forEach((t) => {
      if (t.type === "income") overallIncome += t.amount;
      else overallExpense += t.amount;
    });
  
    document.getElementById("totalIncome").textContent = formatMoney(overallIncome);
    document.getElementById("totalExpense").textContent = formatMoney(overallExpense);
    document.getElementById("netBalance").textContent = formatMoney(
      overallIncome - overallExpense
    );
  
    // 2. Populate Account Dropdowns
    const prevTxAcc = txAccountSelect.value;
    txAccountSelect.innerHTML = state.accounts
      .map((a) => `<option value="${a.id}">${a.name}</option>`)
      .join("");
    if (state.accounts.some((a) => a.id === prevTxAcc)) {
      txAccountSelect.value = prevTxAcc;
    }
  
    filterAccountSelect.innerHTML =
      `<option value="all">All Accounts</option>` +
      state.accounts
        .map((a) => `<option value="${a.id}">${a.name}</option>`)
        .join("");
    filterAccountSelect.value = selectedFilterAcc;
  
    // 3. Render Per-Account Monthly Breakdown
    accountsList.innerHTML = state.accounts
      .map((acc) => {
        const accTx = monthlyTx.filter((t) => t.accountId === acc.id);
        const inc = accTx
          .filter((t) => t.type === "income")
          .reduce((sum, t) => sum + t.amount, 0);
        const exp = accTx
          .filter((t) => t.type === "expense")
          .reduce((sum, t) => sum + t.amount, 0);
  
        return `
          <div class="account-box">
            <div class="account-box-header">
              <strong>${acc.name}</strong>
              <button class="delete-btn" onclick="deleteAccount('${acc.id}')" title="Delete">✕</button>
            </div>
            <div class="account-metrics">
              <div style="color: var(--green)">In: ${formatMoney(inc)}</div>
              <div style="color: var(--red)">Out: ${formatMoney(exp)}</div>
              <div><strong>Net: ${formatMoney(inc - exp)}</strong></div>
            </div>
          </div>
        `;
      })
      .join("");
  
    // 4. Render Transaction History
    const visibleTx = monthlyTx
      .filter((t) => selectedFilterAcc === "all" || t.accountId === selectedFilterAcc)
      .sort((a, b) => b.date.localeCompare(a.date));
  
    if (visibleTx.length === 0) {
      txList.innerHTML = `<li class="tx-meta">No transactions recorded for this month.</li>`;
      return;
    }
  
    txList.innerHTML = visibleTx
      .map((t) => {
        const acc = state.accounts.find((a) => a.id === t.accountId);
        const accName = acc ? acc.name : "Unknown";
        const isIncome = t.type === "income";
        const title = t.category ? t.category : t.note;
        const subtitle = t.category && t.note ? `${t.note} • ${accName} • ${t.date}` : `${accName} • ${t.date}`;
  
        return `
          <li class="tx-item">
            <div>
              <div><strong>${title}</strong></div>
              <div class="tx-meta">${subtitle}</div>
            </div>
            <div style="display:flex; align-items:center; gap:0.5rem;">
              <span class="${isIncome ? "amount-pos" : "amount-neg"}">
                ${isIncome ? "+" : "-"}${formatMoney(t.amount)}
              </span>
              <button class="delete-btn" onclick="deleteTransaction('${t.id}')">✕</button>
            </div>
          </li>
        `;
      })
      .join("");
  }
  
  // Register Service Worker for PWA offline capability
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("sw.js");
  }
  
  updateCategoryDropdown();
  render();