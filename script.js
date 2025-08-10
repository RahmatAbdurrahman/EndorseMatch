document.addEventListener('DOMContentLoaded', () => {
    let criteria = {};
    let influencers = [];
    let chartInstances = {};

    // --- DOM Elements ---
    const themeToggleButton = document.getElementById('theme-toggle');
    const influencerForm = document.getElementById('influencer-form');
    const influencerTableBody = document.getElementById('influencer-table-body');
    const criteriaForm = document.getElementById('criteria-form');
    const weightError = document.getElementById('weight-error');
    const resultTableBody = document.getElementById('result-table-body');
    const recommendationDiv = document.getElementById('recommendation');
    const exportPdfBtn = document.getElementById('export-pdf');
    const exportExcelBtn = document.getElementById('export-excel');
    const criteriaInputs = document.querySelectorAll('#criteria-form input[type="range"]');

    // Modal elements
    const influencerModal = document.getElementById('influencer-modal');
    const addInfluencerBtn = document.getElementById('add-influencer-btn');
    const closeModalButtons = document.querySelectorAll('[data-close-modal]');

    // --- INITIALIZATION ---
    const initializeApp = () => {
        loadTheme();
        loadCriteria();
        loadInfluencers();
        addEventListeners();
        renderAll();
    };

    // --- DATA & THEME LOADING ---
    const loadTheme = () => {
        const isDarkMode = localStorage.getItem('isDarkMode') !== 'false';
        document.documentElement.classList.toggle('dark', isDarkMode);
        document.body.classList.toggle('dark-theme', isDarkMode);
        document.body.classList.toggle('light-theme', !isDarkMode);
    };

    const loadCriteria = () => {
        const savedCriteria = localStorage.getItem('sawCriteria');
        criteria = savedCriteria ? JSON.parse(savedCriteria) : { c1: 0.20, c2: 0.30, c3: 0.25, c4: 0.15, c5: 0.10 };
    };

    const loadInfluencers = () => {
        const savedInfluencers = localStorage.getItem('sawInfluencers');
        influencers = savedInfluencers ? JSON.parse(savedInfluencers) : [
            { id: 1, name: "Anya Geraldine", c1: 12000000, c2: 4.5, c3: 4, c4: 50000000, c5: 5 },
            { id: 2, name: "Rachel Vennya", c1: 7000000, c2: 5.2, c3: 5, c4: 35000000, c5: 5 },
            { id: 3, name: "Fadil Jaidi", c1: 9000000, c2: 8.1, c3: 3, c4: 40000000, c5: 4 },
        ];
    };
    
    // --- MODAL CONTROLS ---
    const openModal = () => influencerModal.classList.remove('hidden');
    const closeModal = () => influencerModal.classList.add('hidden');

    // --- EVENT LISTENERS ---
    const addEventListeners = () => {
        themeToggleButton.addEventListener('click', handleThemeSwitch);
        addInfluencerBtn.addEventListener('click', openModal);
        closeModalButtons.forEach(btn => btn.addEventListener('click', closeModal));
        influencerModal.addEventListener('click', (e) => { if (e.target === influencerModal) closeModal(); });
        influencerForm.addEventListener('submit', handleInfluencerSubmit);
        criteriaForm.addEventListener('submit', handleCriteriaSubmit);
        exportPdfBtn.addEventListener('click', exportToPDF);
        exportExcelBtn.addEventListener('click', exportToExcel);
        criteriaInputs.forEach(input => input.addEventListener('input', updateCriteriaValueDisplay));
    };
    
    // --- HANDLERS ---
    const handleThemeSwitch = () => {
        const isCurrentlyDark = document.documentElement.classList.contains('dark');
        localStorage.setItem('isDarkMode', !isCurrentlyDark);
        loadTheme();
        renderAll();
    };

    const handleInfluencerSubmit = (e) => {
        e.preventDefault();
        influencers.push({
            id: Date.now(), name: document.getElementById('name').value,
            c1: parseFloat(document.getElementById('followers').value), c2: parseFloat(document.getElementById('engagement').value),
            c3: parseFloat(document.getElementById('brand-fit').value), c4: parseFloat(document.getElementById('cost').value),
            c5: parseFloat(document.getElementById('experience').value)
        });
        influencerForm.reset();
        closeModal();
        saveAndRender();
    };

    window.handleDeleteInfluencer = (id) => {
        if (confirm('Anda yakin ingin menghapus influencer ini?')) {
            influencers = influencers.filter(inf => inf.id !== id);
            saveAndRender();
        }
    };

    const handleCriteriaSubmit = (e) => {
        e.preventDefault();
        const newCriteria = {
            c1: parseFloat(document.getElementById('c1').value), c2: parseFloat(document.getElementById('c2').value),
            c3: parseFloat(document.getElementById('c3').value), c4: parseFloat(document.getElementById('c4').value),
            c5: parseFloat(document.getElementById('c5').value),
        };
        const totalWeight = Object.values(newCriteria).reduce((sum, val) => sum + val, 0);
        if (Math.abs(totalWeight - 1.0) > 0.001) {
            weightError.textContent = `Total bobot harus 1 (saat ini: ${totalWeight.toFixed(2)})`; return;
        }
        weightError.textContent = '';
        criteria = newCriteria;
        alert('Bobot kriteria berhasil diperbarui!');
        saveAndRender();
    };

    const updateCriteriaValueDisplay = (e) => {
        document.getElementById(`${e.target.id}_val`).textContent = parseFloat(e.target.value).toFixed(2);
    };

    // --- RENDER & SAVE ---
    const renderAll = () => {
        renderCriteriaForm();
        renderInfluencersTable();
        const sortedInfluencers = calculateSAW();
        renderResultsTable(sortedInfluencers);
        renderDashboard(criteria, sortedInfluencers);
    };

    const saveAndRender = () => {
        localStorage.setItem('sawCriteria', JSON.stringify(criteria));
        localStorage.setItem('sawInfluencers', JSON.stringify(influencers));
        renderAll();
    };
    
    const renderCriteriaForm = () => {
        for (const [key, value] of Object.entries(criteria)) {
            const input = document.getElementById(key);
            if(input) {
                input.value = value;
                document.getElementById(`${key}_val`).textContent = parseFloat(value).toFixed(2);
            }
        }
    };

    const renderInfluencersTable = () => {
        influencerTableBody.innerHTML = influencers.map(inf => `
            <tr class="border-b border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50">
                <td class="p-2">${inf.name}</td>
                <td class="p-2">${(inf.c1/1000).toFixed(0)}K</td>
                <td class="p-2">${inf.c2}%</td>
                <td class="p-2">${inf.c3}/5</td>
                <td class="p-2">Rp${(inf.c4/1000000).toFixed(1)}jt</td>
                <td class="p-2">${inf.c5}/5</td>
                <td class="p-2"><button class="text-red-500 hover:text-red-700 font-bold text-lg" onclick="handleDeleteInfluencer(${inf.id})">&times;</button></td>
            </tr>
        `).join('') || `<tr><td colspan="7" class="text-center p-4 text-slate-500">Belum ada data.</td></tr>`;
    };

    const renderResultsTable = (sorted) => {
        if (sorted.length === 0) {
            recommendationDiv.style.display = 'none';
            resultTableBody.innerHTML = `<tr><td colspan="3" class="text-center p-4 text-slate-500">Data kosong.</td></tr>`; return;
        }
        recommendationDiv.style.display = 'block';
        recommendationDiv.innerHTML = `⭐ Rekomendasi utama adalah <strong>${sorted[0].name}</strong> dengan skor <strong>${sorted[0].score.toFixed(4)}</strong>.`;
        resultTableBody.innerHTML = sorted.map((inf, index) => `
            <tr class="border-b border-slate-200 dark:border-slate-800 ${index === 0 ? 'bg-indigo-50 dark:bg-indigo-900/30' : ''}">
                <td class="p-2">${index + 1}</td>
                <td class="p-2">${inf.name}</td>
                <td class="p-2 font-semibold">${inf.score.toFixed(4)}</td>
            </tr>
        `).join('');
    };


    const calculateSAW = () => {
        if (influencers.length === 0) return [];
        const max = { c1: Math.max(...influencers.map(i => i.c1)), c2: Math.max(...influencers.map(i => i.c2)), c3: Math.max(...influencers.map(i => i.c3)), c5: Math.max(...influencers.map(i => i.c5)) };
        const min = { c4: Math.min(...influencers.map(i => i.c4)) };
        const scored = influencers.map(inf => {
            const norm = { c1: inf.c1/max.c1||0, c2: inf.c2/max.c2||0, c3: inf.c3/max.c3||0, c5: inf.c5/max.c5||0, c4: min.c4/inf.c4||0 };
            const score = (norm.c1*criteria.c1) + (norm.c2*criteria.c2) + (norm.c3*criteria.c3) + (norm.c4*criteria.c4) + (norm.c5*criteria.c5);
            return { ...inf, score };
        });
        return scored.sort((a, b) => b.score - a.score);
    };
    
    const renderDashboard = (criteriaData, scoredData) => {
        const isDarkMode = document.documentElement.classList.contains('dark');
        const textColor = isDarkMode ? '#e5e7eb' : '#1f2937';
        const gridColor = isDarkMode ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.1)';

        if (chartInstances.criteria) chartInstances.criteria.destroy();
        chartInstances.criteria = new Chart(document.getElementById('criteriaChart'), {
            type: 'pie',
            data: { labels: ['Followers', 'Engagement', 'Brand Fit', 'Biaya', 'Pengalaman'], datasets: [{ data: Object.values(criteriaData), backgroundColor: ['#818cf8', '#f87171', '#fbbf24', '#34d399', '#a78bfa'], borderWidth: 0 }] },
            options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom', labels: { color: textColor, boxWidth: 15 } } }, animation: { animateRotate: true, animateScale: false, duration: 1500 } }
        });

        if (chartInstances.score) chartInstances.score.destroy();
        chartInstances.score = new Chart(document.getElementById('scoreChart'), {
            type: 'bar',
            data: { labels: scoredData.map(i => i.name), datasets: [{ label: 'Skor Akhir', data: scoredData.map(i => i.score), backgroundColor: '#14b8a6', borderRadius: 4 }] },
            options: { responsive: true, maintainAspectRatio: false, indexAxis: 'y', scales: { x: { ticks: { color: textColor }, grid: { color: gridColor } }, y: { ticks: { color: textColor }, grid: { display: false } } }, plugins: { legend: { display: false } } }
        });
    };

    const exportToPDF = () => {
        const { jsPDF } = window.jspdf; const doc = new jsPDF();
        doc.setFontSize(18); doc.text("Laporan Hasil Pemilihan Influencer (SAW)", 14, 22);
        doc.autoTable({ html: '#result-table', startY: 30, theme: 'grid' });
        doc.save('laporan-saw-influencer.pdf');
    };

    const exportToExcel = () => {
        const wb = XLSX.utils.table_to_book(document.getElementById('result-table'), { sheet: "HasilSAW" });
        XLSX.writeFile(wb, 'laporan-saw-influencer.xlsx');
    };
    
    initializeApp();
});