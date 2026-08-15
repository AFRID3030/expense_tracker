let selectedIncomeId = null;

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

function fetchIncomes() {
    fetchWithAuth("/api/income/")
        .then(res => res.json())
        .then(data => {
            incomeTableBody.innerHTML = "";
            data.forEach(income => {
                const row = document.createElement('tr');
                row.id = `income-row-${income.id}`;
                row.innerHTML = `
                    <td>${income.source}</td>
                    <td>${income.amount}</td>
                    <td>${income.date}</td>
                    <td>${income.notes || ""}</td>
                    <td>
                        <button onclick="editIncome(${income.id}, '${income.source.replace(/'/g, "\\'")}', ${income.amount}, '${income.notes ? income.notes.replace(/'/g, "\\'") : ""}')" class="btn btn-sm btn-warning me-1">Edit</button>
                        <button onclick="deleteIncome(${income.id})" class="btn btn-sm btn-danger">Delete</button>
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
    submitButton.innerText = "Update";
}

function createOptimisticRow(id, data, method) {
    const dateString = new Date().toISOString().split('T')[0];
    const rowHTML = `
        <td>${data.source}</td>
        <td>${data.amount}</td>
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
        rowElement.id = `temp-income-row-${Date.now()}`;
        rowElement.classList.add('optimistic');
        rowElement.innerHTML = rowHTML;
        incomeTableBody.prepend(rowElement);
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
    submitButton.innerHTML = method === "PUT" ? 
        '<span class="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span> Updating...' : 
        '<span class="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span> Adding...';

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
        submitButton.innerText = "Add";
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