const STORAGE_KEY = 'todo-productivity-app';
const THEME_KEY = 'todo-theme';
const STREAK_KEY = 'todo-streak';

const state = {
  tasks: [],
  filter: 'all',
  sortBy: 'newest',
  search: '',
  editingId: null,
  selectedIds: new Set(),
};

const quotes = [
  'Small steps every day build extraordinary results.',
  'What gets scheduled gets done.',
  'Your future self will thank you for today’s discipline.',
  'Done is better than perfect.',
  'Consistency turns goals into habits.'
];

const elements = {
  form: document.getElementById('taskForm'),
  titleInput: document.getElementById('taskTitle'),
  descriptionInput: document.getElementById('taskDescription'),
  priorityInput: document.getElementById('taskPriority'),
  dueDateInput: document.getElementById('taskDueDate'),
  submitButton: document.getElementById('submitButton'),
  cancelEditButton: document.getElementById('cancelEditButton'),
  searchInput: document.getElementById('searchInput'),
  taskList: document.getElementById('taskList'),
  totalTasks: document.getElementById('totalTasks'),
  completedTasks: document.getElementById('completedTasks'),
  pendingTasks: document.getElementById('pendingTasks'),
  overdueTasks: document.getElementById('overdueTasks'),
  completionPercent: document.getElementById('completionPercent'),
  completionPercentRing: document.getElementById('completionPercentRing'),
  progressFill: document.getElementById('progressFill'),
  progressRing: document.getElementById('progressRing'),
  progressLabel: document.getElementById('progressLabel'),
  productivitySummary: document.getElementById('productivitySummary'),
  streakCount: document.getElementById('streakCount'),
  quoteText: document.getElementById('quoteText'),
  badgeContainer: document.getElementById('badgeContainer'),
  clearCompletedButton: document.getElementById('clearCompletedButton'),
  deleteSelectedButton: document.getElementById('deleteSelectedButton'),
  themeToggle: document.getElementById('themeToggle'),
  filterButtons: document.querySelectorAll('[data-filter]'),
  sortSelect: document.getElementById('sortSelect'),
  toast: document.getElementById('toast')
};

function init() {
  loadTasks();
  restoreTheme();
  setRandomQuote();
  bindEvents();
  updateDashboard();
  renderTasks();
  updateStreakDisplay();
}

function bindEvents() {
  elements.form.addEventListener('submit', handleFormSubmit);
  elements.cancelEditButton.addEventListener('click', resetForm);
  elements.searchInput.addEventListener('input', (e) => {
    state.search = e.target.value.trim().toLowerCase();
    renderTasks();
  });

  elements.filterButtons.forEach((button) => {
    button.addEventListener('click', () => {
      state.filter = button.dataset.filter;
      elements.filterButtons.forEach((btn) => btn.classList.remove('active'));
      button.classList.add('active');
      renderTasks();
    });
  });

  elements.sortSelect.addEventListener('change', (e) => {
    state.sortBy = e.target.value;
    renderTasks();
  });

  elements.clearCompletedButton.addEventListener('click', clearCompletedTasks);
  elements.deleteSelectedButton.addEventListener('click', deleteSelectedTasks);
  elements.themeToggle.addEventListener('click', toggleTheme);

  elements.taskList.addEventListener('click', handleTaskListClick);
  elements.taskList.addEventListener('change', handleTaskListChange);
}

function loadTasks() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    state.tasks = saved ? JSON.parse(saved) : [];
  } catch (error) {
    state.tasks = [];
    console.error('Failed to load tasks:', error);
  }
}

function saveTasks() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state.tasks));
  updateDashboard();
  renderTasks();
}

function restoreTheme() {
  const savedTheme = localStorage.getItem(THEME_KEY) || 'light';
  document.documentElement.dataset.theme = savedTheme;
  elements.themeToggle.textContent = savedTheme === 'dark' ? '☀️' : '🌙';
}

function toggleTheme() {
  const current = document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
  const next = current === 'dark' ? 'light' : 'dark';
  document.documentElement.dataset.theme = next;
  localStorage.setItem(THEME_KEY, next);
  elements.themeToggle.textContent = next === 'dark' ? '☀️' : '🌙';
}

function setRandomQuote() {
  const randomIndex = Math.floor(Math.random() * quotes.length);
  elements.quoteText.textContent = quotes[randomIndex];
}

function handleFormSubmit(event) {
  event.preventDefault();

  const title = elements.titleInput.value.trim();
  const description = elements.descriptionInput.value.trim();
  const priority = elements.priorityInput.value;
  const dueDate = elements.dueDateInput.value;

  if (!title) {
    showToast('Task title is required.');
    return;
  }

  if (state.editingId) {
    updateTask(state.editingId, { title, description, priority, dueDate });
    showToast('Task updated successfully.');
  } else {
    const newTask = {
      id: crypto.randomUUID ? crypto.randomUUID() : `task-${Date.now()}`,
      title,
      description,
      priority,
      dueDate,
      createdAt: new Date().toISOString(),
      completed: false,
      completedAt: null
    };
    state.tasks.unshift(newTask);
    showToast('Task added successfully.');
  }

  resetForm();
  saveTasks();
}

