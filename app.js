(() => {
  'use strict';

  const sb = window.PulseSupabase;
  const LOCALE = 'pt-BR';

  const URGENCY_LABELS = {
    1: 'Baixa',
    2: 'Normal',
    3: 'Alta',
    4: 'Urgente',
    5: 'Crítica'
  };

  const SCOPE_LABELS = {
    all: 'Toda a Organização (Todos os Usuários)',
    subtree: 'Próprias e Subordinados',
    self: 'Somente Próprias Tarefas'
  };

  const CATEGORY_DISPLAY = {
    Work: 'Trabalho',
    Incident: 'Incidente',
    Client: 'Cliente',
    Personal: 'Pessoal',
    Planning: 'Planejamento',
    Trabalho: 'Trabalho',
    Incidente: 'Incidente',
    Cliente: 'Cliente',
    Pessoal: 'Pessoal',
    Planejamento: 'Planejamento'
  };

  function pad(n) {
    return String(n).padStart(2, '0');
  }

  function toDateKey(date) {
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
  }

  function parseDateKey(key) {
    const [y, m, d] = key.split('-').map(Number);
    return new Date(y, m - 1, d, 0, 0, 0, 0);
  }

  const todayInitial = new Date();

  const state = {
    accessProfiles: [],
    users: [],
    taskLists: [],
    listRights: [],
    tasks: [],
    authenticatedUserId: null,
    selectedUserId: null,
    selectedListId: 'all',
    includeSubordinates: true,
    selectedDateKey: toDateKey(todayInitial),
    dateMode: 'day',
    viewYear: todayInitial.getFullYear(),
    viewMonth: todayInitial.getMonth(),
    filter: 'active',
    search: '',
    sort: 'smart',
    activeRoute: 'login',
    authMode: 'signin',
    activeConfigTab: 'users',
    editingAccessProfileId: null,
    preferences: {
      landing_page: 'calendar',
      default_sort: 'smart',
      default_urgency: 2,
      default_date_mode: 'day'
    },
    isSyncing: false,
    isOnline: navigator.onLine !== false,
    manualOffline: localStorage.getItem('pulsetask_manual_offline') === 'true',
    outbox: [],
    lastSyncedAt: null
  };

  const els = {
    loginView: document.getElementById('login-view'),
    appShell: document.getElementById('app-shell'),
    pageCalendar: document.getElementById('page-calendar'),
    pageTasks: document.getElementById('page-tasks'),
    pageConfigurations: document.getElementById('page-configurations'),

    // Login
    authTabs: document.querySelectorAll('.auth-tab'),
    signupNameGroup: document.getElementById('signup-name-group'),
    loginForm: document.getElementById('login-form'),
    loginFullname: document.getElementById('login-fullname'),
    loginEmail: document.getElementById('login-email'),
    loginPassword: document.getElementById('login-password'),
    loginError: document.getElementById('login-error'),
    loginSuccess: document.getElementById('login-success'),
    btnLoginSubmit: document.getElementById('btn-login-submit'),

    // Header
    syncStatusLabel: document.getElementById('sync-status-label'),
    offlineBanner: document.getElementById('offline-banner'),
    offlineBannerMessage: document.getElementById('offline-banner-message'),
    btnBannerSync: document.getElementById('btn-banner-sync'),
    navLinks: document.querySelectorAll('.nav-link'),
    navActiveCount: document.getElementById('nav-active-count'),
    headerUserChip: document.getElementById('header-user-chip'),
    btnSyncNow: document.getElementById('btn-sync-now'),
    btnQuickUrgent: document.getElementById('btn-quick-urgent'),
    btnLogout: document.getElementById('btn-logout'),

    // Calendar Page
    calendarScopeSubtitle: document.getElementById('calendar-scope-subtitle'),
    calListFilter: document.getElementById('cal-list-filter'),
    calUserFilter: document.getElementById('cal-user-filter'),
    calIncludeSubordinates: document.getElementById('cal-include-subordinates'),
    btnCalAddTask: document.getElementById('btn-cal-add-task'),
    calSelectedDayLabel: document.getElementById('cal-selected-day-label'),
    calSelectedDayCounts: document.getElementById('cal-selected-day-counts'),
    btnOpenDayInQueue: document.getElementById('btn-open-day-in-queue'),
    btnOpenAllInQueue: document.getElementById('btn-open-all-in-queue'),
    calMonthLabel: document.getElementById('calendar-month-label'),
    clock: document.getElementById('live-clock'),
    btnPrevMonth: document.getElementById('btn-prev-month'),
    btnCalToday: document.getElementById('btn-cal-today'),
    btnNextMonth: document.getElementById('btn-next-month'),
    calGrid: document.getElementById('calendar-grid'),

    // Task Queue Page
    tasksPageHeading: document.getElementById('tasks-page-heading'),
    queueScopeSubtitle: document.getElementById('queue-scope-subtitle'),
    queueDaySpotlight: document.getElementById('queue-day-spotlight'),
    queueDayLeafMonth: document.getElementById('queue-day-leaf-month'),
    queueDayLeafNum: document.getElementById('queue-day-leaf-num'),
    queueDayKicker: document.getElementById('queue-day-kicker'),
    queueDayRelative: document.getElementById('queue-day-relative'),
    queueDayTitle: document.getElementById('queue-day-title'),
    queueDaySummary: document.getElementById('queue-day-summary'),
    queueDatePicker: document.getElementById('queue-date-picker'),
    btnOpenAddModal: document.getElementById('btn-open-add-modal'),
    btnClearCompleted: document.getElementById('btn-clear-completed'),
    queueListsBar: document.getElementById('queue-lists-bar'),
    activeListBanner: document.getElementById('active-list-banner'),
    statUrgent: document.getElementById('stat-urgent'),
    statOverdue: document.getElementById('stat-overdue'),
    statDayLabel: document.getElementById('stat-day-label'),
    statDayCount: document.getElementById('stat-day-count'),
    statDayHint: document.getElementById('stat-day-hint'),
    statCompleted: document.getElementById('stat-completed'),
    statCards: document.querySelectorAll('[data-stat-filter]'),
    btnQueuePrevDay: document.getElementById('btn-queue-prev-day'),
    btnQueueToday: document.getElementById('btn-queue-today'),
    btnQueueNextDay: document.getElementById('btn-queue-next-day'),
    btnModeDay: document.getElementById('btn-mode-day'),
    btnModeAll: document.getElementById('btn-mode-all'),
    queueUserFilter: document.getElementById('queue-user-filter'),
    queueIncludeSubordinates: document.getElementById('queue-include-subordinates'),
    filterTabs: document.querySelectorAll('.filter-tab'),
    searchInput: document.getElementById('search-input'),
    sortSelect: document.getElementById('sort-select'),
    resultsMeta: document.getElementById('results-meta'),
    taskList: document.getElementById('task-list'),
    emptyState: document.getElementById('empty-state'),
    emptyTitle: document.getElementById('empty-title'),
    emptyDesc: document.getElementById('empty-description'),
    btnEmptyAdd: document.getElementById('btn-empty-add'),
    btnEmptyAction: document.getElementById('btn-empty-action'),

    // Configurations
    rightsBanner: document.getElementById('rights-banner'),
    configTabs: document.querySelectorAll('.config-tab'),
    configPanelUsers: document.getElementById('config-panel-users'),
    configPanelLists: document.getElementById('config-panel-lists'),
    configPanelProfiles: document.getElementById('config-panel-profiles'),
    configPanelPreferences: document.getElementById('config-panel-preferences'),

    // Config: Users
    btnOpenUserModal: document.getElementById('btn-open-user-modal'),
    usersReadonlyNotice: document.getElementById('users-readonly-notice'),
    userTree: document.getElementById('user-tree'),

    // Config: Task Lists
    btnOpenListModal: document.getElementById('btn-open-list-modal'),
    listsReadonlyNotice: document.getElementById('lists-readonly-notice'),
    managedListsGrid: document.getElementById('managed-lists-grid'),

    // Config: Access Profiles
    accessReadonlyNotice: document.getElementById('access-readonly-notice'),
    btnNewAccessProfile: document.getElementById('btn-new-access-profile'),
    accessProfileList: document.getElementById('access-profile-list'),
    accessProfileForm: document.getElementById('access-profile-form'),
    accessEditorHeading: document.getElementById('access-editor-heading'),
    apId: document.getElementById('ap-id'),
    apName: document.getElementById('ap-name'),
    apNameError: document.getElementById('ap-name-error'),
    apDescription: document.getElementById('ap-description'),
    apScope: document.getElementById('ap-scope'),
    apColor: document.getElementById('ap-color'),
    permCreate: document.getElementById('perm-create'),
    permAssign: document.getElementById('perm-assign'),
    permEdit: document.getElementById('perm-edit'),
    permEscalate: document.getElementById('perm-escalate'),
    permComplete: document.getElementById('perm-complete'),
    permDelete: document.getElementById('perm-delete'),
    permLists: document.getElementById('perm-lists'),
    permUsers: document.getElementById('perm-users'),
    permProfiles: document.getElementById('perm-profiles'),
    apListRightsMatrix: document.getElementById('ap-list-rights-matrix'),
    apEditorActions: document.getElementById('ap-editor-actions'),
    btnDeleteAccessProfile: document.getElementById('btn-delete-access-profile'),
    btnSaveAccessProfile: document.getElementById('btn-save-access-profile'),

    // Config: Preferences
    preferencesForm: document.getElementById('preferences-form'),
    prefLandingPage: document.getElementById('pref-landing-page'),
    prefDefaultSort: document.getElementById('pref-default-sort'),
    prefDefaultUrgency: document.getElementById('pref-default-urgency'),
    prefDefaultDateMode: document.getElementById('pref-default-date-mode'),
    prefManualOffline: document.getElementById('pref-manual-offline'),
    adminResetZone: document.getElementById('admin-reset-zone'),
    btnResetDemo: document.getElementById('btn-reset-demo'),

    // Add Task Modal
    addDialog: document.getElementById('add-dialog'),
    addDialogTitle: document.getElementById('add-dialog-title'),
    urgentModeBadge: document.getElementById('urgent-mode-badge'),
    taskForm: document.getElementById('task-form'),
    titleInput: document.getElementById('task-title'),
    taskListSelect: document.getElementById('task-list-select'),
    taskUserSelect: document.getElementById('task-user'),
    deadlineInput: document.getElementById('task-deadline'),
    categorySelect: document.getElementById('task-category'),
    notesInput: document.getElementById('task-notes'),
    titleError: document.getElementById('title-error'),
    deadlineError: document.getElementById('deadline-error'),
    btnAddAsCritical: document.getElementById('btn-add-as-critical'),
    btnCloseAddDialog: document.getElementById('btn-close-add-dialog'),
    btnCancelAdd: document.getElementById('btn-cancel-add'),

    // Edit Task Modal
    editDialog: document.getElementById('edit-dialog'),
    editForm: document.getElementById('edit-form'),
    editId: document.getElementById('edit-id'),
    editTitle: document.getElementById('edit-title'),
    editListSelect: document.getElementById('edit-list'),
    editUserSelect: document.getElementById('edit-user'),
    editUrgency: document.getElementById('edit-urgency'),
    editCategory: document.getElementById('edit-category'),
    editDeadline: document.getElementById('edit-deadline'),
    editNotes: document.getElementById('edit-notes'),
    editTitleError: document.getElementById('edit-title-error'),
    editDeadlineError: document.getElementById('edit-deadline-error'),
    btnCloseDialog: document.getElementById('btn-close-dialog'),
    btnCancelEdit: document.getElementById('btn-cancel-edit'),

    // User Modal
    userDialog: document.getElementById('user-dialog'),
    userDialogTitle: document.getElementById('user-dialog-title'),
    userForm: document.getElementById('user-form'),
    userEditId: document.getElementById('user-edit-id'),
    userNameInput: document.getElementById('user-name'),
    userEmailInput: document.getElementById('user-email'),
    userUsernameInput: document.getElementById('user-username'),
    userPasswordInput: document.getElementById('user-password'),
    userPasswordHint: document.getElementById('user-password-hint'),
    userTitleInput: document.getElementById('user-title'),
    userAccessProfileSelect: document.getElementById('user-access-profile'),
    userParentSelect: document.getElementById('user-parent'),
    userNameError: document.getElementById('user-name-error'),
    userEmailError: document.getElementById('user-email-error'),
    userUsernameError: document.getElementById('user-username-error'),
    userPasswordError: document.getElementById('user-password-error'),
    userTitleError: document.getElementById('user-title-error'),
    btnSubmitUser: document.getElementById('btn-submit-user'),
    btnCloseUserDialog: document.getElementById('btn-close-user-dialog'),
    btnCancelUser: document.getElementById('btn-cancel-user'),

    // Task List Modal
    listDialog: document.getElementById('list-dialog'),
    listDialogTitle: document.getElementById('list-dialog-title'),
    listForm: document.getElementById('list-form'),
    listEditId: document.getElementById('list-edit-id'),
    listNameInput: document.getElementById('list-name'),
    listDescInput: document.getElementById('list-description'),
    listIsPersonalInput: document.getElementById('list-is-personal'),
    listNameError: document.getElementById('list-name-error'),
    btnSubmitList: document.getElementById('btn-submit-list'),
    btnCloseListDialog: document.getElementById('btn-close-list-dialog'),
    btnCancelList: document.getElementById('btn-cancel-list'),

    toastRegion: document.getElementById('toast-region')
  };

  /* ---------- Utilitários ---------- */

  function slugify(str) {
    return (
      String(str || 'item')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '') || 'item'
    );
  }

  function displayCategory(cat) {
    return CATEGORY_DISPLAY[cat] || cat || '';
  }

  function toDatetimeLocalValue(date) {
    return (
      date.getFullYear() +
      '-' +
      pad(date.getMonth() + 1) +
      '-' +
      pad(date.getDate()) +
      'T' +
      pad(date.getHours()) +
      ':' +
      pad(date.getMinutes())
    );
  }

  function addHours(baseDate, hours) {
    return new Date(baseDate.getTime() + hours * 3600 * 1000);
  }

  function getInitials(name) {
    const parts = String(name || '?').trim().split(/\s+/).filter(Boolean);
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }

  function formatDayHeading(dateKey) {
    const date = parseDateKey(dateKey);
    const todayKey = toDateKey(new Date());
    const label = date.toLocaleDateString(LOCALE, {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    });
    return dateKey === todayKey ? `Hoje · ${label}` : label;
  }

  function formatShortDate(dateKey) {
    const date = parseDateKey(dateKey);
    return date.toLocaleDateString(LOCALE, {
      weekday: 'short',
      day: 'numeric',
      month: 'short'
    });
  }

  function getDayRelationMeta(dateKey) {
    const date = parseDateKey(dateKey);
    const todayDate = parseDateKey(toDateKey(new Date()));
    const diffDays = Math.round((date.getTime() - todayDate.getTime()) / 86400000);

    let stateClass = 'is-today';
    let badgeText = 'Hoje';
    if (diffDays === 1) {
      stateClass = 'is-future';
      badgeText = 'Amanhã';
    } else if (diffDays === -1) {
      stateClass = 'is-past';
      badgeText = 'Ontem';
    } else if (diffDays > 1) {
      stateClass = 'is-future';
      badgeText = `Em ${diffDays} dias`;
    } else if (diffDays < -1) {
      stateClass = 'is-past';
      badgeText = `Há ${Math.abs(diffDays)} dias`;
    }

    const rawFull = date.toLocaleDateString(LOCALE, {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    });
    const fullDateLabel = rawFull.charAt(0).toUpperCase() + rawFull.slice(1);
    const monthShort = date
      .toLocaleDateString(LOCALE, { month: 'short' })
      .replace(/\./g, '')
      .toUpperCase();

    return {
      diffDays,
      stateClass,
      badgeText,
      fullDateLabel,
      monthShort,
      dayNum: pad(date.getDate())
    };
  }

  function formatRelativeDeadline(isoString, completed) {
    if (completed) return { text: 'Concluída', status: 'done' };
    const now = Date.now();
    const target = new Date(isoString).getTime();
    const diffMs = target - now;
    const absMin = Math.round(Math.abs(diffMs) / 60000);

    const fmt = (mins) => {
      if (mins < 60) return `${Math.max(1, mins)}min`;
      const hours = Math.floor(mins / 60);
      const remMins = mins % 60;
      if (hours < 24) return remMins > 0 ? `${hours}h ${remMins}min` : `${hours}h`;
      const days = Math.floor(hours / 24);
      const remHours = hours % 24;
      return remHours > 0 ? `${days}d ${remHours}h` : `${days}d`;
    };

    if (diffMs < 0) return { text: `Atrasada há ${fmt(absMin)}`, status: 'overdue' };
    if (diffMs <= 24 * 3600 * 1000) return { text: `Vence em ${fmt(absMin)}`, status: 'soon' };
    return { text: `Vence em ${fmt(absMin)}`, status: 'normal' };
  }

  function formatAbsoluteDeadline(isoString) {
    const date = new Date(isoString);
    return date.toLocaleString(LOCALE, {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  function showModalSafe(dialogEl) {
    if (typeof dialogEl.showModal === 'function') dialogEl.showModal();
    else dialogEl.setAttribute('open', 'open');
  }

  function closeModalSafe(dialogEl) {
    if (typeof dialogEl.close === 'function') dialogEl.close();
    else dialogEl.removeAttribute('open');
  }

  let toastTimer = null;

  function showToast(message) {
    els.toastRegion.innerHTML = '';
    const toast = document.createElement('div');
    toast.className = 'toast';
    const span = document.createElement('span');
    span.textContent = message;
    toast.appendChild(span);
    els.toastRegion.appendChild(toast);

    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      els.toastRegion.innerHTML = '';
    }, 5000);
  }

  function isConnected() {
    return navigator.onLine !== false && !state.manualOffline && state.isOnline;
  }

  function setSyncIndicator(syncing, label) {
    state.isSyncing = syncing;
    if (!els.syncStatusLabel) return;
    els.syncStatusLabel.classList.remove('is-offline', 'is-pending', 'is-syncing');

    const pending = state.outbox.length;
    if (syncing) {
      els.syncStatusLabel.textContent = label || 'Sincronizando…';
      els.syncStatusLabel.classList.add('is-syncing');
    } else if (!isConnected()) {
      els.syncStatusLabel.textContent =
        pending > 0
          ? `Offline · ${pending} ${pending === 1 ? 'pendente' : 'pendentes'}`
          : 'Modo Offline (Cache)';
      els.syncStatusLabel.classList.add(pending > 0 ? 'is-pending' : 'is-offline');
    } else if (pending > 0) {
      els.syncStatusLabel.textContent = `${pending} ${pending === 1 ? 'pendente' : 'pendentes'} de envio`;
      els.syncStatusLabel.classList.add('is-pending');
    } else {
      els.syncStatusLabel.textContent = label || 'Nuvem Supabase';
    }
  }

  function renderOfflineBanner() {
    if (!els.offlineBanner) return;
    const pending = state.outbox.length;
    if (isConnected() && pending === 0) {
      els.offlineBanner.classList.add('hidden');
      return;
    }

    els.offlineBanner.classList.remove('hidden');
    if (!isConnected()) {
      els.offlineBanner.classList.remove('is-online-pending');
      const pendingText =
        pending > 0
          ? ` ${pending} ${pending === 1 ? 'alteração local na fila' : 'alterações locais na fila'} para sincronizar ao reconectar.`
          : ' Alterações nas tarefas serão salvas localmente e sincronizadas automaticamente quando reconectar.';
      els.offlineBannerMessage.textContent = `Modo Offline — Trabalhando com o cache local.${pendingText}`;
      if (state.manualOffline && navigator.onLine !== false) {
        els.btnBannerSync.textContent = 'Ir Online e Sincronizar';
        els.btnBannerSync.classList.remove('hidden');
      } else {
        els.btnBannerSync.classList.add('hidden');
      }
    } else {
      els.offlineBanner.classList.add('is-online-pending');
      els.offlineBannerMessage.textContent = `Conexão restabelecida — ${pending} ${pending === 1 ? 'alteração offline aguardando' : 'alterações offline aguardando'} envio para o Supabase.`;
      els.btnBannerSync.textContent = 'Sincronizar Pendentes';
      els.btnBannerSync.classList.remove('hidden');
    }
  }

  /* ---------- Cache Offline e Fila de Sincronização ---------- */

  function cacheKeyFor(userId) {
    return `pulsetask_cache_v1_${userId}`;
  }

  function outboxKeyFor(userId) {
    return `pulsetask_outbox_v1_${userId}`;
  }

  function saveLocalSnapshot() {
    const uid = state.authenticatedUserId;
    if (!uid) return;
    try {
      localStorage.setItem(
        cacheKeyFor(uid),
        JSON.stringify({
          accessProfiles: state.accessProfiles,
          users: state.users,
          taskLists: state.taskLists,
          listRights: state.listRights,
          tasks: state.tasks,
          preferences: state.preferences,
          lastSyncedAt: state.lastSyncedAt
        })
      );
    } catch (err) {
      console.warn('Não foi possível salvar cache offline:', err);
    }
  }

  function loadLocalSnapshot(userId, { resetSelection = false } = {}) {
    if (!userId) return false;
    try {
      const raw = localStorage.getItem(cacheKeyFor(userId));
      if (!raw) return false;
      const snap = JSON.parse(raw);
      if (!snap || !Array.isArray(snap.users) || !Array.isArray(snap.accessProfiles)) return false;

      state.accessProfiles = snap.accessProfiles || [];
      state.users = snap.users || [];
      state.taskLists = snap.taskLists || [];
      state.listRights = snap.listRights || [];
      state.tasks = snap.tasks || [];
      state.authenticatedUserId = userId;
      state.lastSyncedAt = snap.lastSyncedAt || null;
      if (snap.preferences) {
        state.preferences = { ...state.preferences, ...snap.preferences };
      }

      if (resetSelection || !state.selectedUserId) {
        const ap = getCurrentAccessProfile();
        const rootUser = state.users.find((u) => !u.parent_id);
        state.selectedUserId =
          ap && ap.scope === 'all' && rootUser ? rootUser.id : state.authenticatedUserId;
        state.sort = state.preferences.default_sort;
        state.dateMode = state.preferences.default_date_mode;
        els.sortSelect.value = state.sort;
      }

      ensureValidSelectedUser();
      ensureValidSelectedList();
      return true;
    } catch (_) {
      return false;
    }
  }

  function loadOutbox(userId) {
    if (!userId) {
      state.outbox = [];
      return;
    }
    try {
      const raw = localStorage.getItem(outboxKeyFor(userId));
      state.outbox = raw ? JSON.parse(raw) : [];
      if (!Array.isArray(state.outbox)) state.outbox = [];
    } catch (_) {
      state.outbox = [];
    }
  }

  function saveOutbox() {
    const uid = state.authenticatedUserId;
    if (!uid) return;
    try {
      localStorage.setItem(outboxKeyFor(uid), JSON.stringify(state.outbox));
    } catch (err) {
      console.warn('Não foi possível salvar fila offline:', err);
    }
  }

  function isTempId(id) {
    return String(id || '').startsWith('tmp_');
  }

  function enqueueCreateTask(tempId, payload) {
    state.outbox.push({
      opId: `op_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      type: 'create_task',
      tempId,
      payload: { ...payload }
    });
    saveOutbox();
  }

  function enqueueUpdateTask(taskId, patch) {
    if (isTempId(taskId)) {
      const createOp = state.outbox.find((op) => op.type === 'create_task' && op.tempId === String(taskId));
      if (createOp) {
        Object.assign(createOp.payload, patch);
        saveOutbox();
        return;
      }
    }
    const existing = state.outbox.find(
      (op) => op.type === 'update_task' && String(op.taskId) === String(taskId)
    );
    if (existing) {
      Object.assign(existing.patch, patch);
    } else {
      state.outbox.push({
        opId: `op_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        type: 'update_task',
        taskId: Number(taskId),
        patch: { ...patch }
      });
    }
    saveOutbox();
  }

  function enqueueDeleteTask(taskId) {
    if (isTempId(taskId)) {
      state.outbox = state.outbox.filter(
        (op) => !(op.type === 'create_task' && op.tempId === String(taskId))
      );
      saveOutbox();
      return;
    }
    state.outbox = state.outbox.filter(
      (op) => !(op.type === 'update_task' && String(op.taskId) === String(taskId))
    );
    const alreadyQueued = state.outbox.some(
      (op) => op.type === 'delete_task' && String(op.taskId) === String(taskId)
    );
    if (!alreadyQueued) {
      state.outbox.push({
        opId: `op_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        type: 'delete_task',
        taskId: Number(taskId)
      });
    }
    saveOutbox();
  }

  function enqueueSavePreferences(prefs) {
    state.outbox = state.outbox.filter((op) => op.type !== 'save_preferences');
    state.outbox.push({
      opId: `op_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      type: 'save_preferences',
      payload: { ...prefs }
    });
    saveOutbox();
  }

  let isFlushingOutbox = false;

  async function flushOutboxAndSync({ silent = false, resetSelection = false } = {}) {
    if (!state.authenticatedUserId || !navigator.onLine || state.manualOffline) {
      state.isOnline = navigator.onLine !== false && !state.manualOffline;
      setSyncIndicator(false);
      renderOfflineBanner();
      return false;
    }
    if (isFlushingOutbox) return false;
    isFlushingOutbox = true;

    let syncedOps = 0;
    let rejectedOps = 0;

    try {
      setSyncIndicator(true, state.outbox.length > 0 ? `Sincronizando ${state.outbox.length}…` : 'Sincronizando…');

      while (state.outbox.length > 0) {
        const op = state.outbox[0];
        try {
          if (op.type === 'create_task') {
            await sb.rest('tasks', {
              method: 'POST',
              prefer: 'return=representation',
              body: op.payload
            });
          } else if (op.type === 'update_task') {
            await sb.rest('tasks', {
              method: 'PATCH',
              query: `id=eq.${op.taskId}`,
              body: op.patch
            });
          } else if (op.type === 'delete_task') {
            await sb.rest('tasks', {
              method: 'DELETE',
              query: `id=eq.${op.taskId}`
            });
          } else if (op.type === 'save_preferences') {
            await sb.rest('user_preferences', {
              method: 'POST',
              prefer: 'resolution=merge-duplicates',
              body: op.payload
            });
          }

          state.outbox.shift();
          saveOutbox();
          syncedOps += 1;
        } catch (err) {
          if (sb.isNetworkError(err)) {
            state.isOnline = false;
            setSyncIndicator(false);
            renderOfflineBanner();
            if (!silent) showToast('Ainda offline — alterações pendentes continuam salvas localmente.');
            return false;
          }
          state.outbox.shift();
          saveOutbox();
          rejectedOps += 1;
          console.warn('Operação offline rejeitada pelo servidor:', op, err);
        }
      }

      state.isOnline = true;
      const ok = await syncWorkspaceFromSupabase({ resetSelection });
      renderApp();

      if (!silent) {
        if (syncedOps > 0 && rejectedOps === 0) {
          showToast(
            `${syncedOps} ${syncedOps === 1 ? 'alteração offline sincronizada' : 'alterações offline sincronizadas'} com o Supabase`
          );
        } else if (syncedOps > 0 && rejectedOps > 0) {
          showToast(`${syncedOps} sincronizadas (${rejectedOps} bloqueadas por permissão)`);
        } else if (rejectedOps > 0) {
          showToast(`${rejectedOps} ${rejectedOps === 1 ? 'alteração foi bloqueada' : 'alterações foram bloqueadas'} pelas permissões do servidor`);
        } else if (ok) {
          showToast('Dados atualizados do Supabase com sucesso');
        }
      }
      return ok;
    } finally {
      isFlushingOutbox = false;
      setSyncIndicator(false);
      renderOfflineBanner();
    }
  }

  /* ---------- Sincronização com Supabase ---------- */

  async function syncWorkspaceFromSupabase({ resetSelection = false } = {}) {
    const session = sb.getSession();
    if (!session?.user?.id) return false;

    setSyncIndicator(true);
    try {
      const [profiles, users, lists, rights, tasks, prefs] = await Promise.all([
        sb.rest('access_profiles', { query: 'select=*&order=id.asc' }),
        sb.rest('app_users', { query: 'select=*&order=created_at.asc' }),
        sb.rest('task_lists', { query: 'select=*&order=id.asc' }),
        sb.rest('access_profile_list_rights', { query: 'select=*' }),
        sb.rest('tasks', { query: 'select=*&order=urgency.desc,deadline.asc' }),
        sb.rest('user_preferences', { query: `select=*&user_id=eq.${session.user.id}` })
      ]);

      state.isOnline = true;
      state.accessProfiles = profiles || [];
      state.users = users || [];
      state.taskLists = lists || [];
      state.listRights = rights || [];
      state.tasks = tasks || [];
      state.authenticatedUserId = session.user.id;
      state.lastSyncedAt = new Date().toISOString();

      if (prefs && prefs[0]) {
        state.preferences = {
          landing_page: prefs[0].landing_page || 'calendar',
          default_sort: prefs[0].default_sort || 'smart',
          default_urgency: Number(prefs[0].default_urgency || 2),
          default_date_mode: prefs[0].default_date_mode || 'day'
        };
      }

      if (resetSelection || !state.selectedUserId) {
        const ap = getCurrentAccessProfile();
        const rootUser = state.users.find((u) => !u.parent_id);
        state.selectedUserId =
          ap && ap.scope === 'all' && rootUser ? rootUser.id : state.authenticatedUserId;
        state.sort = state.preferences.default_sort;
        state.dateMode = state.preferences.default_date_mode;
        els.sortSelect.value = state.sort;
      }

      ensureValidSelectedUser();
      ensureValidSelectedList();
      saveLocalSnapshot();
      setSyncIndicator(false, 'Nuvem Supabase');
      return true;
    } catch (err) {
      if (sb.isNetworkError(err)) {
        state.isOnline = false;
        const loaded = loadLocalSnapshot(session.user.id, { resetSelection });
        setSyncIndicator(false);
        renderOfflineBanner();
        return loaded;
      }
      setSyncIndicator(false, 'Erro de Sincronização');
      showToast(`Erro ao sincronizar com Supabase: ${err.message}`);
      return false;
    }
  }

  /* ---------- Auxiliares de Domínio ---------- */

  function getAccessProfileById(id) {
    return state.accessProfiles.find((p) => Number(p.id) === Number(id)) || state.accessProfiles[0] || null;
  }

  function getUserById(id) {
    return state.users.find((u) => u.id === id) || null;
  }

  function getTaskListById(id) {
    return state.taskLists.find((l) => Number(l.id) === Number(id)) || null;
  }

  function getCurrentUser() {
    return state.authenticatedUserId ? getUserById(state.authenticatedUserId) : null;
  }

  function getCurrentAccessProfile() {
    const user = getCurrentUser();
    return user ? getAccessProfileById(user.access_profile_id) : null;
  }

  function hasPermission(colName) {
    const ap = getCurrentAccessProfile();
    return Boolean(ap && ap[colName]);
  }

  function getProfileListAccess(profileId, listId) {
    const match = state.listRights.find(
      (r) => Number(r.access_profile_id) === Number(profileId) && Number(r.list_id) === Number(listId)
    );
    if (match) return match.access_level;
    const ap = getAccessProfileById(profileId);
    if (!ap) return 'none';
    if (ap.can_manage_profiles) return 'write';
    if (!(ap.can_create_tasks || ap.can_edit_tasks || ap.can_complete_tasks || ap.can_escalate_urgency)) {
      return 'read';
    }
    return 'write';
  }

  function getCurrentListAccess(listId) {
    const ap = getCurrentAccessProfile();
    return ap ? getProfileListAccess(ap.id, listId) : 'none';
  }

  function getReadableLists() {
    return state.taskLists.filter((l) => {
      const lvl = getCurrentListAccess(l.id);
      return lvl === 'read' || lvl === 'write';
    });
  }

  function getWritableLists() {
    return state.taskLists.filter((l) => getCurrentListAccess(l.id) === 'write');
  }

  function ensureValidSelectedList() {
    if (state.selectedListId === 'all') return;
    const readableIds = new Set(getReadableLists().map((l) => Number(l.id)));
    if (!readableIds.has(Number(state.selectedListId))) {
      state.selectedListId = 'all';
    }
  }

  function getUserChildren(parentId) {
    return state.users.filter((u) => (u.parent_id || null) === (parentId || null));
  }

  function getSubtreeUserIds(rootId) {
    const result = [];
    const visited = new Set();
    const walk = (id) => {
      if (visited.has(id)) return;
      visited.add(id);
      result.push(id);
      getUserChildren(id).forEach((child) => walk(child.id));
    };
    walk(rootId);
    return result;
  }

  function getPermittedUserIds() {
    const currentUser = getCurrentUser();
    const ap = getCurrentAccessProfile();
    if (!currentUser || !ap) return new Set();

    if (ap.scope === 'all') return new Set(state.users.map((u) => u.id));
    if (ap.scope === 'subtree') return new Set(getSubtreeUserIds(currentUser.id));
    return new Set([currentUser.id]);
  }

  function ensureValidSelectedUser() {
    const currentUser = getCurrentUser();
    if (!currentUser) return;
    const permitted = getPermittedUserIds();
    if (!permitted.has(state.selectedUserId)) {
      const ap = getCurrentAccessProfile();
      const rootUser = state.users.find((u) => !u.parent_id);
      state.selectedUserId =
        ap && ap.scope === 'all' && rootUser ? rootUser.id : currentUser.id;
    }
  }

  function getActiveViewUserIds() {
    ensureValidSelectedUser();
    const currentUser = getCurrentUser();
    const ap = getCurrentAccessProfile();
    if (!currentUser || !ap) return new Set();

    const permitted = getPermittedUserIds();
    if (ap.scope === 'self') return new Set([currentUser.id]);

    const candidates = state.includeSubordinates
      ? getSubtreeUserIds(state.selectedUserId)
      : [state.selectedUserId];

    return new Set(candidates.filter((id) => permitted.has(id)));
  }

  function getFlattenedUsers() {
    const out = [];
    const visited = new Set();
    const walk = (parentId, depth) => {
      state.users
        .filter((u) => (u.parent_id || null) === (parentId || null))
        .forEach((u) => {
          if (visited.has(u.id)) return;
          visited.add(u.id);
          out.push({ user: u, depth });
          walk(u.id, depth + 1);
        });
    };
    walk(null, 0);
    state.users.forEach((u) => {
      if (!visited.has(u.id)) out.push({ user: u, depth: 0 });
    });
    return out;
  }

  function populateUserSelect(selectEl, { allowedIds = null, includeTopLevelOption = false, excludeIds = null, selectedValue = '' } = {}) {
    selectEl.innerHTML = '';
    if (includeTopLevelOption) {
      const opt = document.createElement('option');
      opt.value = '';
      opt.textContent = 'Nível Superior (Diretoria / Raiz)';
      selectEl.appendChild(opt);
    }

    getFlattenedUsers().forEach(({ user, depth }) => {
      if (allowedIds && !allowedIds.has(user.id)) return;
      if (excludeIds && excludeIds.has(user.id)) return;

      const opt = document.createElement('option');
      opt.value = user.id;
      const prefix = depth > 0 ? `${'\u00A0\u00A0'.repeat(depth)}↳ ` : '';
      const ap = getAccessProfileById(user.access_profile_id);
      opt.textContent = `${prefix}${user.name} (${ap ? ap.name : user.title})`;
      if (user.id === selectedValue) opt.selected = true;
      selectEl.appendChild(opt);
    });
  }

  function populateAccessProfileSelect(selectEl, selectedValue = '') {
    selectEl.innerHTML = '';
    state.accessProfiles.forEach((ap) => {
      const opt = document.createElement('option');
      opt.value = String(ap.id);
      opt.textContent = `${ap.name} — ${SCOPE_LABELS[ap.scope]}`;
      if (Number(ap.id) === Number(selectedValue)) opt.selected = true;
      selectEl.appendChild(opt);
    });
  }

  function populateTaskListSelect(selectEl, { lists, includeAllOption = false, selectedValue = '' } = {}) {
    selectEl.innerHTML = '';
    if (includeAllOption) {
      const opt = document.createElement('option');
      opt.value = 'all';
      opt.textContent = `Todas as Listas Acessíveis (${lists.length})`;
      if (selectedValue === 'all') opt.selected = true;
      selectEl.appendChild(opt);
    }
    lists.forEach((l) => {
      const opt = document.createElement('option');
      opt.value = String(l.id);
      const access = getCurrentListAccess(l.id);
      const tags = [];
      if (l.is_personal) tags.push('Privada');
      if (access === 'read') tags.push('Somente Leitura');
      opt.textContent = tags.length > 0 ? `${l.name} (${tags.join(' · ')})` : l.name;
      if (String(l.id) === String(selectedValue)) opt.selected = true;
      selectEl.appendChild(opt);
    });
  }

  function isPersonalList(listId) {
    const list = getTaskListById(listId);
    return Boolean(list && list.is_personal);
  }

  function canDeleteTask(task) {
    if (!task || getCurrentListAccess(task.list_id) !== 'write') return false;
    const isOwnPersonal = isPersonalList(task.list_id) && task.assignee_id === state.authenticatedUserId;
    return hasPermission('can_delete_tasks') || (isOwnPersonal && hasPermission('can_edit_tasks'));
  }

  function syncAssigneeForSelectedList(listSelectEl, userSelectEl, preferredUserId) {
    const listId = Number(listSelectEl.value);
    const personal = isPersonalList(listId);
    if (personal) {
      populateUserSelect(userSelectEl, {
        allowedIds: new Set([state.authenticatedUserId]),
        includeTopLevelOption: false,
        selectedValue: state.authenticatedUserId
      });
      userSelectEl.disabled = true;
      return;
    }

    const canAssignOthers = hasPermission('can_assign_others');
    const assignableIds = canAssignOthers
      ? getPermittedUserIds()
      : new Set([preferredUserId || state.authenticatedUserId]);
    const targetId = assignableIds.has(preferredUserId)
      ? preferredUserId
      : state.authenticatedUserId;

    populateUserSelect(userSelectEl, {
      allowedIds: assignableIds,
      includeTopLevelOption: false,
      selectedValue: targetId
    });
    userSelectEl.disabled = !canAssignOthers;
  }

  /* ---------- Roteamento ---------- */

  function parseRouteFromHash() {
    const clean = (window.location.hash || '').replace(/^#\/?/, '').split('?')[0].toLowerCase();
    if (clean === 'login' || clean === 'calendar' || clean === 'tasks' || clean === 'configurations') {
      return clean;
    }
    return '';
  }

  function navigateTo(route) {
    const targetHash = `#/${route}`;
    if (window.location.hash !== targetHash) {
      window.location.hash = targetHash;
    } else {
      syncRouteAndRender();
    }
  }

  function syncRouteAndRender() {
    const requested = parseRouteFromHash();

    if (!state.authenticatedUserId || !getCurrentUser()) {
      state.activeRoute = 'login';
      if (requested !== 'login') {
        window.history.replaceState(null, '', '#/login');
      }
      renderApp();
      return;
    }

    if (!requested || requested === 'login') {
      state.activeRoute = state.preferences.landing_page || 'calendar';
      window.history.replaceState(null, '', `#/${state.activeRoute}`);
    } else {
      state.activeRoute = requested;
    }

    renderApp();
  }

  /* ---------- Autenticação ---------- */

  async function loginWithEmailPassword(rawEmail, password) {
    const email = rawEmail.includes('@') ? rawEmail.trim().toLowerCase() : `${rawEmail.trim().toLowerCase()}@pulsetask.app`;
    els.loginError.textContent = '';
    els.loginSuccess.classList.add('hidden');
    els.btnLoginSubmit.disabled = true;
    els.btnLoginSubmit.textContent = 'Entrando…';

    try {
      const session = await sb.signInWithPassword(email, password);
      loadOutbox(session.user.id);
      state.authenticatedUserId = session.user.id;
      if (state.outbox.length > 0) {
        await flushOutboxAndSync({ silent: true, resetSelection: true });
      }
      const ok = await syncWorkspaceFromSupabase({ resetSelection: true });
      if (!ok) {
        throw new Error('Autenticado, mas não foi possível carregar seu perfil.');
      }
      const user = getCurrentUser();
      const ap = getCurrentAccessProfile();
      navigateTo(state.preferences.landing_page || 'calendar');
      showToast(`Conectado como ${user.name} (${ap.name})`);
    } catch (err) {
      els.loginError.textContent = err.message || 'Credenciais inválidas.';
    } finally {
      els.btnLoginSubmit.disabled = false;
      els.btnLoginSubmit.textContent = state.authMode === 'signup' ? 'Criar Conta' : 'Entrar';
    }
  }

  async function signUpAccount(email, password, fullName) {
    els.loginError.textContent = '';
    els.loginSuccess.classList.add('hidden');
    els.btnLoginSubmit.disabled = true;
    els.btnLoginSubmit.textContent = 'Criando conta…';

    try {
      const res = await sb.signUp(email.trim().toLowerCase(), password, fullName.trim());
      if (res.session) {
        await syncWorkspaceFromSupabase({ resetSelection: true });
        navigateTo(state.preferences.landing_page || 'calendar');
        showToast(`Bem-vindo(a), ${fullName.trim()}!`);
      } else {
        els.loginSuccess.textContent =
          'Conta criada! Verifique seu e-mail para confirmar o cadastro ou peça a um Administrador para ativar sua conta.';
        els.loginSuccess.classList.remove('hidden');
      }
    } catch (err) {
      els.loginError.textContent = err.message || 'Não foi possível criar a conta.';
    } finally {
      els.btnLoginSubmit.disabled = false;
      els.btnLoginSubmit.textContent = state.authMode === 'signup' ? 'Criar Conta' : 'Entrar';
    }
  }

  async function signOut() {
    const prevUser = getCurrentUser();
    await sb.signOut();
    state.authenticatedUserId = null;
    state.users = [];
    state.tasks = [];
    state.taskLists = [];
    state.listRights = [];
    state.accessProfiles = [];
    state.outbox = [];
    state.selectedListId = 'all';
    els.loginForm.reset();
    els.loginError.textContent = '';
    els.loginSuccess.classList.add('hidden');
    navigateTo('login');
    if (prevUser) showToast(`Sessão encerrada (${prevUser.name})`);
  }

  /* ---------- Filtragem e Ordenação ---------- */

  function isOverdue(task) {
    return !task.completed && new Date(task.deadline).getTime() < Date.now();
  }

  function getTaskDateKey(task) {
    return toDateKey(new Date(task.deadline));
  }

  function getUserAndListScopedTasks({ ignoreSelectedList = false } = {}) {
    const allowedUsers = getActiveViewUserIds();
    const readableListIds = new Set(getReadableLists().map((l) => Number(l.id)));

    return state.tasks.filter((t) => {
      if (isPersonalList(t.list_id) && t.assignee_id !== state.authenticatedUserId) return false;
      if (!allowedUsers.has(t.assignee_id)) return false;
      if (!readableListIds.has(Number(t.list_id))) return false;
      if (!ignoreSelectedList && state.selectedListId !== 'all' && Number(t.list_id) !== Number(state.selectedListId)) {
        return false;
      }
      return true;
    });
  }

  function getDateUserListScopedTasks() {
    const scoped = getUserAndListScopedTasks();
    if (state.dateMode === 'all') return scoped;
    return scoped.filter((t) => getTaskDateKey(t) === state.selectedDateKey);
  }

  function getFilteredAndSortedTasks() {
    const query = state.search.trim().toLowerCase();
    const scoped = getDateUserListScopedTasks();

    const filtered = scoped.filter((task) => {
      if (state.filter === 'active' && task.completed) return false;
      if (state.filter === 'urgent' && (task.completed || task.urgency < 4)) return false;
      if (state.filter === 'overdue' && !isOverdue(task)) return false;
      if (state.filter === 'completed' && !task.completed) return false;

      if (query) {
        const owner = getUserById(task.assignee_id);
        const list = getTaskListById(task.list_id);
        const hay = `${task.title} ${task.notes || ''} ${displayCategory(task.category)} ${owner ? owner.name : ''} ${list ? list.name : ''} ${URGENCY_LABELS[task.urgency]}`.toLowerCase();
        if (!hay.includes(query)) return false;
      }
      return true;
    });

    filtered.sort((a, b) => {
      if (a.completed !== b.completed) return a.completed ? 1 : -1;
      const deadA = new Date(a.deadline).getTime();
      const deadB = new Date(b.deadline).getTime();

      switch (state.sort) {
        case 'deadline':
          return deadA - deadB || b.urgency - a.urgency;
        case 'urgency':
          return b.urgency - a.urgency || deadA - deadB;
        case 'newest':
          return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
        case 'smart':
        default:
          if (b.urgency !== a.urgency) return b.urgency - a.urgency;
          return deadA - deadB;
      }
    });

    return filtered;
  }

  /* ---------- Renderização Página 1: Login ---------- */

  function renderLoginPage() {
    els.authTabs.forEach((tab) => {
      const active = tab.getAttribute('data-auth-mode') === state.authMode;
      tab.classList.toggle('active', active);
      tab.setAttribute('aria-selected', String(active));
    });

    const isSignUp = state.authMode === 'signup';
    els.signupNameGroup.classList.toggle('hidden', !isSignUp);
    els.btnLoginSubmit.textContent = isSignUp ? 'Criar Conta' : 'Entrar';
  }

  /* ---------- Renderização Cabeçalho ---------- */

  function renderHeader() {
    const user = getCurrentUser();
    const ap = getCurrentAccessProfile();
    if (!user || !ap) return;

    els.navLinks.forEach((link) => {
      const isMatch = link.getAttribute('data-route') === state.activeRoute;
      link.classList.toggle('is-active', isMatch);
      if (isMatch) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    });

    const activeTasksCount = getUserAndListScopedTasks({ ignoreSelectedList: true }).filter((t) => !t.completed).length;
    els.navActiveCount.textContent = String(activeTasksCount);

    els.headerUserChip.innerHTML = '';
    const av = document.createElement('span');
    av.className = 'user-avatar user-avatar-sm';
    av.style.backgroundColor = user.color;
    av.textContent = getInitials(user.name);
    av.setAttribute('aria-hidden', 'true');

    const name = document.createElement('span');
    name.textContent = user.name;

    const pill = document.createElement('span');
    pill.className = 'access-pill';
    pill.style.backgroundColor = ap.color;
    pill.textContent = ap.name;

    els.headerUserChip.appendChild(av);
    els.headerUserChip.appendChild(name);
    els.headerUserChip.appendChild(pill);

    const canCreateAnywhere = hasPermission('can_create_tasks') && getWritableLists().length > 0;
    els.btnQuickUrgent.disabled = !canCreateAnywhere;
    els.btnQuickUrgent.title = canCreateAnywhere
      ? 'Criar tarefa Nível 5 Crítica'
      : 'Restrito pelo seu Perfil de Acesso ou permissões de lista';

    setSyncIndicator(state.isSyncing);
    renderOfflineBanner();
  }

  function syncScopeControls(selectEl, checkboxEl) {
    const ap = getCurrentAccessProfile();
    const permittedIds = getPermittedUserIds();
    const selfOnly = ap.scope === 'self';

    populateUserSelect(selectEl, {
      allowedIds: permittedIds,
      includeTopLevelOption: false,
      selectedValue: state.selectedUserId
    });
    selectEl.disabled = selfOnly;

    checkboxEl.checked = !selfOnly && state.includeSubordinates;
    checkboxEl.disabled = selfOnly;
    if (checkboxEl.parentElement) {
      checkboxEl.parentElement.classList.toggle('is-disabled', selfOnly);
    }
  }

  /* ---------- Renderização Página 2: Calendário ---------- */

  function renderCalendarPage() {
    ensureValidSelectedUser();
    ensureValidSelectedList();

    const ap = getCurrentAccessProfile();
    const selectedUser = getUserById(state.selectedUserId);
    const scopeSize = getActiveViewUserIds().size;
    const readableLists = getReadableLists();
    const selectedList = state.selectedListId === 'all' ? null : getTaskListById(state.selectedListId);

    els.calendarScopeSubtitle.textContent =
      `Lista: ${selectedList ? selectedList.name : `Todas Acessíveis (${readableLists.length})`} · ` +
      `Usuário: ${selectedUser ? selectedUser.name : ''}${scopeSize > 1 ? ` e ${scopeSize - 1} subordinados` : ''} · ` +
      `Perfil: ${ap.name}`;

    populateTaskListSelect(els.calListFilter, {
      lists: readableLists,
      includeAllOption: true,
      selectedValue: state.selectedListId
    });

    syncScopeControls(els.calUserFilter, els.calIncludeSubordinates);

    const canCreateAnywhere = hasPermission('can_create_tasks') && getWritableLists().length > 0;
    els.btnCalAddTask.disabled = !canCreateAnywhere;

    const monthStart = new Date(state.viewYear, state.viewMonth, 1);
    els.calMonthLabel.textContent = monthStart.toLocaleDateString(LOCALE, {
      month: 'long',
      year: 'numeric'
    });

    const dayTasksMap = new Map();
    getUserAndListScopedTasks().forEach((task) => {
      const key = getTaskDateKey(task);
      if (!dayTasksMap.has(key)) dayTasksMap.set(key, []);
      dayTasksMap.get(key).push(task);
    });

    dayTasksMap.forEach((arr) => {
      arr.sort((a, b) => {
        if (a.completed !== b.completed) return a.completed ? 1 : -1;
        return b.urgency - a.urgency || new Date(a.deadline) - new Date(b.deadline);
      });
    });

    const selTasks = dayTasksMap.get(state.selectedDateKey) || [];
    const selActive = selTasks.filter((t) => !t.completed).length;
    const selUrgent = selTasks.filter((t) => !t.completed && t.urgency >= 4).length;

    els.calSelectedDayLabel.textContent = formatDayHeading(state.selectedDateKey);
    els.calSelectedDayCounts.textContent =
      selTasks.length === 0
        ? 'Nenhuma tarefa agendada'
        : `${selActive} ${selActive === 1 ? 'ativa' : 'ativas'} (${selUrgent} ${selUrgent === 1 ? 'urgente' : 'urgentes'}) · ${selTasks.length} no total`;
    els.btnOpenDayInQueue.textContent = `Abrir ${formatShortDate(state.selectedDateKey)} na Fila →`;

    const firstWeekday = monthStart.getDay();
    const gridStart = new Date(state.viewYear, state.viewMonth, 1 - firstWeekday);
    const todayKey = toDateKey(new Date());

    els.calGrid.innerHTML = '';
    const frag = document.createDocumentFragment();

    for (let i = 0; i < 42; i++) {
      const cellDate = new Date(gridStart.getFullYear(), gridStart.getMonth(), gridStart.getDate() + i);
      const key = toDateKey(cellDate);
      const isOutside = cellDate.getMonth() !== state.viewMonth;
      const isToday = key === todayKey;
      const isSelected = key === state.selectedDateKey;
      const tasksForDay = dayTasksMap.get(key) || [];
      const activeForDay = tasksForDay.filter((t) => !t.completed);
      const hasUrgent = activeForDay.some((t) => t.urgency >= 4 || isOverdue(t));

      const cell = document.createElement('div');
      cell.className = 'cal-cell';
      if (isOutside) cell.classList.add('is-outside');
      if (isToday) cell.classList.add('is-today');
      if (isSelected) cell.classList.add('is-selected');
      cell.dataset.date = key;
      cell.setAttribute('role', 'gridcell');

      const top = document.createElement('div');
      top.className = 'cal-cell-top';

      const dayBtn = document.createElement('button');
      dayBtn.type = 'button';
      dayBtn.className = 'cal-day-btn';
      dayBtn.textContent = String(cellDate.getDate());
      const fullDateLabel = cellDate.toLocaleDateString(LOCALE, {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric'
      });
      dayBtn.setAttribute('aria-label', `${fullDateLabel}, ${activeForDay.length} tarefas ativas`);
      dayBtn.setAttribute('aria-pressed', String(isSelected));
      top.appendChild(dayBtn);

      if (tasksForDay.length > 0) {
        const badge = document.createElement('span');
        badge.className = 'cal-cell-count' + (hasUrgent ? ' has-urgent' : '');
        badge.textContent = `${activeForDay.length > 0 ? activeForDay.length : tasksForDay.length}`;
        top.appendChild(badge);
      }

      cell.appendChild(top);

      if (tasksForDay.length > 0) {
        const list = document.createElement('div');
        list.className = 'cal-cell-tasks';

        tasksForDay.slice(0, 3).forEach((task) => {
          const tList = getTaskListById(task.list_id);
          const chip = document.createElement('button');
          chip.type = 'button';
          chip.className = `cal-task-chip u${task.urgency}${task.completed ? ' is-done' : ''}`;
          chip.textContent = `N${task.urgency} · ${task.title}`;
          chip.title = `[${tList ? tList.name : 'Lista'}] ${task.title}`;
          chip.addEventListener('click', (e) => {
            e.stopPropagation();
            state.selectedDateKey = key;
            state.dateMode = 'day';
            state.viewYear = cellDate.getFullYear();
            state.viewMonth = cellDate.getMonth();
            navigateTo('tasks');
          });
          list.appendChild(chip);
        });

        if (tasksForDay.length > 3) {
          const more = document.createElement('span');
          more.className = 'cal-more-label';
          more.textContent = `+${tasksForDay.length - 3} mais`;
          list.appendChild(more);
        }

        cell.appendChild(list);
      }

      const selectThisDay = () => {
        state.selectedDateKey = key;
        state.viewYear = cellDate.getFullYear();
        state.viewMonth = cellDate.getMonth();
        renderCalendarPage();
      };

      dayBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        selectThisDay();
      });

      cell.addEventListener('click', selectThisDay);
      cell.addEventListener('dblclick', () => {
        state.selectedDateKey = key;
        state.dateMode = 'day';
        navigateTo('tasks');
      });

      frag.appendChild(cell);
    }

    els.calGrid.appendChild(frag);
  }

  /* ---------- Renderização Página 3: Fila de Tarefas ---------- */

  function renderQueueListsBar() {
    const readableLists = getReadableLists();
    const allUserTasks = getUserAndListScopedTasks({ ignoreSelectedList: true });

    els.queueListsBar.innerHTML = '';
    const frag = document.createDocumentFragment();

    const allActiveCount = allUserTasks.filter((t) => !t.completed).length;
    const allBtn = document.createElement('button');
    allBtn.type = 'button';
    allBtn.className = 'list-pill' + (state.selectedListId === 'all' ? ' is-active' : '');
    allBtn.setAttribute('aria-pressed', String(state.selectedListId === 'all'));
    allBtn.innerHTML = `<span>Todas as Listas</span><span class="list-pill-count">${allActiveCount}</span>`;
    allBtn.addEventListener('click', () => {
      state.selectedListId = 'all';
      renderTasksPage();
    });
    frag.appendChild(allBtn);

    readableLists.forEach((list) => {
      const access = getCurrentListAccess(list.id);
      const count = allUserTasks.filter((t) => !t.completed && Number(t.list_id) === Number(list.id)).length;
      const isSelected = String(state.selectedListId) === String(list.id);

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'list-pill' + (isSelected ? ' is-active' : '');
      btn.setAttribute('aria-pressed', String(isSelected));

      const dot = document.createElement('span');
      dot.className = 'list-dot';
      dot.style.backgroundColor = list.color;

      const label = document.createElement('span');
      label.textContent = list.name;

      const cnt = document.createElement('span');
      cnt.className = 'list-pill-count';
      cnt.textContent = String(count);

      btn.appendChild(dot);
      btn.appendChild(label);
      btn.appendChild(cnt);

      if (list.is_personal) {
        const priv = document.createElement('span');
        priv.className = 'list-pill-private';
        priv.textContent = 'Privada';
        btn.appendChild(priv);
      }

      if (access === 'read') {
        const ro = document.createElement('span');
        ro.className = 'list-pill-ro';
        ro.textContent = 'Somente Leitura';
        btn.appendChild(ro);
      }

      btn.addEventListener('click', () => {
        state.selectedListId = Number(list.id);
        renderTasksPage();
      });

      frag.appendChild(btn);
    });

    els.queueListsBar.appendChild(frag);

    if (state.selectedListId === 'all') {
      els.activeListBanner.classList.add('hidden');
    } else {
      const list = getTaskListById(state.selectedListId);
      if (list) {
        const access = getCurrentListAccess(list.id);
        els.activeListBanner.classList.remove('hidden');
        els.activeListBanner.style.borderLeftColor = list.color;
        els.activeListBanner.innerHTML = '';

        const left = document.createElement('div');
        const strong = document.createElement('strong');
        strong.textContent = list.name;
        const desc = document.createElement('span');
        desc.textContent = list.description ? ` — ${list.description}` : '';
        left.appendChild(strong);
        left.appendChild(desc);

        const right = document.createElement('span');
        if (list.is_personal) {
          right.className = `right-chip ${access === 'write' ? 'is-private' : 'is-denied'}`;
          right.textContent =
            access === 'write'
              ? '🔒 Privada · Somente Você Visualiza'
              : '🔒 Privada · Somente Leitura';
        } else {
          right.className = `right-chip ${access === 'write' ? 'is-allowed' : 'is-denied'}`;
          right.textContent = access === 'write' ? '✓ Leitura e Escrita' : 'Acesso Somente Leitura nesta Lista';
        }

        els.activeListBanner.appendChild(left);
        els.activeListBanner.appendChild(right);
      }
    }
  }

  function createTaskCardElement(task) {
    const li = document.createElement('li');
    li.className = 'task-card' + (task.completed ? ' is-completed' : '');
    li.dataset.id = String(task.id);
    li.dataset.urgency = String(task.urgency);

    const owner = getUserById(task.assignee_id);
    const list = getTaskListById(task.list_id);
    const hasListWrite = getCurrentListAccess(task.list_id) === 'write';

    const canComplete = hasListWrite && hasPermission('can_complete_tasks');
    const canEscalate = hasListWrite && hasPermission('can_escalate_urgency');
    const canEdit = hasListWrite && hasPermission('can_edit_tasks');
    const canDelete = canDeleteTask(task);

    const checkWrap = document.createElement('label');
    checkWrap.className = 'task-check-wrap' + (!canComplete ? ' is-disabled' : '');
    checkWrap.title = !canComplete
      ? 'Somente leitura nesta lista ou restrito pelo Perfil de Acesso'
      : task.completed
      ? 'Marcar tarefa como ativa'
      : 'Marcar tarefa como concluída';

    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.className = 'task-check';
    checkbox.checked = Boolean(task.completed);
    checkbox.disabled = !canComplete;
    checkbox.setAttribute('aria-label', `Marcar "${task.title}" como ${task.completed ? 'pendente' : 'concluída'}`);
    checkbox.addEventListener('change', () => toggleComplete(task.id));
    checkWrap.appendChild(checkbox);

    const body = document.createElement('div');
    body.className = 'task-body';

    const badges = document.createElement('div');
    badges.className = 'task-badges';

    const urgBadge = document.createElement('span');
    urgBadge.className = `badge badge-u${task.urgency}`;
    urgBadge.textContent = `N${task.urgency} · ${URGENCY_LABELS[task.urgency]}`;
    badges.appendChild(urgBadge);

    const rel = formatRelativeDeadline(task.deadline, task.completed);
    const deadBadge = document.createElement('span');
    deadBadge.className = `badge badge-deadline is-${rel.status}`;
    deadBadge.textContent = rel.text;
    badges.appendChild(deadBadge);

    if (list) {
      const listBadge = document.createElement('span');
      listBadge.className = list.is_personal ? 'badge badge-private-list' : 'badge badge-list';
      const dot = document.createElement('span');
      dot.className = 'list-dot';
      dot.style.backgroundColor = list.color;
      dot.style.width = '8px';
      dot.style.height = '8px';
      const nm = document.createElement('span');
      nm.textContent = list.is_personal ? `${list.name} · Privada` : list.name;
      listBadge.appendChild(dot);
      listBadge.appendChild(nm);
      badges.appendChild(listBadge);
    }

    if (owner) {
      const userBadge = document.createElement('span');
      userBadge.className = 'badge badge-user';
      const av = document.createElement('span');
      av.className = 'badge-avatar';
      av.style.backgroundColor = owner.color;
      av.textContent = getInitials(owner.name);
      av.setAttribute('aria-hidden', 'true');
      const nm = document.createElement('span');
      nm.textContent = owner.name;
      userBadge.appendChild(av);
      userBadge.appendChild(nm);
      badges.appendChild(userBadge);
    }

    if (task.category) {
      const catBadge = document.createElement('span');
      catBadge.className = 'badge badge-category';
      catBadge.textContent = displayCategory(task.category);
      badges.appendChild(catBadge);
    }

    if (isTempId(task.id) || task._pendingSync) {
      const syncBadge = document.createElement('span');
      syncBadge.className = 'badge badge-pending-sync';
      syncBadge.textContent = 'Pendente de Sincronização';
      badges.appendChild(syncBadge);
    }

    const title = document.createElement('h2');
    title.className = 'task-title';
    title.textContent = task.title;

    body.appendChild(badges);
    body.appendChild(title);

    if (task.notes) {
      const notes = document.createElement('p');
      notes.className = 'task-notes';
      notes.textContent = task.notes;
      body.appendChild(notes);
    }

    const meta = document.createElement('div');
    meta.className = 'task-timestamp';
    const dueSpan = document.createElement('span');
    dueSpan.textContent = `Prazo: ${formatAbsoluteDeadline(task.deadline)}`;
    meta.appendChild(dueSpan);
    if (owner) {
      const ownerAp = getAccessProfileById(owner.access_profile_id);
      const roleSpan = document.createElement('span');
      roleSpan.textContent = `Responsável: ${owner.title} (${ownerAp ? ownerAp.name : ''})`;
      meta.appendChild(roleSpan);
    }
    body.appendChild(meta);

    const actions = document.createElement('div');
    actions.className = 'task-actions';

    const hasAnyWriteAction = (!task.completed && canEscalate) || canEdit || canDelete;

    if (!hasAnyWriteAction) {
      const roTag = document.createElement('span');
      roTag.className = 'readonly-tag';
      roTag.textContent = 'Somente Leitura';
      actions.appendChild(roTag);
    } else {
      if (!task.completed && canEscalate) {
        const escalateGroup = document.createElement('div');
        escalateGroup.className = 'escalate-group';

        const btnMoreUrgent = document.createElement('button');
        btnMoreUrgent.type = 'button';
        btnMoreUrgent.className = 'action-btn action-escalate';
        btnMoreUrgent.disabled = task.urgency >= 5;
        btnMoreUrgent.textContent = task.urgency >= 5 ? 'Urgência Máxima' : '↑ Mais Urgente';
        btnMoreUrgent.setAttribute(
          'aria-label',
          task.urgency >= 5
            ? `"${task.title}" já está na urgência máxima Crítica`
            : `Aumentar urgência de "${task.title}" para ${URGENCY_LABELS[task.urgency + 1]}`
        );
        btnMoreUrgent.addEventListener('click', () => changeUrgency(task.id, 1));

        const btnLessUrgent = document.createElement('button');
        btnLessUrgent.type = 'button';
        btnLessUrgent.className = 'action-btn';
        btnLessUrgent.disabled = task.urgency <= 1;
        btnLessUrgent.textContent = '↓';
        btnLessUrgent.title = 'Reduzir urgência';
        btnLessUrgent.setAttribute('aria-label', `Reduzir urgência de "${task.title}"`);
        btnLessUrgent.addEventListener('click', () => changeUrgency(task.id, -1));

        escalateGroup.appendChild(btnMoreUrgent);
        escalateGroup.appendChild(btnLessUrgent);
        actions.appendChild(escalateGroup);
      }

      if (canEdit || canDelete) {
        const secondaryGroup = document.createElement('div');
        secondaryGroup.className = 'escalate-group';

        if (canEdit) {
          const btnEdit = document.createElement('button');
          btnEdit.type = 'button';
          btnEdit.className = 'action-btn';
          btnEdit.textContent = 'Editar';
          btnEdit.setAttribute('aria-label', `Editar "${task.title}"`);
          btnEdit.addEventListener('click', () => openEditDialog(task.id));
          secondaryGroup.appendChild(btnEdit);
        }

        if (canDelete) {
          const btnDelete = document.createElement('button');
          btnDelete.type = 'button';
          btnDelete.className = 'action-btn action-delete';
          btnDelete.textContent = 'Excluir';
          btnDelete.setAttribute('aria-label', `Excluir "${task.title}"`);
          btnDelete.addEventListener('click', () => deleteTask(task.id));
          secondaryGroup.appendChild(btnDelete);
        }

        actions.appendChild(secondaryGroup);
      }
    }

    li.appendChild(checkWrap);
    li.appendChild(body);
    li.appendChild(actions);
    return li;
  }

  function renderTasksPage() {
    ensureValidSelectedUser();
    ensureValidSelectedList();

    const writableLists = getWritableLists();
    const canCreateInView =
      hasPermission('can_create_tasks') &&
      writableLists.length > 0 &&
      (state.selectedListId === 'all' || getCurrentListAccess(state.selectedListId) === 'write');

    const selectedListForClear = state.selectedListId === 'all' ? null : getTaskListById(state.selectedListId);
    const canDelete =
      writableLists.length > 0 &&
      (hasPermission('can_delete_tasks') ||
        (hasPermission('can_edit_tasks') &&
          Boolean(selectedListForClear && selectedListForClear.is_personal && getCurrentListAccess(selectedListForClear.id) === 'write')));

    els.btnOpenAddModal.disabled = !canCreateInView;
    els.btnEmptyAdd.classList.toggle('hidden', !canCreateInView);
    els.btnClearCompleted.disabled = !canDelete;

    renderQueueListsBar();
    syncScopeControls(els.queueUserFilter, els.queueIncludeSubordinates);

    const listAndUserTasks = getUserAndListScopedTasks();
    const scopedTasks = getDateUserListScopedTasks();

    els.statUrgent.textContent = String(scopedTasks.filter((t) => !t.completed && t.urgency >= 4).length);
    els.statOverdue.textContent = String(listAndUserTasks.filter((t) => isOverdue(t)).length);
    els.statDayCount.textContent = String(
      listAndUserTasks.filter((t) => !t.completed && getTaskDateKey(t) === state.selectedDateKey).length
    );
    els.statCompleted.textContent = String(scopedTasks.filter((t) => t.completed).length);

    els.statDayLabel.textContent =
      state.selectedDateKey === toDateKey(new Date())
        ? 'Ativas Hoje'
        : `Ativas (${formatShortDate(state.selectedDateKey)})`;
    els.statDayHint.textContent =
      state.dateMode === 'day' ? 'Exibindo dia selecionado' : 'Exibindo todas as datas';

    els.statCards.forEach((card) => {
      const targetFilter = card.getAttribute('data-stat-filter');
      card.setAttribute('aria-pressed', String(state.filter === targetFilter));
    });

    els.btnModeDay.classList.toggle('active', state.dateMode === 'day');
    els.btnModeDay.setAttribute('aria-pressed', String(state.dateMode === 'day'));
    els.btnModeAll.classList.toggle('active', state.dateMode === 'all');
    els.btnModeAll.setAttribute('aria-pressed', String(state.dateMode === 'all'));

    els.filterTabs.forEach((tab) => {
      const active = tab.getAttribute('data-filter') === state.filter;
      tab.classList.toggle('active', active);
      tab.setAttribute('aria-selected', String(active));
    });

    const selectedUser = getUserById(state.selectedUserId);
    const scopeSize = getActiveViewUserIds().size;
    const selectedList = state.selectedListId === 'all' ? null : getTaskListById(state.selectedListId);
    const dayMeta = getDayRelationMeta(state.selectedDateKey);

    els.tasksPageHeading.textContent =
      state.dateMode === 'day'
        ? `Fila de Tarefas · ${dayMeta.diffDays === 0 ? 'Hoje' : formatShortDate(state.selectedDateKey)}`
        : 'Fila de Tarefas · Todas as Datas';

    els.queueScopeSubtitle.textContent =
      `Lista: ${selectedList ? selectedList.name : 'Todas as Listas Acessíveis'} · ` +
      `Usuário: ${selectedUser ? selectedUser.name : ''}${scopeSize > 1 ? ` e ${scopeSize - 1} subordinados` : ''}`;

    const dayTasksInScope = listAndUserTasks.filter((t) => getTaskDateKey(t) === state.selectedDateKey);
    const dayActiveCount = dayTasksInScope.filter((t) => !t.completed).length;
    const dayUrgentCount = dayTasksInScope.filter((t) => !t.completed && t.urgency >= 4).length;
    const totalAllActive = listAndUserTasks.filter((t) => !t.completed).length;

    if (els.queueDatePicker) {
      els.queueDatePicker.value = state.selectedDateKey;
    }

    if (els.queueDaySpotlight) {
      els.queueDaySpotlight.classList.remove('is-today', 'is-past', 'is-future', 'is-all-dates');
      if (state.dateMode === 'all') {
        els.queueDaySpotlight.classList.add('is-all-dates');
        els.queueDayLeafMonth.textContent = 'TODAS';
        els.queueDayLeafNum.textContent = '∞';
        els.queueDayKicker.textContent = 'Modo de visualização';
        els.queueDayRelative.textContent = 'Todas as Datas';
        els.queueDayTitle.textContent = 'Exibindo tarefas de todas as datas';
        els.queueDaySummary.textContent =
          totalAllActive === 0
            ? 'Nenhuma tarefa ativa nas listas selecionadas.'
            : `${totalAllActive} ${totalAllActive === 1 ? 'tarefa ativa' : 'tarefas ativas'} no total · clique em "Dia Selecionado" ou escolha uma data para filtrar por dia.`;
      } else {
        els.queueDaySpotlight.classList.add(dayMeta.stateClass);
        els.queueDayLeafMonth.textContent = dayMeta.monthShort;
        els.queueDayLeafNum.textContent = dayMeta.dayNum;
        els.queueDayKicker.textContent = 'Lista de tarefas do dia';
        els.queueDayRelative.textContent = dayMeta.badgeText;
        els.queueDayTitle.textContent = dayMeta.fullDateLabel;
        els.queueDaySummary.textContent =
          dayTasksInScope.length === 0
            ? 'Nenhuma tarefa agendada para este dia nas listas selecionadas.'
            : `${dayActiveCount} ${dayActiveCount === 1 ? 'ativa' : 'ativas'}${dayUrgentCount > 0 ? ` (${dayUrgentCount} ${dayUrgentCount === 1 ? 'urgente' : 'urgentes'})` : ''} · ${dayTasksInScope.length} no total neste dia.`;
      }
    }

    const isViewingToday = state.dateMode === 'day' && dayMeta.diffDays === 0;
    els.btnQueueToday.classList.toggle('is-highlight', !isViewingToday);
    els.btnQueueToday.textContent = isViewingToday ? 'Hoje ✓' : 'Ir para Hoje';

    const visibleTasks = getFilteredAndSortedTasks();
    const totalActiveInScope = scopedTasks.filter((t) => !t.completed).length;
    const distinctDateKeys =
      state.dateMode === 'all'
        ? Array.from(new Set(visibleTasks.map((t) => getTaskDateKey(t)))).sort((a, b) => a.localeCompare(b))
        : [];

    els.resultsMeta.innerHTML = '';
    const datePill = document.createElement('span');
    datePill.className = `results-date-pill ${state.dateMode === 'all' ? 'is-all-dates' : dayMeta.stateClass}`;
    datePill.textContent =
      state.dateMode === 'all'
        ? '📅 Todas as Datas (Agrupado por Dia)'
        : `📅 ${dayMeta.badgeText} · ${formatShortDate(state.selectedDateKey)}`;

    const metaTxt = document.createElement('span');
    metaTxt.textContent =
      `Exibindo ${visibleTasks.length} ${visibleTasks.length === 1 ? 'tarefa' : 'tarefas'}` +
      (state.dateMode === 'all' && distinctDateKeys.length > 0
        ? ` em ${distinctDateKeys.length} ${distinctDateKeys.length === 1 ? 'data' : 'datas'}`
        : '') +
      (state.search.trim() ? ` para "${state.search.trim()}"` : '') +
      ` · ${totalActiveInScope} ${totalActiveInScope === 1 ? 'ativa' : 'ativas'} na visão atual`;

    els.resultsMeta.appendChild(datePill);
    els.resultsMeta.appendChild(metaTxt);

    if (els.btnEmptyAdd) {
      els.btnEmptyAdd.textContent =
        state.dateMode === 'day'
          ? dayMeta.diffDays === 0
            ? 'Nova Tarefa para Hoje'
            : `Nova Tarefa para ${formatShortDate(state.selectedDateKey)}`
          : 'Nova Tarefa';
    }

    els.taskList.innerHTML = '';

    if (visibleTasks.length === 0) {
      els.emptyState.classList.remove('hidden');
      if (state.search.trim()) {
        els.emptyTitle.textContent = 'Nenhuma tarefa encontrada';
        els.emptyDesc.textContent = 'Limpe sua busca ou troque as abas de filtro.';
        els.btnEmptyAction.textContent = 'Limpar Busca';
      } else if (state.dateMode === 'day') {
        els.emptyTitle.textContent = `Nenhuma tarefa para ${formatShortDate(state.selectedDateKey)}`;
        els.emptyDesc.textContent = 'Alterne para Todas as Datas, escolha outra Lista ou adicione uma nova tarefa.';
        els.btnEmptyAction.textContent = 'Mostrar Todas as Datas';
      } else {
        els.emptyTitle.textContent = 'Nenhuma tarefa nesta visão';
        els.emptyDesc.textContent = 'Alterne os filtros ou selecione Todas as Listas para ver suas tarefas acessíveis.';
        els.btnEmptyAction.textContent = 'Mostrar Todas as Tarefas';
      }
      return;
    }

    els.emptyState.classList.add('hidden');
    const frag = document.createDocumentFragment();

    if (state.dateMode === 'all') {
      const groupedByDate = new Map();
      visibleTasks.forEach((task) => {
        const key = getTaskDateKey(task);
        if (!groupedByDate.has(key)) groupedByDate.set(key, []);
        groupedByDate.get(key).push(task);
      });

      distinctDateKeys.forEach((dateKey, groupIndex) => {
        const groupTasks = groupedByDate.get(dateKey) || [];
        const groupMeta = getDayRelationMeta(dateKey);
        const groupActive = groupTasks.filter((t) => !t.completed).length;
        const groupUrgent = groupTasks.filter((t) => !t.completed && (t.urgency >= 4 || isOverdue(t))).length;

        const headerLi = document.createElement('li');
        headerLi.className = `task-date-group-header ${groupMeta.stateClass}${groupIndex === 0 ? ' is-first' : ''}`;

        const left = document.createElement('div');
        left.className = 'task-date-group-main';

        const miniLeaf = document.createElement('span');
        miniLeaf.className = 'task-date-mini-leaf';
        miniLeaf.setAttribute('aria-hidden', 'true');
        miniLeaf.innerHTML = `<span class="mini-leaf-month">${groupMeta.monthShort}</span><span class="mini-leaf-num">${groupMeta.dayNum}</span>`;

        const textWrap = document.createElement('div');
        textWrap.className = 'task-date-group-text';

        const titleRow = document.createElement('div');
        titleRow.className = 'task-date-group-title-row';

        const relPill = document.createElement('span');
        relPill.className = 'task-date-group-badge';
        relPill.textContent = groupMeta.badgeText;

        const fullDateEl = document.createElement('strong');
        fullDateEl.className = 'task-date-group-title';
        fullDateEl.textContent = groupMeta.fullDateLabel;

        titleRow.appendChild(relPill);
        titleRow.appendChild(fullDateEl);
        textWrap.appendChild(titleRow);

        left.appendChild(miniLeaf);
        left.appendChild(textWrap);

        const right = document.createElement('div');
        right.className = 'task-date-group-actions';

        const countPill = document.createElement('span');
        countPill.className = 'count-pill' + (groupUrgent > 0 ? ' has-urgent' : '');
        countPill.textContent =
          `${groupTasks.length} ${groupTasks.length === 1 ? 'tarefa' : 'tarefas'}` +
          (groupActive > 0 && groupActive !== groupTasks.length ? ` (${groupActive} ${groupActive === 1 ? 'ativa' : 'ativas'})` : '');

        const btnFocusDay = document.createElement('button');
        btnFocusDay.type = 'button';
        btnFocusDay.className = 'btn btn-ghost btn-sm task-date-focus-btn';
        btnFocusDay.textContent = 'Abrir Dia →';
        btnFocusDay.setAttribute('aria-label', `Filtrar apenas tarefas de ${groupMeta.fullDateLabel}`);
        btnFocusDay.addEventListener('click', () => {
          const d = parseDateKey(dateKey);
          state.selectedDateKey = dateKey;
          state.viewYear = d.getFullYear();
          state.viewMonth = d.getMonth();
          state.dateMode = 'day';
          renderTasksPage();
        });

        right.appendChild(countPill);
        right.appendChild(btnFocusDay);

        headerLi.appendChild(left);
        headerLi.appendChild(right);
        frag.appendChild(headerLi);

        groupTasks.forEach((task) => frag.appendChild(createTaskCardElement(task)));
      });
    } else {
      visibleTasks.forEach((task) => frag.appendChild(createTaskCardElement(task)));
    }

    els.taskList.appendChild(frag);
  }

  /* ---------- Renderização Página 4: Configurações ---------- */

  function renderRightsBanner() {
    const currentUser = getCurrentUser();
    const ap = getCurrentAccessProfile();
    if (!currentUser || !ap) return;

    els.rightsBanner.style.borderLeftColor = ap.color;
    els.rightsBanner.innerHTML = '';

    const mainInfo = document.createElement('div');
    mainInfo.className = 'rights-banner-main';
    const strong = document.createElement('strong');
    strong.textContent = `${currentUser.name} (${currentUser.email})`;
    const desc = document.createElement('span');
    desc.textContent = `Perfil de Acesso: ${ap.name} · Escopo: ${SCOPE_LABELS[ap.scope]}`;
    mainInfo.appendChild(strong);
    mainInfo.appendChild(desc);

    const chips = document.createElement('div');
    chips.className = 'rights-chips';

    const permDisplay = [
      ['can_create_tasks', 'Criar'],
      ['can_assign_others', 'Atribuir'],
      ['can_edit_tasks', 'Editar'],
      ['can_escalate_urgency', 'Escalar'],
      ['can_complete_tasks', 'Concluir'],
      ['can_delete_tasks', 'Excluir'],
      ['can_manage_lists', 'Listas'],
      ['can_manage_users', 'Usuários'],
      ['can_manage_profiles', 'Perfis']
    ];

    permDisplay.forEach(([col, label]) => {
      const allowed = Boolean(ap[col]);
      const chip = document.createElement('span');
      chip.className = `right-chip ${allowed ? 'is-allowed' : 'is-denied'}`;
      chip.textContent = `${allowed ? '✓' : '✕'} ${label}`;
      chips.appendChild(chip);
    });

    els.rightsBanner.appendChild(mainInfo);
    els.rightsBanner.appendChild(chips);
  }

  function renderConfigUserTree() {
    const permittedIds = getPermittedUserIds();
    const canManageUsers = hasPermission('can_manage_users');

    els.btnOpenUserModal.classList.toggle('hidden', !canManageUsers);
    els.usersReadonlyNotice.classList.toggle('hidden', canManageUsers);
    els.userTree.innerHTML = '';

    const buildBranch = (parentId, isRoot) => {
      const children = getUserChildren(parentId);
      if (children.length === 0) return null;

      const ul = document.createElement('ul');
      ul.className = isRoot ? 'hierarchy-list' : 'hierarchy-children';
      ul.setAttribute('role', isRoot ? 'presentation' : 'group');

      children.forEach((user) => {
        const isPermitted = permittedIds.has(user.id);
        const isSelf = state.authenticatedUserId === user.id;
        const userAp = getAccessProfileById(user.access_profile_id);

        const li = document.createElement('li');
        li.className = 'hierarchy-node';
        li.setAttribute('role', 'treeitem');

        const row = document.createElement('div');
        row.className = 'user-row' + (!isPermitted ? ' is-locked' : '');

        const main = document.createElement('div');
        main.className = 'user-row-main';

        const avatar = document.createElement('span');
        avatar.className = 'user-avatar';
        avatar.style.backgroundColor = user.color;
        avatar.textContent = getInitials(user.name);
        avatar.setAttribute('aria-hidden', 'true');

        const info = document.createElement('div');
        info.className = 'user-info';

        const nameLine = document.createElement('div');
        nameLine.className = 'user-name-line';

        const nameEl = document.createElement('span');
        nameEl.className = 'user-name';
        nameEl.textContent = user.name;
        nameLine.appendChild(nameEl);

        const handle = document.createElement('span');
        handle.className = 'username-code';
        handle.textContent = user.email;
        nameLine.appendChild(handle);

        if (isSelf) {
          const you = document.createElement('span');
          you.className = 'you-tag';
          you.textContent = 'Conectado';
          nameLine.appendChild(you);
        }

        const metaLine = document.createElement('div');
        metaLine.className = 'user-meta-line';

        const titleEl = document.createElement('span');
        titleEl.className = 'user-title-text';
        titleEl.textContent = user.title;
        metaLine.appendChild(titleEl);

        if (userAp) {
          const apTag = document.createElement('span');
          apTag.className = 'mini-access-tag';
          apTag.style.backgroundColor = userAp.color;
          apTag.textContent = userAp.name;
          metaLine.appendChild(apTag);
        }

        info.appendChild(nameLine);
        info.appendChild(metaLine);
        main.appendChild(avatar);
        main.appendChild(info);

        const actions = document.createElement('div');
        actions.className = 'user-row-actions';

        if (isPermitted) {
          const userTasks = state.tasks.filter((t) => !t.completed && t.assignee_id === user.id);
          const urgentCount = userTasks.filter((t) => t.urgency >= 4).length;

          const countPill = document.createElement('span');
          countPill.className = 'count-pill' + (urgentCount > 0 ? ' has-urgent' : '');
          countPill.textContent = `${userTasks.length} ${userTasks.length === 1 ? 'ativa' : 'ativas'}`;
          actions.appendChild(countPill);

          const btnViewQueue = document.createElement('button');
          btnViewQueue.type = 'button';
          btnViewQueue.className = 'btn btn-ghost btn-sm';
          btnViewQueue.textContent = 'Ver Tarefas';
          btnViewQueue.addEventListener('click', () => {
            state.selectedUserId = user.id;
            state.selectedListId = 'all';
            state.dateMode = 'all';
            navigateTo('tasks');
          });
          actions.appendChild(btnViewQueue);

          if (canManageUsers) {
            const btnEdit = document.createElement('button');
            btnEdit.type = 'button';
            btnEdit.className = 'btn btn-ghost btn-sm';
            btnEdit.textContent = 'Editar';
            btnEdit.setAttribute('aria-label', `Editar usuário ${user.name}`);
            btnEdit.addEventListener('click', () => openUserModal(user.id));
            actions.appendChild(btnEdit);
          }

          if (hasPermission('can_manage_profiles')) {
            const btnPurgePersonal = document.createElement('button');
            btnPurgePersonal.type = 'button';
            btnPurgePersonal.className = 'btn btn-urgent-outline btn-sm';
            btnPurgePersonal.textContent = 'Excluir Pessoais';
            btnPurgePersonal.title = 'Exclui permanentemente as tarefas da lista Pessoal deste usuário sem visualizar o conteúdo';
            btnPurgePersonal.setAttribute('aria-label', `Excluir tarefas pessoais de ${user.name} sem visualizar`);
            btnPurgePersonal.addEventListener('click', () => purgeUserPersonalTasks(user));
            actions.appendChild(btnPurgePersonal);
          }

          if (canManageUsers) {
            const hasChildren = getUserChildren(user.id).length > 0;
            if (!hasChildren && state.users.length > 1 && !isSelf) {
              const btnDel = document.createElement('button');
              btnDel.type = 'button';
              btnDel.className = 'btn btn-urgent-outline btn-sm';
              btnDel.textContent = 'Remover';
              btnDel.setAttribute('aria-label', `Remover usuário ${user.name}`);
              btnDel.addEventListener('click', () => deleteUser(user.id));
              actions.appendChild(btnDel);
            }
          }
        } else {
          const lock = document.createElement('span');
          lock.className = 'readonly-tag';
          lock.textContent = 'Restrito';
          actions.appendChild(lock);
        }

        row.appendChild(main);
        row.appendChild(actions);
        li.appendChild(row);

        const subBranch = buildBranch(user.id, false);
        if (subBranch) li.appendChild(subBranch);

        ul.appendChild(li);
      });

      return ul;
    };

    const rootTree = buildBranch(null, true);
    if (rootTree) els.userTree.appendChild(rootTree);
  }

  function renderConfigTaskLists() {
    const canManageLists = hasPermission('can_manage_lists');
    els.btnOpenListModal.classList.toggle('hidden', !canManageLists);
    els.listsReadonlyNotice.classList.toggle('hidden', canManageLists);

    els.managedListsGrid.innerHTML = '';
    const frag = document.createDocumentFragment();

    state.taskLists.forEach((list) => {
      const access = getCurrentListAccess(list.id);
      const activeCount = state.tasks.filter((t) => !t.completed && Number(t.list_id) === Number(list.id)).length;
      const totalCount = state.tasks.filter((t) => Number(t.list_id) === Number(list.id)).length;

      const li = document.createElement('li');
      li.className = 'managed-list-card';
      li.style.borderLeftColor = list.color;

      const top = document.createElement('div');
      top.className = 'managed-list-top';

      const info = document.createElement('div');
      const title = document.createElement('h3');
      title.className = 'managed-list-title';
      title.textContent = list.name;
      const desc = document.createElement('p');
      desc.className = 'managed-list-desc';
      desc.textContent = list.description || 'Sem descrição';
      info.appendChild(title);
      info.appendChild(desc);

      const chipsWrap = document.createElement('div');
      chipsWrap.className = 'managed-list-chips';

      if (list.is_personal) {
        const privChip = document.createElement('span');
        privChip.className = 'right-chip is-private';
        privChip.textContent = '🔒 Privada (Somente Próprio Usuário)';
        chipsWrap.appendChild(privChip);
      }

      const accessChip = document.createElement('span');
      accessChip.className = `right-chip ${access === 'write' ? 'is-allowed' : 'is-denied'}`;
      accessChip.textContent =
        access === 'write' ? 'Leitura e Escrita' : access === 'read' ? 'Somente Leitura' : 'Oculta';
      chipsWrap.appendChild(accessChip);

      top.appendChild(info);
      top.appendChild(chipsWrap);

      const footer = document.createElement('div');
      footer.className = 'managed-list-footer';

      const countSpan = document.createElement('span');
      countSpan.className = 'count-pill';
      countSpan.textContent = list.is_personal
        ? `${activeCount} ${activeCount === 1 ? 'sua ativa' : 'suas ativas'} / ${totalCount} ${totalCount === 1 ? 'sua no total' : 'suas no total'}`
        : `${activeCount} ${activeCount === 1 ? 'ativa' : 'ativas'} / ${totalCount} no total`;

      const btns = document.createElement('div');
      btns.className = 'escalate-group';

      if (access !== 'none') {
        const btnOpen = document.createElement('button');
        btnOpen.type = 'button';
        btnOpen.className = 'btn btn-ghost btn-sm';
        btnOpen.textContent = 'Abrir Fila';
        btnOpen.addEventListener('click', () => {
          state.selectedListId = Number(list.id);
          state.dateMode = 'all';
          navigateTo('tasks');
        });
        btns.appendChild(btnOpen);
      }

      if (canManageLists) {
        const btnEdit = document.createElement('button');
        btnEdit.type = 'button';
        btnEdit.className = 'btn btn-ghost btn-sm';
        btnEdit.textContent = 'Editar';
        btnEdit.addEventListener('click', () => openTaskListModal(list.id));
        btns.appendChild(btnEdit);

        if (state.taskLists.length > 1) {
          const btnDel = document.createElement('button');
          btnDel.type = 'button';
          btnDel.className = 'btn btn-urgent-outline btn-sm';
          btnDel.textContent = 'Excluir';
          btnDel.addEventListener('click', () => deleteTaskList(list.id));
          btns.appendChild(btnDel);
        }
      }

      footer.appendChild(countSpan);
      footer.appendChild(btns);

      li.appendChild(top);
      li.appendChild(footer);
      frag.appendChild(li);
    });

    els.managedListsGrid.appendChild(frag);
  }

  function renderConfigAccessProfiles() {
    const canManage = hasPermission('can_manage_profiles');
    els.accessReadonlyNotice.classList.toggle('hidden', canManage);
    els.btnNewAccessProfile.classList.toggle('hidden', !canManage);
    els.apEditorActions.classList.toggle('hidden', !canManage);

    els.accessProfileList.innerHTML = '';
    if (!state.editingAccessProfileId && state.accessProfiles.length > 0) {
      state.editingAccessProfileId = state.accessProfiles[0].id;
    }

    state.accessProfiles.forEach((ap) => {
      const li = document.createElement('li');
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className =
        'ap-item-btn' + (String(state.editingAccessProfileId) === String(ap.id) ? ' is-selected' : '');

      const assignedUsers = state.users.filter((u) => Number(u.access_profile_id) === Number(ap.id));

      const top = document.createElement('div');
      top.className = 'ap-item-top';

      const nameWrap = document.createElement('span');
      nameWrap.className = 'ap-item-name';
      const dot = document.createElement('i');
      dot.className = 'ap-swatch-dot';
      dot.style.backgroundColor = ap.color;
      const nameTxt = document.createElement('span');
      nameTxt.textContent = ap.name;
      nameWrap.appendChild(dot);
      nameWrap.appendChild(nameTxt);

      const userCount = document.createElement('span');
      userCount.className = 'count-pill';
      userCount.textContent = `${assignedUsers.length} ${assignedUsers.length === 1 ? 'usuário' : 'usuários'}`;

      top.appendChild(nameWrap);
      top.appendChild(userCount);

      const meta = document.createElement('div');
      meta.className = 'ap-item-meta';
      const permCols = [
        'can_create_tasks',
        'can_assign_others',
        'can_edit_tasks',
        'can_escalate_urgency',
        'can_complete_tasks',
        'can_delete_tasks',
        'can_manage_lists',
        'can_manage_users',
        'can_manage_profiles'
      ];
      const enabledCount = permCols.filter((c) => Boolean(ap[c])).length;
      meta.textContent = `${SCOPE_LABELS[ap.scope]} · ${enabledCount}/9 permissões`;

      btn.appendChild(top);
      btn.appendChild(meta);
      btn.addEventListener('click', () => {
        state.editingAccessProfileId = ap.id;
        renderConfigAccessProfiles();
      });

      li.appendChild(btn);
      els.accessProfileList.appendChild(li);
    });

    const editing =
      state.editingAccessProfileId === '__NEW__'
        ? null
        : state.accessProfiles.find((p) => Number(p.id) === Number(state.editingAccessProfileId)) ||
          state.accessProfiles[0];

    els.apNameError.textContent = '';

    if (editing) {
      els.accessEditorHeading.textContent = canManage
        ? `Editar Perfil de Acesso · ${editing.name}`
        : `Visualizar Perfil de Acesso · ${editing.name}`;
      els.apId.value = String(editing.id);
      els.apName.value = editing.name;
      els.apDescription.value = editing.description || '';
      els.apScope.value = editing.scope;
      els.apColor.value = editing.color || '#1d4ed8';
      els.permCreate.checked = Boolean(editing.can_create_tasks);
      els.permAssign.checked = Boolean(editing.can_assign_others);
      els.permEdit.checked = Boolean(editing.can_edit_tasks);
      els.permEscalate.checked = Boolean(editing.can_escalate_urgency);
      els.permComplete.checked = Boolean(editing.can_complete_tasks);
      els.permDelete.checked = Boolean(editing.can_delete_tasks);
      els.permLists.checked = Boolean(editing.can_manage_lists);
      els.permUsers.checked = Boolean(editing.can_manage_users);
      els.permProfiles.checked = Boolean(editing.can_manage_profiles);
      els.btnSaveAccessProfile.textContent = 'Salvar Permissões do Perfil';
      els.btnDeleteAccessProfile.classList.toggle('hidden', state.accessProfiles.length <= 1);
    } else {
      els.accessEditorHeading.textContent = 'Criar Novo Perfil de Acesso';
      els.apId.value = '';
      els.apName.value = '';
      els.apDescription.value = '';
      els.apScope.value = 'subtree';
      els.apColor.value = '#b45309';
      els.permCreate.checked = true;
      els.permAssign.checked = false;
      els.permEdit.checked = true;
      els.permEscalate.checked = true;
      els.permComplete.checked = true;
      els.permDelete.checked = false;
      els.permLists.checked = false;
      els.permUsers.checked = false;
      els.permProfiles.checked = false;
      els.btnSaveAccessProfile.textContent = 'Criar Perfil de Acesso';
      els.btnDeleteAccessProfile.classList.add('hidden');
    }

    els.apListRightsMatrix.innerHTML = '';
    state.taskLists.forEach((list) => {
      const row = document.createElement('div');
      row.className = 'list-right-row';

      const info = document.createElement('label');
      info.className = 'list-right-info';
      const selectId = `ap-list-right-${list.id}`;
      info.setAttribute('for', selectId);

      const dot = document.createElement('span');
      dot.className = 'list-dot';
      dot.style.backgroundColor = list.color;
      const name = document.createElement('span');
      name.textContent = list.name;
      info.appendChild(dot);
      info.appendChild(name);

      const sel = document.createElement('select');
      sel.id = selectId;
      sel.className = 'list-right-select';
      sel.dataset.listId = String(list.id);
      sel.disabled = !canManage;

      const currentVal = editing ? getProfileListAccess(editing.id, list.id) : 'write';
      [
        ['write', 'Leitura e Escrita'],
        ['read', 'Somente Leitura'],
        ['none', 'Sem Acesso (Oculta)']
      ].forEach(([val, label]) => {
        const opt = document.createElement('option');
        opt.value = val;
        opt.textContent = label;
        if (val === currentVal) opt.selected = true;
        sel.appendChild(opt);
      });

      row.appendChild(info);
      row.appendChild(sel);
      els.apListRightsMatrix.appendChild(row);
    });

    const editorFields = [
      els.apName,
      els.apDescription,
      els.apScope,
      els.apColor,
      els.permCreate,
      els.permAssign,
      els.permEdit,
      els.permEscalate,
      els.permComplete,
      els.permDelete,
      els.permLists,
      els.permUsers,
      els.permProfiles
    ];
    editorFields.forEach((field) => {
      field.disabled = !canManage;
    });
  }

  function renderConfigPreferences() {
    els.prefLandingPage.value = state.preferences.landing_page;
    els.prefDefaultSort.value = state.preferences.default_sort;
    els.prefDefaultUrgency.value = String(state.preferences.default_urgency);
    els.prefDefaultDateMode.value = state.preferences.default_date_mode;
    if (els.prefManualOffline) els.prefManualOffline.checked = state.manualOffline;
    els.adminResetZone.classList.toggle('hidden', !hasPermission('can_manage_profiles'));
  }

  function renderConfigurationsPage() {
    renderRightsBanner();

    els.configTabs.forEach((tab) => {
      const isMatch = tab.getAttribute('data-config-tab') === state.activeConfigTab;
      tab.classList.toggle('active', isMatch);
      tab.setAttribute('aria-selected', String(isMatch));
    });

    els.configPanelUsers.classList.toggle('hidden', state.activeConfigTab !== 'users');
    els.configPanelLists.classList.toggle('hidden', state.activeConfigTab !== 'lists');
    els.configPanelProfiles.classList.toggle('hidden', state.activeConfigTab !== 'profiles');
    els.configPanelPreferences.classList.toggle('hidden', state.activeConfigTab !== 'preferences');

    if (state.activeConfigTab === 'users') renderConfigUserTree();
    else if (state.activeConfigTab === 'lists') renderConfigTaskLists();
    else if (state.activeConfigTab === 'profiles') renderConfigAccessProfiles();
    else renderConfigPreferences();
  }

  /* ---------- Renderização Principal ---------- */

  function renderApp() {
    const isLoggedIn = Boolean(state.authenticatedUserId && getCurrentUser());

    els.loginView.classList.toggle('hidden', isLoggedIn);
    els.appShell.classList.toggle('hidden', !isLoggedIn);

    if (!isLoggedIn) {
      renderLoginPage();
      return;
    }

    ensureValidSelectedUser();
    ensureValidSelectedList();
    renderHeader();

    els.pageCalendar.classList.toggle('hidden', state.activeRoute !== 'calendar');
    els.pageTasks.classList.toggle('hidden', state.activeRoute !== 'tasks');
    els.pageConfigurations.classList.toggle('hidden', state.activeRoute !== 'configurations');

    if (state.activeRoute === 'calendar') renderCalendarPage();
    else if (state.activeRoute === 'tasks') renderTasksPage();
    else if (state.activeRoute === 'configurations') renderConfigurationsPage();
  }

  /* ---------- CRUD de Tarefas (Supabase + Offline) ---------- */

  function getSelectedFormUrgency() {
    const checked = els.taskForm.querySelector('input[name="urgency"]:checked');
    return checked ? Number(checked.value) : state.preferences.default_urgency;
  }

  function setSelectedFormUrgency(level) {
    const radio = els.taskForm.querySelector(`input[name="urgency"][value="${level}"]`);
    if (radio) radio.checked = true;
    const isUrgent = level >= 4;
    els.addDialog.classList.toggle('urgent-highlight', isUrgent);
    els.urgentModeBadge.classList.toggle('hidden', !isUrgent);
  }

  function applyDeadlinePreset(preset) {
    const now = new Date();
    let target;
    switch (preset) {
      case '1h':
        target = addHours(now, 1);
        break;
      case '3h':
        target = addHours(now, 3);
        break;
      case 'tomorrow':
        target = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 10, 0, 0, 0);
        break;
      case '3d':
        target = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 3, 17, 0, 0, 0);
        break;
      case 'selected-day':
      default: {
        const base = parseDateKey(state.selectedDateKey);
        base.setHours(18, 0, 0, 0);
        if (state.selectedDateKey === toDateKey(now) && base.getTime() <= now.getTime()) {
          target = addHours(now, 2);
        } else {
          target = base;
        }
        break;
      }
    }
    els.deadlineInput.value = toDatetimeLocalValue(target);
    els.deadlineError.textContent = '';
  }

  function openAddModal({ urgentMode = false } = {}) {
    const writableLists = getWritableLists();
    if (!hasPermission('can_create_tasks') || writableLists.length === 0) {
      showToast('Seu Perfil de Acesso não possui permissão de escrita para criar tarefas.');
      return;
    }

    els.taskForm.reset();
    els.titleError.textContent = '';
    els.deadlineError.textContent = '';

    const defaultListId =
      state.selectedListId !== 'all' && getCurrentListAccess(state.selectedListId) === 'write'
        ? state.selectedListId
        : writableLists[0].id;

    populateTaskListSelect(els.taskListSelect, {
      lists: writableLists,
      includeAllOption: false,
      selectedValue: defaultListId
    });

    const defaultUserId = hasPermission('can_assign_others')
      ? state.selectedUserId
      : state.authenticatedUserId;
    syncAssigneeForSelectedList(els.taskListSelect, els.taskUserSelect, defaultUserId);

    if (urgentMode) {
      els.addDialogTitle.textContent = 'Nova Tarefa Urgente';
      setSelectedFormUrgency(5);
      if (state.selectedDateKey === toDateKey(new Date())) applyDeadlinePreset('1h');
      else applyDeadlinePreset('selected-day');
    } else {
      els.addDialogTitle.textContent = 'Nova Tarefa';
      setSelectedFormUrgency(state.preferences.default_urgency || 2);
      applyDeadlinePreset('selected-day');
    }

    showModalSafe(els.addDialog);
    els.titleInput.focus();
  }

  async function addTask({ forceCritical = false } = {}) {
    if (!hasPermission('can_create_tasks')) return;

    const title = els.titleInput.value.trim();
    const deadlineVal = els.deadlineInput.value;
    let valid = true;

    els.titleError.textContent = '';
    els.deadlineError.textContent = '';

    if (!title) {
      els.titleError.textContent = 'Informe o título da tarefa.';
      els.titleInput.focus();
      valid = false;
    }
    if (!deadlineVal) {
      els.deadlineError.textContent = 'Defina a data e o horário do prazo.';
      if (valid) els.deadlineInput.focus();
      valid = false;
    }
    if (!valid) return;

    const urgency = forceCritical ? 5 : getSelectedFormUrgency();
    const deadlineDate = new Date(deadlineVal);
    const listId = Number(els.taskListSelect.value);
    const assigneeId = isPersonalList(listId)
      ? state.authenticatedUserId
      : hasPermission('can_assign_others')
      ? els.taskUserSelect.value || state.authenticatedUserId
      : state.authenticatedUserId;

    const taskPayload = {
      list_id: listId,
      assignee_id: assigneeId,
      created_by: state.authenticatedUserId,
      title,
      notes: els.notesInput.value.trim(),
      urgency,
      category: els.categorySelect.value,
      deadline: deadlineDate.toISOString(),
      completed: false
    };

    const finishCreateUI = (createdTask, savedOffline) => {
      state.tasks.unshift(createdTask);
      state.selectedDateKey = toDateKey(deadlineDate);
      state.viewYear = deadlineDate.getFullYear();
      state.viewMonth = deadlineDate.getMonth();
      if (state.filter === 'completed') state.filter = 'active';
      if (state.selectedListId !== 'all' && Number(state.selectedListId) !== listId) {
        state.selectedListId = listId;
      }
      if (!getActiveViewUserIds().has(assigneeId)) {
        state.selectedUserId = assigneeId;
      }
      saveLocalSnapshot();
      closeModalSafe(els.addDialog);
      setSyncIndicator(false);
      renderApp();
      showToast(
        savedOffline
          ? `"${title}" salva offline — será sincronizada automaticamente ao reconectar`
          : `"${title}" (${URGENCY_LABELS[urgency]}) salva no Supabase`
      );
    };

    const queueOfflineCreate = () => {
      state.isOnline = false;
      const tempId = `tmp_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      enqueueCreateTask(tempId, taskPayload);
      finishCreateUI(
        {
          id: tempId,
          ...taskPayload,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
          _pendingSync: true
        },
        true
      );
    };

    if (!isConnected()) {
      queueOfflineCreate();
      return;
    }

    try {
      setSyncIndicator(true);
      const inserted = await sb.rest('tasks', {
        method: 'POST',
        prefer: 'return=representation',
        body: taskPayload
      });
      const created = inserted && inserted[0];
      if (created) finishCreateUI(created, false);
    } catch (err) {
      if (sb.isNetworkError(err)) {
        queueOfflineCreate();
        return;
      }
      setSyncIndicator(false, 'Erro de Sincronização');
      showToast(`Não foi possível criar a tarefa: ${err.message}`);
    }
  }

  async function changeUrgency(id, delta) {
    const task = state.tasks.find((t) => String(t.id) === String(id));
    if (!task || !hasPermission('can_escalate_urgency') || getCurrentListAccess(task.list_id) !== 'write') return;
    const next = Math.min(5, Math.max(1, Number(task.urgency) + delta));
    if (next === Number(task.urgency)) return;

    const applyOffline = (markOffline = true) => {
      if (markOffline) state.isOnline = false;
      task.urgency = next;
      task._pendingSync = true;
      enqueueUpdateTask(task.id, { urgency: next });
      saveLocalSnapshot();
      setSyncIndicator(false);
      renderApp();
      showToast(`"${task.title}" movida para Nível ${next} (${URGENCY_LABELS[next]} · fila offline)`);
    };

    if (!isConnected() || isTempId(task.id)) {
      applyOffline(!isConnected());
      return;
    }

    try {
      setSyncIndicator(true);
      await sb.rest('tasks', {
        method: 'PATCH',
        query: `id=eq.${task.id}`,
        body: { urgency: next }
      });
      task.urgency = next;
      saveLocalSnapshot();
      setSyncIndicator(false);
      renderApp();
      showToast(`"${task.title}" movida para Nível ${next} (${URGENCY_LABELS[next]})`);
    } catch (err) {
      if (sb.isNetworkError(err)) {
        applyOffline(true);
        return;
      }
      setSyncIndicator(false, 'Erro de Sincronização');
      showToast(`Erro ao alterar urgência: ${err.message}`);
    }
  }

  async function toggleComplete(id) {
    const task = state.tasks.find((t) => String(t.id) === String(id));
    if (!task || !hasPermission('can_complete_tasks') || getCurrentListAccess(task.list_id) !== 'write') return;
    const nextCompleted = !task.completed;

    const applyOffline = (markOffline = true) => {
      if (markOffline) state.isOnline = false;
      task.completed = nextCompleted;
      task._pendingSync = true;
      enqueueUpdateTask(task.id, { completed: nextCompleted });
      saveLocalSnapshot();
      setSyncIndicator(false);
      renderApp();
      showToast(
        nextCompleted
          ? `"${task.title}" concluída (fila offline)`
          : `"${task.title}" reaberta (fila offline)`
      );
    };

    if (!isConnected() || isTempId(task.id)) {
      applyOffline(!isConnected());
      return;
    }

    try {
      setSyncIndicator(true);
      await sb.rest('tasks', {
        method: 'PATCH',
        query: `id=eq.${task.id}`,
        body: { completed: nextCompleted }
      });
      task.completed = nextCompleted;
      saveLocalSnapshot();
      setSyncIndicator(false);
      renderApp();
      showToast(nextCompleted ? `"${task.title}" concluída` : `"${task.title}" reaberta`);
    } catch (err) {
      if (sb.isNetworkError(err)) {
        applyOffline(true);
        return;
      }
      setSyncIndicator(false, 'Erro de Sincronização');
      showToast(`Falha ao atualizar: ${err.message}`);
      renderApp();
    }
  }

  async function deleteTask(id) {
    const task = state.tasks.find((t) => String(t.id) === String(id));
    if (!canDeleteTask(task)) return;

    const applyOffline = (markOffline = true) => {
      if (markOffline) state.isOnline = false;
      enqueueDeleteTask(task.id);
      state.tasks = state.tasks.filter((t) => String(t.id) !== String(id));
      saveLocalSnapshot();
      setSyncIndicator(false);
      renderApp();
      showToast(`"${task.title}" excluída (fila offline)`);
    };

    if (!isConnected() || isTempId(task.id)) {
      applyOffline(!isConnected());
      return;
    }

    try {
      setSyncIndicator(true);
      await sb.rest('tasks', {
        method: 'DELETE',
        query: `id=eq.${task.id}`
      });
      state.tasks = state.tasks.filter((t) => String(t.id) !== String(id));
      saveLocalSnapshot();
      setSyncIndicator(false);
      renderApp();
      showToast(`"${task.title}" excluída`);
    } catch (err) {
      if (sb.isNetworkError(err)) {
        applyOffline(true);
        return;
      }
      setSyncIndicator(false, 'Erro de Sincronização');
      showToast(`Falha ao excluir: ${err.message}`);
    }
  }

  function openEditDialog(id) {
    const task = state.tasks.find((t) => String(t.id) === String(id));
    if (!task || !hasPermission('can_edit_tasks') || getCurrentListAccess(task.list_id) !== 'write') return;

    const writableLists = getWritableLists();
    populateTaskListSelect(els.editListSelect, {
      lists: writableLists,
      includeAllOption: false,
      selectedValue: task.list_id
    });

    els.editId.value = String(task.id);
    els.editTitle.value = task.title;
    syncAssigneeForSelectedList(els.editListSelect, els.editUserSelect, task.assignee_id);
    els.editUrgency.value = String(task.urgency);
    els.editUrgency.disabled = !hasPermission('can_escalate_urgency');
    els.editCategory.value = displayCategory(task.category) || 'Trabalho';
    els.editDeadline.value = toDatetimeLocalValue(new Date(task.deadline));
    els.editNotes.value = task.notes || '';
    els.editTitleError.textContent = '';
    els.editDeadlineError.textContent = '';

    showModalSafe(els.editDialog);
    els.editTitle.focus();
  }

  async function handleSaveEdit(e) {
    e.preventDefault();
    if (!hasPermission('can_edit_tasks')) return;

    const id = els.editId.value;
    const title = els.editTitle.value.trim();
    const deadlineVal = els.editDeadline.value;

    els.editTitleError.textContent = '';
    els.editDeadlineError.textContent = '';

    if (!title) {
      els.editTitleError.textContent = 'O título da tarefa não pode ficar vazio.';
      els.editTitle.focus();
      return;
    }
    if (!deadlineVal) {
      els.editDeadlineError.textContent = 'O prazo é obrigatório.';
      els.editDeadline.focus();
      return;
    }

    const task = state.tasks.find((t) => String(t.id) === String(id));
    if (!task) {
      closeModalSafe(els.editDialog);
      return;
    }

    const targetListId = Number(els.editListSelect.value) || task.list_id;
    const patch = {
      title,
      list_id: targetListId,
      category: els.editCategory.value,
      deadline: new Date(deadlineVal).toISOString(),
      notes: els.editNotes.value.trim()
    };
    if (isPersonalList(targetListId)) {
      patch.assignee_id = state.authenticatedUserId;
    } else if (hasPermission('can_assign_others')) {
      patch.assignee_id = els.editUserSelect.value || task.assignee_id;
    }
    if (hasPermission('can_escalate_urgency')) {
      patch.urgency = Number(els.editUrgency.value);
    }

    const applyOffline = (markOffline = true) => {
      if (markOffline) state.isOnline = false;
      Object.assign(task, patch, { _pendingSync: true });
      enqueueUpdateTask(task.id, patch);
      saveLocalSnapshot();
      closeModalSafe(els.editDialog);
      setSyncIndicator(false);
      renderApp();
      showToast(`"${task.title}" atualizada (fila offline)`);
    };

    if (!isConnected() || isTempId(task.id)) {
      applyOffline(!isConnected());
      return;
    }

    try {
      setSyncIndicator(true);
      await sb.rest('tasks', {
        method: 'PATCH',
        query: `id=eq.${id}`,
        body: patch
      });
      Object.assign(task, patch);
      saveLocalSnapshot();
      closeModalSafe(els.editDialog);
      setSyncIndicator(false);
      renderApp();
      showToast(`"${task.title}" atualizada`);
    } catch (err) {
      if (sb.isNetworkError(err)) {
        applyOffline(true);
        return;
      }
      setSyncIndicator(false, 'Erro de Sincronização');
      showToast(`Falha ao atualizar: ${err.message}`);
    }
  }

  /* ---------- CRUD de Listas de Tarefas ---------- */

  function openTaskListModal(editListId = null) {
    if (!hasPermission('can_manage_lists')) return;
    els.listForm.reset();
    els.listNameError.textContent = '';

    const editing = editListId ? getTaskListById(editListId) : null;
    if (editing) {
      els.listDialogTitle.textContent = `Editar Lista · ${editing.name}`;
      els.btnSubmitList.textContent = 'Salvar Lista';
      els.listEditId.value = String(editing.id);
      els.listNameInput.value = editing.name;
      els.listDescInput.value = editing.description || '';
      if (els.listIsPersonalInput) els.listIsPersonalInput.checked = Boolean(editing.is_personal);
      const radio = els.listForm.querySelector(`input[name="listColor"][value="${editing.color}"]`);
      if (radio) radio.checked = true;
    } else {
      els.listDialogTitle.textContent = 'Criar Nova Lista de Tarefas';
      els.btnSubmitList.textContent = 'Criar Lista';
      els.listEditId.value = '';
      if (els.listIsPersonalInput) els.listIsPersonalInput.checked = false;
    }

    showModalSafe(els.listDialog);
    els.listNameInput.focus();
  }

  async function handleSaveTaskList(e) {
    e.preventDefault();
    if (!hasPermission('can_manage_lists')) return;

    const editId = els.listEditId.value ? Number(els.listEditId.value) : null;
    const name = els.listNameInput.value.trim();
    const description = els.listDescInput.value.trim();
    const isPersonal = Boolean(els.listIsPersonalInput && els.listIsPersonalInput.checked);
    const colorEl = els.listForm.querySelector('input[name="listColor"]:checked');
    const color = colorEl ? colorEl.value : isPersonal ? '#6366f1' : '#0369a1';

    els.listNameError.textContent = '';
    if (!name) {
      els.listNameError.textContent = 'Informe o nome da lista.';
      els.listNameInput.focus();
      return;
    }

    try {
      setSyncIndicator(true);
      if (editId) {
        await sb.rest('task_lists', {
          method: 'PATCH',
          query: `id=eq.${editId}`,
          body: { name, description, color, is_personal: isPersonal }
        });
        showToast(`Lista "${name}" atualizada`);
      } else {
        const slug = `${slugify(name)}-${Date.now().toString(36).slice(-4)}`;
        const createdArr = await sb.rest('task_lists', {
          method: 'POST',
          prefer: 'return=representation',
          body: {
            slug,
            name,
            description,
            color,
            is_personal: isPersonal,
            created_by: state.authenticatedUserId
          }
        });
        const newList = createdArr && createdArr[0];
        if (newList) {
          const rightRows = state.accessProfiles.map((ap) => ({
            access_profile_id: ap.id,
            list_id: newList.id,
            access_level:
              ap.can_manage_profiles || ap.can_manage_lists
                ? 'write'
                : !(ap.can_create_tasks || ap.can_edit_tasks || ap.can_complete_tasks)
                ? 'read'
                : 'write'
          }));
          if (rightRows.length > 0) {
            await sb.rest('access_profile_list_rights', {
              method: 'POST',
              prefer: 'resolution=merge-duplicates',
              body: rightRows
            });
          }
        }
        showToast(`Lista "${name}" criada com sucesso`);
      }

      closeModalSafe(els.listDialog);
      await syncWorkspaceFromSupabase();
      renderApp();
    } catch (err) {
      setSyncIndicator(false, 'Erro de Sincronização');
      showToast(`Erro na lista de tarefas: ${err.message}`);
    }
  }

  async function deleteTaskList(listId) {
    if (!hasPermission('can_manage_lists') || state.taskLists.length <= 1) return;
    const list = getTaskListById(listId);
    if (!list) return;

    if (
      list.is_personal &&
      !window.confirm(
        `Excluir a lista pessoal "${list.name}"?\n\nTodas as tarefas pessoais de todos os usuários nesta lista serão apagadas permanentemente (sem visualização prévia).`
      )
    ) {
      return;
    }

    try {
      setSyncIndicator(true);
      await sb.rest('task_lists', { method: 'DELETE', query: `id=eq.${listId}` });
      if (String(state.selectedListId) === String(listId)) state.selectedListId = 'all';
      await syncWorkspaceFromSupabase();
      renderApp();
      showToast(`Lista "${list.name}" excluída`);
    } catch (err) {
      setSyncIndicator(false, 'Erro de Sincronização');
      showToast(`Não foi possível excluir a lista: ${err.message}`);
    }
  }

  /* ---------- CRUD de Usuários (Edge Function manage-users) ---------- */

  function openUserModal(editUserId = null) {
    if (!hasPermission('can_manage_users')) return;

    els.userForm.reset();
    els.userNameError.textContent = '';
    els.userEmailError.textContent = '';
    els.userUsernameError.textContent = '';
    els.userPasswordError.textContent = '';
    els.userTitleError.textContent = '';

    const editingUser = editUserId ? getUserById(editUserId) : null;
    const permittedIds = getPermittedUserIds();
    const ap = getCurrentAccessProfile();

    if (editingUser) {
      els.userDialogTitle.textContent = `Editar Usuário · ${editingUser.name}`;
      els.btnSubmitUser.textContent = 'Salvar Usuário';
      els.userEditId.value = editingUser.id;
      els.userNameInput.value = editingUser.name;
      els.userEmailInput.value = editingUser.email;
      els.userUsernameInput.value = editingUser.username;
      els.userPasswordInput.value = '';
      els.userPasswordHint.textContent = '(deixe em branco para manter)';
      els.userTitleInput.value = editingUser.title;

      populateAccessProfileSelect(els.userAccessProfileSelect, editingUser.access_profile_id);

      const excluded = new Set(getSubtreeUserIds(editingUser.id));
      populateUserSelect(els.userParentSelect, {
        allowedIds: ap.scope === 'all' ? null : permittedIds,
        includeTopLevelOption: ap.scope === 'all',
        excludeIds: excluded,
        selectedValue: editingUser.parent_id || ''
      });

      const colorRadio = els.userForm.querySelector(`input[name="userColor"][value="${editingUser.color}"]`);
      if (colorRadio) colorRadio.checked = true;
    } else {
      els.userDialogTitle.textContent = 'Adicionar Usuário ao Supabase Auth e Hierarquia';
      els.btnSubmitUser.textContent = 'Criar Usuário';
      els.userEditId.value = '';
      els.userPasswordInput.value = '123456';
      els.userPasswordHint.textContent = '(mín. 6 caracteres)';

      const defaultAp = state.accessProfiles.find((p) => p.slug === 'contributor') || state.accessProfiles[0];
      populateAccessProfileSelect(els.userAccessProfileSelect, defaultAp.id);
      populateUserSelect(els.userParentSelect, {
        allowedIds: ap.scope === 'all' ? null : permittedIds,
        includeTopLevelOption: ap.scope === 'all',
        selectedValue: state.authenticatedUserId
      });
    }

    showModalSafe(els.userDialog);
    els.userNameInput.focus();
  }

  async function handleSaveUser(e) {
    e.preventDefault();
    if (!hasPermission('can_manage_users')) return;

    const editId = els.userEditId.value;
    const name = els.userNameInput.value.trim();
    const email = els.userEmailInput.value.trim().toLowerCase();
    const username = els.userUsernameInput.value.trim().toLowerCase().replace(/\s+/g, '');
    const password = els.userPasswordInput.value.trim();
    const title = els.userTitleInput.value.trim();
    const accessProfileId = Number(els.userAccessProfileSelect.value);
    const parentId = els.userParentSelect.value || null;
    const colorEl = els.userForm.querySelector('input[name="userColor"]:checked');
    const color = colorEl ? colorEl.value : '#1d4ed8';

    els.userNameError.textContent = '';
    els.userEmailError.textContent = '';
    els.userUsernameError.textContent = '';
    els.userPasswordError.textContent = '';
    els.userTitleError.textContent = '';

    if (!name) {
      els.userNameError.textContent = 'O nome completo é obrigatório.';
      return;
    }
    if (!email || !email.includes('@')) {
      els.userEmailError.textContent = 'Informe um e-mail válido.';
      return;
    }
    if (!username) {
      els.userUsernameError.textContent = 'O nome de usuário é obrigatório.';
      return;
    }
    if (!editId && password.length < 6) {
      els.userPasswordError.textContent = 'A senha deve ter pelo menos 6 caracteres.';
      return;
    }
    if (editId && password && password.length < 6) {
      els.userPasswordError.textContent = 'A nova senha deve ter pelo menos 6 caracteres.';
      return;
    }
    if (!title) {
      els.userTitleError.textContent = 'O cargo/função é obrigatório.';
      return;
    }

    els.btnSubmitUser.disabled = true;
    try {
      setSyncIndicator(true);
      await sb.invokeFunction('manage-users', {
        action: editId ? 'update' : 'create',
        id: editId || undefined,
        name,
        email,
        username,
        password: password || undefined,
        title,
        access_profile_id: accessProfileId,
        parent_id: parentId,
        color
      });

      closeModalSafe(els.userDialog);
      await syncWorkspaceFromSupabase();
      renderApp();
      showToast(editId ? `Usuário ${name} atualizado` : `Usuário ${name} (${email}) criado no Supabase`);
    } catch (err) {
      setSyncIndicator(false, 'Erro de Sincronização');
      els.userEmailError.textContent = err.message;
    } finally {
      els.btnSubmitUser.disabled = false;
    }
  }

  async function purgeUserPersonalTasks(user) {
    if (!hasPermission('can_manage_profiles') || !user) return;
    if (!isConnected()) {
      showToast('É necessário estar conectado à internet para excluir tarefas pessoais.');
      return;
    }

    const confirmed = window.confirm(
      `Excluir todas as tarefas pessoais de ${user.name}?\n\nPor privacidade, o conteúdo das tarefas pessoais não é exibido. Esta ação remove permanentemente todas as tarefas nas listas Pessoais deste usuário.`
    );
    if (!confirmed) return;

    try {
      setSyncIndicator(true);
      const res = await sb.invokeFunction('manage-users', {
        action: 'purge_personal_tasks',
        target_user_id: user.id
      });
      const count = Number(res && res.deletedCount ? res.deletedCount : 0);
      if (user.id === state.authenticatedUserId) {
        await syncWorkspaceFromSupabase();
        renderApp();
      } else {
        setSyncIndicator(false);
      }
      showToast(
        count > 0
          ? `${count} ${count === 1 ? 'tarefa pessoal excluída' : 'tarefas pessoais excluídas'} de ${user.name} (sem visualização).`
          : `Nenhuma tarefa pessoal encontrada para ${user.name}.`
      );
    } catch (err) {
      setSyncIndicator(false, 'Erro de Sincronização');
      showToast(`Não foi possível excluir as tarefas pessoais: ${err.message}`);
    }
  }

  async function deleteUser(id) {
    if (!hasPermission('can_manage_users')) return;
    const user = getUserById(id);
    if (!user) return;

    try {
      setSyncIndicator(true);
      await sb.invokeFunction('manage-users', { action: 'delete', id });
      await syncWorkspaceFromSupabase();
      renderApp();
      showToast(`Usuário ${user.name} removido`);
    } catch (err) {
      setSyncIndicator(false, 'Erro de Sincronização');
      showToast(`Falha ao remover usuário: ${err.message}`);
    }
  }

  /* ---------- CRUD de Perfis de Acesso ---------- */

  async function handleSaveAccessProfile(e) {
    e.preventDefault();
    if (!hasPermission('can_manage_profiles')) return;

    const name = els.apName.value.trim();
    els.apNameError.textContent = '';
    if (!name) {
      els.apNameError.textContent = 'Informe o nome do perfil de acesso.';
      els.apName.focus();
      return;
    }

    const payload = {
      name,
      description: els.apDescription.value.trim(),
      scope: els.apScope.value,
      color: els.apColor.value,
      can_create_tasks: els.permCreate.checked,
      can_assign_others: els.permAssign.checked,
      can_edit_tasks: els.permEdit.checked,
      can_escalate_urgency: els.permEscalate.checked,
      can_complete_tasks: els.permComplete.checked,
      can_delete_tasks: els.permDelete.checked,
      can_manage_lists: els.permLists.checked,
      can_manage_users: els.permUsers.checked,
      can_manage_profiles: els.permProfiles.checked
    };

    try {
      setSyncIndicator(true);
      let profileId = els.apId.value ? Number(els.apId.value) : null;

      if (profileId) {
        await sb.rest('access_profiles', {
          method: 'PATCH',
          query: `id=eq.${profileId}`,
          body: payload
        });
      } else {
        const slug = `${slugify(name)}-${Date.now().toString(36).slice(-4)}`;
        const createdArr = await sb.rest('access_profiles', {
          method: 'POST',
          prefer: 'return=representation',
          body: { slug, ...payload }
        });
        profileId = createdArr && createdArr[0] ? createdArr[0].id : null;
      }

      if (profileId) {
        const selects = els.apListRightsMatrix.querySelectorAll('select[data-list-id]');
        const rightsPayload = Array.from(selects).map((sel) => ({
          access_profile_id: profileId,
          list_id: Number(sel.dataset.listId),
          access_level: sel.value
        }));

        if (rightsPayload.length > 0) {
          await sb.rest('access_profile_list_rights', {
            method: 'POST',
            prefer: 'resolution=merge-duplicates',
            body: rightsPayload
          });
        }
        state.editingAccessProfileId = profileId;
      }

      await syncWorkspaceFromSupabase();
      renderApp();
      showToast(`Perfil "${name}" e permissões por lista salvos no Supabase`);
    } catch (err) {
      setSyncIndicator(false, 'Erro de Sincronização');
      showToast(`Não foi possível salvar o Perfil de Acesso: ${err.message}`);
    }
  }

  async function handleDeleteAccessProfile() {
    if (!hasPermission('can_manage_profiles') || state.accessProfiles.length <= 1) return;
    const id = Number(els.apId.value);
    const target = getAccessProfileById(id);
    if (!target) return;

    const fallback = state.accessProfiles.find((p) => Number(p.id) !== id);
    try {
      setSyncIndicator(true);
      const affectedUsers = state.users.filter((u) => Number(u.access_profile_id) === id);
      for (const u of affectedUsers) {
        await sb.invokeFunction('manage-users', {
          action: 'update',
          id: u.id,
          access_profile_id: fallback.id
        });
      }

      await sb.rest('access_profiles', { method: 'DELETE', query: `id=eq.${id}` });
      state.editingAccessProfileId = fallback.id;
      await syncWorkspaceFromSupabase();
      renderApp();
      showToast(`Perfil "${target.name}" excluído (usuários movidos para ${fallback.name})`);
    } catch (err) {
      setSyncIndicator(false, 'Erro de Sincronização');
      showToast(`Falha ao excluir perfil: ${err.message}`);
    }
  }

  /* ---------- Relógio ---------- */

  function updateClock() {
    if (!els.clock) return;
    const now = new Date();
    els.clock.textContent = now.toLocaleString(LOCALE, {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  /* ---------- Eventos ---------- */

  function bindEvents() {
    window.addEventListener('hashchange', syncRouteAndRender);

    els.authTabs.forEach((tab) => {
      tab.addEventListener('click', () => {
        state.authMode = tab.getAttribute('data-auth-mode');
        els.loginError.textContent = '';
        els.loginSuccess.classList.add('hidden');
        renderLoginPage();
      });
    });

    els.loginForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const emailVal = els.loginEmail.value.trim();
      const pwdVal = els.loginPassword.value;

      if (!emailVal || !pwdVal) {
        els.loginError.textContent = 'Informe o e-mail/usuário e a senha.';
        return;
      }

      if (state.authMode === 'signup') {
        const fullName = els.loginFullname.value.trim();
        if (!fullName) {
          els.loginError.textContent = 'Informe seu nome completo.';
          return;
        }
        if (!emailVal.includes('@')) {
          els.loginError.textContent = 'Informe um endereço de e-mail válido para criar a conta.';
          return;
        }
        if (pwdVal.length < 6) {
          els.loginError.textContent = 'A senha deve ter pelo menos 6 caracteres.';
          return;
        }
        signUpAccount(emailVal, pwdVal, fullName);
      } else {
        loginWithEmailPassword(emailVal, pwdVal);
      }
    });

    els.btnLogout.addEventListener('click', signOut);

    els.btnSyncNow.addEventListener('click', () => {
      if (state.manualOffline) {
        state.manualOffline = false;
        localStorage.setItem('pulsetask_manual_offline', 'false');
        state.isOnline = navigator.onLine !== false;
      }
      flushOutboxAndSync({ silent: false });
    });

    els.btnBannerSync.addEventListener('click', () => {
      if (state.manualOffline) {
        state.manualOffline = false;
        localStorage.setItem('pulsetask_manual_offline', 'false');
        state.isOnline = navigator.onLine !== false;
      }
      flushOutboxAndSync({ silent: false });
    });

    if (els.prefManualOffline) {
      els.prefManualOffline.addEventListener('change', (e) => {
        state.manualOffline = e.target.checked;
        localStorage.setItem('pulsetask_manual_offline', String(state.manualOffline));
        state.isOnline = navigator.onLine !== false && !state.manualOffline;
        setSyncIndicator(false);
        renderOfflineBanner();
        if (state.manualOffline) {
          showToast('Modo Offline ativado — alterações serão salvas localmente');
        } else {
          flushOutboxAndSync({ silent: false });
        }
      });
    }

    window.addEventListener('offline', () => {
      state.isOnline = false;
      setSyncIndicator(false);
      renderOfflineBanner();
      if (state.authenticatedUserId) {
        showToast('Conexão perdida — Modo Offline ativado (alterações serão enfileiradas)');
      }
    });

    window.addEventListener('online', () => {
      state.isOnline = !state.manualOffline;
      setSyncIndicator(false);
      renderOfflineBanner();
      if (state.authenticatedUserId && !state.manualOffline) {
        flushOutboxAndSync({ silent: false });
      }
    });

    // Controles do Calendário
    els.calListFilter.addEventListener('change', (e) => {
      state.selectedListId = e.target.value === 'all' ? 'all' : Number(e.target.value);
      renderCalendarPage();
    });

    els.calUserFilter.addEventListener('change', (e) => {
      state.selectedUserId = e.target.value;
      renderApp();
    });

    els.calIncludeSubordinates.addEventListener('change', (e) => {
      state.includeSubordinates = e.target.checked;
      renderApp();
    });

    els.btnCalAddTask.addEventListener('click', () => openAddModal({ urgentMode: false }));

    els.btnOpenDayInQueue.addEventListener('click', () => {
      state.dateMode = 'day';
      navigateTo('tasks');
    });

    els.btnOpenAllInQueue.addEventListener('click', () => {
      state.dateMode = 'all';
      navigateTo('tasks');
    });

    els.btnPrevMonth.addEventListener('click', () => {
      state.viewMonth -= 1;
      if (state.viewMonth < 0) {
        state.viewMonth = 11;
        state.viewYear -= 1;
      }
      renderCalendarPage();
    });

    els.btnNextMonth.addEventListener('click', () => {
      state.viewMonth += 1;
      if (state.viewMonth > 11) {
        state.viewMonth = 0;
        state.viewYear += 1;
      }
      renderCalendarPage();
    });

    els.btnCalToday.addEventListener('click', () => {
      const now = new Date();
      state.selectedDateKey = toDateKey(now);
      state.viewYear = now.getFullYear();
      state.viewMonth = now.getMonth();
      renderCalendarPage();
    });

    // Controles da Fila de Tarefas
    els.btnOpenAddModal.addEventListener('click', () => openAddModal({ urgentMode: false }));
    els.btnEmptyAdd.addEventListener('click', () => openAddModal({ urgentMode: false }));
    els.btnQuickUrgent.addEventListener('click', () => openAddModal({ urgentMode: true }));

    els.btnQueuePrevDay.addEventListener('click', () => {
      const d = parseDateKey(state.selectedDateKey);
      d.setDate(d.getDate() - 1);
      state.selectedDateKey = toDateKey(d);
      state.viewYear = d.getFullYear();
      state.viewMonth = d.getMonth();
      state.dateMode = 'day';
      renderTasksPage();
    });

    els.btnQueueNextDay.addEventListener('click', () => {
      const d = parseDateKey(state.selectedDateKey);
      d.setDate(d.getDate() + 1);
      state.selectedDateKey = toDateKey(d);
      state.viewYear = d.getFullYear();
      state.viewMonth = d.getMonth();
      state.dateMode = 'day';
      renderTasksPage();
    });

    els.btnQueueToday.addEventListener('click', () => {
      const now = new Date();
      state.selectedDateKey = toDateKey(now);
      state.viewYear = now.getFullYear();
      state.viewMonth = now.getMonth();
      state.dateMode = 'day';
      renderTasksPage();
    });

    if (els.queueDatePicker) {
      els.queueDatePicker.addEventListener('change', (e) => {
        const val = e.target.value;
        if (!val || !/^\d{4}-\d{2}-\d{2}$/.test(val)) return;
        const picked = parseDateKey(val);
        state.selectedDateKey = val;
        state.viewYear = picked.getFullYear();
        state.viewMonth = picked.getMonth();
        state.dateMode = 'day';
        renderTasksPage();
      });
    }

    els.btnModeDay.addEventListener('click', () => {
      state.dateMode = 'day';
      renderTasksPage();
    });

    els.btnModeAll.addEventListener('click', () => {
      state.dateMode = 'all';
      renderTasksPage();
    });

    els.queueUserFilter.addEventListener('change', (e) => {
      state.selectedUserId = e.target.value;
      renderApp();
    });

    els.queueIncludeSubordinates.addEventListener('change', (e) => {
      state.includeSubordinates = e.target.checked;
      renderApp();
    });

    els.filterTabs.forEach((tab) => {
      tab.addEventListener('click', () => {
        state.filter = tab.getAttribute('data-filter');
        renderTasksPage();
      });
    });

    els.statCards.forEach((card) => {
      card.addEventListener('click', () => {
        const target = card.getAttribute('data-stat-filter');
        if (target === 'overdue') {
          state.dateMode = 'all';
          state.filter = 'overdue';
        } else {
          state.filter = state.filter === target ? 'active' : target;
        }
        renderTasksPage();
      });
    });

    els.searchInput.addEventListener('input', (e) => {
      state.search = e.target.value;
      renderTasksPage();
    });

    els.sortSelect.addEventListener('change', (e) => {
      state.sort = e.target.value;
      renderTasksPage();
    });

    els.btnEmptyAction.addEventListener('click', () => {
      if (state.search.trim()) {
        state.search = '';
        els.searchInput.value = '';
      } else if (state.dateMode === 'day') {
        state.dateMode = 'all';
      } else if (state.selectedListId !== 'all') {
        state.selectedListId = 'all';
      } else {
        state.filter = 'all';
      }
      renderTasksPage();
    });

    els.btnClearCompleted.addEventListener('click', async () => {
      const removable = getUserAndListScopedTasks().filter(
        (t) => t.completed && canDeleteTask(t)
      );
      if (removable.length === 0) {
        showToast('Nenhuma tarefa concluída para limpar nas listas editáveis');
        return;
      }

      const applyOfflineClear = () => {
        state.isOnline = false;
        removable.forEach((t) => enqueueDeleteTask(t.id));
        const removedSet = new Set(removable.map((t) => String(t.id)));
        state.tasks = state.tasks.filter((t) => !removedSet.has(String(t.id)));
        saveLocalSnapshot();
        setSyncIndicator(false);
        renderApp();
        showToast(`${removable.length} concluídas removidas (fila offline)`);
      };

      const realIds = removable.filter((t) => !isTempId(t.id)).map((t) => t.id);
      if (!isConnected()) {
        applyOfflineClear();
        return;
      }

      try {
        setSyncIndicator(true);
        if (realIds.length > 0) {
          await sb.rest('tasks', { method: 'DELETE', query: `id=in.(${realIds.join(',')})` });
        }
        removable.filter((t) => isTempId(t.id)).forEach((t) => enqueueDeleteTask(t.id));
        const removedSet = new Set(removable.map((t) => String(t.id)));
        state.tasks = state.tasks.filter((t) => !removedSet.has(String(t.id)));
        saveLocalSnapshot();
        setSyncIndicator(false);
        renderApp();
        showToast(
          `${removable.length} ${removable.length === 1 ? 'tarefa concluída removida' : 'tarefas concluídas removidas'}`
        );
      } catch (err) {
        if (sb.isNetworkError(err)) {
          applyOfflineClear();
          return;
        }
        setSyncIndicator(false, 'Erro de Sincronização');
        showToast(`Falha ao limpar: ${err.message}`);
      }
    });

    // Configurações
    els.configTabs.forEach((tab) => {
      tab.addEventListener('click', () => {
        state.activeConfigTab = tab.getAttribute('data-config-tab');
        renderConfigurationsPage();
      });
    });

    els.btnOpenUserModal.addEventListener('click', () => openUserModal(null));
    els.userForm.addEventListener('submit', handleSaveUser);
    els.btnCloseUserDialog.addEventListener('click', () => closeModalSafe(els.userDialog));
    els.btnCancelUser.addEventListener('click', () => closeModalSafe(els.userDialog));

    els.btnOpenListModal.addEventListener('click', () => openTaskListModal(null));
    els.listForm.addEventListener('submit', handleSaveTaskList);
    els.btnCloseListDialog.addEventListener('click', () => closeModalSafe(els.listDialog));
    els.btnCancelList.addEventListener('click', () => closeModalSafe(els.listDialog));

    els.btnNewAccessProfile.addEventListener('click', () => {
      if (!hasPermission('can_manage_profiles')) return;
      state.editingAccessProfileId = '__NEW__';
      renderConfigAccessProfiles();
      els.apName.focus();
    });

    els.accessProfileForm.addEventListener('submit', handleSaveAccessProfile);
    els.btnDeleteAccessProfile.addEventListener('click', handleDeleteAccessProfile);

    els.preferencesForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const prefs = {
        user_id: state.authenticatedUserId,
        landing_page: els.prefLandingPage.value,
        default_sort: els.prefDefaultSort.value,
        default_urgency: Number(els.prefDefaultUrgency.value),
        default_date_mode: els.prefDefaultDateMode.value
      };

      const applyOfflinePrefs = () => {
        state.isOnline = false;
        state.preferences = { ...prefs };
        state.sort = prefs.default_sort;
        state.dateMode = prefs.default_date_mode;
        els.sortSelect.value = state.sort;
        enqueueSavePreferences(prefs);
        saveLocalSnapshot();
        setSyncIndicator(false);
        renderOfflineBanner();
        showToast('Preferências salvas offline — serão sincronizadas ao reconectar');
      };

      if (!isConnected()) {
        applyOfflinePrefs();
        return;
      }

      try {
        setSyncIndicator(true);
        await sb.rest('user_preferences', {
          method: 'POST',
          prefer: 'resolution=merge-duplicates',
          body: prefs
        });
        state.preferences = { ...prefs };
        state.sort = prefs.default_sort;
        state.dateMode = prefs.default_date_mode;
        els.sortSelect.value = state.sort;
        saveLocalSnapshot();
        setSyncIndicator(false);
        showToast('Preferências salvas no Supabase');
      } catch (err) {
        if (sb.isNetworkError(err)) {
          applyOfflinePrefs();
          return;
        }
        setSyncIndicator(false, 'Erro de Sincronização');
        showToast(`Não foi possível salvar preferências: ${err.message}`);
      }
    });

    els.btnResetDemo.addEventListener('click', async () => {
      if (!hasPermission('can_manage_profiles')) return;
      try {
        setSyncIndicator(true);
        await sb.invokeFunction('manage-users', { action: 'seed_demo', resetTasks: true });
        await syncWorkspaceFromSupabase({ resetSelection: true });
        renderApp();
        showToast('Usuários, listas e tarefas demo restaurados no Supabase');
      } catch (err) {
        setSyncIndicator(false, 'Erro de Sincronização');
        showToast(`Falha ao restaurar dados demo: ${err.message}`);
      }
    });

    // Modais de Nova / Editar Tarefa
    els.taskListSelect.addEventListener('change', () => {
      syncAssigneeForSelectedList(
        els.taskListSelect,
        els.taskUserSelect,
        els.taskUserSelect.value || state.selectedUserId
      );
    });
    els.editListSelect.addEventListener('change', () => {
      syncAssigneeForSelectedList(
        els.editListSelect,
        els.editUserSelect,
        els.editUserSelect.value || state.authenticatedUserId
      );
    });

    els.taskForm.addEventListener('submit', (e) => {
      e.preventDefault();
      addTask({ forceCritical: false });
    });
    els.btnAddAsCritical.addEventListener('click', () => addTask({ forceCritical: true }));
    els.btnCloseAddDialog.addEventListener('click', () => closeModalSafe(els.addDialog));
    els.btnCancelAdd.addEventListener('click', () => closeModalSafe(els.addDialog));

    els.taskForm.querySelectorAll('input[name="urgency"]').forEach((radio) => {
      radio.addEventListener('change', () => setSelectedFormUrgency(Number(radio.value)));
    });

    document.querySelectorAll('[data-preset]').forEach((btn) => {
      btn.addEventListener('click', () => applyDeadlinePreset(btn.getAttribute('data-preset')));
    });

    els.editForm.addEventListener('submit', handleSaveEdit);
    els.btnCloseDialog.addEventListener('click', () => closeModalSafe(els.editDialog));
    els.btnCancelEdit.addEventListener('click', () => closeModalSafe(els.editDialog));

    // Atalhos de teclado
    document.addEventListener('keydown', (e) => {
      if (!state.authenticatedUserId) return;
      const tag = document.activeElement && document.activeElement.tagName;
      const inField = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
      const anyModalOpen =
        els.addDialog.open || els.editDialog.open || els.userDialog.open || els.listDialog.open;
      if (inField || anyModalOpen || e.ctrlKey || e.metaKey || e.altKey) return;

      if (e.key === 'u' || e.key === 'U') {
        e.preventDefault();
        openAddModal({ urgentMode: true });
      } else if (e.key === 'n' || e.key === 'N') {
        e.preventDefault();
        openAddModal({ urgentMode: false });
      } else if (e.key === '/' && state.activeRoute === 'tasks') {
        e.preventDefault();
        els.searchInput.focus();
      }
    });
  }

  /* ---------- Inicialização ---------- */

  async function init() {
    updateClock();
    bindEvents();

    if ('serviceWorker' in navigator && (window.location.protocol === 'http:' || window.location.protocol === 'https:')) {
      navigator.serviceWorker.register('./sw.js', { scope: './' }).catch(() => {});
    }

    const session = sb.getSession();
    if (session?.user?.id) {
      const uid = session.user.id;
      loadOutbox(uid);
      state.authenticatedUserId = uid;

      if (!navigator.onLine || state.manualOffline) {
        state.isOnline = false;
        const cachedOk = loadLocalSnapshot(uid, { resetSelection: true });
        if (!cachedOk) state.authenticatedUserId = null;
      } else {
        try {
          const token = await sb.getValidAccessToken({ allowOfflineStored: true });
          if (token) {
            if (state.outbox.length > 0) {
              await flushOutboxAndSync({ silent: true, resetSelection: true });
            } else {
              const ok = await syncWorkspaceFromSupabase({ resetSelection: true });
              if (!ok) {
                const cachedOk = loadLocalSnapshot(uid, { resetSelection: true });
                if (!cachedOk) await sb.signOut();
              }
            }
          } else {
            await sb.signOut();
            state.authenticatedUserId = null;
          }
        } catch (err) {
          if (sb.isNetworkError(err)) {
            state.isOnline = false;
            const cachedOk = loadLocalSnapshot(uid, { resetSelection: true });
            if (!cachedOk) state.authenticatedUserId = null;
          } else {
            await sb.signOut();
            state.authenticatedUserId = null;
          }
        }
      }
    }

    syncRouteAndRender();

    setInterval(() => {
      updateClock();
      if (state.authenticatedUserId && state.activeRoute === 'tasks') {
        renderTasksPage();
      }
    }, 30000);
  }

  init();
})();
