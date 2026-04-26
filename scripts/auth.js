// 認証システム
class AuthSystem {
    constructor() {
        this.init();
    }

    init() {
        this.setupTabs();
        this.setupForms();
        this.checkAuth();
    }

    setupTabs() {
        const tabBtns = document.querySelectorAll('.tab-btn');
        const tabContents = document.querySelectorAll('.tab-content');

        tabBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                const targetTab = btn.dataset.tab;
                
                tabBtns.forEach(b => b.classList.remove('active'));
                tabContents.forEach(c => c.classList.remove('active'));
                
                btn.classList.add('active');
                document.getElementById(`${targetTab}-tab`).classList.add('active');
            });
        });
    }

    setupForms() {
        const loginForm = document.getElementById('login-form');
        const signupForm = document.getElementById('signup-form');

        loginForm.addEventListener('submit', (e) => this.handleLogin(e));
        signupForm.addEventListener('submit', (e) => this.handleSignup(e));
    }

    handleLogin(e) {
        e.preventDefault();
        
        const email = document.getElementById('login-email').value;
        const password = document.getElementById('login-password').value;
        const rememberMe = document.getElementById('remember-me').checked;

        // バリデーション
        if (!this.validateEmail(email)) {
            this.showError('有効なメールアドレスを入力してください');
            return;
        }

        if (password.length < 8) {
            this.showError('パスワードは8文字以上である必要があります');
            return;
        }

        // ローカルストレージから認証情報を取得
        const users = this.getUsers();
        const user = users.find(u => u.email === email && u.password === password);

        if (user) {
            // ログイン成功
            const session = {
                userId: user.id,
                email: user.email,
                name: user.name,
                clinic: user.clinic,
                loginTime: new Date().toISOString(),
                rememberMe: rememberMe
            };

            if (rememberMe) {
                localStorage.setItem('auth_session', JSON.stringify(session));
            } else {
                sessionStorage.setItem('auth_session', JSON.stringify(session));
            }

            this.showSuccess('ログインしました');
            setTimeout(() => {
                window.location.href = 'dashboard.html';
            }, 500);
        } else {
            this.showError('メールアドレスまたはパスワードが正しくありません');
        }
    }

    handleSignup(e) {
        e.preventDefault();

        const clinic = document.getElementById('signup-clinic').value;
        const name = document.getElementById('signup-name').value;
        const email = document.getElementById('signup-email').value;
        const password = document.getElementById('signup-password').value;
        const passwordConfirm = document.getElementById('signup-password-confirm').value;
        const agreeTerms = document.getElementById('agree-terms').checked;

        // バリデーション
        if (!this.validateEmail(email)) {
            this.showError('有効なメールアドレスを入力してください');
            return;
        }

        if (password.length < 8) {
            this.showError('パスワードは8文字以上である必要があります');
            return;
        }

        if (!/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) {
            this.showError('パスワードは英数字を含む必要があります');
            return;
        }

        if (password !== passwordConfirm) {
            this.showError('パスワードが一致しません');
            return;
        }

        if (!agreeTerms) {
            this.showError('利用規約に同意してください');
            return;
        }

        // ユーザー登録
        const users = this.getUsers();
        
        // メールアドレスの重複チェック
        if (users.some(u => u.email === email)) {
            this.showError('このメールアドレスは既に登録されています');
            return;
        }

        const newUser = {
            id: this.generateId(),
            clinic: clinic,
            name: name,
            email: email,
            password: password,
            createdAt: new Date().toISOString()
        };

        users.push(newUser);
        localStorage.setItem('users', JSON.stringify(users));

        this.showSuccess('登録が完了しました。ログインしてください。');
        
        // ログインタブに切り替え
        setTimeout(() => {
            document.querySelector('[data-tab="login"]').click();
            document.getElementById('login-email').value = email;
        }, 1000);
    }

    checkAuth() {
        // 既にログインしている場合はダッシュボードにリダイレクト
        const session = this.getSession();
        if (session) {
            window.location.href = 'dashboard.html';
        }
    }

    getUsers() {
        const users = localStorage.getItem('users');
        return users ? JSON.parse(users) : [];
    }

    getSession() {
        const localSession = localStorage.getItem('auth_session');
        const sessionSession = sessionStorage.getItem('auth_session');
        
        if (localSession) {
            return JSON.parse(localSession);
        } else if (sessionSession) {
            return JSON.parse(sessionSession);
        }
        return null;
    }

    validateEmail(email) {
        const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return re.test(email);
    }

    generateId() {
        return 'user_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
    }

    showError(message) {
        alert('エラー: ' + message);
    }

    showSuccess(message) {
        alert(message);
    }
}

// 初期化
document.addEventListener('DOMContentLoaded', () => {
    new AuthSystem();
});
