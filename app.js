// Firebase
import { initializeApp } from 'https://www.gstatic.com/firebasejs/12.9.0/firebase-app.js';
import { getDatabase, ref, onValue, set, get, remove, update } from 'https://www.gstatic.com/firebasejs/12.9.0/firebase-database.js';

const firebaseConfig = {
  apiKey: 'AIzaSyCOtmiJUZgXuKL27B-8mC4wwmu_ByKyT4k',
  authDomain: 'oppa-todo-backend.firebaseapp.com',
  databaseURL: 'https://oppa-todo-backend-default-rtdb.firebaseio.com',
  projectId: 'oppa-todo-backend',
  storageBucket: 'oppa-todo-backend.firebasestorage.app',
  messagingSenderId: '122685532655',
  appId: '1:122685532655:web:3652585168a6911ed42e1a',
  databaseURL:"https://oppa-todo-backend-default-rtdb.firebaseio.com/"
};

const app = initializeApp(firebaseConfig);
const db = getDatabase(app);
const tasksRef = ref(db, 'tasks');

// 할일 데이터 저장
let tasks = [];

// DOM 요소
const taskInput = document.getElementById('taskInput');
const addBtn = document.getElementById('addBtn');
const taskList = document.getElementById('taskList');
const taskCount = document.getElementById('taskCount');
const editModal = document.getElementById('editModal');
const editInput = document.getElementById('editInput');
const cancelEdit = document.getElementById('cancelEdit');
const saveEdit = document.getElementById('saveEdit');
const filterBtns = document.querySelectorAll('.filter-btn');

// 현재 필터
let currentFilter = 'all';

// 편집 중인 할일 ID
let editingId = null;

// 할일 추가 (Firebase에 직접 저장)
function addTask() {
  const text = taskInput.value.trim();
  if (!text) return;

  const task = {
    id: Date.now().toString(),
    text,
    completed: false,
    createdAt: new Date().toISOString(),
  };

  // Firebase tasks/{id} 경로에 새 할일 저장
  const taskRef = ref(db, `tasks/${task.id}`);
  set(taskRef, task)
    .then(() => {
      taskInput.value = '';
      taskInput.focus();
    })
    .catch((err) => {
      console.error('할일 추가 실패:', err);
      alert('할일 추가에 실패했습니다. Firebase 규칙을 확인해주세요.');
    });
}

// 할일 삭제 (Firebase에서 직접 삭제)
function deleteTask(id) {
  const taskRef = ref(db, `tasks/${id}`);
  remove(taskRef)
    .catch((err) => {
      console.error('할일 삭제 실패:', err);
      alert('할일 삭제에 실패했습니다. Firebase 규칙을 확인해주세요.');
    });
}

// 할일 수정 모달 열기
function openEditModal(id) {
  const task = tasks.find((t) => t.id === id);
  if (!task) return;

  editingId = id;
  editInput.value = task.text;
  editModal.classList.add('active');
  editInput.focus();
}

// 할일 수정 저장 (Firebase에 직접 업데이트)
function saveEditTask() {
  const text = editInput.value.trim();
  if (!text || !editingId) return closeEditModal();

  const taskRef = ref(db, `tasks/${editingId}`);
  update(taskRef, { text })
    .then(() => closeEditModal())
    .catch((err) => {
      console.error('할일 수정 실패:', err);
      alert('할일 수정에 실패했습니다. Firebase 규칙을 확인해주세요.');
    });
}

// 수정 모달 닫기
function closeEditModal() {
  editingId = null;
  editInput.value = '';
  editModal.classList.remove('active');
}

// 완료 토글 (Firebase에 직접 업데이트)
function toggleComplete(id) {
  const task = tasks.find((t) => t.id === id);
  if (!task) return;

  const taskRef = ref(db, `tasks/${id}`);
  update(taskRef, { completed: !task.completed }).catch((err) => {
    console.error('완료 상태 변경 실패:', err);
  });
}

