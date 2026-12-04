// ---------- Данные ----------
let users = JSON.parse(localStorage.getItem('users') || '[]');
let topics = JSON.parse(localStorage.getItem('topics') || '[]');
let currentUser = JSON.parse(sessionStorage.getItem('currentUser') || 'null');
let applications = JSON.parse(localStorage.getItem('applications') || '[]');
let notifications = JSON.parse(localStorage.getItem('notifications') || '[]');

// ---------- Этапы ВКР с дедлайнами ----------
// Демо: первые 2 этапа просрочены, остальные — впереди.
const STAGES = [
  { key: 'plan',        title: 'План работы',   task: 'Отправить файл', deadline: '2026-11-20' }, // просрочен
  { key: 'chapter1',    title: 'Первая глава',  task: 'Отправить файл', deadline: '2026-12-01' }, // просрочен
  { key: 'chapter2',    title: 'Вторая глава',  task: 'Отправить файл', deadline: '2026-12-10' }, // 7 дн.
  { key: 'fulltext',    title: 'Полный текст',  task: 'Отправить файл', deadline: '2026-12-15' }, // 12 дн.
  { key: 'normcontrol', title: 'Нормоконтроль', task: 'Отправить файл', deadline: '2026-12-18' }, // 15 дн.
  { key: 'predefense',  title: 'Предзащита',    task: 'Отправить файл', deadline: '2026-12-22' }, // 19 дн.
  { key: 'defense',     title: 'Защита',        task: 'Отправить файл', deadline: '2026-12-25' }  // 22 дн.
];

const DAY_MS = 24 * 60 * 60 * 1000;

function parseDeadline(dateStr) {
  // dateStr: 'YYYY-MM-DD' — считаем концом дня (23:59:59)
  if (!dateStr) return null;
  const d = new Date(dateStr + 'T23:59:59');
  return isNaN(d.getTime()) ? null : d;
}
function daysLeft(dateStr) {
  const d = parseDeadline(dateStr);
  if (!d) return null;
  const now = new Date();
  return Math.ceil((d - now) / DAY_MS);
}
function formatDeadline(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr + 'T00:00:00');
  if (isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric' });
}
// Возвращает { text, cssClass } для бейджа дедлайна
function deadlineBadge(dateStr, status) {
  const left = daysLeft(dateStr);
  if (left === null) return { text: '', cssClass: '' };

  // Если этап уже одобрен — дедлайн неактуален
  if (status === 'approved') {
    return { text: `до ${formatDeadline(dateStr)}`, cssClass: 'text-muted' };
  }

  if (left < 0) {
    return { text: `Просрочено на ${Math.abs(left)} дн.`, cssClass: 'badge bg-danger' };
  }
  if (left === 0) {
    return { text: 'Сегодня последний день', cssClass: 'badge bg-danger' };
  }
  if (left === 1) {
    return { text: 'Остался 1 день', cssClass: 'badge bg-warning text-dark' };
  }
  if (left <= 3) {
    return { text: `Осталось ${left} дн.`, cssClass: 'badge bg-warning text-dark' };
  }
  return { text: `Осталось ${left} дн.`, cssClass: 'badge bg-success' };
}

function getStagesState(topicId) {
  const key = 'thesis_stages_' + topicId;
  let state = JSON.parse(localStorage.getItem(key) || 'null');
  if (!state) {
    state = STAGES.map(s => ({
      key: s.key,
      status: 'pending',      // pending | submitted | approved | rework
      file_name: null,
      comment: null,
      updated_at: null
    }));
    localStorage.setItem(key, JSON.stringify(state));
  }
  return state;
}

function saveStagesState(topicId, state) {
  localStorage.setItem('thesis_stages_' + topicId, JSON.stringify(state));
}

