function getMonthYearQuery() {
    const month = document.getElementById('month').value;
    const year = document.getElementById('year').value;
    let query = '';
    if (month) query += `month=${month}&`;
    if (year) query += `year=${year}&`;
    return query ? `?${query.slice(0, -1)}` : '';
}

function downloadFile(url, filename, button) {
    const token = localStorage.getItem('access_token');
    const originalText = button.innerHTML;
    button.innerHTML = '<span class="spinner-border spinner-border-sm" role="status"></span> Downloading...';
    button.disabled = true;

    fetch(url, {
        method: 'GET',
        headers: { 'Authorization': 'Bearer ' + token }
    })
    .then(response => {
        if (!response.ok) throw new Error('Failed to download file');
        return response.blob();
    })
    .then(blob => {
        const fileUrl = window.URL.createObjectURL(new Blob([blob]));
        const a = document.createElement('a');
        a.href = fileUrl;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        a.remove();
        window.URL.revokeObjectURL(fileUrl);
    })
    .catch(error => {
        alert('Error: ' + error.message);
    })
    .finally(() => {
        button.innerHTML = originalText;
        button.disabled = false;
    });
}

function downloadExpense() {
    const btn = document.querySelector('.btn-expense');
    downloadFile(`/api/download-expenses/${getMonthYearQuery()}`, 'expenses.xlsx', btn);
}

function downloadIncome() {
    const btn = document.querySelector('.btn-income');
    downloadFile(`/api/download-income/${getMonthYearQuery()}`, 'income.xlsx', btn);
}

function goBack() {
    window.location.href = '/dashboard-page/';
}

// Set default year
document.addEventListener('DOMContentLoaded', function() {
    const yearInput = document.getElementById('year');
    if (yearInput && !yearInput.value) {
        yearInput.value = new Date().getFullYear();
    }
});