function updateTask(id, updates) {
  state.tasks = state.tasks.map((task) =>
    task.id === id ? { ...task, ...updates } : task
  );
  state.editingId = null;
}

function resetForm() {
  elements.form.reset();
  state.editingId = null;
  elements.submitButton.textContent = 'Add Task';
  elements.cancelEditButton.hidden = true;
}

function handleTaskListClick(event) {
  const button = event.target.closest('button[data-action]');
  if (!button) return;

  const taskId = button.closest('[data-task-id]')?.dataset.taskId;
  if (!taskId) return;

  const action = button.dataset.action;

  if (action === 'edit') {
    const task = state.tasks.find((item) => item.id === taskId);
    if (!task) return;
    state.editingId = taskId;
    elements.titleInput.value = task.title;
    elements.descriptionInput.value = task.description;
    elements.priorityInput.value = task.priority;
    elements.dueDateInput.value = task.dueDate || '';
    elements.submitButton.textContent = 'Save Changes';
    elements.cancelEditButton.hidden = false;
    elements.titleInput.focus();
    return;
  }

  if (action === 'delete') {
    state.tasks = state.tasks.filter((task) => task.id !== taskId);
    if (state.editingId === taskId) resetForm();
    state.selectedIds.delete(taskId);
    saveTasks();
    showToast('Task deleted.');
  }
}

function handleTaskListChange(event) {
  const checkbox = event.target;
  if (!(checkbox instanceof HTMLInputElement) || !checkbox.matches('input[type="checkbox"]')) return;

  const taskId = checkbox.closest('[data-task-id]')?.dataset.taskId;
  if (!taskId) return;

  if (checkbox.classList.contains('task-select-checkbox')) {
    if (checkbox.checked) {
      state.selectedIds.add(taskId);
    } else {
      state.selectedIds.delete(taskId);
    }
    elements.deleteSelectedButton.disabled = state.selectedIds.size === 0;
    return;
  }

  const task = state.tasks.find((item) => item.id === taskId);
  if (!task) return;

  task.completed = checkbox.checked;
  task.completedAt = checkbox.checked ? new Date().toISOString() : null;
  updateStreak();
  saveTasks();
  showToast(checkbox.checked ? 'Task completed! Great job.' : 'Task marked active again.');
}

function clearCompletedTasks() {
  const before = state.tasks.length;
  state.tasks = state.tasks.filter((task) => !task.completed);
  state.selectedIds.clear();
  if (state.tasks.length < before) {
    saveTasks();
    showToast('Completed tasks cleared.');
  }
}

function deleteSelectedTasks() {
  if (state.selectedIds.size === 0) {
    showToast('Select at least one task to delete.');
    return;
  }

  state.tasks = state.tasks.filter((task) => !state.selectedIds.has(task.id));
  state.selectedIds.clear();
  saveTasks();
  showToast('Selected tasks deleted.');
}

function updateDashboard() {
  const total = state.tasks.length;
  const completed = state.tasks.filter((task) => task.completed).length;
  const pending = total - completed;
  const overdue = state.tasks.filter((task) => !task.completed && task.dueDate && task.dueDate < todayString()).length;
  const percent = total ? Math.round((completed / total) * 100) : 0;

  elements.totalTasks.textContent = total;
  elements.completedTasks.textContent = completed;
  elements.pendingTasks.textContent = pending;
  elements.overdueTasks.textContent = overdue;
  elements.completionPercent.textContent = `${percent}%`;
  elements.completionPercentRing.textContent = `${percent}%`;
  elements.progressFill.style.width = `${percent}%`;
  elements.progressRing.style.setProperty('--progress', percent);
  elements.progressLabel.textContent = `${completed} of ${total} completed`;
  elements.productivitySummary.textContent = total
    ? `You completed ${completed} task${completed === 1 ? '' : 's'} today. ${pending} still waiting.`
    : 'Add your first task to start your productivity streak.';

  elements.deleteSelectedButton.disabled = state.selectedIds.size === 0;
  updateBadges(completed);
}

function updateBadges(completedCount) {
  const badges = [];
  if (completedCount >= 1) badges.push('First win');
  if (completedCount >= 5) badges.push('Momentum');
  if (completedCount >= 10) badges.push('Consistency');
  if (completedCount >= 20) badges.push('Master');

  elements.badgeContainer.innerHTML = '';
  badges.forEach((badge) => {
    const span = document.createElement('span');
    span.className = 'badge';
    span.textContent = badge;
    elements.badgeContainer.appendChild(span);
  });
}

