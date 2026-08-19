let selectedIncomeId = null;
let allIncomes = [];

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

const incomeTableBody = document.getElementById("income-table-body");
const incomeForm = document.getElementById("income-form");
const submitButton = document.getElementById("submitButton");
const emptyState = document.getElementById("emptyState");

function updateStats(incomes) {
    allIncomes = incomes;
    const total = incomes.reduce((sum, i) => sum + parseFloat(i.amount), 0);
    const count = incomes.length;
    const avg = count > 0 ? total / count : 0;

    document.getElementById("totalAmount").textContent = formatIndianCurrency(total);
    document.getElementById("transactionCount").textContent = count;
    document.getElementById("averageAmount").textContent = formatIndianCurrency(avg);
    document.getElementById("rowCount").textContent = `${count} entries`;
}

function fetchIncomes() {
    fetchWithAuth("/api/income/")
        .then(res => res.json())
        .then(data => {
            incomeTableBody.innerHTML = "";
            updateStats(data);

            if (data.length === 0) {
                emptyState.style.display = "block";
                return;
            }
            emptyState.style.display = "none";

            data.forEach(income => {
                const row = document.createElement('tr');
                row.id = `income-row-${income.id}`;
                row.innerHTML = `
                    <td><span class="source-badge">${income.source}</span></td>
                    <td class="amount">${formatIndianCurrency(income.amount)}</td>
                    <td>${income.date}</td>
                    <td>${income.notes || "—"}</td>
                    <td style="text-align: center;">
                        <button onclick="editIncome(${income.id}, '${income.source.replace(/'/g, "\\'")}', ${income.amount}, '${income.notes ? income.notes.replace(/'/g, "\\'") : ""}')" class="btn-action edit">✏️</button>
                        <button onclick="deleteIncome(${income.id})" class="btn-action delete">🗑️</button>
                    </td>
                `;
                incomeTableBody.appendChild(row);
            });
        });
}

function editIncome(id, source, amount, notes) {
    document.getElementById("source").value = source;
    document.getElementById("amount").value = amount;
    document.getElementById("notes").value = notes;
    selectedIncomeId = id;
    submitButton.innerHTML = '<span>✏️</span> Update';
}

function createOptimisticRow(id, data, method) {
    const dateString = new Date().toISOString().split('T')[0];
    const rowHTML = `
        <td><span class="source-badge">${data.source}</span></td>
        <td class="amount">${formatIndianCurrency(data.amount)}</td>
        <td>${dateString}</td>
        <td>${data.notes || "—"}</td>
        <td style="text-align: center;">
            <span style="color: #aaa; font-size: 0.8rem;">saving...</span>
        </td>
    `;

    let rowElement;
    if (method === 'POST') {
        rowElement = document.createElement('tr');
        rowElement.id = `temp-income-row-${Date.now()}`;
        rowElement.classList.add('optimistic');
        rowElement.innerHTML = rowHTML;
        incomeTableBody.prepend(rowElement);
        emptyState.style.display = "none";
    } else if (method === 'PUT') {
        rowElement = document.getElementById(`income-row-${id}`);
        if (rowElement) {
            rowElement.dataset.originalHtml = rowElement.innerHTML;
            rowElement.innerHTML = rowHTML;
            rowElement.classList.add('optimistic');
        }
    }
    return rowElement;
}

incomeForm.addEventListener("submit", function (e) {
    e.preventDefault();

    if (!incomeForm.checkValidity()) {
        incomeForm.reportValidity();
        return; 
    }

    submitButton.disabled = true;
    const method = selectedIncomeId ? "PUT" : "POST";
    submitButton.innerHTML = '<span class="spinner-border spinner-border-sm" role="status"></span>';

    const data = {
        source: document.getElementById("source").value,
        amount: document.getElementById("amount").value,
        notes: document.getElementById("notes").value
    };
    
    let url = "/api/income/";
    let id = selectedIncomeId;

    if (id) {
        url += `${id}/`;
    }
    
    const optimisticRow = createOptimisticRow(id, data, method);
    
    incomeForm.reset();
    selectedIncomeId = null;

    fetchWithAuth(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data)
    })
    .then(res => {
        if (res.ok) {
            fetchIncomes(); 
        } else {
            alert("Failed to save income. Reverting local changes.");
            if (method === 'POST' && optimisticRow) {
                optimisticRow.remove();
            } else if (method === 'PUT' && optimisticRow && optimisticRow.dataset.originalHtml) {
                optimisticRow.innerHTML = optimisticRow.dataset.originalHtml;
                optimisticRow.classList.remove('optimistic');
            }
        }
    })
    .catch(error => {
        alert("A network error occurred. Failed to save income. Reverting local changes.");
        if (method === 'POST' && optimisticRow) {
            optimisticRow.remove();
        } else if (method === 'PUT' && optimisticRow && optimisticRow.dataset.originalHtml) {
            optimisticRow.innerHTML = optimisticRow.dataset.originalHtml;
            optimisticRow.classList.remove('optimistic');
        }
    })
    .finally(() => {
        submitButton.disabled = false;
        submitButton.innerHTML = '<span>+</span> Add';
    });
});

function deleteIncome(id) {
    if (!confirm("Are you sure you want to delete this income?")) return;
    
    const rowToDelete = document.getElementById(`income-row-${id}`);
    let originalDisplay = '';
    if (rowToDelete) {
        originalDisplay = rowToDelete.style.display;
        rowToDelete.style.display = 'none';
    }

    fetchWithAuth(`/api/income/${id}/`, { method: "DELETE" })
        .then(res => {
            if (res.ok) {
                if (rowToDelete) rowToDelete.remove();
                fetchIncomes();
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
    fetchIncomes();
}