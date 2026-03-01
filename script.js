document.addEventListener('DOMContentLoaded', () => {

    // --- Authentication & User Logout ---
    const logoutBtn = document.getElementById('logout-trigger');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', () => {
            if (confirm("Are you sure you want to log out?")) {
                localStorage.removeItem("authenticated");
                window.location.href = "login.html";
            }
        });
    }

    // --- Main View Navigaton ---
    const navItems = document.querySelectorAll('.nav-menu .nav-item');
    const pageViews = document.querySelectorAll('.page-view');

    navItems.forEach(item => {
        item.addEventListener('click', (e) => {
            e.preventDefault();
            navItems.forEach(nav => nav.classList.remove('active'));
            item.classList.add('active');
            pageViews.forEach(view => view.style.display = 'none');
            const targetId = item.getAttribute('data-target');
            const targetView = document.getElementById(targetId);
            if (targetView) targetView.style.display = 'block';
        });
    });

    // Theme Toggle
    const themeBtns = document.querySelectorAll('.toggle-btn');
    themeBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            if (btn.classList.contains('active')) return;
            themeBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');

            if (btn.innerText.includes('Dark')) {
                document.body.classList.add('dark-mode');
                localStorage.setItem('theme', 'dark');
            } else {
                document.body.classList.remove('dark-mode');
                localStorage.setItem('theme', 'light');
            }
        });
    });

    // Load saved theme
    if (localStorage.getItem('theme') === 'dark') {
        document.body.classList.add('dark-mode');
        themeBtns[0].classList.remove('active');
        themeBtns[1].classList.add('active');
    }

    // --- Sub-view Tabs Support (Dashboard) ---
    const dashTabs = document.querySelectorAll('#dashboard-subnav .sub-tab');
    const dashViews = document.querySelectorAll('.dash-subview');
    dashTabs.forEach(tab => {
        tab.addEventListener('click', () => {
            dashTabs.forEach(t => { t.classList.remove('solid-blue'); t.classList.add('border'); });
            tab.classList.remove('border');
            tab.classList.add('solid-blue');
            dashViews.forEach(v => v.style.display = 'none');
            const target = tab.getAttribute('data-target');
            document.getElementById(target).style.display = 'block';
        });
    });

    // --- Sub-view Tabs Support (Monitoring) ---
    const monTabs = document.querySelectorAll('#mon-subnav .tab');
    const monViews = document.querySelectorAll('.mon-subview');
    monTabs.forEach(tab => {
        tab.addEventListener('click', () => {
            monTabs.forEach(t => t.classList.remove('active'));
            tab.classList.add('active');
            monViews.forEach(v => v.style.display = 'none');
            const target = tab.getAttribute('data-target');
            document.getElementById(target).style.display = 'block';
        });
    });

    // --- Shared Function: number counters ---
    const animateValue = (element, start, end, duration, formatStr = '') => {
        let startTimestamp = null;
        const step = (timestamp) => {
            if (!startTimestamp) startTimestamp = timestamp;
            const progress = Math.min((timestamp - startTimestamp) / duration, 1);
            const val = (progress * (end - start) + start);
            element.innerHTML = formatStr ? formatStr.replace('%v', val.toFixed(1)) : Math.floor(val).toLocaleString();
            if (progress < 1) window.requestAnimationFrame(step);
        };
        window.requestAnimationFrame(step);
    }

    // --- Central Clock ---
    setInterval(() => {
        const now = new Date();
        const timeStr = now.toISOString().substring(11, 19);
        const headerTime = document.querySelector('.header-time');
        if (headerTime) headerTime.innerHTML = `<i class="fa-solid fa-table-cells-large blue-text"></i> ${timeStr}`;
        const monTime = document.getElementById('mon-timestamp');
        if (monTime) monTime.innerText = `${now.toISOString().substring(0, 10)} ${timeStr}`;
    }, 1000);


    // --- Dashboard & Monitoring Dynamic Numbers ---
    const sysOverviewNum = document.querySelectorAll('.system-overview .stat-col h4');
    setInterval(() => {
        if (sysOverviewNum.length > 0 && document.getElementById('view-dashboard').style.display !== 'none') {
            animateValue(sysOverviewNum[0], parseFloat(sysOverviewNum[0].innerText), 94 + (Math.random() * 2), 500, '%v%');
            animateValue(sysOverviewNum[2], parseFloat(sysOverviewNum[2].innerText), 30 + (Math.random() * 10), 500, '%vms');
            animateValue(sysOverviewNum[3], parseFloat(sysOverviewNum[3].innerText), 130 + (Math.random() * 30), 500, '%v/hour');
            animateValue(sysOverviewNum[4], parseFloat(sysOverviewNum[4].innerText), 1.5 + (Math.random() * 1), 500, '%v minutes');

            document.getElementById('ai-decision-speed').innerText = Math.floor(150 + Math.random() * 30) + "ms";
        }
    }, 5000);

    const monVeh = document.getElementById('mon-veh-count');
    const monEff = document.getElementById('mon-efficiency');
    setInterval(() => {
        if (monVeh && document.getElementById('view-monitoring').style.display !== 'none') {
            const v = parseInt(monVeh.innerText.replace(',', '')) + Math.floor(Math.random() * 5) - 2;
            monVeh.innerText = v.toLocaleString();
            let e = parseInt(monEff.innerText.replace('%', '')) + Math.floor(Math.random() * 3) - 1;
            monEff.innerText = Math.max(60, Math.min(99, e)) + '%';
        }
    }, 3000);

    // --- Select Intersection ---
    const intersectionSelect = document.getElementById('intersection-selector');
    const currentIntName = document.getElementById('current-intersection-name');
    if (intersectionSelect && currentIntName) {
        intersectionSelect.addEventListener('change', (e) => {
            currentIntName.innerText = e.target.value;
            alert("Switched live monitoring to: " + e.target.value);
            // Reset timers as if new map loaded
            timerNS = 30; timerEW = 35; currentPhase = 'NS';
        });
    }

    // --- Traffic Light Cycle & Timers ---
    let currentPhase = 'NS';
    let timerNS = 29;
    let timerEW = 35;
    let manualOverride = false;

    const nCard = document.querySelector('.n-card .circle');
    const sCard = document.querySelector('.s-card .circle');
    const eCard = document.querySelector('.e-card .circle');
    const wCard = document.querySelector('.w-card .circle');
    const nTimer = document.querySelector('.n-card .timer');
    const sTimer = document.querySelector('.s-card .timer');
    const eTimer = document.querySelector('.e-card .timer');
    const wTimer = document.querySelector('.w-card .timer');

    const setLights = (phase) => {
        nCard.className = 'circle red'; sCard.className = 'circle red';
        eCard.className = 'circle red'; wCard.className = 'circle red';
        [nTimer, sTimer, eTimer, wTimer].forEach(t => { if (t) t.style.color = '#ef4444'; });

        if (phase === 'NS') {
            nCard.className = 'circle green'; sCard.className = 'circle green';
            if (nTimer) nTimer.style.color = '#10b981';
            if (sTimer) sTimer.style.color = '#10b981';
        } else if (phase === 'EW') {
            eCard.className = 'circle green'; wCard.className = 'circle green';
            if (eTimer) eTimer.style.color = '#10b981';
            if (wTimer) wTimer.style.color = '#10b981';
        } else if (phase === 'YELLOW') {
            if (currentPhase === 'NS') {
                nCard.className = 'circle yellow'; sCard.className = 'circle yellow';
                nCard.style.backgroundColor = '#eab308'; nCard.style.boxShadow = '0 0 10px #eab308';
                sCard.style.backgroundColor = '#eab308'; sCard.style.boxShadow = '0 0 10px #eab308';
            } else {
                eCard.className = 'circle yellow'; wCard.className = 'circle yellow';
                eCard.style.backgroundColor = '#eab308'; eCard.style.boxShadow = '0 0 10px #eab308';
                wCard.style.backgroundColor = '#eab308'; wCard.style.boxShadow = '0 0 10px #eab308';
            }
        }
    }

    window.triggerOverride = (type) => {
        if (type === 'EMERGENCY') {
            manualOverride = true;
            document.querySelectorAll('.car.moving').forEach(c => c.remove());
            timerNS = 0; timerEW = 0;
            nCard.className = sCard.className = eCard.className = wCard.className = 'circle red';
            [nCard, sCard, eCard, wCard].forEach(c => { c.style.backgroundColor = ''; c.style.boxShadow = ''; });
            [nTimer, sTimer, eTimer, wTimer].forEach(t => { if (t) { t.innerText = "!!"; t.style.color = '#ef4444'; } });
            alert("EMERGENCY OVERRIDE ACTIVATED: All Intersections Red!");
        } else if (type === 'EXTEND') {
            if (currentPhase === 'NS') timerNS += 30;
            else timerEW += 30;
        } else if (type === 'MANUAL') {
            manualOverride = true;
            alert("Manual Node Control Enabled. Click individual lights on the map to change them.");
        } else if (type === 'RESET') {
            manualOverride = false;
            currentPhase = 'NS'; timerNS = 30; timerEW = 35;
            [nCard, sCard, eCard, wCard].forEach(c => { c.style.backgroundColor = ''; c.style.boxShadow = ''; });
            setLights('NS');
        }
    };

    // Make individual lights clickable for override
    document.querySelectorAll('.override-target').forEach(panel => {
        panel.addEventListener('click', () => {
            if (!manualOverride) { alert("Enable 'Manual Control' first via Quick Actions."); return; }
            const dir = panel.getAttribute('data-dir');
            const circle = panel.querySelector('.circle');
            const t = panel.querySelector('.timer');
            if (circle.classList.contains('red')) {
                circle.className = 'circle green';
                circle.style.backgroundColor = ''; circle.style.boxShadow = '';
                if (t) { t.innerText = "Man"; t.style.color = '#10b981'; }
            } else {
                circle.className = 'circle red';
                circle.style.backgroundColor = ''; circle.style.boxShadow = '';
                if (t) { t.innerText = "Man"; t.style.color = '#ef4444'; }
            }
        });
    });

    setInterval(() => {
        if (manualOverride || !document.getElementById('view-monitoring') || document.getElementById('view-monitoring').style.display === 'none') return;

        if (currentPhase === 'NS') {
            timerNS--; timerEW--;
            if (nTimer) nTimer.innerText = timerNS > 0 ? timerNS : 0;
            if (sTimer) sTimer.innerText = timerNS > 0 ? timerNS : 0;
            if (eTimer) eTimer.innerText = timerEW > 0 ? timerEW : 0;
            if (wTimer) wTimer.innerText = timerEW > 0 ? timerEW : 0;

            if (timerNS <= 3 && timerNS > 0) setLights('YELLOW');
            else if (timerNS <= 0) {
                currentPhase = 'EW'; timerNS = 35; timerEW = 30;
                nCard.style.backgroundColor = ''; nCard.style.boxShadow = '';
                sCard.style.backgroundColor = ''; sCard.style.boxShadow = '';
                setLights('EW');
            }
        } else {
            timerEW--; timerNS--;
            if (eTimer) eTimer.innerText = timerEW > 0 ? timerEW : 0;
            if (wTimer) wTimer.innerText = timerEW > 0 ? timerEW : 0;
            if (nTimer) nTimer.innerText = timerNS > 0 ? timerNS : 0;
            if (sTimer) sTimer.innerText = timerNS > 0 ? timerNS : 0;

            if (timerEW <= 3 && timerEW > 0) setLights('YELLOW');
            else if (timerEW <= 0) {
                currentPhase = 'NS'; timerEW = 35; timerNS = 30;
                eCard.style.backgroundColor = ''; eCard.style.boxShadow = '';
                wCard.style.backgroundColor = ''; wCard.style.boxShadow = '';
                setLights('NS');
            }
        }
    }, 1000);

    // Car Animation logic 
    const roadCanvas = document.querySelector('.intersection-view');
    const spawnCar = () => {
        if (!roadCanvas || manualOverride || document.getElementById('view-monitoring').style.display === 'none') return;
        if (roadCanvas.querySelectorAll('.car.moving').length > 10) return;

        const car = document.createElement('div');
        const colors = ['red-car', 'blue-car', 'yellow-car'];
        car.className = `car ${colors[Math.floor(Math.random() * colors.length)]} moving`;
        const dir = Math.floor(Math.random() * 4);

        let startLeft, startTop, targetLeft, targetTop;
        const speed = 3000 + Math.random() * 2000;

        if (dir === 0) {
            startLeft = 100; startTop = 40; targetLeft = -5; targetTop = 40;
            car.style.top = startTop + '%'; car.style.left = startLeft + '%';
        } else if (dir === 1) {
            startLeft = -5; startTop = 55; targetLeft = 100; targetTop = 55;
            car.style.top = startTop + '%'; car.style.left = startLeft + '%';
        } else if (dir === 2) {
            startLeft = 55; startTop = -5; targetLeft = 55; targetTop = 100;
            car.style.top = startTop + '%'; car.style.left = startLeft + '%';
            car.style.width = '12px'; car.style.height = '16px';
        } else {
            startLeft = 41; startTop = 100; targetLeft = 41; targetTop = -5;
            car.style.top = startTop + '%'; car.style.left = startLeft + '%';
            car.style.width = '12px'; car.style.height = '16px';
        }

        roadCanvas.appendChild(car);

        let currentProgress = 0;
        let lastTimestamp = null;
        const animateCar = (timestamp) => {
            if (!lastTimestamp) lastTimestamp = timestamp;
            const dt = timestamp - lastTimestamp;
            lastTimestamp = timestamp;

            let shouldWait = false;
            let curL = parseFloat(car.style.left);
            let curT = parseFloat(car.style.top);

            if (dir === 0 || dir === 1) {
                if (currentPhase === 'NS') {
                    if (dir === 0 && curL > 60 && curL < 65) shouldWait = true;
                    if (dir === 1 && curL < 35 && curL > 30) shouldWait = true;
                }
            } else {
                if (currentPhase === 'EW') {
                    if (dir === 2 && curT < 30 && curT > 25) shouldWait = true;
                    if (dir === 3 && curT > 70 && curT < 75) shouldWait = true;
                }
            }

            if (!shouldWait) currentProgress += dt / speed;

            if (currentProgress < 1) {
                if (dir === 0 || dir === 1) car.style.left = (startLeft + (targetLeft - startLeft) * currentProgress) + '%';
                else car.style.top = (startTop + (targetTop - startTop) * currentProgress) + '%';
                window.requestAnimationFrame(animateCar);
            } else {
                car.remove();
            }
        };
        window.requestAnimationFrame(animateCar);
    }
    if (roadCanvas) {
        roadCanvas.querySelectorAll('.car:not(.moving)').forEach(c => c.remove());
        setInterval(spawnCar, 600);
    }


    // --- Charts ---
    Chart.defaults.font.family = "'Inter', sans-serif";
    Chart.defaults.color = '#64748b';

    // Mini Charts
    const ctxMini1 = document.getElementById('miniChart1');
    let mChart1;
    if (ctxMini1) {
        mChart1 = new Chart(ctxMini1, {
            type: 'line',
            data: { labels: ['1', '2', '3', '4', '5', '6', '7'], datasets: [{ data: [10, 15, 12, 18, 14, 22, 25], borderColor: '#10b981', borderWidth: 2, tension: 0.4, pointRadius: 0 }] },
            options: { responsive: false, maintainAspectRatio: false, plugins: { legend: { display: false }, tooltip: { enabled: false } }, scales: { x: { display: false }, y: { display: false, min: 0 } } }
        });
    }

    const ctxMini2 = document.getElementById('miniChart2');
    let mChart2;
    if (ctxMini2) {
        mChart2 = new Chart(ctxMini2, {
            type: 'line',
            data: { labels: ['1', '2', '3', '4', '5', '6', '7'], datasets: [{ data: [25, 22, 24, 18, 15, 12, 10], borderColor: '#10b981', borderWidth: 2, tension: 0.4, pointRadius: 0 }] },
            options: { responsive: false, maintainAspectRatio: false, plugins: { legend: { display: false }, tooltip: { enabled: false } }, scales: { x: { display: false }, y: { display: false, min: 0 } } }
        });
    }

    setInterval(() => {
        if (mChart1 && document.getElementById('view-dashboard').style.display !== 'none') {
            const data1 = mChart1.data.datasets[0].data; data1.shift(); data1.push(data1[data1.length - 1] + (Math.random() * 4 - 1));
            mChart1.update();
            const data2 = mChart2.data.datasets[0].data; data2.shift(); data2.push(Math.max(5, data2[data2.length - 1] + (Math.random() * 4 - 2.5)));
            mChart2.update();
        }
    }, 2500);

    // Analytics Volume Chart
    const ctxVol = document.getElementById('trafficVolChart');
    let vChart;
    if (ctxVol) {
        const gradient = ctxVol.getContext('2d').createLinearGradient(0, 0, 0, 250);
        gradient.addColorStop(0, 'rgba(14, 165, 233, 0.2)');
        gradient.addColorStop(1, 'rgba(14, 165, 233, 0.0)');

        vChart = new Chart(ctxVol, {
            type: 'line',
            data: {
                labels: ['00:00', '03:00', '06:00', '09:00', '12:00', '15:00', '18:00', '21:00'],
                datasets: [{
                    label: 'Traffic Volume',
                    data: [350, 420, 1195, 1207, 1128, 700, 1370, 1378],
                    borderColor: '#0ea5e9',
                    backgroundColor: gradient,
                    borderWidth: 2,
                    fill: true,
                    tension: 0.3,
                    pointBackgroundColor: '#f59e0b',
                    pointBorderColor: '#fff',
                    pointBorderWidth: 2,
                    pointRadius: 4,
                    pointHoverRadius: 6
                }]
            },
            options: {
                responsive: true, maintainAspectRatio: false, animation: { duration: 800, easing: 'easeOutQuart' },
                plugins: { legend: { display: false }, tooltip: { backgroundColor: '#1e293b', padding: 10, titleFont: { size: 13 }, bodyFont: { size: 14, weight: 'bold' }, displayColors: false } },
                scales: { x: { grid: { display: false, drawBorder: false }, ticks: { font: { size: 11 }, maxTicksLimit: 8 } }, y: { grid: { color: '#f1f5f9', drawBorder: false }, ticks: { font: { size: 11 }, padding: 10, stepSize: 200 } } }
            }
        });
    }

    // Analytics Time Filters Update logic
    const timeFilters = document.querySelectorAll('#analytics-time-filters .filter-btn');
    const analyticsSubtitle = document.getElementById('analytics-chart-subtitle');
    const filterLabels = {
        'hour': ['00', '10', '20', '30', '40', '50', '60'],
        '6h': ['T-6', 'T-5', 'T-4', 'T-3', 'T-2', 'T-1', 'Now'],
        '24h': ['00:00', '04:00', '08:00', '12:00', '16:00', '20:00', '24:00'],
        'week': ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
        'month': ['Week 1', 'Week 2', 'Week 3', 'Week 4']
    };

    timeFilters.forEach(btn => {
        btn.addEventListener('click', (e) => {
            timeFilters.forEach(b => { b.classList.remove('solid-blue'); b.classList.add('border'); });
            btn.classList.remove('border'); btn.classList.add('solid-blue');

            const range = btn.getAttribute('data-range');
            analyticsSubtitle.innerText = btn.innerText;

            if (vChart) {
                const newLabels = filterLabels[range];
                const newData = [];
                for (let i = 0; i < newLabels.length; i++) {
                    // generate slightly different data ranges based on the filter
                    let base = range === 'week' || range === 'month' ? 4000 : 300;
                    newData.push(Math.floor(Math.random() * (base * 2)) + base);
                }
                vChart.data.labels = newLabels;
                vChart.data.datasets[0].data = newData;
                vChart.update();
            }

            // Also update predictive bars slightly
            document.getElementById('pred-bar-1').style.width = Math.floor(70 + Math.random() * 25) + "%";
            document.getElementById('pred-val-1').innerText = document.getElementById('pred-bar-1').style.width;
            document.getElementById('pred-bar-3').style.width = Math.floor(5 + Math.random() * 25) + "%";
            document.getElementById('pred-val-3').innerText = document.getElementById('pred-bar-3').style.width;
        });
    });

    // Dashboard Time Filters Update logic
    const dashTimeFilters = document.querySelectorAll('.header-right .time-filters .filter-btn');
    dashTimeFilters.forEach(btn => {
        btn.addEventListener('click', (e) => {
            dashTimeFilters.forEach(b => { b.classList.remove('solid-blue'); b.classList.add('border'); });
            btn.classList.remove('border'); btn.classList.add('solid-blue');

            // Randomize dashboard stats to simulate loading new timeframe
            if (sysOverviewNum.length > 0) {
                sysOverviewNum[0].innerText = (90 + Math.random() * 8).toFixed(1) + '%';
                sysOverviewNum[2].innerText = Math.floor(25 + Math.random() * 30) + 'ms';
                sysOverviewNum[3].innerText = Math.floor(100 + Math.random() * 80) + '/hour';
            }
        });
    });

    // --- Adaptive Tabs Analysis ---
    const adaptiveTabs = document.querySelectorAll('#adaptive-tabs button');
    const adaptTitle = document.getElementById('adaptive-title');
    const adaptTime = document.getElementById('adaptive-time');
    const adaptPercent = document.getElementById('adaptive-percent');
    const adaptBar = document.getElementById('adaptive-bar');

    const adData = {
        'today': { title: "Early Morning", time: "05:00 - 06:30", pct: 25, left: 0 },
        'tomorrow': { title: "Afternoon Rush", time: "16:00 - 18:30", pct: 45, left: 30 },
        'week': { title: "Weekend Spike", time: "Sat 11:00 - 14:00", pct: 85, left: 60 }
    };

    adaptiveTabs.forEach(tab => {
        tab.addEventListener('click', () => {
            adaptiveTabs.forEach(t => { t.classList.remove('green-pill', 'active'); t.classList.add('dark-pill'); });
            tab.classList.remove('dark-pill');
            tab.classList.add('green-pill', 'active');

            const data = adData[tab.getAttribute('data-tab')];
            adaptTitle.innerText = data.title;
            adaptTime.innerText = data.time;
            adaptPercent.innerText = data.pct + "%";
            adaptBar.style.width = data.pct + "%";
            adaptBar.style.left = data.left + "%";
        });
    });

    // Sidebar System Randomizer
    const cpus = document.querySelectorAll('.system-status .status-item');
    setInterval(() => {
        if (cpus.length >= 3) {
            cpus[0].querySelector('.val').innerText = Math.floor(20 + Math.random() * 10) + '%';
            cpus[1].querySelector('.val').innerText = Math.floor(80 + Math.random() * 8) + '%';
            cpus[2].querySelector('.val').innerText = Math.floor(1 + Math.random() * 4) + 'ms';
        }
    }, 4000);

    // --- Data Export & Reports Handlers ---
    window.downloadCSV = () => {
        const rows = [
            ["Time", "Volume", "Congestion_Pct", "Wait_Time_Min"],
            ["08:00", "1250", "34", "3.2"],
            ["09:00", "1420", "45", "4.8"],
            ["10:00", "1100", "22", "2.1"],
            ["11:00", "950", "15", "1.5"]
        ];

        let csvContent = "data:text/csv;charset=utf-8,"
            + rows.map(e => e.join(",")).join("\n");

        const encodedUri = encodeURI(csvContent);
        const link = document.createElement("a");
        link.setAttribute("href", encodedUri);
        link.setAttribute("download", "traffic_realtime_data.csv");
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    window.promptEmail = () => {
        const email = prompt("Enter email address to send API Credentials and endpoints:");
        if (email && email.trim() !== '') {
            alert(`API endpoints and temporary secure access token sent to ${email} !`);
        }
    };

    // --- Mobile Sidebar Toggle ---
    const mobileTriggers = document.querySelectorAll('.mobile-nav-trigger');
    const sidebar = document.querySelector('.sidebar');
    const sidebarOverlay = document.querySelector('.sidebar-overlay');

    const toggleSidebar = () => {
        sidebar.classList.toggle('open');
        if (sidebarOverlay) sidebarOverlay.classList.toggle('open');
    };

    const closeSidebar = () => {
        sidebar.classList.remove('open');
        if (sidebarOverlay) sidebarOverlay.classList.remove('open');
    };

    mobileTriggers.forEach(btn => {
        btn.addEventListener('click', toggleSidebar);
    });

    if (sidebarOverlay) {
        sidebarOverlay.addEventListener('click', closeSidebar);
    }

    // Close sidebar when clicking a nav item on mobile
    const navLinks = document.querySelectorAll('.nav-menu .nav-item');
    navLinks.forEach(link => {
        link.addEventListener('click', () => {
            if (window.innerWidth <= 1024) closeSidebar();
        });
    });

    // --- Live Heatmap Filters Logic ---
    const hmFilters = document.querySelectorAll('.hm-filter');
    const hmNodes = document.querySelectorAll('.hm-node');

    hmFilters.forEach(btn => {
        btn.addEventListener('click', () => {
            hmFilters.forEach(f => f.classList.remove('active'));
            btn.classList.add('active');

            const type = btn.getAttribute('data-type');
            hmNodes.forEach(node => {
                if (type === 'all') {
                    node.style.display = 'block';
                } else if (type === 'congestion') {
                    node.style.display = node.classList.contains('hm-type-congestion') ? 'block' : 'none';
                } else if (type === 'accidents') {
                    node.style.display = node.classList.contains('hm-type-accidents') ? 'block' : 'none';
                }
            });
        });
    });
});
