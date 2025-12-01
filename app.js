// ============================
// State
// ============================
let employees = [];
let filteredEmployees = [];
let currentSort = { field: null, ascending: true };
let activeTab = 'master';

// ============================
// Data loaders (Sheets Web Apps)
// ============================

// Employee Master
function loadEmployeeMasterFromSheet() {
  fetch("https://script.google.com/macros/s/AKfycbwSbvwzeYe0FcY08ANozyDEsHbPd3GmxgE1oMrVRyoOjwY7nAeSR3cY62QmDB1MSRsN/exec")
    .then(res => res.json())
    .then(data => {
      employees = data;
      filteredEmployees = [...employees];
      populateFilters();
      renderMasterTable();
      
    })
    .catch(err => console.error("Error fetching employee data:", err));
}

// Salary & Deductions
function loadSalaryDataFromSheet() {
  fetch("https://script.google.com/macros/s/AKfycbw_YaTxXmTb6vM938qGMlHdMW2xF_BbUTilSkrN_few5ymQ0kzerFKxc2zn-G6gOJgg/exec")
    .then(res => res.json())
    .then(data => {
      employees = data;
      filteredEmployees = [...employees];
      populateFilters();
      setTimeout(() => {
  renderSalaryTableFromSheet(filteredEmployees);
}, 0);

    })
    .catch(err => console.error("Error fetching salary data:", err));
}

// Department Analysis
function loadDepartmentAnalysisFromSheet() {
  fetch("https://script.google.com/macros/s/AKfycbzZEzLNBvQrfisDlUCVT0tRUG8oCRw3lR5UWIqsiG3qGZ5aOx3uUxygRPTG0YFP4Q7J/exec")
    .then(res => res.json())
    .then(data => {
      renderDepartmentAnalysisTable(data);
      renderDeptCostCharts(data);
    })
    .catch(err => console.error("Error fetching department analysis data:", err));
}

// ============================
// Filters
// ============================
function populateFilters() {
  const depts = [...new Set(employees.map(e => e.department).filter(Boolean))].sort();
  const desigs = [...new Set(employees.map(e => e.designation).filter(Boolean))].sort();

  const deptSelect = document.getElementById('filterDept');
  const desigSelect = document.getElementById('filterDesig');

  if (deptSelect) {
    deptSelect.innerHTML = '<option value="">All Departments</option>';
    depts.forEach(d => deptSelect.innerHTML += `<option value="${d}">${d}</option>`);
  }

  if (desigSelect) {
    desigSelect.innerHTML = '<option value="">All Designations</option>';
    desigs.forEach(d => desigSelect.innerHTML += `<option value="${d}">${d}</option>`);
  }
}

function applyFilters() {
  const search = (document.getElementById('searchInput')?.value || '').toLowerCase();
  const dept = document.getElementById('filterDept')?.value || '';
  const desig = document.getElementById('filterDesig')?.value || '';
  const gender = document.getElementById('filterGender')?.value || '';
  const empType = document.getElementById('filterEmpType')?.value || '';

  filteredEmployees = employees.filter(emp => {
    const n = (emp.name || '').toLowerCase();
    const c = (emp.empCode || '').toLowerCase();
    const d = (emp.department || '').toLowerCase();
    const g = (emp.designation || '').toLowerCase();

    const matchSearch = !search || n.includes(search) || c.includes(search) || d.includes(search) || g.includes(search);
    const matchDept = !dept || emp.department === dept;
    const matchDesig = !desig || emp.designation === desig;
    const matchGender = !gender || emp.gender === gender;
    const matchEmpType = !empType || emp.type === empType;

    return matchSearch && matchDept && matchDesig && matchGender && matchEmpType;
  });

  if (activeTab === 'master') {
    renderMasterTable();
  } else if (activeTab === 'salary') {
    renderSalaryTableFromSheet(filteredEmployees);
  }
  else if (activeTab === 'dashboard') {
  const table = window.dashboardTable || [];
  const dept = document.getElementById('filterDept')?.value || '';
  const gender = document.getElementById('filterGender')?.value || '';
  const empType = document.getElementById('filterEmpType')?.value || '';

  const filteredTable = table.filter(row => {
    const matchDept = !dept || (row.department || '').toLowerCase() === dept.toLowerCase();
    const matchGender = !gender || (gender === 'Male' ? row.male > 0 : row.female > 0);
    const matchEmpType = !empType || row[empType.toLowerCase()] > 0;
    return matchDept && matchGender && matchEmpType;
  });

  const filteredSummary = {
    male: filteredTable.reduce((sum, r) => sum + (r.male || 0), 0),
    female: filteredTable.reduce((sum, r) => sum + (r.female || 0), 0),
    staff: filteredTable.reduce((sum, r) => sum + (r.staff || 0), 0),
    worker: filteredTable.reduce((sum, r) => sum + (r.worker || 0), 0),
    contract: filteredTable.reduce((sum, r) => sum + (r.contract || 0), 0)
  };

  renderDashboardTable(filteredTable);
  renderDashboardCharts(filteredSummary, filteredTable);
}

}

