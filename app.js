// ==========================================
// Calendário de Contas - JavaScript
// ==========================================

// Estado da aplicação
const state = {
    currentDate: new Date(),
    bills: [],
    selectedBill: null,
    filters: {
        category: '',
        status: ''
    }
};

// Nomes dos meses em português
const monthNames = [
    'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
    'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
];

// Categorias com emojis
const categories = {
    moradia: '🏠 Moradia',
    alimentacao: '🍔 Alimentação',
    transporte: '🚗 Transporte',
    saude: '💊 Saúde',
    educacao: '📚 Educação',
    lazer: '🎮 Lazer',
    servicos: '📱 Serviços',
    outros: '📦 Outros'
};

// ==========================================
// Inicialização
// ==========================================

document.addEventListener('DOMContentLoaded', () => {
    loadBills();
    initializeEventListeners();
    renderCalendar();
    renderBillsList();
    updateSummary();
    requestNotificationPermission();
    checkNotifications();

    // Verificar notificações a cada minuto
    setInterval(checkNotifications, 60000);
});

// ==========================================
// Event Listeners
// ==========================================

function initializeEventListeners() {
    // Navegação do calendário
    document.getElementById('prevMonth').addEventListener('click', () => {
        state.currentDate.setMonth(state.currentDate.getMonth() - 1);
        renderCalendar();
        renderBillsList();
        updateSummary();
    });

    document.getElementById('nextMonth').addEventListener('click', () => {
        state.currentDate.setMonth(state.currentDate.getMonth() + 1);
        renderCalendar();
        renderBillsList();
        updateSummary();
    });

    // Modal de adicionar conta
    document.getElementById('addBillBtn').addEventListener('click', () => {
        openBillModal();
    });

    document.getElementById('closeModal').addEventListener('click', closeBillModal);
    document.getElementById('cancelBtn').addEventListener('click', closeBillModal);

    // Modal de detalhes
    document.getElementById('closeDetailsModal').addEventListener('click', closeDetailsModal);
    document.getElementById('editBillBtn').addEventListener('click', editSelectedBill);
    document.getElementById('deleteBillBtn').addEventListener('click', deleteSelectedBill);
    document.getElementById('togglePaidBtn').addEventListener('click', togglePaidStatus);

    // Formulário
    document.getElementById('billForm').addEventListener('submit', saveBill);

    // Recorrência - mostrar/ocultar campos de parcelas
    document.getElementById('billRecurrence').addEventListener('change', (e) => {
        const installmentFields = document.querySelectorAll('.installment-fields');
        const isInstallment = e.target.value === 'installment';
        installmentFields.forEach(field => {
            field.style.display = isInstallment ? 'block' : 'none';
        });

        // Definir mês atual como padrão
        if (isInstallment) {
            const now = new Date();
            document.getElementById('billStartMonth').value =
                `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
        }
    });

    // Filtros
    document.getElementById('filterCategory').addEventListener('change', (e) => {
        state.filters.category = e.target.value;
        renderBillsList();
    });

    document.getElementById('filterStatus').addEventListener('change', (e) => {
        state.filters.status = e.target.value;
        renderBillsList();
    });

    // Fechar modais ao clicar fora
    document.getElementById('billModal').addEventListener('click', (e) => {
        if (e.target.id === 'billModal') closeBillModal();
    });

    document.getElementById('billDetailsModal').addEventListener('click', (e) => {
        if (e.target.id === 'billDetailsModal') closeDetailsModal();
    });

    // Tecla ESC para fechar modais
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            closeBillModal();
            closeDetailsModal();
        }
    });
}

// ==========================================
// LocalStorage
// ==========================================

function loadBills() {
    const saved = localStorage.getItem('calendarBills');
    if (saved) {
        state.bills = JSON.parse(saved);
    }
}

function saveBillsToStorage() {
    localStorage.setItem('calendarBills', JSON.stringify(state.bills));
}

// ==========================================
// Renderização do Calendário
// ==========================================

function renderCalendar() {
    const year = state.currentDate.getFullYear();
    const month = state.currentDate.getMonth();

    // Atualizar título
    document.getElementById('currentMonth').textContent =
        `${monthNames[month]} ${year}`;

    // Calcular dias do mês
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const startingDay = firstDay.getDay();
    const totalDays = lastDay.getDate();

    // Dias do mês anterior
    const prevMonthLastDay = new Date(year, month, 0).getDate();

    const calendarDays = document.getElementById('calendarDays');
    calendarDays.innerHTML = '';

    const today = new Date();
    const isCurrentMonth = today.getMonth() === month && today.getFullYear() === year;

    // Obter contas do mês atual
    const monthBills = getMonthBills(year, month);

    // Dias do mês anterior
    for (let i = startingDay - 1; i >= 0; i--) {
        const day = prevMonthLastDay - i;
        const dayEl = createDayElement(day, 'other-month');
        calendarDays.appendChild(dayEl);
    }

    // Dias do mês atual
    for (let day = 1; day <= totalDays; day++) {
        const isToday = isCurrentMonth && day === today.getDate();
        const dayBills = monthBills.filter(b => b.dueDay === day);
        const dayEl = createDayElement(day, isToday ? 'today' : '', dayBills);

        if (dayBills.length > 0) {
            dayEl.classList.add('has-bills');
            dayEl.addEventListener('click', () => showDayBills(day, dayBills));
        }

        calendarDays.appendChild(dayEl);
    }

    // Dias do próximo mês
    const remainingDays = 42 - (startingDay + totalDays);
    for (let day = 1; day <= remainingDays; day++) {
        const dayEl = createDayElement(day, 'other-month');
        calendarDays.appendChild(dayEl);
    }
}

function createDayElement(day, className = '', bills = []) {
    const dayEl = document.createElement('div');
    dayEl.className = `day ${className}`;

    const dayNumber = document.createElement('span');
    dayNumber.className = 'day-number';
    dayNumber.textContent = day;
    dayEl.appendChild(dayNumber);

    if (bills.length > 0) {
        const indicators = document.createElement('div');
        indicators.className = 'day-indicators';

        // Mostrar no máximo 4 indicadores
        const displayBills = bills.slice(0, 4);
        displayBills.forEach(bill => {
            const indicator = document.createElement('span');
            indicator.className = `day-indicator category-${bill.category}`;
            if (isPaid(bill)) {
                indicator.classList.add('paid');
            }
            indicators.appendChild(indicator);
        });

        dayEl.appendChild(indicators);
    }

    return dayEl;
}

function showDayBills(day, bills) {
    // Filtrar para mostrar apenas as contas daquele dia
    state.filters.category = '';
    state.filters.status = '';
    document.getElementById('filterCategory').value = '';
    document.getElementById('filterStatus').value = '';

    // Scroll para a lista de contas
    document.querySelector('.bills-section').scrollIntoView({ behavior: 'smooth' });

    showToast(`${bills.length} conta(s) no dia ${day}`, 'info');
}

// ==========================================
// Renderização da Lista de Contas
// ==========================================

function renderBillsList() {
    const billsList = document.getElementById('billsList');
    const year = state.currentDate.getFullYear();
    const month = state.currentDate.getMonth();

    let monthBills = getMonthBills(year, month);

    // Aplicar filtros
    if (state.filters.category) {
        monthBills = monthBills.filter(b => b.category === state.filters.category);
    }
    if (state.filters.status) {
        monthBills = monthBills.filter(b => {
            const paid = isPaid(b);
            return state.filters.status === 'paid' ? paid : !paid;
        });
    }

    // Ordenar por dia de vencimento
    monthBills.sort((a, b) => a.dueDay - b.dueDay);

    if (monthBills.length === 0) {
        billsList.innerHTML = `
            <div class="empty-state">
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                </svg>
                <p>Nenhuma conta encontrada para este mês</p>
                <button class="btn-primary" onclick="openBillModal()">+ Adicionar Conta</button>
            </div>
        `;
        return;
    }

    billsList.innerHTML = monthBills.map(bill => {
        const paid = isPaid(bill);
        const status = getStatus(bill);
        const statusClass = paid ? 'paid' : (status === 'overdue' ? 'overdue' : 'pending');
        const statusText = paid ? 'Pago' : (status === 'overdue' ? 'Atrasado' : 'A pagar');

        let meta = `Dia ${bill.dueDay}`;
        if (bill.recurrence === 'monthly') {
            meta += ' • Mensal';
        } else if (bill.recurrence === 'installment') {
            const currentInstallment = getCurrentInstallment(bill);
            meta += ` • ${currentInstallment}/${bill.installments}x`;
        }

        return `
            <div class="bill-item category-${bill.category} ${paid ? 'paid' : ''}"
                 onclick="showBillDetails('${bill.id}')">
                <div class="bill-info">
                    <div class="bill-name">${bill.name}</div>
                    <div class="bill-meta">${meta}</div>
                </div>
                <div class="bill-value">R$ ${formatCurrency(bill.value)}</div>
                <span class="bill-status ${statusClass}">${statusText}</span>
            </div>
        `;
    }).join('');
}

// ==========================================
// Cálculos e Utilitários
// ==========================================

function getMonthBills(year, month) {
    const result = [];
    const monthKey = `${year}-${String(month + 1).padStart(2, '0')}`;

    state.bills.forEach(bill => {
        // Conta única
        if (bill.recurrence === 'once') {
            if (bill.startMonth === monthKey) {
                result.push({ ...bill });
            }
        }
        // Conta mensal
        else if (bill.recurrence === 'monthly') {
            const startDate = new Date(bill.startMonth + '-01');
            const currentDate = new Date(year, month, 1);
            if (currentDate >= startDate) {
                result.push({ ...bill, monthKey });
            }
        }
        // Conta parcelada
        else if (bill.recurrence === 'installment') {
            const startParts = bill.startMonth.split('-');
            const startYear = parseInt(startParts[0]);
            const startMonthNum = parseInt(startParts[1]) - 1;

            const monthsDiff = (year - startYear) * 12 + (month - startMonthNum);

            if (monthsDiff >= 0 && monthsDiff < bill.installments) {
                result.push({ ...bill, monthKey, installmentNumber: monthsDiff + 1 });
            }
        }
    });

    return result;
}

function getCurrentInstallment(bill) {
    const year = state.currentDate.getFullYear();
    const month = state.currentDate.getMonth();

    const startParts = bill.startMonth.split('-');
    const startYear = parseInt(startParts[0]);
    const startMonthNum = parseInt(startParts[1]) - 1;

    const monthsDiff = (year - startYear) * 12 + (month - startMonthNum);
    return Math.min(monthsDiff + 1, bill.installments);
}

function isPaid(bill) {
    const year = state.currentDate.getFullYear();
    const month = state.currentDate.getMonth();
    const monthKey = `${year}-${String(month + 1).padStart(2, '0')}`;

    return bill.paidMonths && bill.paidMonths.includes(monthKey);
}

function getStatus(bill) {
    if (isPaid(bill)) return 'paid';

    const today = new Date();
    const year = state.currentDate.getFullYear();
    const month = state.currentDate.getMonth();

    // Só marcar como atrasado se for o mês atual
    if (today.getFullYear() === year && today.getMonth() === month) {
        if (today.getDate() > bill.dueDay) {
            return 'overdue';
        }
    }

    return 'pending';
}

function updateSummary() {
    const year = state.currentDate.getFullYear();
    const month = state.currentDate.getMonth();
    const monthBills = getMonthBills(year, month);

    let total = 0;
    let fixedExpenses = 0;
    let pending = 0;
    let paid = 0;

    monthBills.forEach(bill => {
        total += bill.value;

        if (bill.recurrence === 'monthly') {
            fixedExpenses += bill.value;
        }

        if (isPaid(bill)) {
            paid += bill.value;
        } else {
            pending += bill.value;
        }
    });

    document.getElementById('totalMonth').textContent = `R$ ${formatCurrency(total)}`;
    document.getElementById('fixedExpenses').textContent = `R$ ${formatCurrency(fixedExpenses)}`;
    document.getElementById('pendingAmount').textContent = `R$ ${formatCurrency(pending)}`;
    document.getElementById('paidAmount').textContent = `R$ ${formatCurrency(paid)}`;
}

function formatCurrency(value) {
    return value.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

// ==========================================
// Modal de Conta
// ==========================================

function openBillModal(bill = null) {
    const modal = document.getElementById('billModal');
    const form = document.getElementById('billForm');
    const title = document.getElementById('modalTitle');

    form.reset();
    document.querySelectorAll('.installment-fields').forEach(f => f.style.display = 'none');

    if (bill) {
        title.textContent = 'Editar Conta';
        document.getElementById('billId').value = bill.id;
        document.getElementById('billName').value = bill.name;
        document.getElementById('billValue').value = bill.value;
        document.getElementById('billDueDay').value = bill.dueDay;
        document.getElementById('billCategory').value = bill.category;
        document.getElementById('billRecurrence').value = bill.recurrence;
        document.getElementById('billNotes').value = bill.notes || '';
        document.getElementById('billNotify').checked = bill.notify !== false;

        if (bill.recurrence === 'installment') {
            document.querySelectorAll('.installment-fields').forEach(f => f.style.display = 'block');
            document.getElementById('billInstallments').value = bill.installments;
            document.getElementById('billStartMonth').value = bill.startMonth;
        }
    } else {
        title.textContent = 'Nova Conta';
        document.getElementById('billId').value = '';

        // Definir mês atual como padrão
        const now = new Date();
        document.getElementById('billStartMonth').value =
            `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    }

    modal.classList.add('active');
    document.getElementById('billName').focus();
}

function closeBillModal() {
    document.getElementById('billModal').classList.remove('active');
}

function saveBill(e) {
    e.preventDefault();

    const id = document.getElementById('billId').value;
    const recurrence = document.getElementById('billRecurrence').value;

    // Obter mês de início
    let startMonth;
    if (recurrence === 'installment') {
        startMonth = document.getElementById('billStartMonth').value;
    } else {
        // Para contas únicas e mensais, usar o mês atual visualizado
        const year = state.currentDate.getFullYear();
        const month = state.currentDate.getMonth();
        startMonth = `${year}-${String(month + 1).padStart(2, '0')}`;
    }

    const billData = {
        id: id || generateId(),
        name: document.getElementById('billName').value.trim(),
        value: parseFloat(document.getElementById('billValue').value),
        dueDay: parseInt(document.getElementById('billDueDay').value),
        category: document.getElementById('billCategory').value,
        recurrence: recurrence,
        installments: recurrence === 'installment' ? parseInt(document.getElementById('billInstallments').value) : null,
        startMonth: startMonth,
        notes: document.getElementById('billNotes').value.trim(),
        notify: document.getElementById('billNotify').checked,
        paidMonths: []
    };

    // Validações
    if (billData.dueDay < 1 || billData.dueDay > 31) {
        showToast('Dia de vencimento inválido (1-31)', 'error');
        return;
    }

    if (recurrence === 'installment' && (!billData.installments || billData.installments < 2)) {
        showToast('Número de parcelas deve ser pelo menos 2', 'error');
        return;
    }

    if (id) {
        // Editar conta existente
        const index = state.bills.findIndex(b => b.id === id);
        if (index !== -1) {
            // Preservar meses pagos
            billData.paidMonths = state.bills[index].paidMonths || [];
            state.bills[index] = billData;
        }
        showToast('Conta atualizada com sucesso!', 'success');
    } else {
        // Nova conta
        state.bills.push(billData);
        showToast('Conta adicionada com sucesso!', 'success');
    }

    saveBillsToStorage();
    closeBillModal();
    renderCalendar();
    renderBillsList();
    updateSummary();
}

// ==========================================
// Modal de Detalhes
// ==========================================

function showBillDetails(billId) {
    const bill = state.bills.find(b => b.id === billId);
    if (!bill) return;

    state.selectedBill = bill;

    const modal = document.getElementById('billDetailsModal');
    const details = document.getElementById('billDetails');
    const title = document.getElementById('detailsTitle');
    const toggleBtn = document.getElementById('togglePaidBtn');

    title.textContent = bill.name;

    const paid = isPaid(bill);
    toggleBtn.textContent = paid ? 'Marcar como Não Pago' : 'Marcar como Pago';
    toggleBtn.className = paid ? 'btn-secondary' : 'btn-success';

    let recurrenceText = 'Pagamento único';
    if (bill.recurrence === 'monthly') {
        recurrenceText = 'Mensal (fixa)';
    } else if (bill.recurrence === 'installment') {
        const current = getCurrentInstallment(bill);
        recurrenceText = `Parcelada - ${current} de ${bill.installments}`;
    }

    details.innerHTML = `
        <div class="detail-row">
            <span class="detail-label">Valor</span>
            <span class="detail-value">R$ ${formatCurrency(bill.value)}</span>
        </div>
        <div class="detail-row">
            <span class="detail-label">Vencimento</span>
            <span class="detail-value">Dia ${bill.dueDay}</span>
        </div>
        <div class="detail-row">
            <span class="detail-label">Categoria</span>
            <span class="detail-value">${categories[bill.category]}</span>
        </div>
        <div class="detail-row">
            <span class="detail-label">Recorrência</span>
            <span class="detail-value">${recurrenceText}</span>
        </div>
        <div class="detail-row">
            <span class="detail-label">Status</span>
            <span class="detail-value">${paid ? '✅ Pago' : '⏳ A pagar'}</span>
        </div>
        ${bill.notes ? `
        <div class="detail-row">
            <span class="detail-label">Observações</span>
            <span class="detail-value">${bill.notes}</span>
        </div>
        ` : ''}
    `;

    modal.classList.add('active');
}

function closeDetailsModal() {
    document.getElementById('billDetailsModal').classList.remove('active');
    state.selectedBill = null;
}

function editSelectedBill() {
    if (!state.selectedBill) return;
    closeDetailsModal();
    openBillModal(state.selectedBill);
}

function deleteSelectedBill() {
    if (!state.selectedBill) return;

    if (confirm(`Tem certeza que deseja excluir "${state.selectedBill.name}"?`)) {
        state.bills = state.bills.filter(b => b.id !== state.selectedBill.id);
        saveBillsToStorage();
        closeDetailsModal();
        renderCalendar();
        renderBillsList();
        updateSummary();
        showToast('Conta excluída com sucesso!', 'success');
    }
}

function togglePaidStatus() {
    if (!state.selectedBill) return;

    const year = state.currentDate.getFullYear();
    const month = state.currentDate.getMonth();
    const monthKey = `${year}-${String(month + 1).padStart(2, '0')}`;

    const bill = state.bills.find(b => b.id === state.selectedBill.id);
    if (!bill) return;

    if (!bill.paidMonths) {
        bill.paidMonths = [];
    }

    const index = bill.paidMonths.indexOf(monthKey);
    if (index === -1) {
        bill.paidMonths.push(monthKey);
        showToast('Conta marcada como paga!', 'success');
    } else {
        bill.paidMonths.splice(index, 1);
        showToast('Conta marcada como não paga', 'warning');
    }

    saveBillsToStorage();
    closeDetailsModal();
    renderCalendar();
    renderBillsList();
    updateSummary();
}

// ==========================================
// Notificações
// ==========================================

function requestNotificationPermission() {
    if ('Notification' in window && Notification.permission === 'default') {
        Notification.requestPermission();
    }
}

function checkNotifications() {
    if (!('Notification' in window) || Notification.permission !== 'granted') {
        return;
    }

    const today = new Date();
    const year = today.getFullYear();
    const month = today.getMonth();
    const day = today.getDate();

    const monthBills = getMonthBills(year, month);
    const notifiedKey = `notified_${year}_${month}_${day}`;
    const notified = JSON.parse(localStorage.getItem(notifiedKey) || '[]');

    monthBills.forEach(bill => {
        if (!bill.notify || isPaid(bill)) return;
        if (notified.includes(bill.id)) return;

        // Notificar 3 dias antes
        if (bill.dueDay - day === 3) {
            sendNotification(
                `⏰ Lembrete: ${bill.name}`,
                `Vence em 3 dias (dia ${bill.dueDay}) - R$ ${formatCurrency(bill.value)}`
            );
            notified.push(bill.id);
        }

        // Notificar no dia
        if (bill.dueDay === day) {
            sendNotification(
                `🔔 Conta vence hoje: ${bill.name}`,
                `Valor: R$ ${formatCurrency(bill.value)}`
            );
            notified.push(bill.id);
        }
    });

    localStorage.setItem(notifiedKey, JSON.stringify(notified));
}

function sendNotification(title, body) {
    if (Notification.permission === 'granted') {
        new Notification(title, {
            body,
            icon: '📅',
            badge: '📅'
        });
    }
}

// ==========================================
// Toast
// ==========================================

function showToast(message, type = 'info') {
    const toast = document.getElementById('toast');
    toast.textContent = message;
    toast.className = `toast ${type} show`;

    setTimeout(() => {
        toast.classList.remove('show');
    }, 3000);
}

// ==========================================
// Funções globais para uso no HTML
// ==========================================

window.openBillModal = openBillModal;
window.showBillDetails = showBillDetails;