// Firebase에서 할일 목록 가져오기
function fetchTasks() {
  get(tasksRef)
    .then((snapshot) => {
      const data = snapshot.val();
      tasks = data ? Object.values(data) : [];
      renderTasks();
    })
    .catch((err) => {
      console.error('할일 목록 가져오기 실패:', err);
      alert('할일 목록을 불러오는데 실패했습니다. Firebase 규칙을 확인해주세요.');
    });
}

// 필터링된 할일 목록
function getFilteredTasks() {
  if (currentFilter === 'active') {
    return tasks.filter((t) => !t.completed);
  }
  if (currentFilter === 'completed') {
    return tasks.filter((t) => t.completed);
  }
  return tasks;
}

// 화면 렌더링
function renderTasks() {
  const filtered = getFilteredTasks();

  if (filtered.length === 0) {
    const emptyMsg =
      currentFilter === 'all'
        ? '아직 할일이 없어요. 위에서 새 할일을 추가해보세요!'
        : currentFilter === 'active'
          ? '진행 중인 할일이 없습니다.'
          : '완료한 할일이 없습니다.';

    taskList.innerHTML = `
      <li class="empty-state">${emptyMsg}</li>
    `;
  } else {
    taskList.innerHTML = filtered
      .map(
        (task) => `
      <li class="task-item ${task.completed ? 'completed' : ''}" data-id="${task.id}">
        <input 
          type="checkbox" 
          class="task-checkbox" 
          ${task.completed ? 'checked' : ''} 
          aria-label="완료 체크"
        >
        <span class="task-text">${escapeHtml(task.text)}</span>
        <div class="task-actions">
          <button class="task-btn edit-btn" title="수정">✏️</button>
          <button class="task-btn delete-btn" title="삭제">🗑️</button>
        </div>
      </li>
    `
      )
      .join('');
  }

  updateCount();
  attachTaskEvents();
}

// HTML 이스케이프 (XSS 방지)
function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

// 할일별 이벤트 바인딩
function attachTaskEvents() {
  taskList.querySelectorAll('.task-item').forEach((item) => {
    const id = item.dataset.id;
    const checkbox = item.querySelector('.task-checkbox');
    const editBtn = item.querySelector('.edit-btn');
    const deleteBtn = item.querySelector('.delete-btn');

    checkbox?.addEventListener('change', () => toggleComplete(id));
    editBtn?.addEventListener('click', () => openEditModal(id));
    deleteBtn?.addEventListener('click', () => deleteTask(id));
  });
}

// 할일 개수 표시
function updateCount() {
  const activeCount = tasks.filter((t) => !t.completed).length;
  const totalCount = tasks.length;
  taskCount.textContent = totalCount
    ? `${activeCount}개 남음 / ${totalCount}개 전체`
    : '0개의 할일';
}

// 필터 버튼 설정
filterBtns.forEach((btn) => {
  btn.addEventListener('click', () => {
    filterBtns.forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    currentFilter = btn.dataset.filter;
    renderTasks();
  });
});

// 이벤트 리스너
addBtn.addEventListener('click', addTask);
taskInput.addEventListener('keypress', (e) => {
  if (e.key === 'Enter') addTask();
});

saveEdit.addEventListener('click', saveEditTask);
cancelEdit.addEventListener('click', closeEditModal);
editInput.addEventListener('keypress', (e) => {
  if (e.key === 'Enter') saveEditTask();
  if (e.key === 'Escape') closeEditModal();
});

editModal.addEventListener('click', (e) => {
  if (e.target === editModal) closeEditModal();
});

document.getElementById('refreshBtn')?.addEventListener('click', fetchTasks);

// Firebase에서 할일 목록 가져오기 (초기 로드 + 실시간 동기화)
fetchTasks();
onValue(tasksRef, (snapshot) => {
  const data = snapshot.val();
  tasks = data ? Object.values(data) : [];
  renderTasks();
});

taskInput.focus();