// ---------- Тестовые данные ----------
function initData() {
	// Пользователи
  const seedUsers = [
    { id: 1, email: 'student1@campus.ru', password: '123456', full_name: 'Иван Петров', role: 'student', group: 'ИВТ-31', course_of_study: 3, faculty: 'Информационные технологии' },
    { id: 2, email: 'student2@campus.ru', password: '654321', full_name: 'Пётр Иванов', role: 'student', group: 'ИВТ-31', course_of_study: 3, faculty: 'Информационные технологии' },
    { id: 3, email: 'student3@campus.ru', password: '567890', full_name: 'Мария Кузнецова', role: 'student', group: 'ЭК-22', course_of_study: 3, faculty: 'Экономический' },
    { id: 4, email: 'student4@campus.ru', password: '098765', full_name: 'Дмитрий Соколов', role: 'student', group: 'ЭК-22', course_of_study: 3, faculty: 'Экономический' },
    { id: 5, email: 'supervisor1@campus.ru', password: '345678', full_name: 'Анна Смирнова', role: 'supervisor' },
    { id: 6, email: 'supervisor2@campus.ru', password: '876543', full_name: 'Олег Дроздов', role: 'supervisor' }
  ];
	  // Темы ВКР 
  const seedTopics = [
    // --- Информационные технологии ---
    {
      id: 1,
      title: 'Разработка веб-приложения для учёта студенческих проектов',
      description: 'Создание платформы для публикации и курирования ВКР студентов с ролевой моделью доступа.',
      program: 1, // 09.03.04 Программная инженерия
      faculty: 'Информационные технологии',
      supervisor: 'Анна Смирнова',
      supervisor_id: 5,
      status: 'open',
      student_id: null
    },
    {
      id: 2,
      title: 'Проектирование микросервисной архитектуры для вузовского портала',
      description: 'Исследование и реализация прототипа портала на основе микросервисов и API Gateway.',
      program: 2, // 09.03.03 Прикладная информатика
      faculty: 'Информационные технологии',
      supervisor: 'Олег Дроздов',
      supervisor_id: 6,
      status: 'open',
      student_id: null
    },
    {
      id: 3,
      title: 'Анализ уязвимостей веб-приложений и методы их устранения',
      description: 'Обзор OWASP Top 10, практические сценарии тестирования и рекомендации по защите.',
      program: 3, // 10.03.01 Информационная безопасность
      faculty: 'Информационные технологии',
      supervisor: 'Анна Смирнова',
      supervisor_id: 5,
      status: 'open',
      student_id: null
    },
    {
      id: 4,
      title: 'Разработка мобильного приложения для расписания занятий',
      description: 'Кроссплатформенное приложение с синхронизацией расписания и push-уведомлениями.',
      program: 1, // 09.03.04 Программная инженерия
      faculty: 'Информационные технологии',
      supervisor: 'Олег Дроздов',
      supervisor_id: 6,
      status: 'open',
      student_id: null
    },
    {
      id: 5,
      title: 'Применение машинного обучения для анализа успеваемости студентов',
      description: 'Построение моделей прогнозирования академических рисков на основе исторических данных.',
      program: 2, // 09.03.03 Прикладная информатика
      faculty: 'Информационные технологии',
      supervisor: 'Анна Смирнова',
      supervisor_id: 5,
      status: 'open',
      student_id: null
    },

    // --- Экономический ---
    {
      id: 6,
      title: 'Оценка эффективности инвестиционных проектов предприятия',
      description: 'Методика расчёта NPV, IRR и срока окупаемости на примере реального кейса.',
      program: 4, // 38.03.01 Экономика
      faculty: 'Экономический',
      supervisor: 'Олег Дроздов',
      supervisor_id: 6,
      status: 'open',
      student_id: null
    },
    {
      id: 7,
      title: 'Разработка стратегии продвижения образовательных услуг вуза',
      description: 'Анализ рынка, сегментация аудитории и план маркетинговых мероприятий.',
      program: 5, // 38.03.02 Менеджмент
      faculty: 'Экономический',
      supervisor: 'Анна Смирнова',
      supervisor_id: 5,
      status: 'open',
      student_id: null
    },
    {
      id: 8,
      title: 'Цифровизация бизнес-процессов малого предприятия',
      description: 'Выбор и внедрение информационной системы, оценка экономического эффекта.',
      program: 6, // 38.03.05 Бизнес-информатика
      faculty: 'Экономический',
      supervisor: 'Олег Дроздов',
      supervisor_id: 6,
      status: 'open',
      student_id: null
    },
    {
      id: 9,
      title: 'Анализ финансовой устойчивости коммерческой организации',
      description: 'Расчёт коэффициентов ликвидности и платёжеспособности, выводы и рекомендации.',
      program: 4, // 38.03.01 Экономика
      faculty: 'Экономический',
      supervisor: 'Анна Смирнова',
      supervisor_id: 5,
      status: 'open',
      student_id: null
    },
    {
      id: 10,
      title: 'Управление проектами внедрения ERP-систем на предприятии',
      description: 'Обзор методологий внедрения, риски и план проекта на примере ERP-решения.',
      program: 6, // 38.03.05 Бизнес-информатика
      faculty: 'Экономический',
      supervisor: 'Олег Дроздов',
      supervisor_id: 6,
      status: 'open',
      student_id: null
    }
  ];

  let topicsChanged = false;
  seedTopics.forEach(seed => {
    if (!topics.some(t => t.id === seed.id)) {
      topics.push(seed);
      topicsChanged = true;
    }
  });
  if (topicsChanged) localStorage.setItem('topics', JSON.stringify(topics));
	
  let changed = false;
  seedUsers.forEach(seed => {
    if (!users.some(u => u.email.toLowerCase() === seed.email.toLowerCase())) {
      users.push(seed);
      changed = true;
    }
  });
	if (changed) localStorage.setItem('users', JSON.stringify(users));
	if (!localStorage.getItem('applications')) localStorage.setItem('applications', '[]');
	if (!localStorage.getItem('notifications')) localStorage.setItem('notifications', '[]');
}

