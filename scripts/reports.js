// レポート機能
class ReportsManager {
    constructor() {
        this.patients = CommonUtils.getStorageData('patients');
        this.visits = CommonUtils.getStorageData('visits');
        this.billings = CommonUtils.getStorageData('billings');
        this.init();
    }

    init() {
        this.setDefaultDates();
        this.generateReport();
        this.setupEventListeners();
    }

    setDefaultDates() {
        const now = new Date();
        const firstDay = new Date(now.getFullYear(), now.getMonth(), 1);
        const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0);

        document.getElementById('report-start-date').value = firstDay.toISOString().split('T')[0];
        document.getElementById('report-end-date').value = lastDay.toISOString().split('T')[0];
    }

    setupEventListeners() {
        const generateBtn = document.getElementById('generate-report-btn');
        const exportBtn = document.getElementById('export-report-btn');

        if (generateBtn) {
            generateBtn.addEventListener('click', () => this.generateReport());
        }

        if (exportBtn) {
            exportBtn.addEventListener('click', () => this.exportReport());
        }
    }

    generateReport() {
        const startDate = document.getElementById('report-start-date').value;
        const endDate = document.getElementById('report-end-date').value;

        if (!startDate || !endDate) {
            CommonUtils.showNotification('期間を指定してください');
            return;
        }

        const filteredVisits = this.visits.filter(v => 
            v.date >= startDate && v.date <= endDate
        );

        const filteredBillings = this.billings.filter(b => 
            b.date >= startDate && b.date <= endDate
        );

        this.renderVisitsChart(filteredVisits);
        this.renderBillingChart(filteredBillings);
        this.renderPatientStats(filteredVisits, filteredBillings);
        this.renderTreatmentStats(filteredVisits);
        this.renderMonthlySummary(filteredVisits, filteredBillings);

        CommonUtils.showNotification('レポートを生成しました');
    }

    renderVisitsChart(visits) {
        const canvas = document.getElementById('visits-chart');
        if (!canvas) return;

        // 簡易的なチャート表示（実際のプロジェクトではChart.jsなどを使用）
        const ctx = canvas.getContext('2d');
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = '#6C757D';
        ctx.font = '14px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`訪問回数: ${visits.length}回`, canvas.width / 2, canvas.height / 2);
    }

    renderBillingChart(billings) {
        const canvas = document.getElementById('billing-chart');
        if (!canvas) return;

        const totalAmount = billings.reduce((sum, b) => sum + (b.amount || 0), 0);

        const ctx = canvas.getContext('2d');
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = '#6C757D';
        ctx.font = '14px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`総算定額: ${CommonUtils.formatCurrency(totalAmount)}`, canvas.width / 2, canvas.height / 2);
    }

    renderPatientStats(visits, billings) {
        const tbody = document.getElementById('patient-stats-body');
        if (!tbody) return;

        const patientStats = {};

        visits.forEach(visit => {
            if (!patientStats[visit.patientId]) {
                patientStats[visit.patientId] = {
                    visitCount: 0,
                    lastVisit: visit.date,
                    totalBilling: 0,
                    totalDuration: 0
                };
            }

            patientStats[visit.patientId].visitCount++;
            patientStats[visit.patientId].totalDuration += visit.duration || 0;
            
            if (visit.date > patientStats[visit.patientId].lastVisit) {
                patientStats[visit.patientId].lastVisit = visit.date;
            }
        });

        billings.forEach(billing => {
            if (patientStats[billing.patientId]) {
                patientStats[billing.patientId].totalBilling += billing.amount || 0;
            }
        });

        const statsArray = Object.entries(patientStats).map(([patientId, stats]) => {
            const patient = this.patients.find(p => p.id === patientId);
            return {
                patientId,
                patientName: patient ? patient.name : '不明',
                ...stats,
                avgDuration: stats.visitCount > 0 ? Math.round(stats.totalDuration / stats.visitCount) : 0
            };
        });

        statsArray.sort((a, b) => b.visitCount - a.visitCount);

        if (statsArray.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="5" class="empty-state">
                        <p>データがありません</p>
                    </td>
                </tr>
            `;
            return;
        }

        tbody.innerHTML = statsArray.map(stat => `
            <tr>
                <td>${stat.patientName}</td>
                <td>${stat.visitCount}回</td>
                <td>${CommonUtils.formatDate(stat.lastVisit)}</td>
                <td>${CommonUtils.formatCurrency(stat.totalBilling)}</td>
                <td>${stat.avgDuration}分</td>
            </tr>
        `).join('');
    }

    renderTreatmentStats(visits) {
        const container = document.getElementById('treatment-stats');
        if (!container) return;

        const treatmentTypes = {};

        visits.forEach(visit => {
            const type = visit.type || 'その他';
            treatmentTypes[type] = (treatmentTypes[type] || 0) + 1;
        });

        const statsArray = Object.entries(treatmentTypes).map(([type, count]) => ({
            type,
            count
        }));

        statsArray.sort((a, b) => b.count - a.count);

        if (statsArray.length === 0) {
            container.innerHTML = '<div class="empty-state"><p>データがありません</p></div>';
            return;
        }

        const typeLabels = {
            'initial': '初診',
            'regular': '定期訪問',
            'emergency': '緊急訪問'
        };

        container.innerHTML = statsArray.map(stat => `
            <div style="display: flex; justify-content: space-between; padding: 12px; border-bottom: 1px solid var(--border-color);">
                <span>${typeLabels[stat.type] || stat.type}</span>
                <span style="font-weight: 600;">${stat.count}回</span>
            </div>
        `).join('');
    }

    renderMonthlySummary(visits, billings) {
        const totalVisits = visits.length;
        const totalBilling = billings.reduce((sum, b) => sum + (b.amount || 0), 0);
        const avgTime = visits.length > 0
            ? Math.round(visits.reduce((sum, v) => sum + (v.duration || 0), 0) / visits.length)
            : 0;

        const startDate = document.getElementById('report-start-date').value;
        const newPatients = this.patients.filter(p => {
            const createdDate = p.createdAt ? p.createdAt.split('T')[0] : '';
            return createdDate >= startDate;
        }).length;

        document.getElementById('summary-visits').textContent = totalVisits + '回';
        document.getElementById('summary-billing').textContent = CommonUtils.formatCurrency(totalBilling);
        document.getElementById('summary-avg-time').textContent = avgTime + '分';
        document.getElementById('summary-new-patients').textContent = newPatients + '名';
    }

    exportReport() {
        const startDate = document.getElementById('report-start-date').value;
        const endDate = document.getElementById('report-end-date').value;

        const reportData = {
            period: `${startDate} 〜 ${endDate}`,
            summary: {
                totalVisits: document.getElementById('summary-visits').textContent,
                totalBilling: document.getElementById('summary-billing').textContent,
                avgTime: document.getElementById('summary-avg-time').textContent,
                newPatients: document.getElementById('summary-new-patients').textContent
            },
            generatedAt: new Date().toISOString()
        };

        const dataStr = JSON.stringify(reportData, null, 2);
        const blob = new Blob([dataStr], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `report-${startDate}-${endDate}.json`;
        link.click();
        URL.revokeObjectURL(url);

        CommonUtils.showNotification('レポートをエクスポートしました');
    }
}

// 初期化
document.addEventListener('DOMContentLoaded', () => {
    new ReportsManager();
});