function clearFilters() {
  const ids = ['searchInput', 'filterDept', 'filterDesig', 'filterGender', 'filterEmpType'];
  ids.forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = '';
  });
  applyFilters();
}

// ============================
// Tabs
// ============================
function switchTab(tab) {
  if (activeTab === 'dashboard') {
    if (window.genderChart) window.genderChart.destroy();
    if (window.empTypeChart) window.empTypeChart.destroy();
    if (window.deptHeadcountChart) window.deptHeadcountChart.destroy();
    if (window.avgSalaryChart) window.avgSalaryChart.destroy();
  } 
  activeTab = tab;

  const tabs = document.querySelectorAll('.tab');
  const views = document.querySelectorAll('.view');

  tabs.forEach(t => t.classList.remove('active'));
  views.forEach(v => v.classList.remove('active'));

  
  const tabMap = { dashboard: 0, master: 1, salary: 2, department: 3, reports: 4 };
  tabs[tabMap[tab]].classList.add('active');
  document.getElementById(`${tab}View`).classList.add('active');

  if (tab === 'master') {
    loadEmployeeMasterFromSheet();
  } else if (tab === 'salary') {
    loadSalaryDataFromSheet();
  } else if (tab === 'department') {
    loadDepartmentAnalysisFromSheet();
  } else if (tab === 'dashboard') {
  loadDashboardFromSheet();
}

  else if (tab === 'reports') {
  loadHRReportsFromSheet();
}

}

// ============================
// Sorting
// ============================
function sortTable(field) {
  if (currentSort.field === field) {
    currentSort.ascending = !currentSort.ascending;
  } else {
    currentSort.field = field;
    currentSort.ascending = true;
  }

  const dir = currentSort.ascending ? 1 : -1;

  filteredEmployees.sort((a, b) => {
    const av = a[field] ?? '';
    const bv = b[field] ?? '';
    if (!isNaN(parseFloat(av)) && !isNaN(parseFloat(bv))) {
      return (parseFloat(av) - parseFloat(bv)) * dir;
    }
    return av.toString().localeCompare(bv.toString()) * dir;
  });

  if (activeTab === 'master') {
    renderMasterTable();
  } else if (activeTab === 'salary') {
    renderSalaryTableFromSheet(filteredEmployees);
  }
}

