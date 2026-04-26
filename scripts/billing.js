// 算定管理機能
class BillingManager {
    constructor() {
        this.billings = CommonUtils.getStorageData('billings');
        this.patients = CommonUtils.getStorageData('patients');
        this.visits = CommonUtils.getStorageData('visits');
        this.currentEditId = null;
        this.init();
    }

    init() {
        this.renderBillings();
        this.updateSummary();
        this.setupEventListeners();
        this.loadPatientOptions();
        this.setupBillingCalculation();
    }

    setupEventListeners() {
        const addBillingBtn = document.getElementById('add-billing-btn');
        const addFirstBillingBtn = document.getElementById('add-first-billing');
        const closeModalBtn = document.getElementById('close-billing-modal');
        const cancelBtn = document.getElementById('cancel-billing-btn');
        const billingForm = document.getElementById('billing-form');
        const searchInput = document.getElementById('search-billing');
        const filterMonth = document.getElementById('filter-month');
        const filterStatus = document.getElementById('filter-status');
        const exportBtn = document.getElementById('export-billing-btn');

        if (addBillingBtn) {
            addBillingBtn.addEventListener('click', () => this.openModal());
        }

        if (addFirstBillingBtn) {
            addFirstBillingBtn.addEventListener('click', () => this.openModal());
        }

        if (closeModalBtn) {
            closeModalBtn.addEventListener('click', () => this.closeModal());
        }

        if (cancelBtn) {
            cancelBtn.addEventListener('click', () => this.closeModal());
        }

        if (billingForm) {
            billingForm.addEventListener('submit', (e) => this.handleSubmit(e));
        }

        if (searchInput) {
            searchInput.addEventListener('input', () => this.renderBillings());
        }

        if (filterMonth) {
            const now = new Date();
            filterMonth.value = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
            filterMonth.addEventListener('change', () => {
                this.renderBillings();
                this.updateSummary();
            });
        }

        if (filterStatus) {
            filterStatus.addEventListener('change', () => this.renderBillings());
        }

        if (exportBtn) {
            exportBtn.addEventListener('click', () => this.exportBillings());
        }
    }

    setupBillingCalculation() {
        const pointsInput = document.getElementById('billing-points');
        const quantityInput = document.getElementById('billing-quantity');
        const amountInput = document.getElementById('billing-amount');

        const calculateAmount = () => {
            const points = parseInt(pointsInput.value) || 0;
            const quantity = parseInt(quantityInput.value) || 1;
            const amount = points * 10 * quantity; // 1点=10円
            amountInput.value = amount;
        };

        if (pointsInput) {
            pointsInput.addEventListener('input', calculateAmount);
        }

        if (quantityInput) {
            quantityInput.addEventListener('input', calculateAmount);
        }
    }

    loadPatientOptions() {
        const select = document.getElementById('billing-patient');
        if (!select) return;

        select.innerHTML = '<option value="">患者を選択</option>' +
            this.patients.map(p => `<option value="${p.id}">${p.name}</option>`).join('');
    }

    openModal(billingId = null) {
        const modal = document.getElementById('billing-modal');
        const modalTitle = document.getElementById('billing-modal-title');
        const form = document.getElementById('billing-form');

        if (billingId) {
            const billing = this.billings.find(b => b.id === billingId);
            if (billing) {
                this.currentEditId = billingId;
                modalTitle.textContent = '算定編集';
                this.fillForm(billing);
            }
        } else {
            this.currentEditId = null;
            modalTitle.textContent = '新規算定登録';
            form.reset();
            document.getElementById('billing-date').value = new Date().toISOString().split('T')[0];
            document.getElementById('billing-quantity').value = 1;
        }

        modal.classList.add('active');
    }

    closeModal() {
        const modal = document.getElementById('billing-modal');
        modal.classList.remove('active');
        this.currentEditId = null;
    }

    fillForm(billing) {
        document.getElementById('billing-patient').value = billing.patientId || '';
        document.getElementById('billing-date').value = billing.date || '';
        document.getElementById('billing-visit').value = billing.visitId || '';
        document.getElementById('billing-category').value = billing.category || '';
        document.getElementById('billing-code').value = billing.code || '';
        document.getElementById('billing-points').value = billing.points || '';
        document.getElementById('billing-quantity').value = billing.quantity || 1;
        document.getElementById('billing-amount').value = billing.amount || '';
        document.getElementById('billing-description').value = billing.description || '';
        document.getElementById('billing-notes').value = billing.notes || '';
        document.getElementById('billing-status').value = billing.status || 'pending';
    }

    handleSubmit(e) {
        e.preventDefault();

        const billingData = {
            patientId: document.getElementById('billing-patient').value,
            date: document.getElementById('billing-date').value,
            visitId: document.getElementById('billing-visit').value || null,
            category: document.getElementById('billing-category').value,
            code: document.getElementById('billing-code').value,
            points: parseInt(document.getElementById('billing-points').value),
            quantity: parseInt(document.getElementById('billing-quantity').value) || 1,
            amount: parseInt(document.getElementById('billing-amount').value),
            description: document.getElementById('billing-description').value,
            notes: document.getElementById('billing-notes').value,
            status: document.getElementById('billing-status').value
        };

        if (this.currentEditId) {
            // 編集
            const index = this.billings.findIndex(b => b.id === this.currentEditId);
            if (index !== -1) {
                this.billings[index] = { ...this.billings[index], ...billingData };
                CommonUtils.showNotification('算定情報を更新しました');
            }
        } else {
            // 新規登録
            billingData.id = CommonUtils.generateId('billing');
            billingData.createdAt = new Date().toISOString();
            this.billings.push(billingData);
            CommonUtils.showNotification('算定を登録しました');
        }

        CommonUtils.setStorageData('billings', this.billings);
        this.renderBillings();
        this.updateSummary();
        this.closeModal();
    }

