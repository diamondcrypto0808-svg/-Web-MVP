// スケジュール管理機能
class ScheduleManager {
    constructor() {
        this.schedules = CommonUtils.getStorageData('schedules');
        this.patients = CommonUtils.getStorageData('patients');
        this.currentWeekStart = this.getWeekStart(new Date());
        this.currentEditId = null;
        this.init();
    }

    init() {
        this.renderCalendar();
        this.renderScheduleList();
        this.updateWeekDisplay();
        this.setupEventListeners();
        this.loadPatientOptions();
    }

    setupEventListeners() {
        const addScheduleBtn = document.getElementById('add-schedule-btn');
        const closeModalBtn = document.getElementById('close-schedule-modal');
        const cancelBtn = document.getElementById('cancel-schedule-btn');
        const scheduleForm = document.getElementById('schedule-form');
        const prevWeekBtn = document.getElementById('prev-week');
        const nextWeekBtn = document.getElementById('next-week');
        const todayBtn = document.getElementById('today-btn');
        const printBtn = document.getElementById('print-schedule-btn');

        if (addScheduleBtn) {
            addScheduleBtn.addEventListener('click', () => this.openModal());
        }

        if (closeModalBtn) {
            closeModalBtn.addEventListener('click', () => this.closeModal());
        }

        if (cancelBtn) {
            cancelBtn.addEventListener('click', () => this.closeModal());
        }

        if (scheduleForm) {
            scheduleForm.addEventListener('submit', (e) => this.handleSubmit(e));
        }

        if (prevWeekBtn) {
            prevWeekBtn.addEventListener('click', () => {
                this.currentWeekStart.setDate(this.currentWeekStart.getDate() - 7);
                this.updateWeekDisplay();
                this.renderCalendar();
                this.renderScheduleList();
            });
        }

        if (nextWeekBtn) {
            nextWeekBtn.addEventListener('click', () => {
                this.currentWeekStart.setDate(this.currentWeekStart.getDate() + 7);
                this.updateWeekDisplay();
                this.renderCalendar();
                this.renderScheduleList();
            });
        }

        if (todayBtn) {
            todayBtn.addEventListener('click', () => {
                this.currentWeekStart = this.getWeekStart(new Date());
                this.updateWeekDisplay();
                this.renderCalendar();
                this.renderScheduleList();
            });
        }

        if (printBtn) {
            printBtn.addEventListener('click', () => window.print());
        }
    }

    getWeekStart(date) {
        const d = new Date(date);
        const day = d.getDay();
        const diff = d.getDate() - day + (day === 0 ? -6 : 1); // 月曜日を週の始まりに
        return new Date(d.setDate(diff));
    }

    updateWeekDisplay() {
        const weekEnd = new Date(this.currentWeekStart);
        weekEnd.setDate(weekEnd.getDate() + 6);

        const formatDate = (date) => {
            return `${date.getFullYear()}年${date.getMonth() + 1}月${date.getDate()}日`;
        };

        const display = document.getElementById('current-week');
        if (display) {
            display.textContent = `${formatDate(this.currentWeekStart)} - ${formatDate(weekEnd)}`;
        }

        // カレンダーヘッダーの日付も更新
        this.updateCalendarHeader();
    }

    updateCalendarHeader() {
        const dayColumns = document.querySelectorAll('.day-column');
        const dayNames = ['月曜日', '火曜日', '水曜日', '木曜日', '金曜日', '土曜日', '日曜日'];
        
        for (let i = 0; i < 7; i++) {
            const currentDate = new Date(this.currentWeekStart);
            currentDate.setDate(currentDate.getDate() + i);
            const dateStr = `${currentDate.getMonth() + 1}/${currentDate.getDate()}`;
            
            if (dayColumns[i + 1]) { // +1 because first column is time
                dayColumns[i + 1].innerHTML = `${dayNames[i]}<span class="date">${dateStr}</span>`;
            }
        }
    }