// ---------- Модальное окно входа ----------
function openLoginModal() {
  bootstrap.Modal.getOrCreateInstance(document.getElementById('loginModal')).show();
}

// ---------- Авторизация и выход ----------
function handleLogin(event) {
	event.preventDefault();

	const email = document.getElementById('loginEmail').value.trim().toLowerCase();
	const password = document.getElementById('loginPassword').value;

	if (!email || !password) {
		showNotification('Заполните все поля', 'danger');
		return;
	}

	const user = users.find(u => u.email.toLowerCase() === email && u.password === password);
	if (!user) {
		showNotification('Неверные данные', 'danger');
		return;
	}

	currentUser = { ...user, password: undefined };
	sessionStorage.setItem('currentUser', JSON.stringify(currentUser));

	showNotification(`Добро пожаловать, ${user.full_name}!`);
	updateUI();
	showTopics();
	updateNotificationsBadge();
	bootstrap.Modal.getInstance(document.getElementById('loginModal'))?.hide();
	document.getElementById('loginForm').reset();
}
function logout() {
  currentUser = null;
  sessionStorage.removeItem('currentUser');
  updateUI();
  showTopics();
  showNotification('Вы вышли из системы');
}

// ---------- Тост-уведомления ----------
function showNotification(message, type = 'success') {
  const toast = document.createElement('div');
  toast.className = 'app-toast';
  if (type === 'danger') toast.classList.add('app-toast--danger');
  toast.textContent = message;
  document.body.appendChild(toast);

  setTimeout(() => {
    toast.classList.add('app-toast--hide');
    setTimeout(() => toast.remove(), 300);
  }, 2500);
}

// ---------- Экранирование HTML ----------
function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// ---------- Обновление UI ----------
function updateUI() {
  const show = (id, val) => {
    const el = document.getElementById(id);
    if (el) el.style.display = val;
  };

  if (currentUser) {
    show('authButtons', 'none');
    show('logoutBtn', 'block');
    show('userInfo', 'block');
    show('notificationsNav', 'block');
	updateNotificationsBadge();

    const userName = document.getElementById('userName');
    if (userName) userName.textContent = currentUser.full_name;
  } else {
    show('authButtons', 'block');
    show('logoutBtn', 'none');
    show('userInfo', 'none');
    show('notificationsNav', 'none');
  }
}

// ---------- Профиль ----------
function showUserProfile() {
    if (!currentUser) return;

    const container = document.getElementById('profileContent');
    const template  = document.getElementById('profileTemplate');
    if (!container || !template) return;

    const isStudent = currentUser.role === 'student';

	// Клонируем шаблон
	const node = template.content.cloneNode(true);
	const $ = (field) => node.querySelector(`[data-field="${field}"]`);
	const $$ = (field) => node.querySelectorAll(`[data-field="${field}"]`);

	// Заголовок и роль
	$$('fullName').forEach(el => el.textContent = currentUser.full_name);
	const roleEl = $('role');
	roleEl.textContent = isStudent ? 'Студент' : 'Руководитель';
	roleEl.classList.add(isStudent ? 'bg-primary' : 'bg-success');

	// Общие поля
    $('email').textContent  = currentUser.email;
    $('userId').textContent = currentUser.id;

    // Блок ВКР
	const thesisBlock = $('thesisBlock');
    if (isStudent) {
        const takenTopic = topics.find(t => t.student_id === currentUser.id);
        if (takenTopic) {
            thesisBlock.innerHTML = `<a href="#" class="thesis-link" data-topic-id="${takenTopic.id}">${escapeHtml(takenTopic.title)}</a>`;
            thesisBlock.querySelector('.thesis-link').addEventListener('click', (e) => {
                e.preventDefault();
                openThesisModal(takenTopic.id);
            });
        } else {
            thesisBlock.innerHTML = '<span class="text-muted">Тема не выбрана</span>';
        }
    } else {
        // Руководитель: все темы, которые он ведёт
        const supervisorTopics = topics.filter(t => t.supervisor_id === currentUser.id);
        if (supervisorTopics.length > 0) {
            const list = document.createElement('ul');
            list.className = 'list-unstyled mb-0';
            supervisorTopics.forEach(t => {
                const li = document.createElement('li');
                li.className = 'mb-1';

                const link = document.createElement('a');
                link.href = '#';
                link.className = 'thesis-link';
                link.dataset.topicId = t.id;
                link.textContent = t.title;
                link.addEventListener('click', (e) => {
                    e.preventDefault();
                    openThesisModal(t.id);
                });
                li.appendChild(link);

                // Бейдж статуса
                const badge = document.createElement('span');
                badge.className = 'badge ms-2 ' + (t.status === 'open' ? 'bg-success' : 'bg-secondary');
                badge.textContent = t.status === 'open' ? 'Свободна' : 'Занята';
                li.appendChild(badge);

                // Студент, если тема занята
                if (t.student_id) {
                    const s = users.find(u => u.id === t.student_id);
                    if (s) {
                        const studentSpan = document.createElement('span');
                        studentSpan.className = 'text-muted small ms-2';
                        studentSpan.textContent = '— ' + s.full_name;
                        li.appendChild(studentSpan);
                    }
                }

                list.appendChild(li);
            });
            thesisBlock.innerHTML = '';
            thesisBlock.appendChild(list);
        } else {
            thesisBlock.innerHTML = '<span class="text-muted">Темы не закреплены</span>';
        }
    }

    // Поля только для студента
    if (isStudent) {
        $('group').textContent   = currentUser.group || 'Не указана';
        $('course').textContent  = currentUser.course_of_study || 'Не указан';
        $('faculty').textContent = currentUser.faculty || 'Не указан';
    } else {
        $('groupRow').style.display   = 'none';
        $('courseRow').style.display  = 'none';
        $('facultyRow').style.display = 'none';
    }

    // Рендер
    container.innerHTML = '';
    container.appendChild(node);
    bootstrap.Modal.getOrCreateInstance(document.getElementById('profileModal')).show();
}

