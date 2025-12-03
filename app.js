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
      console.log("Employee Master data:", data);

      // ✅ Normalize field names for consistent rendering
      employees = data.map(e => ({
        empCode: e["Emp Code"] || e.empCode || '',
        name: e["Name"] || e.name || '',
        gender: e["Gender"] || e.gender || '',
        department: e["Department"] || e.department || '',
        designation: e["Designation"] || e.designation || '',
        type: e["Type"] || e.type || '',
        gross: toNumber(e["Gross"] || e.gross || 0),
        joiningDate: e["Joining Date"] || e.joiningDate || '',
        pan: e["PAN"] || e.pan || '',
        aadhar: e["Aadhar"] || e.aadhar || '',
        uan: e["UAN"] || e.uan || '',
        esic: e["ESIC"] || e.esic || '',
        bank: e["Bank"] || e.bank || ''
      }));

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
      window.departmentTable = data; // ✅ enable filtering
      renderDepartmentAnalysisTable(data);
      renderDeptCostCharts(data);
    })
    .catch(err => console.error("Error fetching department analysis data:", err));
}


// ============================
// Filters
// ============================
function populateFilters() {
  let deptList = [];
  let desigList = [];

  if (activeTab === 'reports') {
    const joiners = window.hrReports?.joiners || [];
    const resigned = window.hrReports?.resigned || [];
    const allRows = [...joiners, ...resigned];

    deptList = [...new Set(allRows.map(r => (r["Department"] || '').trim()).filter(Boolean))].sort();
    desigList = [...new Set(allRows.map(r => (r["Designation"] || '').trim()).filter(Boolean))].sort();
  } else {
    deptList = [...new Set(employees.map(e => (e.department || '').trim()).filter(Boolean))].sort();
    desigList = [...new Set(employees.map(e => (e.designation || '').trim()).filter(Boolean))].sort();
  }

  // ✅ Department dropdowns
  const deptIds = [
    'filterDeptDashboard',
    'filterDeptMaster',
    'filterDeptSalary',
    'filterDeptDepartment',
    'filterDeptReports'
  ];
  deptIds.forEach(id => {
    const el = document.getElementById(id);
    if (el) {
      el.innerHTML = '<option value="">All Departments</option>';
      deptList.forEach(d => el.innerHTML += `<option value="${d.toLowerCase()}">${d}</option>`);
    }
  });

  // ✅ Designation dropdown (shared ID)
  const desigSelect = document.getElementById('filterDesig');
  if (desigSelect) {
    desigSelect.innerHTML = '<option value="">All Designations</option>';
    desigList.forEach(d => desigSelect.innerHTML += `<option value="${d.toLowerCase()}">${d}</option>`);
  }

  console.log("✅ Filters populated:", deptList, desigList);
}