    loadPatientOptions() {
        const select = document.getElementById('schedule-patient');
        if (!select) return;

        select.innerHTML = '<option value="">患者を選択</option>' +
            this.patients.map(p => `<option value="${p.id}">${p.name}</option>`).join('');
    }

    openModal(scheduleId = null) {
        const modal = document.getElementById('schedule-modal');
        const modalTitle = document.getElementById('schedule-modal-title');
        const form = document.getElementById('schedule-form');

        if (scheduleId) {
            const schedule = this.schedules.find(s => s.id === scheduleId);
            if (schedule) {
                this.currentEditId = scheduleId;
                modalTitle.textContent = '予定を編集';
                this.fillForm(schedule);
            }
        } else {
            this.currentEditId = null;
            modalTitle.textContent = '予定を追加';
            form.reset();
            document.getElementById('schedule-date').value = new Date().toISOString().split('T')[0];
            document.getElementById('schedule-duration').value = 30;
        }

        modal.classList.add('active');
    }

    closeModal() {
        const modal = document.getElementById('schedule-modal');
        modal.classList.remove('active');
        this.currentEditId = null;
    }

    fillForm(schedule) {
        document.getElementById('schedule-patient').value = schedule.patientId || '';
        document.getElementById('schedule-date').value = schedule.date || '';
        document.getElementById('schedule-time').value = schedule.time || '';
        document.getElementById('schedule-duration').value = schedule.duration || 30;
        document.getElementById('schedule-purpose').value = schedule.purpose || '';
        document.getElementById('schedule-notes').value = schedule.notes || '';
    }

    handleSubmit(e) {
        e.preventDefault();

        const scheduleData = {
            patientId: document.getElementById('schedule-patient').value,
            date: document.getElementById('schedule-date').value,
            time: document.getElementById('schedule-time').value,
            duration: parseInt(document.getElementById('schedule-duration').value) || 30,
            purpose: document.getElementById('schedule-purpose').value,
            notes: document.getElementById('schedule-notes').value
        };

        if (this.currentEditId) {
            // 編集
            const index = this.schedules.findIndex(s => s.id === this.currentEditId);
            if (index !== -1) {
                this.schedules[index] = { ...this.schedules[index], ...scheduleData };
                CommonUtils.showNotification('予定を更新しました');
            }
        } else {
            // 新規登録
            scheduleData.id = CommonUtils.generateId('schedule');
            scheduleData.createdAt = new Date().toISOString();
            this.schedules.push(scheduleData);
            CommonUtils.showNotification('予定を追加しました');
        }

        CommonUtils.setStorageData('schedules', this.schedules);
        this.renderCalendar();
        this.renderScheduleList();
        this.closeModal();
    }

    renderCalendar() {
        const calendarBody = document.getElementById('calendar-body');
        if (!calendarBody) return;

        const hours = [];
        for (let i = 9; i <= 18; i++) {
            hours.push(i);
        }

        calendarBody.innerHTML = hours.map(hour => {
            const timeSlot = `${String(hour).padStart(2, '0')}:00`;
            let row = `<div class="calendar-time-cell">${timeSlot}</div>`;

            for (let day = 0; day < 7; day++) {
                const currentDate = new Date(this.currentWeekStart);
                currentDate.setDate(currentDate.getDate() + day);
                const dateStr = currentDate.toISOString().split('T')[0];

                const daySchedules = this.schedules.filter(s => {
                    if (s.date !== dateStr) return false;
                    const scheduleHour = parseInt(s.time.split(':')[0]);
                    return scheduleHour === hour;
                });

                const isWeekend = day === 5 || day === 6;
                const cellClass = isWeekend ? 'calendar-day-cell weekend' : 'calendar-day-cell';

                if (daySchedules.length > 0) {
                    row += `<div class="${cellClass}">`;
                    daySchedules.forEach(schedule => {
                        const patient = this.patients.find(p => p.id === schedule.patientId);
                        const patientName = patient ? patient.name : '不明';
                        row += `
                            <div class="schedule-event" data-schedule-id="${schedule.id}">
                                <div class="schedule-event-header">
                                    <div class="schedule-event-time">${schedule.time}</div>
                                    <button class="schedule-event-delete" onclick="event.stopPropagation(); scheduleManager.deleteSchedule('${schedule.id}')" title="削除">
                                        <svg viewBox="0 0 24 24" width="14" height="14"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                                    </button>
                                </div>
                                <div class="schedule-event-patient">${patientName}</div>
                                <div class="schedule-event-duration">${schedule.duration}分</div>
                                <div class="schedule-event-actions">
                                    <button class="schedule-event-edit" onclick="scheduleManager.openModal('${schedule.id}')">
                                        <svg viewBox="0 0 24 24" width="12" height="12"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                                        編集
                                    </button>
                                </div>
                            </div>
                        `;
                    });
                    row += `</div>`;
                } else {
                    row += `<div class="${cellClass}"></div>`;
                }
            }

            return row;
        }).join('');
    }