// ============================
// Render: Employee Master
// ============================
// ============================
// Render: Employee Master
// ============================
function renderMasterTable() {
  const tbody = document.getElementById('masterTableBody');
  if (!tbody) return;

  let html = '';
  filteredEmployees.forEach(emp => {
    const missingDocs = [];
    if (!emp.pan) missingDocs.push('PAN');
    if (!emp.aadhar) missingDocs.push('Aadhar');
    if (!emp.uan) missingDocs.push('UAN');
    if (!emp.esic) missingDocs.push('ESIC');
    if (!emp.bank) missingDocs.push('Bank');

    let highlightClass = '';
    if (!emp.pan || !emp.aadhar) highlightClass = 'highlight-red';
    else if (!emp.esic) highlightClass = 'highlight-orange';
    else if (!emp.uan) highlightClass = 'highlight-yellow';
    else if (!emp.bank) highlightClass = 'highlight-pink';

    html += `
      <tr class="${highlightClass}">
        <td>${emp.empCode || '-'}</td>
        <td>${emp.name || '-'}</td>
        <td>${emp.gender || '-'}</td>
        <td>${emp.department || '-'}</td>
        <td>${emp.designation || '-'}</td>
        <td><span class="badge badge-${emp.type === 'Staff' ? 'success' : emp.type === 'Worker' ? 'warning' : 'error'}">${emp.type || '-'}</span></td>
        <td>₹${safeMoney(emp.gross)}</td>
        <td>${emp.joiningDate || '-'}</td>
        <td>${emp.pan || '-'}</td>
        <td>${emp.aadhar || '-'}</td>
        <td>${emp.uan || '-'}</td>
        <td>${emp.esic || '-'}</td>
        <td>${emp.bank || '-'}</td>
      </tr>
    `;
  });

  tbody.innerHTML = html; // ✅ ek hi DOM update
}

// ============================
// Render: Salary & Deductions
// ============================
function renderSalaryTableFromSheet(data) {
  const tbody = document.getElementById('salaryTableBody');
  if (!tbody) return;

  let html = '';
  data.forEach(emp => {
    html += `
      <tr>
        <td>${emp.empCode || '-'}</td>
        <td>${emp.name || '-'}</td>
        <td>${emp.department || '-'}</td>
        <td>₹${safeMoney(emp.basic)}</td>
        <td>₹${safeMoney(emp.hra)}</td>
        <td>₹${safeMoney(emp.gross)}</td>
        <td>₹${safeMoney(emp.bonus)}</td>
        <td>₹${safeMoney(emp.pfEmp)}</td>
        <td>₹${safeMoney(emp.pfEmplr)}</td>
        <td>₹${safeMoney(emp.esiEmp)}</td>
        <td>₹${safeMoney(emp.esiEmplr)}</td>
        <td><strong>₹${safeMoney(emp.netSalary)}</strong></td>
        <td><strong>₹${safeMoney(emp.ctc)}</strong></td>
      </tr>
    `;
  });

  tbody.innerHTML = html; // ✅ ek hi DOM update
}


// ============================
// Render: Department Analysis
// ============================
function renderDepartmentAnalysisTable(data) {
  const tbody = document.getElementById('deptAnalysisTable');
  if (!tbody) return;
  tbody.innerHTML = '';

  data.forEach(row => {
    tbody.innerHTML += `
      <tr>
        <td>${row.department || '-'}</td>
        <td>${row.subDepartment || '-'}</td>
        <td>${row.headcount || 0}</td>
        <td>${row.male || 0}</td>
        <td>${row.female || 0}</td>
        <td>${row.staff || 0}</td>
        <td>${row.worker || 0}</td>
        <td>${row.contract || 0}</td>
        <td>₹${safeMoney(row.avgSalary)}</td>
        <td>₹${safeMoney(row.totalCost)}</td>
      </tr>
    `;
  });
}