// ---------- Открытие профиля ----------
document.addEventListener('DOMContentLoaded', () => {
  const userInfo = document.getElementById('userInfo');
  if (userInfo) {
    userInfo.style.cursor = 'pointer';
    userInfo.addEventListener('click', (e) => {
      e.preventDefault();
      showUserProfile();
    });
  }
});

// ---------- Тема ВКР, закрепленная за студентом ----------
function openThesisModal(topicId) {
  const topic = topics.find(t => t.id === topicId);
  if (!topic) return;

  const container = document.getElementById('thesisModalContent');
  const template = document.getElementById('thesisWorkspaceTemplate');
  if (!container || !template) return;

  const isSupervisor = currentUser &&
        (currentUser.role === 'supervisor' && topic.supervisor_id === currentUser.id);
  const isOwnerStudent = currentUser &&
        (currentUser.role === 'student' && topic.student_id === currentUser.id);

  // Доступ: руководитель темы, студент-владелец, либо тема свободна (просмотр)
  const canView = isSupervisor || isOwnerStudent || topic.status === 'open';

  container.innerHTML = '';

  const node = template.content.cloneNode(true);
  const $ = (field) => node.querySelector(`[data-field="${field}"]`);

  $('title').textContent = topic.title;
  $('description').textContent = topic.description;
  $('supervisor').textContent = topic.supervisor;
  $('faculty').textContent = topic.faculty;

  const stagesEl = $('stages');
  const state = getStagesState(topic.id);

  // Находим первый незавершённый этап для студента
  const firstActiveIdx = state.findIndex(s => s.status !== 'approved');

	state.forEach((st, idx) => {
	  const meta = STAGES[idx];
	  const item = document.createElement('div');
	  item.className = 'stage-item border rounded p-3 mb-2';

	  // Если этап просрочен и не сдан — подсветим рамку
	  const left = daysLeft(meta.deadline);
	  if (left !== null && left < 0 && st.status !== 'approved' && st.status !== 'submitted') {
		item.classList.add('stage-item--overdue');
	  }

	  const statusBadge = {
		pending:   '<span class="badge bg-secondary">Не начат</span>',
		submitted: '<span class="badge bg-info text-dark">На проверке</span>',
		approved:  '<span class="badge bg-success">Одобрено</span>',
		rework:    '<span class="badge bg-warning text-dark">Доработать</span>'
	  }[st.status] || '';

	  // Бейдж дедлайна
	  const dl = deadlineBadge(meta.deadline, st.status);
	  const deadlineHtml = meta.deadline
		? `<div class="small mt-1">
			 <i class="bi bi-calendar-event"></i>
			 Дедлайн: <strong>${formatDeadline(meta.deadline)}</strong>
			 ${dl.text ? `<span class="${dl.cssClass} ms-2">${dl.text}</span>` : ''}
		   </div>`
		: '';

	  let actionsHtml = '';

	  // Студент: загрузка файла (только для активного этапа и если он не на проверке)
	  if (isOwnerStudent && idx === firstActiveIdx && st.status !== 'submitted') {
		actionsHtml = `
		  <div class="mt-2">
			<input type="file" class="form-control form-control-sm mb-2" data-file-input="${st.key}">
			<button class="btn btn-primary btn-sm" data-upload="${st.key}">
			  <i class="bi bi-upload"></i> ${meta.task}
			</button>
		  </div>`;
	  }

	  // Руководитель: действия по проверке
	  if (isSupervisor && st.status === 'submitted') {
		actionsHtml = `
		  <div class="mt-2 d-flex gap-2">
			<button class="btn btn-success btn-sm" data-approve="${st.key}">
			  <i class="bi bi-check2"></i> Одобрить
			</button>
			<button class="btn btn-outline-warning btn-sm" data-rework="${st.key}">
			  <i class="bi bi-arrow-counterclockwise"></i> Доработать
			</button>
		  </div>`;
	  }

	  // Ссылка на скачивание файла (видна и студенту, и руководителю)
	  let fileHtml = '';
	  if (st.file_name) {
		if (st.file_data) {
		  fileHtml = `
			<div class="small mt-1">
			  <i class="bi bi-paperclip"></i>
			  <a href="${st.file_data}"
				 download="${escapeHtml(st.file_name)}"
				 class="file-download-link">
				${escapeHtml(st.file_name)}
			  </a>
			  <span class="text-muted">(скачать)</span>
			</div>`;
		} else {
		  // Старые записи без data (файл не сохранён) — только имя
		  fileHtml = `<div class="small mt-1"><i class="bi bi-paperclip"></i> ${escapeHtml(st.file_name)}</div>`;
		}
	  }

	  item.innerHTML = `
		<div class="d-flex justify-content-between align-items-start">
		  <div class="flex-grow-1">
			<strong>${idx + 1}. ${escapeHtml(meta.title)}</strong>
			<div class="small text-muted">
			  <i class="bi bi-clipboard-check"></i> Задание: ${escapeHtml(meta.task)}
			</div>
			${deadlineHtml}
			${fileHtml}
			${st.comment ? `<div class="small text-muted mt-1"><i class="bi bi-chat-left-text"></i> ${escapeHtml(st.comment)}</div>` : ''}
		  </div>
		  ${statusBadge}
		</div>
		${actionsHtml}
	  `;

	  stagesEl.appendChild(item);
	});

  // Блок руководителя (общий отзыв к текущему этапу)
  if (isSupervisor) {
    const supBlock = $('supervisorActions');
    supBlock.style.display = '';
    const activeStage = state[firstActiveIdx] || state[state.length - 1];

    $('approveStage').addEventListener('click', () => {
      const comment = $('reviewComment').value.trim();
      updateStage(topic.id, activeStage.key, 'approved', comment);
    });
    $('reworkStage').addEventListener('click', () => {
      const comment = $('reviewComment').value.trim();
      updateStage(topic.id, activeStage.key, 'rework', comment);
    });
  }

  container.appendChild(node);

  // Привязка кнопок загрузки (студент)
	container.querySelectorAll('[data-upload]').forEach(btn => {
		btn.addEventListener('click', () => {
			const stageKey = btn.dataset.upload;
			const input = container.querySelector(`[data-file-input="${stageKey}"]`);
			if (!input || !input.files.length) {
				showNotification('Выберите файл для загрузки', 'danger');
				return;
			}
		uploadStageFile(topic.id, stageKey, input.files[0]);
		});
	});
	// Привязка кнопок проверки (руководитель)
	container.querySelectorAll('[data-approve]').forEach(btn => {
		btn.addEventListener('click', () => {
		const comment = container.querySelector('[data-field="reviewComment"]')?.value.trim();
		updateStage(topic.id, btn.dataset.approve, 'approved', comment);
		});
	});
	container.querySelectorAll('[data-rework]').forEach(btn => {
		btn.addEventListener('click', () => {
		const comment = container.querySelector('[data-field="reviewComment"]')?.value.trim();
		updateStage(topic.id, btn.dataset.rework, 'rework', comment);
		});
	});

	bootstrap.Modal.getInstance(document.getElementById('profileModal'))?.hide();
	bootstrap.Modal.getOrCreateInstance(document.getElementById('thesisModal')).show();
}

