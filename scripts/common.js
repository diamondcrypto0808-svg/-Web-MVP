// 共通機能
class CommonUtils {
    static checkAuth() {
        const session = this.getSession();
        if (!session) {
            window.location.href = 'index.html';
            return null;
        }
        return session;
    }

    static getSession() {
        const localSession = localStorage.getItem('auth_session');
        const sessionSession = sessionStorage.getItem('auth_session');
        
        if (localSession) {
            return JSON.parse(localSession);
        } else if (sessionSession) {
            return JSON.parse(sessionSession);
        }
        return null;
    }

    static logout() {
        localStorage.removeItem('auth_session');
        sessionStorage.removeItem('auth_session');
        window.location.href = 'index.html';
    }

    static updateUserInfo() {
        const session = this.getSession();
        if (session) {
            const userNameElements = document.querySelectorAll('#user-name');
            const userClinicElements = document.querySelectorAll('#user-clinic');
            
            userNameElements.forEach(el => {
                if (el) el.textContent = session.name;
            });
            
            userClinicElements.forEach(el => {
                if (el) el.textContent = session.clinic;
            });
        }
    }

    static formatDate(dateString) {
        const date = new Date(dateString);
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        return `${year}/${month}/${day}`;
    }

    static formatCurrency(amount) {
        return '¥' + amount.toLocaleString('ja-JP');
    }

    static calculateAge(birthDate) {
        const today = new Date();
        const birth = new Date(birthDate);
        let age = today.getFullYear() - birth.getFullYear();
        const monthDiff = today.getMonth() - birth.getMonth();
        
        if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
            age--;
        }
        
        return age;
    }

    static showNotification(message, type = 'info') {
        alert(message);
    }

    static confirmAction(message) {
        return confirm(message);
    }

    static getStorageData(key) {
        const data = localStorage.getItem(key);
        return data ? JSON.parse(data) : [];
    }

    static setStorageData(key, data) {
        localStorage.setItem(key, JSON.stringify(data));
    }

    static generateId(prefix = 'item') {
        return `${prefix}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    }

    static exportToCSV(data, filename) {
        const csv = this.convertToCSV(data);
        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        const url = URL.createObjectURL(blob);
        
        link.setAttribute('href', url);
        link.setAttribute('download', filename);
        link.style.visibility = 'hidden';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    }

    static convertToCSV(data) {
        if (data.length === 0) return '';
        
        const headers = Object.keys(data[0]);
        const csvRows = [];
        
        csvRows.push(headers.join(','));
        
        for (const row of data) {
            const values = headers.map(header => {
                const value = row[header];
                return `"${value}"`;
            });
            csvRows.push(values.join(','));
        }
        
        return csvRows.join('\n');
    }
}

// ページ読み込み時の共通処理
document.addEventListener('DOMContentLoaded', () => {
    // 認証チェック（index.html以外）
    if (!window.location.pathname.includes('index.html') && 
        window.location.pathname !== '/' && 
        window.location.pathname !== '') {
        CommonUtils.checkAuth();
        CommonUtils.updateUserInfo();
    }

    // ログアウトボタン
    const logoutBtn = document.getElementById('logout-btn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', () => {
            if (CommonUtils.confirmAction('ログアウトしますか？')) {
                CommonUtils.logout();
            }
        });
    }
});
