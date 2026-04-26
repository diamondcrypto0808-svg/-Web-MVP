// ダッシュボード機能
class Dashboard {
    constructor() {
        this.init();
    }

    init() {
        this.loadStatistics();
        this.loadTodayAppointments();
        this.loadRecentVisits();
        this.loadMonthlyStats();
        this.setupEventListeners();
    }

    setupEventListeners() {
        const refreshBtn = document.getElementById('refresh-btn');
        const newVisitBtn = document.getElementById('new-visit-btn');
        const statsMonth = document.getElementById('stats-month');

        if (refreshBtn) {
            refreshBtn.addEventListener('click', () => {
                this.loadStatistics();
                this.loadTodayAppointments();
                this.loadRecentVisits();
                this.loadMonthlyStats();
                CommonUtils.showNotification('データを更新しました');
            });
        }

        if (newVisitBtn) {
            newVisitBtn.addEventListener('click', () => {
                window.location.href = 'visits.html';
            });
        }

        if (statsMonth) {
            statsMonth.addEventListener('change', () => {
                this.loadMonthlyStats();
            });
        }
    }

    loadStatistics() {
        const patients = CommonUtils.getStorageData('patients');
        const visits = CommonUtils.getStorageData('visits');
        const billings = CommonUtils.getStorageData('billings');
        const schedules = CommonUtils.getStorageData('schedules');

        // 今月のデータをフィルタ
        const now = new Date();
        const currentMonth = now.getMonth();
        const currentYear = now.getFullYear();

        const monthlyVisits = visits.filter(v => {
            const visitDate = new Date(v.date);
            return visitDate.getMonth() === currentMonth && 
                   visitDate.getFullYear() === currentYear;
        });

        const monthlyBillings = billings.filter(b => {
            const billingDate = new Date(b.date);
            return billingDate.getMonth() === currentMonth && 
                   billingDate.getFullYear() === currentYear;
        });

        const todaySchedules = schedules.filter(s => {
            const scheduleDate = new Date(s.date);
            const today = new Date();
            return scheduleDate.toDateString() === today.toDateString();
        });

        const totalBilling = monthlyBillings.reduce((sum, b) => sum + (b.amount || 0), 0);

        // 統計を表示
        this.updateStat('total-patients', patients.length);
        this.updateStat('monthly-visits', monthlyVisits.length);
        this.updateStat('monthly-billing', CommonUtils.formatCurrency(totalBilling));
        this.updateStat('today-schedule', todaySchedules.length);
    }

    updateStat(elementId, value) {
        const element = document.getElementById(elementId);
        if (element) {
            element.textContent = value;
        }
    }

    loadTodayAppointments() {
        const schedules = CommonUtils.getStorageData('schedules');
        const patients = CommonUtils.getStorageData('patients');
        const container = document.getElementById('today-appointments');

        const today = new Date();
        const todaySchedules = schedules.filter(s => {
            const scheduleDate = new Date(s.date);
            return scheduleDate.toDateString() === today.toDateString();
        }).sort((a, b) => a.time.localeCompare(b.time));

        if (todaySchedules.length === 0) {
            container.innerHTML = '<div class="empty-state"><p>本日の予定はありません</p></div>';
            return;
        }

        container.innerHTML = todaySchedules.map(schedule => {
            const patient = patients.find(p => p.id === schedule.patientId);
            const patientName = patient ? patient.name : '不明';

            return `
                <div class="appointment-item" style="padding: 12px; border-bottom: 1px solid var(--border-color);">
                    <div style="display: flex; justify-content: space-between; align-items: center;">
                        <div>
                            <div style="font-weight: 600;">${schedule.time} - ${patientName}</div>
                            <div style="font-size: 13px; color: var(--text-secondary);">${schedule.purpose || '訪問診療'}</div>
                        </div>
                        <span style="font-size: 12px; color: var(--text-secondary);">${schedule.duration || 30}分</span>
                    </div>
                </div>
            `;
        }).join('');
    }

    loadRecentVisits() {
        const visits = CommonUtils.getStorageData('visits');
        const patients = CommonUtils.getStorageData('patients');
        const container = document.getElementById('recent-visits');

        const recentVisits = visits
            .sort((a, b) => new Date(b.date) - new Date(a.date))
            .slice(0, 5);

        if (recentVisits.length === 0) {
            container.innerHTML = '<div class="empty-state"><p>訪問記録がありません</p></div>';
            return;
        }

        container.innerHTML = recentVisits.map(visit => {
            const patient = patients.find(p => p.id === visit.patientId);
            const patientName = patient ? patient.name : '不明';

            return `
                <div class="visit-item" style="padding: 12px; border-bottom: 1px solid var(--border-color);">
                    <div style="display: flex; justify-content: space-between; align-items: start;">
                        <div>
                            <div style="font-weight: 600;">${patientName}</div>
                            <div style="font-size: 13px; color: var(--text-secondary); margin-top: 4px;">
                                ${visit.treatment ? visit.treatment.substring(0, 50) + '...' : '診療内容なし'}
                            </div>
                        </div>
                        <span style="font-size: 12px; color: var(--text-secondary); white-space: nowrap; margin-left: 12px;">
                            ${CommonUtils.formatDate(visit.date)}
                        </span>
                    </div>
                </div>
            `;
        }).join('');
    }

    loadMonthlyStats() {
        const visits = CommonUtils.getStorageData('visits');
        const patients = CommonUtils.getStorageData('patients');
        const billings = CommonUtils.getStorageData('billings');
        const statsMonth = document.getElementById('stats-month').value;

        const now = new Date();
        let targetMonth = now.getMonth();
        let targetYear = now.getFullYear();

        if (statsMonth === 'last') {
            targetMonth = targetMonth - 1;
            if (targetMonth < 0) {
                targetMonth = 11;
                targetYear--;
            }
        }

        const monthlyVisits = visits.filter(v => {
            const visitDate = new Date(v.date);
            return visitDate.getMonth() === targetMonth && 
                   visitDate.getFullYear() === targetYear;
        });

        const monthlyPatients = patients.filter(p => {
            const createdDate = new Date(p.createdAt);
            return createdDate.getMonth() === targetMonth && 
                   createdDate.getFullYear() === targetYear;
        });

        const monthlyBillings = billings.filter(b => {
            const billingDate = new Date(b.date);
            return billingDate.getMonth() === targetMonth && 
                   billingDate.getFullYear() === targetYear;
        });

        const avgTime = monthlyVisits.length > 0
            ? Math.round(monthlyVisits.reduce((sum, v) => sum + (v.duration || 0), 0) / monthlyVisits.length)
            : 0;

        const billingRate = monthlyVisits.length > 0
            ? Math.round((monthlyBillings.length / monthlyVisits.length) * 100)
            : 0;

        document.getElementById('stat-visits').textContent = monthlyVisits.length + '回';
        document.getElementById('stat-new-patients').textContent = monthlyPatients.length + '名';
        document.getElementById('stat-avg-time').textContent = avgTime + '分';
        document.getElementById('stat-billing-rate').textContent = billingRate + '%';
    }
}

// 初期化
document.addEventListener('DOMContentLoaded', () => {
    new Dashboard();
});