function applyFilters() {
  let search = '';
  if (activeTab === 'dashboard') {
    search = document.getElementById('searchInputDashboard')?.value || '';
  } else if (activeTab === 'master') {
    search = document.getElementById('searchInputMaster')?.value || '';
  } else if (activeTab === 'salary') {
    search = document.getElementById('searchInputSalary')?.value || '';
  } else if (activeTab === 'department') {
    search = document.getElementById('searchInputDepartment')?.value || '';
  } else if (activeTab === 'reports') {
    search = document.getElementById('searchInputReports')?.value || '';
  }
  search = search.toLowerCase();

  let dept = '';
  if (activeTab === 'master') {
    dept = document.getElementById('filterDeptMaster')?.value || '';
  } else if (activeTab === 'dashboard') {
    dept = document.getElementById('filterDeptDashboard')?.value || '';
  } else if (activeTab === 'salary') {
    dept = document.getElementById('filterDeptSalary')?.value || '';
  } else if (activeTab === 'department') {
    dept = document.getElementById('filterDeptDepartment')?.value || '';
  } else if (activeTab === 'reports') {
    dept = document.getElementById('filterDeptReports')?.value || '';
  }
  dept = dept.toLowerCase();

  const desig = document.getElementById('filterDesig')?.value.toLowerCase() || '';
  const gender = document.getElementById('filterGender')?.value.toLowerCase() || '';
  const empType = document.getElementById('filterEmpType')?.value.toLowerCase() || '';

  filteredEmployees = employees.filter(emp => {
    const n = (emp.name || '').toLowerCase();
    const c = (emp.empCode || '').toLowerCase();
    const d = (emp.department || '').toLowerCase();
    const g = (emp.designation || '').toLowerCase();
    const t = (emp.type || '').toLowerCase();
    const gen = (emp.gender || '').toLowerCase();

    const matchSearch = !search || n.includes(search) || c.includes(search) || d.includes(search) || g.includes(search);
    const matchDept = !dept || d === dept;
    const matchDesig = !desig || g === desig;
    const matchGender = !gender || gen === gender;
    const matchEmpType = !empType || t === empType;

    return matchSearch && matchDept && matchDesig && matchGender && matchEmpType;
  });

  if (activeTab === 'master') {
    renderMasterTable();
  } else if (activeTab === 'salary') {
    renderSalaryTableFromSheet(filteredEmployees);
  } else if (activeTab === 'dashboard') {
    const table = window.dashboardTable || [];
    const filteredTable = table.filter(row => {
      const d = (row.department || '').toLowerCase();
      const matchSearch = !search || d.includes(search);
      const matchDept = !dept || d === dept;
      const matchGender = !gender || (gender === 'male' ? row.male > 0 : row.female > 0);
      const matchEmpType = !empType || row[empType] > 0;
      return matchSearch && matchDept && matchGender && matchEmpType;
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
  } else if (activeTab === 'department') {
    const table = window.departmentTable || [];
    const filteredTable = table.filter(row => {
      const d = (row.department || '').toLowerCase();
      const matchSearch = !search || d.includes(search);
      const matchDept = !dept || d === dept;
      const matchGender = !gender || (gender === 'male' ? row.male > 0 : row.female > 0);
      const matchEmpType = !empType || row[empType] > 0;
      return matchSearch && matchDept && matchGender && matchEmpType;
    });

    renderDepartmentAnalysisTable(filteredTable);
    renderDeptCostCharts(filteredTable);
  } else if (activeTab === 'reports') {
    const joiners = window.hrReports?.joiners || [];
    const resigned = window.hrReports?.resigned || [];
    const missing = window.hrReports?.missing || [];

    const filteredJoiners = joiners.filter(row => {
      const d = (row["Department"] || '').toLowerCase();
      const g = (row["Designation"] || '').toLowerCase();
      const n = (row["Name"] || '').toLowerCase();
      const matchDept = !dept || d === dept;
      const matchDesig = !desig || g === desig;
      const matchSearch = !search || n.includes(search);
      return matchDept && matchDesig && matchSearch;
    });

    const filteredResigned = resigned.filter(row => {
      const d = (row["Department"] || '').toLowerCase();
      const g = (row["Designation"] || '').toLowerCase();
      const n = (row["Name"] || '').toLowerCase();
      const matchDept = !dept || d === dept;
      const matchDesig = !desig || g === desig;
      const matchSearch = !search || n.includes(search);
      return matchDept && matchDesig && matchSearch;
    });

    const filteredMissing = missing.filter(row => {
      const d = (row["Department"] || '').toLowerCase();
      const n = (row["Name"] || '').toLowerCase();
      const matchDept = !dept || d === dept;
      const matchSearch = !search || n.includes(search);
      return matchDept && matchSearch;
    });

    renderJoinersTable(filteredJoiners);
    renderResignedTable(filteredResigned);
    renderMissingDocsTable(filteredMissing);
  }
}


function clearFilters() {
  const tabPrefix = {
    dashboard: 'Dashboard',
    master: 'Master',
    salary: 'Salary',
    department: 'Department',
    reports: 'Reports'
  }[activeTab];

  const ids = [
    `searchInput${tabPrefix}`,
    `filterDept${tabPrefix}`,
    'filterDesig',
    'filterGender',
    'filterEmpType'
  ];

  ids.forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = '';
  });

  applyFilters();
}