function uploadStageFile(topicId, stageKey, file) {
  if (!currentUser || currentUser.role !== 'student') return;
  if (!file) return;

  // Ограничение, чтобы не забивать localStorage (5 МБ суммарно)
  const MAX_SIZE = 2 * 1024 * 1024; // 2 МБ
  if (file.size > MAX_SIZE) {
    showNotification('Файл слишком большой (максимум 2 МБ)', 'danger');
    return;
  }

  const reader = new FileReader();
  reader.onload = () => {
    const state = getStagesState(topicId);
    const idx = state.findIndex(s => s.key === stageKey);
    if (idx < 0) return;

    state[idx].status = 'submitted';
    state[idx].file_name = file.name;
    state[idx].file_data = reader.result;          // dataURL для скачивания
    state[idx].file_type = file.type || 'application/octet-stream';
    state[idx].updated_at = new Date().toISOString();
    saveStagesState(topicId, state);

    const topic = topics.find(t => t.id === topicId);
    if (topic) {
      addNotification(
        topic.supervisor_id,
        `${currentUser.full_name} загрузил файл по этапу «${STAGES[idx].title}» (тема «${topic.title}»)`,
        'stage',
        null
      );
    }

    showNotification('Файл отправлен руководителю');
    openThesisModal(topicId);
  };
  reader.onerror = () => {
    showNotification('Не удалось прочитать файл', 'danger');
  };
  reader.readAsDataURL(file);
}

