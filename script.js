// aufgaben. - Swiss Design Task Management
class AufgabenApp {
  constructor() {
    this.tasks = this.loadTasks();
    this.currentFilter = 'all';
    this.currentSort = 'date-desc';
    this.currentView = 'grid';
    this.selectedTasks = new Set();
    this.archivedTasks = this.loadArchived();
    this.init();
  }

  init() {
    this.cacheDOM();
    this.bindEvents();
    this.render();
    this.notify('System ready');
  }

  cacheDOM() {
    // Inputs
    this.taskInput = document.getElementById('taskInput');
    this.prioritySelect = document.getElementById('prioritySelect');
    this.categorySelect = document.getElementById('categorySelect');
    this.projectSelect = document.getElementById('projectSelect');
    this.dueDateInput = document.getElementById('dueDateInput');
    this.estimatedTime = document.getElementById('estimatedTime');
    this.tagsInput = document.getElementById('tagsInput');
    this.addBtn = document.getElementById('addTaskBtn');

    // Views
    this.gridView = document.getElementById('gridView');
    this.listView = document.getElementById('listView');
    this.kanbanView = document.getElementById('kanbanView');
    this.emptyState = document.getElementById('emptyState');

    // Metrics
    this.totalTasksEl = document.getElementById('totalTasks');
    this.completedTasksEl = document.getElementById('completedTasks');
    this.pendingTasksEl = document.getElementById('pendingTasks');
    this.overdueCountEl = document.getElementById('overdueCount');
    this.progressCircle = document.getElementById('progressCircle');
    this.progressPercent = document.getElementById('progressPercent');

    // Toolbar
    this.searchInput = document.getElementById('searchInput');
    this.sortSelect = document.getElementById('sortSelect');
    this.filterBtns = document.querySelectorAll('.filter-btn');
    this.viewBtns = document.querySelectorAll('.view-btn');

    // Bottom actions
    this.selectAllBtn = document.getElementById('selectAllBtn');
    this.deselectAllBtn = document.getElementById('deselectAllBtn');
    this.batchCompleteBtn = document.getElementById('batchCompleteBtn');
    this.batchDeleteBtn = document.getElementById('batchDeleteBtn');
    this.exportBtn = document.getElementById('exportBtn');
    this.exportCSVBtn = document.getElementById('exportCSVBtn');
    this.importBtn = document.getElementById('importBtn');
    this.importFile = document.getElementById('importFile');
    this.clearCompletedBtn = document.getElementById('clearCompletedBtn');
    this.archiveDoneBtn = document.getElementById('archiveDoneBtn');

    // Notification
    this.notification = document.getElementById('notification');
  }

  bindEvents() {
    this.addBtn.addEventListener('click', () => this.addTask());
    this.taskInput.addEventListener('keypress', (e) => {
      if (e.key === 'Enter') this.addTask();
    });

    this.searchInput.addEventListener('input', () => this.render());
    this.sortSelect.addEventListener('change', (e) => {
      this.currentSort = e.target.value;
      this.render();
    });

    this.filterBtns.forEach(btn => {
      btn.addEventListener('click', (e) => {
        this.filterBtns.forEach(b => b.classList.remove('active'));
        e.target.classList.add('active');
        this.currentFilter = e.target.dataset.filter;
        this.selectedTasks.clear();
        this.render();
      });
    });

    this.viewBtns.forEach(btn => {
      btn.addEventListener('click', (e) => {
        this.viewBtns.forEach(b => b.classList.remove('active'));
        e.target.classList.add('active');
        this.switchView(e.target.dataset.view);
      });
    });

    // Batch actions
    this.selectAllBtn.addEventListener('click', () => this.selectAll());
    this.deselectAllBtn.addEventListener('click', () => this.deselectAll());
    this.batchCompleteBtn.addEventListener('click', () => this.batchComplete());
    this.batchDeleteBtn.addEventListener('click', () => this.batchDelete());

    // Export/Import
    this.exportBtn.addEventListener('click', () => this.exportJSON());
    this.exportCSVBtn.addEventListener('click', () => this.exportCSV());
    this.importBtn.addEventListener('click', () => this.importFile.click());
    this.importFile.addEventListener('change', (e) => this.importTasks(e));

    // Clear/Archive
    this.clearCompletedBtn.addEventListener('click', () => this.clearCompleted());
    this.archiveDoneBtn.addEventListener('click', () => this.archiveDone());
  }

