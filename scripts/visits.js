// 訪問記録機能
class VisitManager {
    constructor() {
        this.visits = CommonUtils.getStorageData('visits');
        this.patients = CommonUtils.getStorageData('patients');
        this.currentEditId = null;
        this.init();
    }

    init() {
        this.renderVisits();
        this.setupEventListeners();
        this.loadPatientOptions();
    }

    setupEventListeners() {
        const addVisitBtn = document.getElementById('add-visit-btn');
        const addFirstVisitBtn = document.getElementById('add-first-visit');
        const closeModalBtn = document.getElementById('close-visit-modal');
        const cancelBtn = document.getElementById('cancel-visit-btn');
        const visitForm = document.getElementById('visit-form');
        const searchInput = document.getElementById('search-visits');
        const filterDateFrom = document.getElementById('filter-date-from');
        const filterDateTo = document.getElementById('filter-date-to');
        const filterVisitType = document.getElementById('filter-visit-type');
        const exportBtn = document.getElementById('export-visits-btn');

        if (addVisitBtn) {
            addVisitBtn.addEventListener('click', () => this.openModal());
        }

        if (addFirstVisitBtn) {
            addFirstVisitBtn.addEventListener('click', () => this.openModal());
        }

        if (closeModalBtn) {
            closeModalBtn.addEventListener('click', () => this.closeModal());
        }

        if (cancelBtn) {
            cancelBtn.addEventListener('click', () => this.closeModal());
        }

        if (visitForm) {
            visitForm.addEventListener('submit', (e) => this.handleSubmit(e));
        }

        if (searchInput) {
            searchInput.addEventListener('input', () => this.renderVisits());
        }

        if (filterDateFrom) {
            filterDateFrom.addEventListener('change', () => this.renderVisits());
        }

        if (filterDateTo) {
            filterDateTo.addEventListener('change', () => this.renderVisits());
        }

        if (filterVisitType) {
            filterVisitType.addEventListener('change', () => this.renderVisits());
        }

        if (exportBtn) {
            exportBtn.addEventListener('click', () => this.exportVisits());
        }
    }

    loadPatientOptions() {
        const select = document.getElementById('visit-patient');
        if (!select) return;

        select.innerHTML = '<option value="">患者を選択</option>' +
            this.patients.map(p => `<option value="${p.id}">${p.name}</option>`).join('');
    }

    openModal(visitId = null) {
        const modal = document.getElementById('visit-modal');
        const modalTitle = document.getElementById('visit-modal-title');
        const form = document.getElementById('visit-form');

        if (visitId) {
            const visit = this.visits.find(v => v.id === visitId);
            if (visit) {
                this.currentEditId = visitId;
                modalTitle.textContent = '訪問記録編集';
                this.fillForm(visit);
            }
        } else {
            this.currentEditId = null;
            modalTitle.textContent = '新規訪問記録';
            form.reset();
            // デフォルト値を設定
            document.getElementById('visit-date').value = new Date().toISOString().split('T')[0];
        }

        modal.classList.add('active');
    }

    closeModal() {
        const modal = document.getElementById('visit-modal');
        modal.classList.remove('active');
        this.currentEditId = null;
    }

    fillForm(visit) {
        document.getElementById('visit-patient').value = visit.patientId || '';
        document.getElementById('visit-date').value = visit.date || '';
        document.getElementById('visit-time').value = visit.time || '';
        document.getElementById('visit-duration').value = visit.duration || '';
        document.getElementById('visit-type').value = visit.type || '';
        document.getElementById('visit-staff').value = visit.staff || '';
        document.getElementById('visit-chief-complaint').value = visit.chiefComplaint || '';
        document.getElementById('visit-treatment').value = visit.treatment || '';
        document.getElementById('visit-findings').value = visit.findings || '';
        document.getElementById('visit-plan').value = visit.plan || '';
        document.getElementById('visit-notes').value = visit.notes || '';
    }

    handleSubmit(e) {
        e.preventDefault();

        const visitData = {
            patientId: document.getElementById('visit-patient').value,
            date: document.getElementById('visit-date').value,
            time: document.getElementById('visit-time').value,
            duration: parseInt(document.getElementById('visit-duration').value) || 30,
            type: document.getElementById('visit-type').value,
            staff: document.getElementById('visit-staff').value,
            chiefComplaint: document.getElementById('visit-chief-complaint').value,
            treatment: document.getElementById('visit-treatment').value,
            findings: document.getElementById('visit-findings').value,
            plan: document.getElementById('visit-plan').value,
            notes: document.getElementById('visit-notes').value,
            billingStatus: 'pending'
        };

        if (this.currentEditId) {
            // 編集
            const index = this.visits.findIndex(v => v.id === this.currentEditId);
            if (index !== -1) {
                this.visits[index] = { ...this.visits[index], ...visitData };
                CommonUtils.showNotification('訪問記録を更新しました');
            }
        } else {
            // 新規登録
            visitData.id = CommonUtils.generateId('visit');
            visitData.createdAt = new Date().toISOString();
            this.visits.push(visitData);
            
            // 患者の最終訪問日を更新
            const patientIndex = this.patients.findIndex(p => p.id === visitData.patientId);
            if (patientIndex !== -1) {
                this.patients[patientIndex].lastVisit = visitData.date;
                CommonUtils.setStorageData('patients', this.patients);
            }
            
            CommonUtils.showNotification('訪問記録を登録しました');
        }

        CommonUtils.setStorageData('visits', this.visits);
        this.renderVisits();
        this.closeModal();
    }

