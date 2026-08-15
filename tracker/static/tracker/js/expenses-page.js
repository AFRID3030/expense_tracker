let selectedExpenseId = null;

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

function fetchExpenses() {
    fetchWithAuth("/api/expenses/")
        .then(res => res.json())
        .then(data => {
            expenseTableBody.innerHTML = "";
            data.forEach(expense => {
                const row = document.createElement('tr');
                row.id = `expense-row-${expense.id}`;
                row.innerHTML = `
                    <td>${expense.title}</td>
                    <td>${expense.amount}</td>
                    <td>${expense.category}</td>
                    <td>${expense.date}</td>
                    <td>${expense.notes || ""}</td>
                    <td>
                        <button onclick="editExpense(${expense.id}, '${expense.title.replace(/'/g, "\\'")}', ${expense.amount}, '${expense.category}', '${expense.notes ? expense.notes.replace(/'/g, "\\'") : ""}')" class="btn btn-sm btn-warning me-1">Edit</button>
                        <button onclick="deleteExpense(${expense.id})" class="btn btn-sm btn-danger">Delete</button>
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
    submitButton.innerText = "Update";
}

function createOptimisticRow(id, data, method) {
    const dateString = new Date().toISOString().split('T')[0];
    const rowHTML = `
        <td>${data.title}</td>
        <td>${data.amount}</td>
        <td>${data.category}</td>
        <td>${dateString}</td>
        <td>${data.notes || ""}</td>
        <td>
            <button class="btn btn-sm btn-warning me-1" disabled>...</button>
            <button class="btn btn-sm btn-danger" disabled>...</button>
        </td>
    `;

    let rowElement;
    if (method === 'POST') {
        rowElement = document.createElement('tr');
        rowElement.id = `temp-expense-row-${Date.now()}`;
        rowElement.classList.add('optimistic');
        rowElement.innerHTML = rowHTML;
        expenseTableBody.prepend(rowElement);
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
    submitButton.innerHTML = method === "PUT" ? 
        '<span class="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span> Updating...' : 
        '<span class="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span> Adding...';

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
        submitButton.innerHTML = "Add";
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