function updateStage(topicId, stageKey, newStatus, comment) {
  const state = getStagesState(topicId);
  const idx = state.findIndex(s => s.key === stageKey);
  if (idx < 0) return;

  state[idx].status = newStatus;
  state[idx].comment = comment || null;
  state[idx].updated_at = new Date().toISOString();
  saveStagesState(topicId, state);

  const topic = topics.find(t => t.id === topicId);
  if (!topic) return;

  if (topic.student_id) {
    const msg = newStatus === 'approved'
      ? `Этап «${STAGES[idx].title}» одобрен руководителем`
      : `Этап «${STAGES[idx].title}» отправлен на доработку${comment ? ': ' + comment : ''}`;
    addNotification(topic.student_id, msg, newStatus === 'approved' ? 'approved' : 'rework');
  }

  showNotification(newStatus === 'approved' ? 'Этап одобрен' : 'Этап отправлен на доработку');
  openThesisModal(topicId);
  if (currentUser.role === 'supervisor') {
    setTimeout(showNotifications, 300);
  }
}

// ---------- Темы ВКР ----------
function showTopics() {
    const container = document.getElementById('topics');
    const template  = document.getElementById('topicCardTemplate');
    if (!container || !template) return;

    const searchTerm   = (document.getElementById('search')?.value || '').trim().toLowerCase();
    const programValue = document.getElementById('program')?.value || '';
    const statusValue  = document.getElementById('status')?.value || '';

    let filtered = [...topics];

    // Поиск по названию или описанию
    if (searchTerm) {
        filtered = filtered.filter(t =>
            t.title.toLowerCase().includes(searchTerm) ||
            t.description.toLowerCase().includes(searchTerm)
        );
    }

    // Фильтр по направлению подготовки
    if (programValue) {
        filtered = filtered.filter(t => String(t.program) === String(programValue));
    }

    // Фильтр по статусу
    if (statusValue) {
        filtered = filtered.filter(t => t.status === statusValue);
    }

    container.innerHTML = '';

    // Пустой результат
    if (filtered.length === 0) {
        container.innerHTML = '<div class="col-12"><div class="alert alert-info text-center">Тем не найдено</div></div>';
        return;
    }

    // Рендер каждой карточки из шаблона
    filtered.forEach(topic => {
        const isOpen = topic.status === 'open';

        const isStudent = currentUser && currentUser.role === 'student';

        // У студента уже есть закреплённая тема
        const hasApprovedTopic = isStudent
            && topics.some(t => t.student_id === currentUser.id);

        // У студента есть заявка на рассмотрении (pending)
        const hasPendingApp = isStudent
            && applications.some(a => a.student_id === currentUser.id && a.status === 'pending');

        // Совпадение факультетов (если у кого-то факультет не указан — не блокируем)
        const sameFaculty = !isStudent
            || !currentUser.faculty || !topic.faculty
            || currentUser.faculty === topic.faculty;

        // Можно ли подать заявку на эту тему
        const canTake = isStudent && isOpen && sameFaculty
            && !hasApprovedTopic && !hasPendingApp;

        // Клонируем содержимое шаблона
        const node = template.content.cloneNode(true);
        const $ = (field) => node.querySelector(`[data-field="${field}"]`);

        // Заполняем текстовые поля
        $('title').textContent       = topic.title;
        $('description').textContent = topic.description;
        $('supervisor').textContent  = topic.supervisor;
        $('faculty').textContent     = topic.faculty;

        // Статус
        const statusEl = $('status');
        statusEl.textContent = isOpen ? 'Свободна' : 'Занята';
        statusEl.classList.add(isOpen ? 'bg-success' : 'bg-secondary');

        // Студент, занявший тему
        if (topic.student_id) {
            const s = users.find(u => u.id === topic.student_id);
            if (s) {
                $('student').textContent = s.full_name;
                $('studentRow').style.display = '';
            }
        }

        const btn = $('takeButton');

        if (isStudent) {
            if (hasApprovedTopic) {
                // У студента уже есть тема — блокируем любые заявки
                btn.disabled = true;
                btn.className = 'btn btn-outline-secondary btn-sm w-100 mt-auto';
                btn.innerHTML = '<i class="bi bi-lock-fill"></i> У вас уже есть тема';
                btn.style.display = '';
            } else if (hasPendingApp) {
                // Заявка уже на рассмотрении — вторую подавать нельзя
                btn.disabled = true;
                btn.className = 'btn btn-outline-info btn-sm w-100 mt-auto';
                btn.innerHTML = '<i class="bi bi-hourglass-split"></i> Заявка на рассмотрении';
                btn.style.display = '';
            } else if (!isOpen) {
                btn.style.display = ''; btn.disabled = true; btn.textContent = 'Тема занята';
            } else if (canTake) {
                // Свободная тема своего факультета — можно подать заявку
                const alreadyApplied = applications.some(a =>
                    a.topic_id === topic.id &&
                    a.student_id === currentUser.id &&
                    a.status === 'pending'
                );

                if (alreadyApplied) {
                    // На эту конкретную тему уже подана заявка
                    btn.disabled = true;
                    btn.innerHTML = '<i class="bi bi-hourglass-split"></i> Заявка отправлена';
                    btn.style.display = '';
                } else {
                    btn.style.display = '';
                    btn.addEventListener('click', () => applyForTopic(topic.id));
                }
            }
        }

        container.appendChild(node);
    });
}

