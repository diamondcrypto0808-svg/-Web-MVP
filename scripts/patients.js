// 患者管理機能
class PatientManager {
    constructor() {
        this.patients = CommonUtils.getStorageData('patients');
        this.currentEditId = null;
        this.init();
    }

    init() {
        this.renderPatients();
        this.setupEventListeners();
    }

    setupEventListeners() {
        const addPatientBtn = document.getElementById('add-patient-btn');
        const addFirstPatientBtn = document.getElementById('add-first-patient');
        const closeModalBtn = document.getElementById('close-modal');
        const cancelBtn = document.getElementById('cancel-btn');
        const patientForm = document.getElementById('patient-form');
        const searchInput = document.getElementById('search-input');
        const filterStatus = document.getElementById('filter-status');
        const filterSort = document.getElementById('filter-sort');
        const exportBtn = document.getElementById('export-btn');

        if (addPatientBtn) {
            addPatientBtn.addEventListener('click', () => this.openModal());
        }

        if (addFirstPatientBtn) {
            addFirstPatientBtn.addEventListener('click', () => this.openModal());
        }

        if (closeModalBtn) {
            closeModalBtn.addEventListener('click', () => this.closeModal());
        }

        if (cancelBtn) {
            cancelBtn.addEventListener('click', () => this.closeModal());
        }

        if (patientForm) {
            patientForm.addEventListener('submit', (e) => this.handleSubmit(e));
        }

        if (searchInput) {
            searchInput.addEventListener('input', () => this.renderPatients());
        }

        if (filterStatus) {
            filterStatus.addEventListener('change', () => this.renderPatients());
        }

        if (filterSort) {
            filterSort.addEventListener('change', () => this.renderPatients());
        }

        if (exportBtn) {
            exportBtn.addEventListener('click', () => this.exportPatients());
        }
    }

    openModal(patientId = null) {
        const modal = document.getElementById('patient-modal');
        const modalTitle = document.getElementById('modal-title');
        const form = document.getElementById('patient-form');

        if (patientId) {
            const patient = this.patients.find(p => p.id === patientId);
            if (patient) {
                this.currentEditId = patientId;
                modalTitle.textContent = '患者情報編集';
                this.fillForm(patient);
            }
        } else {
            this.currentEditId = null;
            modalTitle.textContent = '新規患者登録';
            form.reset();
        }

        modal.classList.add('active');
    }

    closeModal() {
        const modal = document.getElementById('patient-modal');
        modal.classList.remove('active');
        this.currentEditId = null;
    }

    fillForm(patient) {
        document.getElementById('patient-id').value = patient.patientId || '';
        document.getElementById('patient-name').value = patient.name || '';
        document.getElementById('patient-kana').value = patient.kana || '';
        document.getElementById('patient-birth').value = patient.birthDate || '';
        document.getElementById('patient-gender').value = patient.gender || '';
        document.getElementById('patient-phone').value = patient.phone || '';
        document.getElementById('patient-address').value = patient.address || '';
        document.getElementById('patient-insurance').value = patient.insurance || 'national';
        document.getElementById('patient-insurance-number').value = patient.insuranceNumber || '';
        document.getElementById('patient-medical-history').value = patient.medicalHistory || '';
        document.getElementById('patient-notes').value = patient.notes || '';
    }

    handleSubmit(e) {
        e.preventDefault();

        const patientData = {
            patientId: document.getElementById('patient-id').value,
            name: document.getElementById('patient-name').value,
            kana: document.getElementById('patient-kana').value,
            birthDate: document.getElementById('patient-birth').value,
            gender: document.getElementById('patient-gender').value,
            phone: document.getElementById('patient-phone').value,
            address: document.getElementById('patient-address').value,
            insurance: document.getElementById('patient-insurance').value,
            insuranceNumber: document.getElementById('patient-insurance-number').value,
            medicalHistory: document.getElementById('patient-medical-history').value,
            notes: document.getElementById('patient-notes').value,
            status: 'active'
        };

        if (this.currentEditId) {
            // 編集
            const index = this.patients.findIndex(p => p.id === this.currentEditId);
            if (index !== -1) {
                this.patients[index] = { ...this.patients[index], ...patientData };
                CommonUtils.showNotification('患者情報を更新しました');
            }
        } else {
            // 新規登録
            patientData.id = CommonUtils.generateId('patient');
            patientData.createdAt = new Date().toISOString();
            patientData.lastVisit = null;
            this.patients.push(patientData);
            CommonUtils.showNotification('患者を登録しました');
        }

        CommonUtils.setStorageData('patients', this.patients);
        this.renderPatients();
        this.closeModal();
    }