    renderBillings() {
        const tbody = document.getElementById('billing-table-body');
        const searchTerm = document.getElementById('search-billing').value.toLowerCase();
        const filterMonth = document.getElementById('filter-month').value;
        const filterStatus = document.getElementById('filter-status').value;

        let filteredBillings = this.billings.filter(billing => {
            const patient = this.patients.find(p => p.id === billing.patientId);
            const patientName = patient ? patient.name : '';
            
            const matchesSearch = 
                patientName.toLowerCase().includes(searchTerm) ||
                (billing.code && billing.code.toLowerCase().includes(searchTerm));
            
            const matchesMonth = !filterMonth || billing.date.startsWith(filterMonth);
            const matchesStatus = filterStatus === 'all' || billing.status === filterStatus;

            return matchesSearch && matchesMonth && matchesStatus;
        });

        // 日付順にソート（新しい順）
        filteredBillings.sort((a, b) => new Date(b.date) - new Date(a.date));

        if (filteredBillings.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="8" class="empty-state">
                        <p>算定データがありません</p>
                        <button class="btn btn-primary" id="add-first-billing">最初の算定を登録</button>
                    </td>
                </tr>
            `;
            document.getElementById('add-first-billing')?.addEventListener('click', () => this.openModal());
            return;
        }

        tbody.innerHTML = filteredBillings.map(billing => {
            const patient = this.patients.find(p => p.id === billing.patientId);
            const patientName = patient ? patient.name : '不明';

            const statusLabels = {
                'pending': '未請求',
                'billed': '請求済み',
                'paid': '入金済み'
            };
            const statusLabel = statusLabels[billing.status] || billing.status;
            const statusClass = billing.status === 'paid' ? 'status-active' : 
                               billing.status === 'billed' ? 'status-inactive' : 'status-pending';

            return `
                <tr>
                    <td>${CommonUtils.formatDate(billing.date)}</td>
                    <td>${patientName}</td>
                    <td>${billing.description ? billing.description.substring(0, 30) + '...' : '-'}</td>
                    <td>${billing.code}</td>
                    <td>${billing.points}点</td>
                    <td>${CommonUtils.formatCurrency(billing.amount)}</td>
                    <td><span class="status-badge ${statusClass}">${statusLabel}</span></td>
                    <td>
                        <button class="btn btn-secondary" style="padding: 6px 12px; font-size: 12px;" onclick="billingManager.openModal('${billing.id}')">編集</button>
                        <button class="btn btn-danger" style="padding: 6px 12px; font-size: 12px;" onclick="billingManager.deleteBilling('${billing.id}')">削除</button>
                    </td>
                </tr>
            `;
        }).join('');
    }

    updateSummary() {
        const filterMonth = document.getElementById('filter-month').value;
        
        const monthlyBillings = this.billings.filter(b => 
            !filterMonth || b.date.startsWith(filterMonth)
        );

        const totalAmount = monthlyBillings.reduce((sum, b) => sum + (b.amount || 0), 0);
        const billedAmount = monthlyBillings
            .filter(b => b.status === 'billed' || b.status === 'paid')
            .reduce((sum, b) => sum + (b.amount || 0), 0);
        const unbilledAmount = monthlyBillings
            .filter(b => b.status === 'pending')
            .reduce((sum, b) => sum + (b.amount || 0), 0);

        document.getElementById('total-amount').textContent = CommonUtils.formatCurrency(totalAmount);
        document.getElementById('billed-amount').textContent = CommonUtils.formatCurrency(billedAmount);
        document.getElementById('unbilled-amount').textContent = CommonUtils.formatCurrency(unbilledAmount);
        document.getElementById('billing-count').textContent = monthlyBillings.length + '件';
    }

    deleteBilling(billingId) {
        if (CommonUtils.confirmAction('この算定を削除しますか？')) {
            this.billings = this.billings.filter(b => b.id !== billingId);
            CommonUtils.setStorageData('billings', this.billings);
            this.renderBillings();
            this.updateSummary();
            CommonUtils.showNotification('算定を削除しました');
        }
    }

    exportBillings() {
        const exportData = this.billings.map(b => {
            const patient = this.patients.find(p => p.id === b.patientId);
            return {
                '算定日': b.date,
                '患者名': patient ? patient.name : '不明',
                '算定コード': b.code,
                '点数': b.points,
                '回数': b.quantity,
                '金額': b.amount,
                'ステータス': b.status
            };
        });

        CommonUtils.exportToCSV(exportData, '算定データ.csv');
        CommonUtils.showNotification('算定データをエクスポートしました');
    }
}

// グローバルインスタンス
let billingManager;

document.addEventListener('DOMContentLoaded', () => {
    billingManager = new BillingManager();
});