// ---------- Подать заявку на тему ----------
function applyForTopic(topicId) {
    if (!currentUser || currentUser.role !== 'student') return;

    const topic = topics.find(t => t.id === topicId);
    if (!topic || topic.status !== 'open') {
        showNotification('Тема уже занята', 'danger');
        return;
    }

    const hasTopic = topics.some(t => t.student_id === currentUser.id);
    if (hasTopic) {
        showNotification('У вас уже есть закреплённая тема. Подача новых заявок недоступна.', 'danger');
        return;
    }

    // У студента уже есть заявка на рассмотрении
    const hasPendingApplication = applications.some(a =>
        a.student_id === currentUser.id && a.status === 'pending'
    );
    if (hasPendingApplication) {
        showNotification(
            'У вас уже есть заявка на рассмотрении. Дождитесь ответа руководителя.',
            'danger'
        );
        return;
    }

    if (currentUser.faculty && topic.faculty && currentUser.faculty !== topic.faculty) {
        showNotification(
            `Вы можете подавать заявки только на темы факультета «${currentUser.faculty}»`,
            'danger'
        );
        return;
    }

    const existing = applications.find(a =>
        a.topic_id === topicId &&
        a.student_id === currentUser.id &&
        a.status === 'pending'
    );
    if (existing) {
        showNotification('Вы уже подали заявку на эту тему', 'danger');
        return;
    }

	// Связь с бэкендом
	// Отправляем заявку на сервер
    fetch('http://127.0.0.1:8000/api/applications', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            topic_id: topicId,
            student_id: currentUser.id,
            student_name: currentUser.full_name,
            supervisor_id: topic.supervisor_id
        })
    })
    .then(response => {
        if (!response.ok) {
            throw new Error('Ошибка сервера при создании заявки');
        }
        return response.json();
    })
    .then(data => {
        console.log('Заявка успешно сохранена на сервере:', data);
    })
    .catch(error => {
        console.error('Сеть недоступна или ошибка сервера:', error);
        showNotification('Заявка сохранена локально (сервер недоступен)', 'danger');
    });


    const application = {
		id: Date.now(),
		topic_id: topicId,
		topic_title: topic.title,
		student_id: currentUser.id,
		student_name: currentUser.full_name,
		supervisor_id: topic.supervisor_id,
		status: 'pending',
		created_at: new Date().toISOString()
	};
	applications.push(application);
	localStorage.setItem('applications', JSON.stringify(applications));

    addNotification(
        topic.supervisor_id,
        `Новая заявка на тему «${topic.title}» от ${currentUser.full_name}` +
            (currentUser.faculty ? ` (факультет: ${currentUser.faculty})` : ''),
        'application',
        application.id
    );

    showNotification('Заявка отправлена руководителю!');
	updateUI();
    showTopics();
    updateNotificationsBadge();
}

// ---------- Уведомления ----------
function addNotification(userId, message, type = 'info', applicationId = null) {
    notifications.push({
        id: Date.now() + Math.random(),
        user_id: userId,
        message,
        type,
        application_id: applicationId,
        read: false,
        created_at: new Date().toISOString()
    });
    localStorage.setItem('notifications', JSON.stringify(notifications));
    updateNotificationsBadge();
}

function getUserNotifications() {
    if (!currentUser) return [];
    return notifications
        .filter(n => n.user_id === currentUser.id)
        .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
}

function updateNotificationsBadge() {
    if (!currentUser) return;
    const unread = getUserNotifications().filter(n => !n.read).length;
    const badge = document.getElementById('notificationsBadge');
    if (!badge) return;
    if (unread > 0) {
        badge.textContent = unread;
        badge.style.display = 'inline-block';
    } else {
        badge.style.display = 'none';
    }
}

