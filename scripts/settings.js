// 設定機能
class SettingsManager {
    constructor() {
        this.init();
    }

    init() {
        this.setupTabs();
        this.loadSettings();
        this.setupEventListeners();
    }

    setupTabs() {
        const tabBtns = document.querySelectorAll('.settings-tab');
        const panels = document.querySelectorAll('.settings-panel');

        tabBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                const targetPanel = btn.dataset.tab;
                
                tabBtns.forEach(b => b.classList.remove('active'));
                panels.forEach(p => p.classList.remove('active'));
                
                btn.classList.add('active');
                document.getElementById(`${targetPanel}-panel`).classList.add('active');
            });
        });
    }

    loadSettings() {
        const session = CommonUtils.getSession();
        if (session) {
            document.getElementById('profile-name').value = session.name || '';
            document.getElementById('profile-email').value = session.email || '';
        }

        const settings = CommonUtils.getStorageData('settings')[0] || {};
        
        if (settings.clinic) {
            document.getElementById('clinic-name').value = settings.clinic.name || '';
            document.getElementById('clinic-address').value = settings.clinic.address || '';
            document.getElementById('clinic-phone').value = settings.clinic.phone || '';
            document.getElementById('clinic-fax').value = settings.clinic.fax || '';
            document.getElementById('clinic-code').value = settings.clinic.code || '';
            document.getElementById('clinic-director').value = settings.clinic.director || '';
        }

        if (settings.system) {
            document.getElementById('system-timezone').value = settings.system.timezone || 'Asia/Tokyo';
            document.getElementById('system-date-format').value = settings.system.dateFormat || 'YYYY/MM/DD';
            document.getElementById('system-default-duration').value = settings.system.defaultDuration || 30;
            document.getElementById('system-notifications').checked = settings.system.notifications !== false;
            document.getElementById('system-auto-backup').checked = settings.system.autoBackup !== false;
        }
    }

    setupEventListeners() {
        const profileForm = document.getElementById('profile-form');
        const clinicForm = document.getElementById('clinic-form');
        const systemForm = document.getElementById('system-form');
        const passwordForm = document.getElementById('password-form');
        const exportDataBtn = document.getElementById('export-data-btn');
        const importDataBtn = document.getElementById('import-data-btn');
        const deleteAccountBtn = document.getElementById('delete-account-btn');

        if (profileForm) {
            profileForm.addEventListener('submit', (e) => this.handleProfileSubmit(e));
        }

        if (clinicForm) {
            clinicForm.addEventListener('submit', (e) => this.handleClinicSubmit(e));
        }

        if (systemForm) {
            systemForm.addEventListener('submit', (e) => this.handleSystemSubmit(e));
        }

        if (passwordForm) {
            passwordForm.addEventListener('submit', (e) => this.handlePasswordSubmit(e));
        }

        if (exportDataBtn) {
            exportDataBtn.addEventListener('click', () => this.exportAllData());
        }

        if (importDataBtn) {
            importDataBtn.addEventListener('click', () => this.importData());
        }

        if (deleteAccountBtn) {
            deleteAccountBtn.addEventListener('click', () => this.deleteAccount());
        }
    }

    handleProfileSubmit(e) {
        e.preventDefault();

        const session = CommonUtils.getSession();
        if (!session) return;

        const name = document.getElementById('profile-name').value;
        const email = document.getElementById('profile-email').value;
        const phone = document.getElementById('profile-phone').value;
        const role = document.getElementById('profile-role').value;

        // セッション更新
        session.name = name;
        session.email = email;

        if (session.rememberMe) {
            localStorage.setItem('auth_session', JSON.stringify(session));
        } else {
            sessionStorage.setItem('auth_session', JSON.stringify(session));
        }

        // ユーザー情報更新
        const users = JSON.parse(localStorage.getItem('users') || '[]');
        const userIndex = users.findIndex(u => u.id === session.userId);
        if (userIndex !== -1) {
            users[userIndex].name = name;
            users[userIndex].email = email;
            users[userIndex].phone = phone;
            users[userIndex].role = role;
            localStorage.setItem('users', JSON.stringify(users));
        }

        CommonUtils.updateUserInfo();
        CommonUtils.showNotification('プロフィールを更新しました');
    }

    handleClinicSubmit(e) {
        e.preventDefault();

        const clinicData = {
            name: document.getElementById('clinic-name').value,
            address: document.getElementById('clinic-address').value,
            phone: document.getElementById('clinic-phone').value,
            fax: document.getElementById('clinic-fax').value,
            code: document.getElementById('clinic-code').value,
            director: document.getElementById('clinic-director').value
        };

        const settings = CommonUtils.getStorageData('settings')[0] || {};
        settings.clinic = clinicData;
        CommonUtils.setStorageData('settings', [settings]);

        // セッション更新
        const session = CommonUtils.getSession();
        if (session) {
            session.clinic = clinicData.name;
            if (session.rememberMe) {
                localStorage.setItem('auth_session', JSON.stringify(session));
            } else {
                sessionStorage.setItem('auth_session', JSON.stringify(session));
            }
            CommonUtils.updateUserInfo();
        }

        CommonUtils.showNotification('医院情報を更新しました');
    }

    handleSystemSubmit(e) {
        e.preventDefault();

        const systemData = {
            timezone: document.getElementById('system-timezone').value,
            dateFormat: document.getElementById('system-date-format').value,
            defaultDuration: parseInt(document.getElementById('system-default-duration').value),
            notifications: document.getElementById('system-notifications').checked,
            autoBackup: document.getElementById('system-auto-backup').checked
        };

        const settings = CommonUtils.getStorageData('settings')[0] || {};
        settings.system = systemData;
        CommonUtils.setStorageData('settings', [settings]);

        CommonUtils.showNotification('システム設定を更新しました');
    }

    handlePasswordSubmit(e) {
        e.preventDefault();

        const currentPassword = document.getElementById('current-password').value;
        const newPassword = document.getElementById('new-password').value;
        const confirmPassword = document.getElementById('confirm-password').value;

        if (newPassword.length < 8) {
            CommonUtils.showNotification('パスワードは8文字以上である必要があります');
            return;
        }

        if (!/[A-Za-z]/.test(newPassword) || !/[0-9]/.test(newPassword)) {
            CommonUtils.showNotification('パスワードは英数字を含む必要があります');
            return;
        }

        if (newPassword !== confirmPassword) {
            CommonUtils.showNotification('新しいパスワードが一致しません');
            return;
        }

        const session = CommonUtils.getSession();
        if (!session) return;

        const users = JSON.parse(localStorage.getItem('users') || '[]');
        const userIndex = users.findIndex(u => u.id === session.userId);

        if (userIndex !== -1) {
            if (users[userIndex].password !== currentPassword) {
                CommonUtils.showNotification('現在のパスワードが正しくありません');
                return;
            }

            users[userIndex].password = newPassword;
            localStorage.setItem('users', JSON.stringify(users));
            
            document.getElementById('password-form').reset();
            CommonUtils.showNotification('パスワードを変更しました');
        }
    }

    exportAllData() {
        const allData = {
            patients: CommonUtils.getStorageData('patients'),
            visits: CommonUtils.getStorageData('visits'),
            billings: CommonUtils.getStorageData('billings'),
            schedules: CommonUtils.getStorageData('schedules'),
            settings: CommonUtils.getStorageData('settings'),
            exportDate: new Date().toISOString()
        };

        const dataStr = JSON.stringify(allData, null, 2);
        const blob = new Blob([dataStr], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `dental-visit-backup-${new Date().toISOString().split('T')[0]}.json`;
        link.click();
        URL.revokeObjectURL(url);

        CommonUtils.showNotification('データをエクスポートしました');
    }

    importData() {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = '.json';
        
        input.onchange = (e) => {
            const file = e.target.files[0];
            if (!file) return;

            const reader = new FileReader();
            reader.onload = (event) => {
                try {
                    const data = JSON.parse(event.target.result);
                    
                    if (CommonUtils.confirmAction('データをインポートしますか？既存のデータは上書きされます。')) {
                        if (data.patients) CommonUtils.setStorageData('patients', data.patients);
                        if (data.visits) CommonUtils.setStorageData('visits', data.visits);
                        if (data.billings) CommonUtils.setStorageData('billings', data.billings);
                        if (data.schedules) CommonUtils.setStorageData('schedules', data.schedules);
                        if (data.settings) CommonUtils.setStorageData('settings', data.settings);
                        
                        CommonUtils.showNotification('データをインポートしました。ページを再読み込みします。');
                        setTimeout(() => window.location.reload(), 1000);
                    }
                } catch (error) {
                    CommonUtils.showNotification('データの読み込みに失敗しました');
                }
            };
            reader.readAsText(file);
        };
        
        input.click();
    }

    deleteAccount() {
        if (CommonUtils.confirmAction('本当にアカウントを削除しますか？この操作は取り消せません。')) {
            if (CommonUtils.confirmAction('すべてのデータが削除されます。よろしいですか？')) {
                const session = CommonUtils.getSession();
                if (session) {
                    const users = JSON.parse(localStorage.getItem('users') || '[]');
                    const filteredUsers = users.filter(u => u.id !== session.userId);
                    localStorage.setItem('users', JSON.stringify(filteredUsers));
                }

                localStorage.clear();
                sessionStorage.clear();
                CommonUtils.showNotification('アカウントを削除しました');
                setTimeout(() => window.location.href = 'index.html', 1000);
            }
        }
    }
}

// 初期化
document.addEventListener('DOMContentLoaded', () => {
    new SettingsManager();
});
