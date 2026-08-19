let selectedExpenseId = null;
let allExpenses = [];

// Indian Currency Formatter
function formatIndianCurrency(amount) {
    return new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: 'INR',
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    }).format(amount);
}

// Alternative manual formatting for better control
function formatIndianCurrencyManual(amount) {
    const num = Number(amount);
    if (isNaN(num)) return '₹0.00';
    
    // Convert to string with 2 decimal places
    let parts = num.toFixed(2).split('.');
    let integerPart = parts[0];
    const decimalPart = parts[1];
    
    // Format integer part with Indian comma system
    const lastThree = integerPart.slice(-3);
    const otherNumbers = integerPart.slice(0, -3);
    if (otherNumbers !== '') {
        integerPart = otherNumbers.replace(/\B(?=(\d{2})+(?!\d))/g, ',') + ',' + lastThree;
    } else {
        integerPart = lastThree;
    }
    
    return `₹${integerPart}.${decimalPart}`;
}

function getAccessToken() {
    return localStorage.getItem("access_token");
}

function getRefreshToken() {
    return localStorage.getItem("refresh_token");
}

async function refreshAccessToken() {
    const response = await fetch("/api/token/refresh/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refresh: getRefreshToken() })
    });

    if (response.ok) {
        const data = await response.json();
        localStorage.setItem("access_token", data.access);
        return data.access;
    } else {
        localStorage.clear();
        window.location.href = "/login-page/";
    }
}

async function fetchWithAuth(url, options = {}) {
    options.headers = options.headers || {};
    options.headers["Authorization"] = `Bearer ${getAccessToken()}`;

    let response = await fetch(url, options);

    if (response.status === 401) {
        const newToken = await refreshAccessToken();
        options.headers["Authorization"] = `Bearer ${newToken}`;
        response = await fetch(url, options);
    }

    return response;
}

const expenseTableBody = document.getElementById("expense-table-body");
const expenseForm = document.getElementById("expense-form");
const submitButton = document.getElementById("submitButton");
const emptyState = document.getElementById("emptyState");

function updateStats(expenses) {
    allExpenses = expenses;
    const total = expenses.reduce((sum, e) => sum + parseFloat(e.amount), 0);
    const count = expenses.length;
    const avg = count > 0 ? total / count : 0;

    document.getElementById("totalAmount").textContent = formatIndianCurrency(total);
    document.getElementById("transactionCount").textContent = count;
    document.getElementById("averageAmount").textContent = formatIndianCurrency(avg);
    document.getElementById("rowCount").textContent = `${count} entries`;
}

function fetchExpenses() {
    fetchWithAuth("/api/expenses/")
        .then(res => res.json())
        .then(data => {
            expenseTableBody.innerHTML = "";
            updateStats(data);

            if (data.length === 0) {
                emptyState.style.display = "block";
                return;
            }
            emptyState.style.display = "none";

            data.forEach(expense => {
                const row = document.createElement('tr');
                row.id = `expense-row-${expense.id}`;
                row.innerHTML = `
                    <td><strong>${expense.title}</strong></td>
                    <td class="amount">${formatIndianCurrency(expense.amount)}</td>
                    <td><span class="category-badge">${expense.category}</span></td>
                    <td>${expense.date}</td>
                    <td>${expense.notes || "—"}</td>
                    <td style="text-align: center;">
                        <button onclick="editExpense(${expense.id}, '${expense.title.replace(/'/g, "\\'")}', ${expense.amount}, '${expense.category}', '${expense.notes ? expense.notes.replace(/'/g, "\\'") : ""}')" class="btn-action edit">✏️</button>
                        <button onclick="deleteExpense(${expense.id})" class="btn-action delete">🗑️</button>
                    </td>
                `;
                expenseTableBody.appendChild(row);
            });
        });
}

function editExpense(id, title, amount, category, notes) {
    document.getElementById("title").value = title;
    document.getElementById("amount").value = amount;
    document.getElementById("category").value = category;
    document.getElementById("notes").value = notes;
    selectedExpenseId = id;
    submitButton.innerHTML = '<span>✏️</span> Update';
}