function showNotifications() {
    if (!currentUser) return;
    const container = document.getElementById('notificationsContent');
    if (!container) return;

    const list = getUserNotifications();
    container.innerHTML = '';

    if (list.length === 0) {
        container.innerHTML = `
            <div class="text-center text-muted py-4">
                <i class="bi bi-inbox" style="font-size: 2rem;"></i>
                <p class="mt-2 mb-0">Нет уведомлений</p>
            </div>`;
    } else {
        list.forEach(n => {
            const item = document.createElement('div');
            item.className = 'border rounded p-3 mb-2' + (n.read ? ' bg-light' : '');
            item.innerHTML = `
                <div class="d-flex justify-content-between align-items-start">
                    <div>
                        <div class="small text-muted mb-1">
                            <i class="bi bi-clock"></i>
                            ${new Date(n.created_at).toLocaleString('ru-RU')}
                        </div>
                        <div>${escapeHtml(n.message)}</div>
                    </div>
                    ${!n.read ? '<span class="badge bg-primary">Новое</span>' : ''}
                </div>`;

            // Для руководителя — кнопки одобрения заявки
			if (currentUser.role === 'supervisor' && n.type === 'application' && n.application_id) {
				const app = applications.find(a =>
					a.id === n.application_id &&
					a.supervisor_id === currentUser.id &&
					a.status === 'pending'
				);
				if (app) {
					const actions = document.createElement('div');
					actions.className = 'mt-2 d-flex gap-2';
					actions.innerHTML = `
						<button class="btn btn-success btn-sm" onclick="approveApplication(${app.id})">
							<i class="bi bi-check2"></i> Одобрить
						</button>
						<button class="btn btn-outline-danger btn-sm" onclick="rejectApplication(${app.id})">
							<i class="bi bi-x"></i> Отклонить
						</button>`;
					item.appendChild(actions);
				}
			}

            if (!n.read) {
                n.read = true;
                localStorage.setItem('notifications', JSON.stringify(notifications));
            }
            container.appendChild(item);
        });
        updateNotificationsBadge();
    }

    bootstrap.Modal.getOrCreateInstance(document.getElementById('notificationsModal')).show();
}

// ---------- Одобрение/отклонение заявок ----------
function approveApplication(appId) {
    if (!currentUser || currentUser.role !== 'supervisor') return;
    const app = applications.find(a => a.id === appId);
    if (!app || app.status !== 'pending') return;

    const topic = topics.find(t => t.id === app.topic_id);
    if (!topic || topic.status !== 'open') {
        showNotification('Тема уже занята другим студентом', 'danger');
        return;
    }

	// Связь с бэкендом
    fetch(`http://127.0.0.1:8000/api/applications/${appId}/approve`, {
        method: 'POST'
    }).then(res => {
        if (res.ok) console.log('Заявка успешно одобрена на сервере');
    }).catch(err => console.error(err));


    app.status = 'approved';
    topic.status = 'taken';
    topic.student_id = app.student_id;
    localStorage.setItem('applications', JSON.stringify(applications));
    localStorage.setItem('topics', JSON.stringify(topics));



	getStagesState(topic.id); // инициализируем этапы для новой темы


    // Уведомляем студента
    addNotification(app.student_id, `Ваша заявка на тему «${topic.title}» одобрена`, 'approved');

    // Отклоняем остальные pending-заявки на эту тему
    applications.forEach(a => {
        if (a.topic_id === topic.id && a.id !== app.id && a.status === 'pending') {
            a.status = 'rejected';
            addNotification(a.student_id, `Заявка на тему «${topic.title}» отклонена (тема занята)`, 'rejected');
        }
    });
    localStorage.setItem('applications', JSON.stringify(applications));

    showNotification('Заявка одобрена');
	updateUI();
    showNotifications();
    showTopics();
}

function rejectApplication(appId) {
    if (!currentUser || currentUser.role !== 'supervisor') return;
    const app = applications.find(a => a.id === appId);
    if (!app || app.status !== 'pending') return;

    app.status = 'rejected';
    localStorage.setItem('applications', JSON.stringify(applications));

    const topic = topics.find(t => t.id === app.topic_id);
    addNotification(app.student_id, `Ваша заявка на тему «${topic ? topic.title : app.topic_title}» отклонена`, 'rejected');

    showNotification('Заявка отклонена');
	updateUI();
    showNotifications();
	showTopics();
}

// ---------- Привязка фильтров ----------
document.getElementById('applyFilters')?.addEventListener('click', showTopics);
document.getElementById('search')?.addEventListener('input', showTopics);
document.getElementById('program')?.addEventListener('change', showTopics);
document.getElementById('status')?.addEventListener('change', showTopics);

// ---------- Старт ----------
initData();
updateUI();


// Загрузка тем сервера
async function loadTopicsFromServer() {
  try {
    // Делаем запрос к API
    const response = await fetch('http://127.0.0.1:8000/api/topics');
    if (response.ok) {
      const serverTopics = await response.json();
      
      // Если сервер вернул данные, обновляем массив тем
      if (serverTopics.length > 0) {
        topics = serverTopics;
        console.log('Данные успешно загружены с сервера:', topics);
      }
    }
  } catch (error) {
    console.error('Ошибка подключения к серверу. Используем локальные данные.', error);
  }
  
  // Рисуем карточки (с данными с сервера или локальными, если сервер упал)
  showTopics(); 
}

// Запускаем загрузку
loadTopicsFromServer();