  addTask() {
    const text = this.taskInput.value.trim();
    if (!text) return;

    const task = {
      id: Date.now().toString(),
      text,
      completed: false,
      priority: this.prioritySelect.value,
      category: this.categorySelect.value,
      project: this.projectSelect.value,
      dueDate: this.dueDateInput.value || null,
      estimatedTime: parseInt(this.estimatedTime.value) || 30,
      tags: this.tagsInput.value.split(',').map(t => t.trim()).filter(Boolean),
      status: 'todo',
      createdAt: new Date().toISOString(),
      completedAt: null
    };

    this.tasks.unshift(task);
    this.saveTasks();
    this.clearInputs();
    this.render();
    this.notify('Task added');
  }

  clearInputs() {
    this.taskInput.value = '';
    this.tagsInput.value = '';
    this.dueDateInput.value = '';
    this.estimatedTime.value = '30';
  }

  toggleTask(id) {
    const task = this.tasks.find(t => t.id === id);
    if (task) {
      task.completed = !task.completed;
      task.completedAt = task.completed ? new Date().toISOString() : null;
      task.status = task.completed ? 'done' : 'todo';
      this.saveTasks();
      this.render();
    }
  }

  editTask(id) {
    const task = this.tasks.find(t => t.id === id);
    if (!task) return;

    const text = prompt('Edit task:', task.text);
    if (text !== null && text.trim() !== '') {
      task.text = text.trim();
      this.saveTasks();
      this.render();
      this.notify('Task updated');
    }
  }

  deleteTask(id) {
    const task = this.tasks.find(t => t.id === id);
    if (task && confirm(`Delete "${task.text}"?`)) {
      this.tasks = this.tasks.filter(t => t.id !== id);
      this.selectedTasks.delete(id);
      this.saveTasks();
      this.render();
      this.notify('Task deleted');
    }
  }

  updateTaskStatus(id, status) {
    const task = this.tasks.find(t => t.id === id);
    if (task) {
      task.status = status;
      if (status === 'done') {
        task.completed = true;
        task.completedAt = new Date().toISOString();
      } else {
        task.completed = false;
        task.completedAt = null;
      }
      this.saveTasks();
      this.render();
    }
  }

  selectAll() {
    const filtered = this.getFilteredTasks();
    filtered.forEach(t => this.selectedTasks.add(t.id));
    this.render();
  }

  deselectAll() {
    this.selectedTasks.clear();
    this.render();
  }

  batchComplete() {
    if (this.selectedTasks.size === 0) return;
    this.tasks.forEach(t => {
      if (this.selectedTasks.has(t.id)) {
        t.completed = true;
        t.completedAt = new Date().toISOString();
        t.status = 'done';
      }
    });
    this.selectedTasks.clear();
    this.saveTasks();
    this.render();
    this.notify('Tasks completed');
  }

  batchDelete() {
    if (this.selectedTasks.size === 0) return;
    if (confirm(`Delete ${this.selectedTasks.size} task(s)?`)) {
      this.tasks = this.tasks.filter(t => !this.selectedTasks.has(t.id));
      this.selectedTasks.clear();
      this.saveTasks();
      this.render();
      this.notify('Tasks deleted');
    }
  }

  clearCompleted() {
    const count = this.tasks.filter(t => t.completed).length;
    if (count === 0) return;
    if (confirm(`Remove ${count} completed task(s)?`)) {
      this.tasks = this.tasks.filter(t => !t.completed);
      this.saveTasks();
      this.render();
      this.notify('Completed tasks cleared');
    }
  }

  archiveDone() {
    const done = this.tasks.filter(t => t.completed);
    if (done.length === 0) return;
    if (confirm(`Archive ${done.length} completed task(s)?`)) {
      this.archivedTasks.push(...done);
      this.tasks = this.tasks.filter(t => !t.completed);
      this.saveTasks();
      this.saveArchived();
      this.render();
      this.notify('Tasks archived');
    }
  }