// Optional simple chart placeholders (you can replace with real charts later)
function renderDeptCostCharts(data) {
  const headcountCanvas = document.getElementById('deptHeadcountChart2');
  const costCanvas = document.getElementById('deptCostChart');

  if (!headcountCanvas || !costCanvas) return;

  const deptMap = {};

  data.forEach(row => {
    const dept = row.department || 'Unknown';
    if (!deptMap[dept]) {
      deptMap[dept] = { headcount: 0, cost: 0 };
    }
    deptMap[dept].headcount += parseInt(row.headcount) || 0;
    deptMap[dept].cost += parseInt(row.totalCost) || 0;
  });

  const labels = Object.keys(deptMap);
  const headcounts = labels.map(d => deptMap[d].headcount);
  const costs = labels.map(d => deptMap[d].cost);

  // Destroy previous charts if they exist
  if (window.headcountChart) window.headcountChart.destroy();
  if (window.costChart) window.costChart.destroy();

  // Headcount Chart
  window.headcountChart = new Chart(headcountCanvas.getContext('2d'), {
    type: 'bar',
    data: {
      labels,
      datasets: [{
        label: 'Headcount',
        data: headcounts,
        backgroundColor: '#007bff'
      }]
    },
    options: {
      indexAxis: 'y',
      responsive: true,
      plugins: {
        legend: { display: false },
        title: { display: false }
      },
      scales: {
  x: { beginAtZero: true },
  y: {
    ticks: {
      autoSkip: true,
      maxTicksLimit: 12,
      font: { size: 12 }
    }
  }
}

    }
  });

  // Cost Chart
  window.costChart = new Chart(costCanvas.getContext('2d'), {
    type: 'bar',
    data: {
      labels,
      datasets: [{
        label: 'Total Cost',
        data: costs,
        backgroundColor: '#dc3545'
      }]
    },
    options: {
      indexAxis: 'y',
      responsive: true,
      plugins: {
        legend: { display: false },
        title: { display: false }
      },
      scales: {
  x: { beginAtZero: true },
  y: {
    ticks: {
      autoSkip: true,
      maxTicksLimit: 12,
      font: { size: 12 }
    }
  }
}

    }
  });
}


// ============================
// Dashboard metrics + Dept summary
// ============================


// ============================
// Export to CSV (uses current filteredEmployees for active tab)
// ============================
function exportToCSV() {
  let rows = [];
  if (activeTab === 'master') {
    rows = filteredEmployees.map(e => ({
      'Emp Code': e.empCode, 'Name': e.name, 'Gender': e.gender, 'Department': e.department,
      'Designation': e.designation, 'Type': e.type, 'Gross': e.gross, 'Joining Date': e.joiningDate,
      'PAN': e.pan, 'Aadhar': e.aadhar, 'UAN': e.uan, 'ESIC': e.esic, 'Bank': e.bank
    }));
  } else if (activeTab === 'salary') {
    rows = filteredEmployees.map(e => ({
      'Emp Code': e.empCode, 'Name': e.name, 'Department': e.department,
      'Basic': e.basic, 'HRA': e.hra, 'Gross': e.gross, 'Bonus': e.bonus,
      'PF (Emp)': e.pfEmp, 'PF (Emplr)': e.pfEmplr, 'ESI (Emp)': e.esiEmp, 'ESI (Emplr)': e.esiEmplr,
      'Net Salary': e.netSalary, 'CTC': e.ctc
    }));
  } else {
    alert('CSV export is available for Employee Master and Salary tabs.');
    return;
  }

  if (!rows.length) {
    alert('No data to export.');
    return;
  }

  const headers = Object.keys(rows[0]);
  const csv = [
    headers.join(','),
    ...rows.map(r => headers.map(h => `"${(r[h] ?? '').toString().replace(/"/g, '""')}"`).join(','))
  ].join('\n');

  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const fileName =
    activeTab === 'master' ? 'employee_master.csv' :
    activeTab === 'salary' ? 'salary_deductions.csv' : 'export.csv';
  link.setAttribute('href', url);
  link.setAttribute('download', fileName);
  link.click();
  URL.revokeObjectURL(url);
}

// ============================
// Utilities
// ============================
function toNumber(val) {
  const n = parseFloat(val);
  return isNaN(n) ? 0 : n;
}
function formatMoney(n) {
  return Math.round(n).toLocaleString();
}
function safeMoney(val) {
  const n = toNumber(val);
  return isNaN(n) ? '0' : formatMoney(n);
}