function updateStreak() {
  const today = todayString();
  const streakData = JSON.parse(localStorage.getItem(STREAK_KEY) || '{"streak":0,"lastCompletedDate":""}');
  const completedToday = state.tasks.some((task) => task.completed && task.completedAt && task.completedAt.startsWith(today));

  if (completedToday) {
    if (streakData.lastCompletedDate !== today) {
      const yesterday = getYesterdayString();
      const isConsecutive = streakData.lastCompletedDate === yesterday;
      streakData.streak = isConsecutive ? streakData.streak + 1 : 1;
      streakData.lastCompletedDate = today;
      localStorage.setItem(STREAK_KEY, JSON.stringify(streakData));
    }
  }

  updateStreakDisplay();
}

function updateStreakDisplay() {
  const streakData = JSON.parse(localStorage.getItem(STREAK_KEY) || '{"streak":0,"lastCompletedDate":""}');
  elements.streakCount.textContent = streakData.streak || 0;
}

function renderTasks() {
  const filtered = getFilteredTasks();
  elements.taskList.innerHTML = '';

  if (!filtered.length) {
    elements.taskList.innerHTML = `
      <li class="empty-state">
        <svg viewBox="0 0 200 160" fill="none" xmlns="http://www.w3.org/2000/svg">
          <rect x="20" y="24" width="160" height="112" rx="18" fill="var(--surface-2)"/>
          <rect x="40" y="48" width="120" height="12" rx="6" fill="var(--border)"/>
          <rect x="40" y="72" width="90" height="10" rx="5" fill="var(--border)"/>
          <rect x="40" y="94" width="60" height="10" rx="5" fill="var(--border)"/>
        </svg>
        <p>No tasks match your current view.</p>
      </li>
    `;
    return;
  }

  filtered.forEach((task) => {
    const item = document.createElement('li');
    item.className = `task-item${task.completed ? ' completed' : ''}`;
    item.dataset.taskId = task.id;

    item.innerHTML = `
      <input class="task-select-checkbox" type="checkbox" aria-label="Select task" ${state.selectedIds.has(task.id) ? 'checked' : ''}>
      <input class="task-checkbox" type="checkbox" aria-label="Mark task as complete" ${task.completed ? 'checked' : ''}>
      <div class="task-content">
        <div class="task-top">
          <h4 class="task-title">${escapeHtml(task.title)}</h4>
          <span class="priority-pill ${task.priority.toLowerCase()}">${capitalize(task.priority)}</span>
        </div>
        ${task.description ? `<p class="task-description">${escapeHtml(task.description)}</p>` : ''}
        <div class="task-meta">
          <span>${task.dueDate ? `Due ${formatDate(task.dueDate)}` : 'No due date'}</span>
          <span>•</span>
          <span>${formatDate(task.createdAt)}</span>
        </div>
      </div>
      <div class="task-actions">
        <button class="icon-btn" data-action="edit" aria-label="Edit task">✎</button>
        <button class="icon-btn" data-action="delete" aria-label="Delete task">🗑</button>
      </div>
    `;

    elements.taskList.appendChild(item);
  });
}

function getFilteredTasks() {
  const query = state.search;
  const filtered = state.tasks.filter((task) => {
    const matchesSearch =
      !query ||
      task.title.toLowerCase().includes(query) ||
      task.description.toLowerCase().includes(query);

    const matchesFilter =
      state.filter === 'all' ||
      (state.filter === 'active' && !task.completed) ||
      (state.filter === 'completed' && task.completed) ||
      (state.filter === 'high' && task.priority === 'High');

    return matchesSearch && matchesFilter;
  });

  return [...filtered].sort((a, b) => {
    if (state.sortBy === 'newest') return new Date(b.createdAt) - new Date(a.createdAt);
    if (state.sortBy === 'oldest') return new Date(a.createdAt) - new Date(b.createdAt);
    if (state.sortBy === 'priority') {
      const priorityRank = { High: 3, Medium: 2, Low: 1 };
      return priorityRank[b.priority] - priorityRank[a.priority];
    }
    if (state.sortBy === 'due') {
      if (!a.dueDate && !b.dueDate) return 0;
      if (!a.dueDate) return 1;
      if (!b.dueDate) return -1;
      return new Date(a.dueDate) - new Date(b.dueDate);
    }
    return 0;
  });
}

function showToast(message) {
  elements.toast.textContent = message;
  elements.toast.classList.add('show');
  clearTimeout(showToast.timeout);
  showToast.timeout = setTimeout(() => {
    elements.toast.classList.remove('show');
  }, 1800);
}

function todayString() {
  return new Date().toISOString().split('T')[0];
}

function getYesterdayString() {
  const date = new Date();
  date.setDate(date.getDate() - 1);
  return date.toISOString().split('T')[0];
}

function formatDate(value) {
  if (!value) return 'No date';
  return new Date(value).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  });
}

function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

function capitalize(value) {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

init();