    renderVisits() {
        const tbody = document.getElementById('visits-table-body');
        const searchTerm = document.getElementById('search-visits').value.toLowerCase();
        const filterDateFrom = document.getElementById('filter-date-from').value;
        const filterDateTo = document.getElementById('filter-date-to').value;
        const filterType = document.getElementById('filter-visit-type').value;

        let filteredVisits = this.visits.filter(visit => {
            const patient = this.patients.find(p => p.id === visit.patientId);
            const patientName = patient ? patient.name : '';
            
            const matchesSearch = 
                patientName.toLowerCase().includes(searchTerm) ||
                (visit.treatment && visit.treatment.toLowerCase().includes(searchTerm));
            
            const matchesDateFrom = !filterDateFrom || visit.date >= filterDateFrom;
            const matchesDateTo = !filterDateTo || visit.date <= filterDateTo;
            const matchesType = filterType === 'all' || visit.type === filterType;

            return matchesSearch && matchesDateFrom && matchesDateTo && matchesType;
        });

        // 日付順にソート（新しい順）
        filteredVisits.sort((a, b) => {
            const dateCompare = new Date(b.date) - new Date(a.date);
            if (dateCompare !== 0) return dateCompare;
            return b.time.localeCompare(a.time);
        });

        if (filteredVisits.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="8" class="empty-state">
                        <p>訪問記録がありません</p>
                        <button class="btn btn-primary" id="add-first-visit">最初の訪問記録を作成</button>
                    </td>
                </tr>
            `;
            document.getElementById('add-first-visit')?.addEventListener('click', () => this.openModal());
            return;
        }

        tbody.innerHTML = filteredVisits.map(visit => {
            const patient = this.patients.find(p => p.id === visit.patientId);
            const patientName = patient ? patient.name : '不明';
            
            const typeLabels = {
                'initial': '初診',
                'regular': '定期訪問',
                'emergency': '緊急訪問'
            };
            const typeLabel = typeLabels[visit.type] || visit.type;

            const billingStatusLabels = {
                'pending': '未算定',
                'completed': '算定済み'
            };
            const billingStatus = billingStatusLabels[visit.billingStatus] || '未算定';
            const billingClass = visit.billingStatus === 'completed' ? 'status-active' : 'status-pending';

            return `
                <tr>
                    <td>${CommonUtils.formatDate(visit.date)}</td>
                    <td>${patientName}</td>
                    <td>${typeLabel}</td>
                    <td>${visit.treatment ? visit.treatment.substring(0, 40) + '...' : '-'}</td>
                    <td>${visit.staff}</td>
                    <td>${visit.duration}分</td>
                    <td><span class="status-badge ${billingClass}">${billingStatus}</span></td>
                    <td>
                        <button class="btn btn-secondary" style="padding: 6px 12px; font-size: 12px;" onclick="visitManager.openModal('${visit.id}')">編集</button>
                        <button class="btn btn-danger" style="padding: 6px 12px; font-size: 12px;" onclick="visitManager.deleteVisit('${visit.id}')">削除</button>
                    </td>
                </tr>
            `;
        }).join('');
    }

    deleteVisit(visitId) {
        if (CommonUtils.confirmAction('この訪問記録を削除しますか？')) {
            this.visits = this.visits.filter(v => v.id !== visitId);
            CommonUtils.setStorageData('visits', this.visits);
            this.renderVisits();
            CommonUtils.showNotification('訪問記録を削除しました');
        }
    }

    exportVisits() {
        const exportData = this.visits.map(v => {
            const patient = this.patients.find(p => p.id === v.patientId);
            return {
                '訪問日': v.date,
                '訪問時刻': v.time,
                '患者名': patient ? patient.name : '不明',
                '訪問種別': v.type,
                '診療内容': v.treatment,
                '担当者': v.staff,
                '所要時間': v.duration + '分'
            };
        });

        CommonUtils.exportToCSV(exportData, '訪問記録.csv');
        CommonUtils.showNotification('訪問記録をエクスポートしました');
    }
}

// グローバルインスタンス
let visitManager;

document.addEventListener('DOMContentLoaded', () => {
    visitManager = new VisitManager();
});