// ============================
// Init
// ============================
document.addEventListener('DOMContentLoaded', () => {
  switchTab('dashboard'); // ✅ only one call
});


// ============================
// HR Reports: Load from Sheet
// ============================
function loadHRReportsFromSheet() {
  fetch("https://script.google.com/macros/s/AKfycbznmvRK3a5C4jh2iZblMMXgvRXNtIxf5l-8KhH2loeQbaMcRlKF85KD-zapxXiypZh6/exec")
    .then(res => res.json())
    .then(data => {
      renderJoinersTable(data.joiners);
      renderResignedTable(data.resigned);
      renderMissingDocsTable(data.missing);
    })
    .catch(err => console.error("Error loading HR reports:", err));
}

// ✅ New Joiners Table
function renderJoinersTable(data) {
  const tbody = document.getElementById('joinersTable');
  if (!tbody) return;
  tbody.innerHTML = '';
  data.forEach(row => {
    tbody.innerHTML += `
      <tr>
        <td>${row["Emp Code"] || '-'}</td>
        <td>${row["Name"] || '-'}</td>
        <td>${row["Department"] || '-'}</td>
        <td>${row["Designation"] || '-'}</td>
        <td>${row["Joining Date"] || '-'}</td>
        <td>₹${safeMoney(row["Gross Salary"])}</td>
      </tr>
    `;
  });
}

// ✅ Resigned Employees Table
function renderResignedTable(data) {
  const tbody = document.getElementById('resignedTable');
  if (!tbody) return;
  tbody.innerHTML = '';
  data.forEach(row => {
    tbody.innerHTML += `
      <tr>
        <td>${row["Emp Code"] || '-'}</td>
        <td>${row["Name"] || '-'}</td>
        <td>${row["Department"] || '-'}</td>
        <td>${row["Designation"] || '-'}</td>
        <td>${row["Joining Date"] || '-'}</td>
        <td>${row["Resign Date"] || '-'}</td>
        <td>${row["Tenure(Months)"] || '-'}</td>
      </tr>
    `;
  });
}

// ✅ Missing Documents Table
function renderMissingDocsTable(data) {
  const tbody = document.getElementById('missingDocsTable');
  if (!tbody) return;
  tbody.innerHTML = '';
  data.forEach(row => {
    tbody.innerHTML += `
      <tr>
        <td>${row["Emp Code"] || '-'}</td>
        <td>${row["Name"] || '-'}</td>
        <td>${row["Department"] || '-'}</td>
        <td>${row["Missing Documents"] || '-'}</td>
      </tr>
    `;
  });
}
// ============================
// Dashboard: Load from Sheet
// ============================
function loadDashboardFromSheet() {
  document.getElementById('dashboardView').classList.add('loading');

  fetch("https://script.google.com/macros/s/AKfycbxCAorT0HIvAVvSSGk8zpW4T-abFZrwIeu4cDyFdHj4f_dgLs-sQcbXw8D0PJWb9QJb/exec")
    .then(res => res.json())
    .then(data => {
      window.dashboardTable = data.table;
      window.dashboardSummary = data.summary;

      renderDashboardCards(data.summary);

      setTimeout(() => {
        renderDashboardTable(data.table);
      }, 50);

      setTimeout(() => {
        renderDashboardCharts(data.summary, data.table);
        document.getElementById('dashboardView').classList.remove('loading');
      }, 100);
    })
    .catch(err => {
      console.error("Error loading dashboard data:", err);
      document.getElementById('dashboardView').classList.remove('loading');
    });
}

// ✅ Render Dashboard Cards
function renderDashboardCards(summary) {
  document.getElementById('totalEmp').textContent = summary.totalEmployees || 0;
  document.getElementById('activeEmp').textContent = summary.activeEmployees || 0;
  document.getElementById('maleCount').textContent = summary.male || 0;
  document.getElementById('femaleCount').textContent = summary.female || 0;
  document.getElementById('totalCost').textContent = `₹${formatMoney(summary.monthlyCost)}`;
  document.getElementById('missingDocs').textContent = summary.missingDocs || 0;
}

