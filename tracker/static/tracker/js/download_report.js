function getMonthYearQuery() {
    const month = document.getElementById('month').value;
    const year = document.getElementById('year').value;
    let query = '';
    if (month) query += `month=${month}&`;
    if (year) query += `year=${year}&`;
    return query ? `?${query.slice(0, -1)}` : '';
}

function downloadFile(url, filename) {
    const token = localStorage.getItem('access_token');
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
    })
    .catch(error => alert('Error: ' + error.message));
}

function downloadExpense() {
    downloadFile(`/api/download-expenses/${getMonthYearQuery()}`, 'expenses.xlsx');
}

function downloadIncome() {
    downloadFile(`/api/download-income/${getMonthYearQuery()}`, 'income.xlsx');
}

function goBack() {
    window.location.href = '/dashboard-page/';
}