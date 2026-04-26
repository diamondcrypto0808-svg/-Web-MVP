// データリセットスクリプト
(function() {
    // すべてのLocalStorageデータをクリア
    const keysToRemove = [
        'users',
        'auth_session',
        'patients',
        'visits',
        'billings',
        'schedules',
        'settings'
    ];

    keysToRemove.forEach(key => {
        localStorage.removeItem(key);
    });

    // SessionStorageもクリア
    sessionStorage.clear();

    console.log('すべてのデータがリセットされました');
})();