function renderDashboardCharts(summary, table) {
  console.log("Chart summary:", summary);
console.log("Chart table:", table);



console.log("Staff:", summary.staff);
console.log("Worker:", summary.worker);
console.log("Contract:", summary.contract);
console.log("Table:", table);

  // ✅ Gender Distribution
  if (window.genderChart && typeof window.genderChart.destroy === 'function') {
  window.genderChart.destroy();
}

  window.genderChart = new Chart(document.getElementById('genderChart'), {
    type: 'pie',
    data: {
      labels: ['Male', 'Female'],
      datasets: [{
        data: [summary.male, summary.female],
        backgroundColor: ['#007bff', '#ff69b4']
      }]
    },
    options: {
      responsive: true,
      plugins: {
        legend: { position: 'bottom' },
        title: { display: false }
      }
    }
  });

  // ✅ Employee Type Breakdown
  if (window.empTypeChart && typeof window.empTypeChart.destroy === 'function') {
  window.empTypeChart.destroy();
}

  window.empTypeChart = new Chart(document.getElementById('empTypeChart'), {
    type: 'pie',
    data: {
      labels: ['Staff', 'Worker', 'Contract'],
      datasets: [{
        data: [summary.staff, summary.worker, summary.contract],
        backgroundColor: ['#28a745', '#fd7e14', '#6f42c1']
      }]
    },
    options: {
      responsive: true,
      plugins: {
        legend: { position: 'bottom' },
        title: { display: false }
      }
    }
  });

  // ✅ Department Headcount
  const deptLabels = table.map(row => row.department);
  const deptCounts = table.map(row => row.headcount);
  if (window.deptHeadcountChart && typeof window.deptHeadcountChart.destroy === 'function') {
  window.deptHeadcountChart.destroy();
}

  window.deptHeadcountChart = new Chart(document.getElementById('deptHeadcountChart'), {
    type: 'bar',
    data: {
      labels: deptLabels,
      datasets: [{
        label: 'Headcount',
        data: deptCounts,
        backgroundColor: '#17a2b8'
      }]
    },
    options: {
      indexAxis: 'y',
      responsive: true,
      plugins: {
        legend: { display: false },
        title: { display: false }
      },
      scales: {
        x: { beginAtZero: true },
        y: { ticks: { autoSkip: false } }
      }
    }
  });

  // ✅ Average Salary by Department
  const avgSalaryLabels = table.map(row => row.department);
  const avgSalaries = table.map(row => toNumber(row.avgSalary));
if (window.avgSalaryChart && typeof window.avgSalaryChart.destroy === 'function') {
  window.avgSalaryChart.destroy();
}

  window.avgSalaryChart = new Chart(document.getElementById('avgSalaryChart'), {
    type: 'bar',
    data: {
      labels: avgSalaryLabels,
      datasets: [{
        label: 'Avg Salary',
        data: avgSalaries,
        backgroundColor: '#ffc107'
      }]
    },
    options: {
      indexAxis: 'y',
      responsive: true,
      plugins: {
        legend: { display: false },
        title: { display: false }
      },
      scales: {
        x: { beginAtZero: true },
        y: { ticks: { autoSkip: false } }
      }
    }
  });
}

// ✅ Render Department Summary Table
function renderDashboardTable(table) {
  const tbody = document.getElementById('deptSummaryTable');
  if (!tbody) return;
  tbody.innerHTML = '';

  table.forEach(row => {
    tbody.innerHTML += `
      <tr>
        <td>${row.department || '-'}</td>
        <td>${row.headcount || 0}</td>
        <td>${row.male || 0}</td>
        <td>${row.female || 0}</td>
        <td>₹${safeMoney(row.avgSalary)}</td>
        <td>₹${safeMoney(row.totalCost)}</td>
      </tr>
    `;
  });
}