function populateHRReportFilters() {
  const joiners = window.hrReports?.joiners || [];
  const resigned = window.hrReports?.resigned || [];

  const allRows = [...joiners, ...resigned];

  const deptList = [...new Set(allRows.map(r => (r["Department"] || '').trim()).filter(Boolean))].sort();
  const desigList = [...new Set(allRows.map(r => (r["Designation"] || '').trim()).filter(Boolean))].sort();

  const deptSelect = document.getElementById('filterDeptReports');
  if (deptSelect) {
    deptSelect.innerHTML = '<option value="">All Departments</option>';
    deptList.forEach(d => deptSelect.innerHTML += `<option value="${d.toLowerCase()}">${d}</option>`);
  }

  const desigSelect = document.getElementById('filterDesig');
  if (desigSelect) {
    desigSelect.innerHTML = '<option value="">All Designations</option>';
    desigList.forEach(d => desigSelect.innerHTML += `<option value="${d.toLowerCase()}">${d}</option>`);
  }

  console.log("✅ HR Reports filters populated:", deptList, desigList);
}

// ============================
// Tabs
// ============================
function switchTab(tab) {
  // ✅ Destroy charts when leaving dashboard
  if (activeTab === 'dashboard') {
    setTimeout(() => {
      if (window.genderChart) window.genderChart.destroy();
      if (window.empTypeChart) window.empTypeChart.destroy();
      if (window.deptHeadcountChart) window.deptHeadcountChart.destroy();
      if (window.avgSalaryChart) window.avgSalaryChart.destroy();
    }, 50);
  }

  // ✅ Destroy charts when leaving department
  if (activeTab === 'department') {
    setTimeout(() => {
      if (window.headcountChart) window.headcountChart.destroy();
      if (window.costChart) window.costChart.destroy();
    }, 50);
  }

  // Update active tab
  activeTab = tab;

  const tabs = document.querySelectorAll('.tab');
  const views = document.querySelectorAll('.view');

  tabs.forEach(t => t.classList.remove('active'));
  views.forEach(v => v.classList.remove('active'));

  const tabMap = { dashboard: 0, master: 1, salary: 2, department: 3, reports: 4 };
  tabs[tabMap[tab]].classList.add('active');
  document.getElementById(`${tab}View`).classList.add('active');

  // ✅ Load data depending on tab
  if (tab === 'master') {
    loadEmployeeMasterFromSheet();
  } else if (tab === 'salary') {
    loadSalaryDataFromSheet();
  } else if (tab === 'department') {
    loadDepartmentAnalysisFromSheet();
  } else if (tab === 'dashboard') {
    loadDashboardFromSheet();
  } else if (tab === 'reports') {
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
    deptMap[dept].headcount += toNumber(row.headcount);
    deptMap[dept].cost += toNumber(row.totalCost);
  });

  const sorted = Object.entries(deptMap).sort((a, b) => b[1].headcount - a[1].headcount);
  const labels = sorted.map(([dept]) => dept);
  const headcounts = sorted.map(([_, val]) => val.headcount);
  const costs = sorted.map(([_, val]) => val.cost);

  const commonOptions = {
    indexAxis: 'y',
    responsive: true,
    maintainAspectRatio: false,
    layout: {
      padding: { left: 20, right: 30, top: 10, bottom: 10 }
    },
    plugins: {
      legend: { display: false },
      datalabels: {
        anchor: 'end',
        align: 'right',
        font: { size: 12 },
        color: '#333',
        clamp: true,
        formatter: value => `${value}`
      }
    },
    scales: {
      x: {
        beginAtZero: true,
        ticks: {
          font: { size: 12 },
          callback: value => `₹${formatMoney(value)}`
        },
        grid: {
          color: '#eee',
          drawBorder: false
        }
      },
      y: {
        ticks: {
          font: { size: 12 },
          padding: 8
        },
        grid: {
          display: false
        }
      }
    }
  };

  // ✅ Headcount Chart
  window.headcountChart = new Chart(headcountCanvas.getContext('2d'), {
    type: 'bar',
    data: {
      labels,
      datasets: [{
        label: 'Headcount',
        data: headcounts,
        backgroundColor: '#007bff',
        borderRadius: 4,
        barThickness: 18
      }]
    },
    options: {
      ...commonOptions,
      plugins: {
        ...commonOptions.plugins,
        datalabels: {
          ...commonOptions.plugins.datalabels,
          formatter: value => `${value}`
        }
      }
    },
    plugins: [ChartDataLabels]
  });

  // ✅ Cost Chart
  window.costChart = new Chart(costCanvas.getContext('2d'), {
    type: 'bar',
    data: {
      labels,
      datasets: [{
        label: 'Total Cost',
        data: costs,
        backgroundColor: '#dc3545',
        borderRadius: 4,
        barThickness: 18
      }]
    },
    options: {
      ...commonOptions,
      plugins: {
        ...commonOptions.plugins,
        datalabels: {
          ...commonOptions.plugins.datalabels,
          formatter: value => `₹${formatMoney(value)}`
        }
      }
    },
    plugins: [ChartDataLabels]
  });
}