function createOptimisticRow(id, data, method) {
    const dateString = new Date().toISOString().split('T')[0];
    const rowHTML = `
        <td><strong>${data.title}</strong></td>
        <td class="amount">${formatIndianCurrency(data.amount)}</td>
        <td><span class="category-badge">${data.category}</span></td>
        <td>${dateString}</td>
        <td>${data.notes || "—"}</td>
        <td style="text-align: center;">
            <span style="color: #aaa; font-size: 0.8rem;">saving...</span>
        </td>
    `;

    let rowElement;
    if (method === 'POST') {
        rowElement = document.createElement('tr');
        rowElement.id = `temp-expense-row-${Date.now()}`;
        rowElement.classList.add('optimistic');
        rowElement.innerHTML = rowHTML;
        expenseTableBody.prepend(rowElement);
        emptyState.style.display = "none";
    } else if (method === 'PUT') {
        rowElement = document.getElementById(`expense-row-${id}`);
        if (rowElement) {
            rowElement.dataset.originalHtml = rowElement.innerHTML;
            rowElement.innerHTML = rowHTML;
            rowElement.classList.add('optimistic');
        }
    }
    return rowElement;
}

expenseForm.addEventListener("submit", function (e) {
    e.preventDefault();

    submitButton.disabled = true;
    const method = selectedExpenseId ? "PUT" : "POST";
    submitButton.innerHTML = '<span class="spinner-border spinner-border-sm" role="status"></span>';

    const data = {
        title: document.getElementById("title").value,
        amount: document.getElementById("amount").value,
        category: document.getElementById("category").value,
        notes: document.getElementById("notes").value
    };
    
    let url = "/api/expenses/";
    let id = selectedExpenseId;

    if (id) {
        url += `${id}/`;
    }
    
    const optimisticRow = createOptimisticRow(id, data, method);

    fetchWithAuth(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data)
    })
    .then(res => {
        if (res.ok) {
            expenseForm.reset();
            selectedExpenseId = null;
            submitButton.innerHTML = '<span>+</span> Add';
            fetchExpenses();
        } else {
            alert("Failed to save expense.");
            if (method === 'POST' && optimisticRow) {
                optimisticRow.remove();
            } else if (method === 'PUT' && optimisticRow && optimisticRow.dataset.originalHtml) {
                optimisticRow.innerHTML = optimisticRow.dataset.originalHtml;
                optimisticRow.classList.remove('optimistic');
            }
        }
    })
    .catch(error => {
        alert("A network error occurred. Failed to save expense.");
        if (method === 'POST' && optimisticRow) {
            optimisticRow.remove();
        } else if (method === 'PUT' && optimisticRow && optimisticRow.dataset.originalHtml) {
            optimisticRow.innerHTML = optimisticRow.dataset.originalHtml;
            optimisticRow.classList.remove('optimistic');
        }
    })
    .finally(() => {
        submitButton.disabled = false;
        if (!selectedExpenseId) submitButton.innerHTML = '<span>+</span> Add';
    });
});

function deleteExpense(id) {
    if (!confirm("Are you sure you want to delete this expense?")) return;
    
    const rowToDelete = document.getElementById(`expense-row-${id}`);
    let originalDisplay = '';
    if (rowToDelete) {
        originalDisplay = rowToDelete.style.display;
        rowToDelete.style.display = 'none';
    }

    fetchWithAuth(`/api/expenses/${id}/`, { method: "DELETE" })
        .then(res => {
            if (res.ok) {
                if (rowToDelete) rowToDelete.remove();
                fetchExpenses();
            } else {
                alert("Failed to delete.");
                if (rowToDelete) rowToDelete.style.display = originalDisplay;
            }
        })
        .catch(() => {
            alert("A network error occurred. Failed to delete.");
            if (rowToDelete) rowToDelete.style.display = originalDisplay;
        });
}

function goBack() {
    window.location.href = "/dashboard-page/";
}

if (!getAccessToken() || !getRefreshToken()) {
    alert("You must be logged in.");
    window.location.href = "/login-page/";
} else {
    fetchExpenses();
}