    renderScheduleList() {
        const container = document.getElementById('schedule-list');
        if (!container) return;

        const weekEnd = new Date(this.currentWeekStart);
        weekEnd.setDate(weekEnd.getDate() + 6);

        const weekSchedules = this.schedules.filter(s => {
            const scheduleDate = new Date(s.date);
            return scheduleDate >= this.currentWeekStart && scheduleDate <= weekEnd;
        }).sort((a, b) => {
            const dateCompare = a.date.localeCompare(b.date);
            if (dateCompare !== 0) return dateCompare;
            return a.time.localeCompare(b.time);
        });

        if (weekSchedules.length === 0) {
            container.innerHTML = '<div class="empty-state"><p>予定がありません</p></div>';
            return;
        }

        container.innerHTML = weekSchedules.map(schedule => {
            const patient = this.patients.find(p => p.id === schedule.patientId);
            const patientName = patient ? patient.name : '不明';
            const scheduleDate = new Date(schedule.date);
            const dayOfWeek = ['日', '月', '火', '水', '木', '金', '土'][scheduleDate.getDay()];

            return `
                <div class="schedule-list-item">
                    <div class="schedule-list-date">
                        <div class="schedule-date-day">${scheduleDate.getDate()}</div>
                        <div class="schedule-date-month">${scheduleDate.getMonth() + 1}月</div>
                        <div class="schedule-date-weekday">${dayOfWeek}</div>
                    </div>
                    <div class="schedule-list-content">
                        <div class="schedule-list-header">
                            <div class="schedule-list-time">
                                <svg viewBox="0 0 24 24" width="16" height="16"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
                                ${schedule.time}
                            </div>
                            <div class="schedule-list-duration">${schedule.duration}分</div>
                        </div>
                        <div class="schedule-list-patient">
                            <svg viewBox="0 0 24 24" width="16" height="16"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
                            ${patientName}
                        </div>
                        <div class="schedule-list-purpose">${schedule.purpose || '訪問診療'}</div>
                    </div>
                    <div class="schedule-list-actions">
                        <button class="btn-icon btn-icon-edit" onclick="scheduleManager.openModal('${schedule.id}')" title="編集">
                            <svg viewBox="0 0 24 24"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                        </button>
                        <button class="btn-icon btn-icon-delete" onclick="scheduleManager.deleteSchedule('${schedule.id}')" title="削除">
                            <svg viewBox="0 0 24 24"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
                        </button>
                    </div>
                </div>
            `;
        }).join('');
    }

    deleteSchedule(scheduleId) {
        if (CommonUtils.confirmAction('この予定を削除しますか？')) {
            this.schedules = this.schedules.filter(s => s.id !== scheduleId);
            CommonUtils.setStorageData('schedules', this.schedules);
            this.renderCalendar();
            this.renderScheduleList();
            CommonUtils.showNotification('予定を削除しました');
        }
    }
}

// グローバルインスタンス
let scheduleManager;

document.addEventListener('DOMContentLoaded', () => {
    scheduleManager = new ScheduleManager();
});