// ============================
// Export to CSV (uses current filteredEmployees for active tab)
// ============================
function exportToCSV() {
  let rows = [];
  let fileName = 'export.csv';

  if (activeTab === 'master') {
    rows = filteredEmployees.map(e => ({
      'Emp Code': e.empCode, 'Name': e.name, 'Gender': e.gender, 'Department': e.department,
      'Designation': e.designation, 'Type': e.type, 'Gross': e.gross, 'Joining Date': e.joiningDate,
      'PAN': e.pan, 'Aadhar': e.aadhar, 'UAN': e.uan, 'ESIC': e.esic, 'Bank': e.bank
    }));
    fileName = 'employee_master.csv';

  } else if (activeTab === 'salary') {
    rows = filteredEmployees.map(e => ({
      'Emp Code': e.empCode, 'Name': e.name, 'Department': e.department,
      'Basic': e.basic, 'HRA': e.hra, 'Gross': e.gross, 'Bonus': e.bonus,
      'PF (Emp)': e.pfEmp, 'PF (Emplr)': e.pfEmplr, 'ESI (Emp)': e.esiEmp, 'ESI (Emplr)': e.esiEmplr,
      'Net Salary': e.netSalary, 'CTC': e.ctc
    }));
    fileName = 'salary_deductions.csv';

  } else if (activeTab === 'reports') {
    const joiners = window.hrReports?.joiners || [];
    const resigned = window.hrReports?.resigned || [];
    const missing = window.hrReports?.missing || [];

    rows = [
      ...joiners.map(r => ({
        'Emp Code': r["Emp Code"], 'Name': r["Name"], 'Department': r["Department"],
        'Designation': r["Designation"], 'Joining Date': r["Joining Date"], 'Gross Salary': r["Gross Salary"]
      })),
      ...resigned.map(r => ({
        'Emp Code': r["Emp Code"], 'Name': r["Name"], 'Department': r["Department"],
        'Designation': r["Designation"], 'Joining Date': r["Joining Date"],
        'Resign Date': r["Resign Date"], 'Tenure (Months)': r["Tenure(Months)"]
      })),
      ...missing.map(r => ({
        'Emp Code': r["Emp Code"], 'Name': r["Name"], 'Department': r["Department"],
        'Missing Documents': r["Missing Documents"]
      }))
    ];
    fileName = 'hr_reports.csv';

  } else if (activeTab === 'dashboard') {
    const table = window.dashboardTable || [];
    rows = table.map(row => ({
      'Department': row.department,
      'Headcount': row.headcount,
      'Male': row.male,
      'Female': row.female,
      'Staff': row.staff,
      'Worker': row.worker,
      'Contract': row.contract,
      'Avg Salary': row.avgSalary,
      'Total Cost': row.totalCost
    }));
    fileName = 'dashboard_summary.csv';

  } else if (activeTab === 'department') {
    const table = window.departmentTable || [];
    rows = table.map(row => ({
      'Department': row.department,
      'Sub Department': row.subDepartment,
      'Headcount': row.headcount,
      'Male': row.male,
      'Female': row.female,
      'Staff': row.staff,
      'Worker': row.worker,
      'Contract': row.contract,
      'Avg Salary': row.avgSalary,
      'Total Cost': row.totalCost
    }));
    fileName = 'department_analysis.csv';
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
function formatDate(dateStr) {
  if (!dateStr) return '-';
  const date = new Date(dateStr);
  if (isNaN(date)) return dateStr;
  const options = { day: '2-digit', month: 'short', year: 'numeric' };
  return date.toLocaleDateString('en-GB', options).replace(/ /g, ', ');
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
  document.getElementById('reportsLoading').style.display = 'flex'; // ✅ Show loading

  fetch("https://script.google.com/macros/s/AKfycbznmvRK3a5C4jh2iZblMMXgvRXNtIxf5l-8KhH2loeQbaMcRlKF85KD-zapxXiypZh6/exec")
    .then(res => res.json())
    .then(data => {
      window.hrReports = {
        joiners: data.joiners || [],
        resigned: data.resigned || [],
        missing: data.missing || []
      };

      populateHRReportFilters();
      applyFilters();
    })
    .catch(err => console.error("Error loading HR reports:", err))
    .finally(() => {
      document.getElementById('reportsLoading').style.display = 'none'; // ✅ Hide loading
    });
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
        <td>${formatDate(row["Joining Date"])}</td>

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
        <td>${formatDate(row["Joining Date"])}</td>
      <td>${formatDate(row["Resign Date"])}</td>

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

      // ✅ Populate filters from dashboardTable
      const deptList = [...new Set(data.table.map(row => row.department).filter(Boolean))].sort();
    const deptSelect = document.getElementById('filterDeptDashboard');
    if (deptSelect) {
      deptSelect.innerHTML = '<option value="">All Departments</option>';
      deptList.forEach(d => deptSelect.innerHTML += `<option value="${d.toLowerCase()}">${d}</option>`);
    }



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
  if (!summary || !Array.isArray(table)) return; // ✅ guard

  // Gender Distribution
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

  // Employee Type Breakdown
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

  // Department Headcount
  const sortedHeadcount = [...table].sort((a, b) => b.headcount - a.headcount);
const deptLabels = sortedHeadcount.map(row => row.department);
const deptCounts = sortedHeadcount.map(row => row.headcount);

window.deptHeadcountChart = new Chart(document.getElementById('deptHeadcountChart'), {
  type: 'bar',
  data: {
    labels: deptLabels,
    datasets: [{
      label: 'Headcount',
      data: deptCounts,
      backgroundColor: '#007bff',
      borderRadius: 4,
      barThickness: 18
    }]
  },
  options: {
    indexAxis: 'y',
    responsive: true,
    plugins: {
      datalabels: {
  anchor: 'end',
  align: 'right',
  formatter: value => `₹${formatMoney(value)}`, // or `${value}` for headcount
  font: { size: 12 },
  color: '#333'
}

    },
    scales: {
      x: {
        beginAtZero: true,
        ticks: { stepSize: 10, font: { size: 12 } },
        grid: { color: '#eee' }
      },
      y: {
        ticks: { autoSkip: true, maxTicksLimit: 12, font: { size: 12 } },
        grid: { display: false }
      }
    }
  }
});

  // Average Salary by Department
  const sortedSalary = [...table].sort((a, b) => toNumber(b.avgSalary) - toNumber(a.avgSalary));
const avgSalaryLabels = sortedSalary.map(row => row.department);
const avgSalaries = sortedSalary.map(row => toNumber(row.avgSalary));

window.avgSalaryChart = new Chart(document.getElementById('avgSalaryChart'), {
  type: 'bar',
  data: {
    labels: avgSalaryLabels,
    datasets: [{
      label: 'Avg Salary',
      data: avgSalaries,
      backgroundColor: '#ffc107',
      borderRadius: 4,
      barThickness: 18
    }]
  },
  options: {
    indexAxis: 'y',
    responsive: true,
    plugins: {
      legend: { display: false },
      title: { display: false },
      tooltip: {
        callbacks: {
          label: ctx => ` ₹${formatMoney(ctx.raw)}`
        }
      }
    },
    scales: {
      x: {
        beginAtZero: true,
        ticks: {
          stepSize: 10000,
          font: { size: 12 },
          callback: value => `₹${formatMoney(value)}`
        },
        grid: { color: '#eee' }
      },
      y: {
        ticks: {
          autoSkip: true,
          maxTicksLimit: 12,
          font: { size: 12 }
        },
        grid: { display: false }
      }
    }
  }
});
}


// ✅ Render Department Summary Table
function renderDashboardTable(table) {
  const tbody = document.getElementById('deptSummaryTable');
  if (!tbody) return;

  let html = '';
  table.forEach(row => {
    html += `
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
  tbody.innerHTML = html; // ✅ single DOM update
}