    renderPatients() {
        const tbody = document.getElementById('patients-table-body');
        const searchTerm = document.getElementById('search-input').value.toLowerCase();
        const filterStatus = document.getElementById('filter-status').value;
        const filterSort = document.getElementById('filter-sort').value;

        let filteredPatients = this.patients.filter(patient => {
            const matchesSearch = 
                patient.name.toLowerCase().includes(searchTerm) ||
                patient.patientId.toLowerCase().includes(searchTerm) ||
                patient.address.toLowerCase().includes(searchTerm);
            
            const matchesStatus = filterStatus === 'all' || patient.status === filterStatus;

            return matchesSearch && matchesStatus;
        });

        // ソート
        filteredPatients.sort((a, b) => {
            if (filterSort === 'name') {
                return a.kana.localeCompare(b.kana);
            } else if (filterSort === 'date') {
                return new Date(b.createdAt) - new Date(a.createdAt);
            } else if (filterSort === 'visit') {
                const aDate = a.lastVisit ? new Date(a.lastVisit) : new Date(0);
                const bDate = b.lastVisit ? new Date(b.lastVisit) : new Date(0);
                return bDate - aDate;
            }
            return 0;
        });

        if (filteredPatients.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="9" class="empty-state">
                        <p>患者データがありません</p>
                        <button class="btn btn-primary" id="add-first-patient">最初の患者を登録</button>
                    </td>
                </tr>
            `;
            document.getElementById('add-first-patient')?.addEventListener('click', () => this.openModal());
            return;
        }

        tbody.innerHTML = filteredPatients.map(patient => {
            const age = CommonUtils.calculateAge(patient.birthDate);
            const lastVisit = patient.lastVisit ? CommonUtils.formatDate(patient.lastVisit) : '未訪問';
            const statusClass = patient.status === 'active' ? 'status-active' : 'status-inactive';
            const statusText = patient.status === 'active' ? '通院中' : '休止中';

            return `
                <tr>
                    <td>${patient.patientId}</td>
                    <td>${patient.name}</td>
                    <td>${CommonUtils.formatDate(patient.birthDate)}</td>
                    <td>${age}歳</td>
                    <td>${patient.address}</td>
                    <td>${patient.phone}</td>
                    <td>${lastVisit}</td>
                    <td><span class="status-badge ${statusClass}">${statusText}</span></td>
                    <td>
                        <button class="btn btn-secondary" style="padding: 6px 12px; font-size: 12px;" onclick="patientManager.openModal('${patient.id}')">編集</button>
                        <button class="btn btn-danger" style="padding: 6px 12px; font-size: 12px;" onclick="patientManager.deletePatient('${patient.id}')">削除</button>
                    </td>
                </tr>
            `;
        }).join('');
    }

    deletePatient(patientId) {
        if (CommonUtils.confirmAction('この患者を削除しますか？')) {
            this.patients = this.patients.filter(p => p.id !== patientId);
            CommonUtils.setStorageData('patients', this.patients);
            this.renderPatients();
            CommonUtils.showNotification('患者を削除しました');
        }
    }

    exportPatients() {
        const exportData = this.patients.map(p => ({
            '患者ID': p.patientId,
            '患者名': p.name,
            'フリガナ': p.kana,
            '生年月日': p.birthDate,
            '性別': p.gender,
            '電話番号': p.phone,
            '住所': p.address,
            '保険種別': p.insurance,
            '保険証番号': p.insuranceNumber,
            'ステータス': p.status
        }));

        CommonUtils.exportToCSV(exportData, '患者リスト.csv');
        CommonUtils.showNotification('患者データをエクスポートしました');
    }
}

// グローバルインスタンス
let patientManager;

document.addEventListener('DOMContentLoaded', () => {
    patientManager = new PatientManager();
});