  exportJSON() {
    const blob = new Blob([JSON.stringify(this.tasks, null, 2)], { type: 'application/json' });
    this.downloadFile(blob, `tasks_${new Date().toISOString().split('T')[0]}.json`);
    this.notify('Exported as JSON');
  }

  exportCSV() {
    const headers = ['ID', 'Text', 'Status', 'Priority', 'Category', 'Project', 'Due Date', 'Tags'];
    const rows = this.tasks.map(t => [
      t.id, `"${t.text}"`, t.status, t.priority, t.category,
      t.project, t.dueDate || '', `"${t.tags.join(';')}"`
    ]);
    const csv = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    this.downloadFile(blob, `tasks_${new Date().toISOString().split('T')[0]}.csv`);
    this.notify('Exported as CSV');
  }

  importTasks(e) {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const imported = JSON.parse(event.target.result);
        if (Array.isArray(imported)) {
          this.tasks = [...imported, ...this.tasks];
          this.saveTasks();
          this.render();
          this.notify(`Imported ${imported.length} task(s)`);
        }
      } catch (err) {
        this.notify('Invalid file format');
      }
    };
    reader.readAsText(file);
    this.importFile.value = '';
  }

  downloadFile(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }

  switchView(view) {
    this.currentView = view;
    this.gridView.classList.add('hidden');
    this.listView.classList.add('hidden');
    this.kanbanView.classList.add('hidden');

    switch (view) {
      case 'grid':
        this.gridView.classList.remove('hidden');
        break;
      case 'list':
        this.listView.classList.remove('hidden');
        break;
      case 'kanban':
        this.kanbanView.classList.remove('hidden');
        break;
    }
    this.render();
  }

  getFilteredTasks() {
    let filtered = [...this.tasks];
    const search = this.searchInput.value.toLowerCase();

    if (search) {
      filtered = filtered.filter(t =>
        t.text.toLowerCase().includes(search) ||
        t.tags.some(tag => tag.toLowerCase().includes(search))
      );
    }

    const today = new Date().toISOString().split('T')[0];

    switch (this.currentFilter) {
      case 'active':
        filtered = filtered.filter(t => !t.completed);
        break;
      case 'completed':
        filtered = filtered.filter(t => t.completed);
        break;
      case 'urgent':
        filtered = filtered.filter(t => t.priority === 'urgent' && !t.completed);
        break;
      case 'today':
        filtered = filtered.filter(t => t.dueDate === today);
        break;
      case 'overdue':
        filtered = filtered.filter(t => !t.completed && t.dueDate && t.dueDate < today);
        break;
    }

    // Sort
    const priorityWeight = { urgent: 4, high: 3, medium: 2, low: 1 };

    filtered.sort((a, b) => {
      switch (this.currentSort) {
        case 'date-desc':
          return new Date(b.createdAt) - new Date(a.createdAt);
        case 'date-asc':
          return new Date(a.createdAt) - new Date(b.createdAt);
        case 'priority':
          return (priorityWeight[b.priority] || 0) - (priorityWeight[a.priority] || 0);
        case 'alpha':
          return a.text.localeCompare(b.text);
        case 'due':
          if (!a.dueDate) return 1;
          if (!b.dueDate) return -1;
          return a.dueDate.localeCompare(b.dueDate);
        default:
          return 0;
      }
    });

    return filtered;
  }

  updateMetrics() {
    const total = this.tasks.length;
    const completed = this.tasks.filter(t => t.completed).length;
    const pending = total - completed;
    const today = new Date().toISOString().split('T')[0];
    const overdue = this.tasks.filter(t => !t.completed && t.dueDate && t.dueDate < today).length;
    const percent = total > 0 ? Math.round((completed / total) * 100) : 0;

    this.totalTasksEl.textContent = total;
    this.completedTasksEl.textContent = completed;
    this.pendingTasksEl.textContent = pending;
    this.overdueCountEl.textContent = overdue;
    this.progressPercent.textContent = `${percent}%`;

    const circumference = 113.1;
    const offset = circumference - (percent / 100) * circumference;
    this.progressCircle.style.strokeDashoffset = offset;
  }

  render() {
    const filtered = this.getFilteredTasks();

    if (filtered.length === 0) {
      this.gridView.innerHTML = '';
      this.listView.querySelector('tbody').innerHTML = '';
      this.kanbanView.querySelectorAll('.kanban-items').forEach(el => el.innerHTML = '');
      this.emptyState.classList.remove('hidden');
    } else {
      this.emptyState.classList.add('hidden');

      switch (this.currentView) {
        case 'grid':
          this.renderGridView(filtered);
          break;
        case 'list':
          this.renderListView(filtered);
          break;
        case 'kanban':
          this.renderKanbanView(filtered);
          break;
      }
    }

    this.updateMetrics();
  }

  renderGridView(tasks) {
    this.gridView.innerHTML = tasks.map(t => this.createTaskCard(t)).join('');
    this.bindCardEvents();
  }

  createTaskCard(task) {
    const today = new Date().toISOString().split('T')[0];
    const isOverdue = !task.completed && task.dueDate && task.dueDate < today;
    const isToday = task.dueDate === today;
    const isSelected = this.selectedTasks.has(task.id);

    return `
            <div class="task-card ${task.completed ? 'completed' : ''} ${isSelected ? 'selected' : ''}" 
                 data-id="${task.id}" data-status="${task.status}">
                <div class="card-header">
                    <input type="checkbox" class="card-checkbox" data-id="${task.id}" 
                           ${task.completed ? 'checked' : ''}>
                    <div class="card-actions">
                        <button class="icon-btn edit-btn" data-id="${task.id}" title="Edit">
                            <svg width="14" height="14" viewBox="0 0 14 14">
                                <path d="M2 10L4 12L12 4L10 2L2 10Z" fill="none" stroke="currentColor" stroke-width="1.5"/>
                                <line x1="3" y1="11" x2="1" y2="13" stroke="currentColor" stroke-width="1.5"/>
                            </svg>
                        </button>
                        <button class="icon-btn delete delete-btn" data-id="${task.id}" title="Delete">
                            <svg width="14" height="14" viewBox="0 0 14 14">
                                <line x1="3" y1="3" x2="11" y2="11" stroke="currentColor" stroke-width="1.5"/>
                                <line x1="11" y1="3" x2="3" y2="11" stroke="currentColor" stroke-width="1.5"/>
                            </svg>
                        </button>
                    </div>
                </div>
                <p class="card-title">${this.escapeHTML(task.text)}</p>
                <div class="card-meta">
                    <span class="badge priority-${task.priority}">${task.priority}</span>
                    <span class="badge category-badge">${task.category}</span>
                    ${task.tags.slice(0, 3).map(tag => `<span class="badge tag-badge">${tag}</span>`).join('')}
                </div>
                <div class="card-footer">
                    <span class="due-date ${isOverdue ? 'overdue' : isToday ? 'today' : ''}">
                        ${task.dueDate ? new Date(task.dueDate).toLocaleDateString('de-CH') : 'No due date'}
                    </span>
                    <span>${task.estimatedTime}m</span>
                </div>
            </div>
        `;
  }

  renderListView(tasks) {
    const tbody = this.listView.querySelector('tbody');
    tbody.innerHTML = tasks.map(t => this.createTaskRow(t)).join('');
    this.bindListEvents();
  }

  createTaskRow(task) {
    const today = new Date().toISOString().split('T')[0];
    const isOverdue = !task.completed && task.dueDate && task.dueDate < today;
    const isToday = task.dueDate === today;

    return `
            <tr class="${task.completed ? 'completed' : ''} ${this.selectedTasks.has(task.id) ? 'selected' : ''}"
                data-id="${task.id}">
                <td><input type="checkbox" data-id="${task.id}" ${task.completed ? 'checked' : ''}></td>
                <td>${this.escapeHTML(task.text)}</td>
                <td><span class="badge priority-${task.priority}">${task.priority}</span></td>
                <td><span class="badge category-badge">${task.category}</span></td>
                <td>${task.project !== 'none' ? task.project : '—'}</td>
                <td class="${isOverdue ? 'overdue' : isToday ? 'today' : ''}">
                    ${task.dueDate || '—'}
                </td>
                <td>${task.estimatedTime}m</td>
                <td>${task.tags.join(', ') || '—'}</td>
                <td>
                    <button class="icon-btn delete delete-btn" data-id="${task.id}">×</button>
                </td>
            </tr>
        `;
  }

  renderKanbanView(tasks) {
    const columns = {
      'todo': document.getElementById('kanbanTodo'),
      'in-progress': document.getElementById('kanbanInProgress'),
      'done': document.getElementById('kanbanDone')
    };

    Object.values(columns).forEach(col => col.innerHTML = '');

    tasks.forEach(task => {
      const status = task.status || 'todo';
      if (columns[status]) {
        columns[status].innerHTML += `
                    <div class="kanban-card" data-id="${task.id}" draggable="true">
                        <strong>${this.escapeHTML(task.text)}</strong>
                        <div style="margin-top:4px">
                            <span class="badge priority-${task.priority}">${task.priority}</span>
                        </div>
                    </div>
                `;
      }
    });

    this.bindKanbanEvents();
  }

  bindCardEvents() {
    this.gridView.querySelectorAll('.card-checkbox').forEach(cb => {
      cb.addEventListener('click', (e) => {
        e.stopPropagation();
        this.toggleTask(cb.dataset.id);
      });
    });

    this.gridView.querySelectorAll('.task-card').forEach(card => {
      card.addEventListener('click', (e) => {
        if (e.target.tagName === 'BUTTON' || e.target.tagName === 'INPUT') return;
        if (e.ctrlKey || e.metaKey) {
          const id = card.dataset.id;
          this.selectedTasks.has(id) ? this.selectedTasks.delete(id) : this.selectedTasks.add(id);
          this.render();
        }
      });

      card.addEventListener('dblclick', () => {
        this.editTask(card.dataset.id);
      });
    });

    this.gridView.querySelectorAll('.edit-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.editTask(btn.dataset.id);
      });
    });

    this.gridView.querySelectorAll('.delete-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.deleteTask(btn.dataset.id);
      });
    });
  }

  bindListEvents() {
    this.listView.querySelectorAll('input[type="checkbox"]').forEach(cb => {
      cb.addEventListener('click', () => this.toggleTask(cb.dataset.id));
    });

    this.listView.querySelectorAll('.delete-btn').forEach(btn => {
      btn.addEventListener('click', () => this.deleteTask(btn.dataset.id));
    });
  }

  bindKanbanEvents() {
    document.querySelectorAll('.kanban-card').forEach(card => {
      card.addEventListener('dragstart', (e) => {
        e.dataTransfer.setData('text/plain', card.dataset.id);
      });

      card.addEventListener('dblclick', () => {
        this.editTask(card.dataset.id);
      });
    });

    document.querySelectorAll('.kanban-column').forEach(col => {
      col.addEventListener('dragover', (e) => {
        e.preventDefault();
      });

      col.addEventListener('drop', (e) => {
        e.preventDefault();
        const id = e.dataTransfer.getData('text/plain');
        const status = col.dataset.status;
        this.updateTaskStatus(id, status);
      });
    });
  }

  notify(message) {
    this.notification.textContent = message;
    this.notification.classList.remove('hidden');
    setTimeout(() => {
      this.notification.classList.add('hidden');
    }, 3000);
  }

  escapeHTML(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }

  loadTasks() {
    try {
      return JSON.parse(localStorage.getItem('swiss_tasks') || '[]');
    } catch {
      return [];
    }
  }

  saveTasks() {
    localStorage.setItem('swiss_tasks', JSON.stringify(this.tasks));
  }

  loadArchived() {
    try {
      return JSON.parse(localStorage.getItem('swiss_archived') || '[]');
    } catch {
      return [];
    }
  }

  saveArchived() {
    localStorage.setItem('swiss_archived', JSON.stringify(this.archivedTasks));
  }
}

document.addEventListener('DOMContentLoaded', () => new AufgabenApp());