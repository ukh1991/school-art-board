// ==================== 1. DEFAULT DATABASE SEED ====================
const DEFAULT_DATABASE = {
  students: [
    { code: 60101, attendanceNo: 1, name: "김건희" },
    { code: 60102, attendanceNo: 2, name: "김민규" },
    { code: 60103, attendanceNo: 3, name: "김상윤" },
    { code: 60104, attendanceNo: 4, name: "김시현" },
    { code: 60105, attendanceNo: 5, name: "김차율" },
    { code: 60106, attendanceNo: 6, name: "박연준" },
    { code: 60107, attendanceNo: 7, name: "서범석" },
    { code: 60108, attendanceNo: 8, name: "정민찬" },
    { code: 60109, attendanceNo: 9, name: "정현승" },
    { code: 60110, attendanceNo: 10, name: "최윤수" },
    { code: 60111, attendanceNo: 11, name: "홍주원" },
    { code: 60112, attendanceNo: 12, name: "곽은설" },
    { code: 60113, attendanceNo: 13, name: "김지원" },
    { code: 60114, attendanceNo: 14, name: "박규리" },
    { code: 60115, attendanceNo: 15, name: "이예서" },
    { code: 60116, attendanceNo: 16, name: "이윤지" },
    { code: 60117, attendanceNo: 17, name: "이화유" },
    { code: 60118, attendanceNo: 18, name: "조윤아" },
    { code: 60119, attendanceNo: 19, name: "허주은" },
    { code: 60120, attendanceNo: 20, name: "홍순영" }
  ],
  boards: [
    { boardId: 1, title: "1단원 시화 그리기" },
    { boardId: 2, title: "우리 동네 그리기" }
  ],
  posts: [
    {
      boardId: 1,
      studentCode: 60101,
      fileUrl: "https://images.unsplash.com/photo-1513364776144-60967b0f800f?w=600&auto=format&fit=crop&q=80",
      description: "봄날의 풍경을 아름다운 시화로 꾸며 보았습니다."
    }
  ]
};

// ==================== 2. APPLICATION STATE ====================
let database = null;
let currentStudent = null; // Logged in student object
let currentBoardId = 'all'; // Active board filter in gallery: 'all' or integer
let currentAdminTable = 'students'; // Active table in teacher view: 'students', 'boards', 'posts'
let uploadedImageBase64 = null; // Staged upload file base64 content
let appMode = 'student'; // 'student' or 'teacher'

// ==================== 3. INITIALIZATION & SESSION SETUP ====================
function initApp() {
  // Load database
  const localData = localStorage.getItem('school_art_board_db');
  if (localData) {
    try {
      database = JSON.parse(localData);
      if (!database.students || !database.boards || !database.posts) {
        throw new Error("Invalid structure");
      }
    } catch (e) {
      console.warn("Local storage database corrupt, resetting to default.", e);
      resetToDefault();
    }
  } else {
    resetToDefault();
  }

  // Load active board filter from session
  const sessionBoardId = sessionStorage.getItem('active_board_id');
  if (sessionBoardId) {
    currentBoardId = sessionBoardId === 'all' ? 'all' : parseInt(sessionBoardId);
  }

  // Check for pending toast notification after refresh
  const pendingToast = sessionStorage.getItem('pending_toast');
  if (pendingToast) {
    showToast(pendingToast);
    sessionStorage.removeItem('pending_toast');
  }

  // Load session if exists
  const sessionStudentCode = sessionStorage.getItem('logged_student_code');
  if (sessionStudentCode) {
    if (sessionStudentCode === '60100') {
      currentStudent = { code: 60100, name: "선생님", attendanceNo: 0, role: "teacher" };
      showAppContainer();
    } else {
      const student = database.students.find(s => String(s.code) === sessionStudentCode);
      if (student) {
        currentStudent = student;
        showAppContainer();
      } else {
        showLoginContainer();
      }
    }
  } else {
    showLoginContainer();
  }
}

function saveDatabase() {
  localStorage.setItem('school_art_board_db', JSON.stringify(database));
  
  // Re-renders
  if (appMode === 'student') {
    renderBoardTabs();
    renderGalleryContent();
  } else {
    renderAdminView();
  }
}

function resetToDefault() {
  database = JSON.parse(JSON.stringify(DEFAULT_DATABASE));
  saveDatabase();
}

// ==================== 4. NAVIGATION VIEW TOGGLES ====================
function showLoginContainer() {
  document.getElementById('login-container').classList.remove('hidden');
  document.getElementById('app-container').classList.add('hidden');
  document.getElementById('login-code-input').value = '';
  document.getElementById('login-error-msg').classList.add('hidden');
  currentStudent = null;
  sessionStorage.removeItem('logged_student_code');
  sessionStorage.removeItem('app_mode');
}

function showAppContainer() {
  document.getElementById('login-container').classList.add('hidden');
  document.getElementById('app-container').classList.remove('hidden');
  
  const isTeacher = currentStudent && currentStudent.code === 60100;
  
  // Set greeting
  if (isTeacher) {
    document.getElementById('user-greeting').textContent = `${currentStudent.name}`;
    document.getElementById('toggle-view-btn').classList.remove('hidden');
  } else {
    document.getElementById('user-greeting').textContent = `${currentStudent.name} 학생 (${currentStudent.attendanceNo}번)`;
    document.getElementById('toggle-view-btn').classList.add('hidden');
  }
  
  // Determine mode
  const savedMode = sessionStorage.getItem('app_mode');
  if (savedMode) {
    appMode = savedMode;
  } else {
    appMode = isTeacher ? 'teacher' : 'student';
  }
  
  switchViewMode();
}

function switchViewMode() {
  const toggleBtnSpan = document.querySelector('#toggle-view-btn span');
  sessionStorage.setItem('app_mode', appMode);
  
  if (appMode === 'student') {
    // Show student view, hide teacher view
    document.getElementById('student-gallery-view').classList.remove('hidden');
    document.getElementById('teacher-db-view').classList.add('hidden');
    if (toggleBtnSpan) toggleBtnSpan.textContent = '교사 관리 모드';
    
    renderBoardTabs();
    renderGalleryContent();
  } else {
    // Show teacher view, hide student view
    document.getElementById('student-gallery-view').classList.add('hidden');
    document.getElementById('teacher-db-view').classList.remove('hidden');
    if (toggleBtnSpan) toggleBtnSpan.textContent = '학생 화면으로';
    
    setupAdminSidebar();
    renderAdminView();
  }
}

// ==================== 5. LOGIN PAGE LOGIC ====================
function handleLoginSubmit(e) {
  e.preventDefault();
  const inputCodeVal = document.getElementById('login-code-input').value.trim();
  const errorMsg = document.getElementById('login-error-msg');
  
  if (!inputCodeVal) return;

  // Check Teacher Account
  if (inputCodeVal === '60100' || inputCodeVal === '100') {
    currentStudent = { code: 60100, name: "선생님", attendanceNo: 0, role: "teacher" };
    sessionStorage.setItem('logged_student_code', '60100');
    errorMsg.classList.add('hidden');
    showAppContainer();
    showToast("선생님 계정으로 로그인했습니다.");
    return;
  }

  // Check if input code matches any student. 
  // Supports full code (60101) or short suffix (e.g. 101 or 01)
  const matchedStudent = database.students.find(student => {
    const codeStr = String(student.code);
    return codeStr === inputCodeVal || 
           codeStr.endsWith(inputCodeVal) || 
           String(student.attendanceNo) === inputCodeVal;
  });

  if (matchedStudent) {
    currentStudent = matchedStudent;
    sessionStorage.setItem('logged_student_code', String(matchedStudent.code));
    errorMsg.classList.add('hidden');
    showAppContainer();
    showToast(`${matchedStudent.name} 학생 환영합니다! 입장 완료.`);
  } else {
    errorMsg.classList.remove('hidden');
    document.getElementById('login-code-input').select();
  }
}

// ==================== 6. STUDENT GALLERY (PADLET WALL) LOGIC ====================
function renderBoardTabs() {
  const container = document.getElementById('student-board-tabs');
  if (!container) return;
  container.innerHTML = '';

  // 1. "전체보기" tab
  const allTab = document.createElement('button');
  allTab.className = `board-tab ${currentBoardId === 'all' ? 'active' : ''}`;
  allTab.textContent = '전체보기';
  allTab.addEventListener('click', () => {
    currentBoardId = 'all';
    sessionStorage.setItem('active_board_id', 'all');
    setActiveTabStyle(allTab);
    renderGalleryContent();
  });
  container.appendChild(allTab);

  // 2. Individual boards tabs
  database.boards.forEach(board => {
    const tab = document.createElement('button');
    tab.className = `board-tab ${currentBoardId === board.boardId ? 'active' : ''}`;
    tab.textContent = board.title;
    tab.addEventListener('click', () => {
      currentBoardId = board.boardId;
      sessionStorage.setItem('active_board_id', String(board.boardId));
      setActiveTabStyle(tab);
      renderGalleryContent();
    });
    container.appendChild(tab);
  });
}

function setActiveTabStyle(activeTabElement) {
  const tabs = document.querySelectorAll('.board-tab');
  tabs.forEach(t => t.classList.remove('active'));
  activeTabElement.classList.add('active');
}

function renderGalleryContent() {
  const titleEl = document.getElementById('active-board-title');
  const countEl = document.getElementById('active-board-count');
  const gridEl = document.getElementById('student-posts-grid');
  
  if (!gridEl) return;
  gridEl.innerHTML = '';

  // Filter posts
  const filteredPosts = database.posts.filter(post => {
    if (currentBoardId === 'all') return true;
    return post.boardId === currentBoardId;
  });

  // Update banner text
  if (currentBoardId === 'all') {
    titleEl.textContent = '전체 작품 갤러리';
  } else {
    const board = database.boards.find(b => b.boardId === currentBoardId);
    titleEl.textContent = board ? board.title : '선택한 보드 주제';
  }
  countEl.textContent = `등록된 작품: ${filteredPosts.length}개`;

  if (filteredPosts.length === 0) {
    gridEl.innerHTML = `
      <div class="empty-gallery">
        <svg xmlns="http://www.w3.org/2000/svg" class="empty-icon" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.5">
          <path stroke-linecap="round" stroke-linejoin="round" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
        </svg>
        <p>아직 올려진 미술 작품이 없습니다. 아래 우측의 [+] 버튼을 눌러 첫 번째 작품을 올려보세요!</p>
      </div>
    `;
    return;
  }

  // Render cards
  filteredPosts.forEach((post, index) => {
    const student = database.students.find(s => s.code === post.studentCode);
    const board = database.boards.find(b => b.boardId === post.boardId);
    const globalIndex = database.posts.indexOf(post);
    const isTeacher = currentStudent && currentStudent.code === 60100;
    
    const card = document.createElement('div');
    card.className = 'gallery-card';
    card.style.animationDelay = `${index * 0.04}s`;
    
    const cardImgHtml = `
      <div class="gallery-card-img" onclick="viewImageModal('${post.fileUrl}')" style="cursor: zoom-in;">
        <img src="${post.fileUrl}" alt="학생 미술 작품" onerror="this.src='https://placehold.co/400x300/2e303f/8e92b2?text=Image+Load+Error'">
        <div class="gallery-card-tag">${board ? board.title : '보드ID: ' + post.boardId}</div>
        ${isTeacher ? `
          <button class="gallery-card-delete" onclick="event.stopPropagation(); deletePostDirect(${globalIndex})">
            &times;
          </button>
        ` : ''}
      </div>
    `;

    const cardInfoHtml = `
      <div class="gallery-card-info">
        <div class="gallery-card-meta">
          <span class="student-no">${student ? student.attendanceNo : '?'}번</span>
          <h4 class="student-name">${student ? student.name : '선생님'}</h4>
          <span class="student-code">${post.studentCode}</span>
        </div>
        <p class="gallery-card-desc">${post.description}</p>
      </div>
    `;

    card.innerHTML = cardImgHtml + cardInfoHtml;
    gridEl.appendChild(card);
  });
}

// ==================== 7. UPLOAD POPUP MODAL LOGIC ====================
function openUploadModal() {
  const modal = document.getElementById('upload-modal');
  if (!modal) return;

  // Reset modal states
  document.getElementById('upload-form').reset();
  uploadedImageBase64 = null;
  hideImagePreview();

  modal.classList.remove('hidden');
}

function closeUploadModal() {
  const modal = document.getElementById('upload-modal');
  if (modal) modal.classList.add('hidden');
}

function handleModalFileChange(e) {
  const file = e.target.files[0];
  if (!file) return;
  processFileForUpload(file);
}

function processFileForUpload(file) {
  const reader = new FileReader();
  reader.readAsDataURL(file);
  reader.onload = () => {
    uploadedImageBase64 = reader.result;
    showImagePreview(uploadedImageBase64);
  };
  reader.onerror = (err) => {
    alert("이미지 로딩 에러가 발생했습니다.");
    console.error(err);
  };
}

function showImagePreview(src) {
  const previewContainer = document.getElementById('modal-image-preview');
  const previewImg = previewContainer.querySelector('img');
  const dropText = document.querySelector('.drop-zone-text');
  
  if (previewContainer && previewImg) {
    previewImg.src = src;
    previewContainer.classList.remove('hidden');
    if (dropText) dropText.classList.add('hidden');
  }
}

function hideImagePreview() {
  const previewContainer = document.getElementById('modal-image-preview');
  const dropText = document.querySelector('.drop-zone-text');
  
  if (previewContainer) {
    previewContainer.classList.add('hidden');
    previewContainer.querySelector('img').src = '';
    if (dropText) dropText.classList.remove('hidden');
  }
}

function handleUploadSubmit(e) {
  e.preventDefault();
  const description = document.getElementById('modal-desc-input').value.trim();

  if (!uploadedImageBase64) {
    alert("작품 사진을 업로드해 주세요!");
    return;
  }

  if (!currentStudent) {
    alert("로그인 세션이 만료되었습니다. 다시 로그인 해 주세요.");
    showLoginContainer();
    return;
  }

  // Determine active board ID (if 'all', default to the first board)
  let boardId = currentBoardId;
  if (boardId === 'all') {
    boardId = database.boards.length > 0 ? database.boards[0].boardId : 1;
  }

  // Add post record
  database.posts.push({
    boardId: boardId,
    studentCode: currentStudent.code,
    fileUrl: uploadedImageBase64,
    description: description
  });

  saveDatabase();
  closeUploadModal();

  // Save success toast message to show after reload
  sessionStorage.setItem('pending_toast', '작품이 갤러리 담벼락에 업로드되었습니다!');

  // Refresh the screen as requested
  location.reload();
}

// Teacher direct deletion of student post from gallery cards
function deletePostDirect(globalIndex) {
  if (globalIndex === -1 || globalIndex >= database.posts.length) return;
  const post = database.posts[globalIndex];
  const student = database.students.find(s => s.code === post.studentCode);
  const studentName = student ? student.name : (post.studentCode === 60100 ? '선생님' : `학번: ${post.studentCode}`);

  if (confirm(`선생님 권한: [${studentName}] 학생의 미술 작품을 갤러리 담벼락에서 즉시 삭제하시겠습니까?`)) {
    database.posts.splice(globalIndex, 1);
    saveDatabase();
    showToast("학생 작품을 성공적으로 삭제했습니다.");
  }
}

// Drag and drop helper binds
function initDragAndDrop() {
  const dropZone = document.getElementById('modal-drop-zone');
  const fileInput = document.getElementById('modal-file-upload');
  
  if (!dropZone || !fileInput) return;

  ['dragenter', 'dragover'].forEach(eventName => {
    dropZone.addEventListener(eventName, (e) => {
      e.preventDefault();
      dropZone.classList.add('dragover');
    }, false);
  });

  ['dragleave', 'drop'].forEach(eventName => {
    dropZone.addEventListener(eventName, (e) => {
      e.preventDefault();
      dropZone.classList.remove('dragover');
    }, false);
  });

  dropZone.addEventListener('drop', (e) => {
    const dt = e.dataTransfer;
    const file = dt.files[0];
    if (file && file.type.startsWith('image/')) {
      fileInput.files = dt.files;
      processFileForUpload(file);
    }
  }, false);
}

// ==================== 8. TEACHER ADMIN/DATABASE MANAGEMENT LOGIC ====================
function setupAdminSidebar() {
  const sidebarItems = document.querySelectorAll('.inner-sidebar .nav-item');
  sidebarItems.forEach(item => {
    // Re-bind to prevent duplicates
    const newItem = item.cloneNode(true);
    item.parentNode.replaceChild(newItem, item);
    
    newItem.addEventListener('click', () => {
      document.querySelectorAll('.inner-sidebar .nav-item').forEach(nav => nav.classList.remove('active'));
      newItem.classList.add('active');
      currentAdminTable = newItem.getAttribute('data-table');
      renderAdminView();
    });
  });
}

function renderAdminView() {
  renderAdminStats();
  renderAdminTable();
  setupAdminFormFields();
}

function renderAdminStats() {
  document.getElementById('count-students').textContent = database.students.length;
  document.getElementById('count-boards').textContent = database.boards.length;
  document.getElementById('count-posts').textContent = database.posts.length;
}

function renderAdminTable() {
  const tableHeader = document.getElementById('table-header');
  const tableBody = document.getElementById('table-body');
  const tableTitle = document.getElementById('admin-table-title');
  
  if (!tableHeader || !tableBody || !tableTitle) return;

  tableHeader.innerHTML = '';
  tableBody.innerHTML = '';

  let headers = [];
  let rows = [];

  if (currentAdminTable === 'students') {
    tableTitle.textContent = '학생 목록 테이블';
    headers = ['코드 (숫자)', '출석번호 (숫자)', '이름 (텍스트)', '관리'];
    rows = database.students;
  } else if (currentAdminTable === 'boards') {
    tableTitle.textContent = '보드 주제 테이블';
    headers = ['보드 ID (숫자)', '주제 제목 (텍스트)', '관리'];
    rows = database.boards;
  } else if (currentAdminTable === 'posts') {
    tableTitle.textContent = '작품 게시물 테이블';
    headers = ['보드 주제', '학생 정보', '작품 파일', '작품 설명', '관리'];
    rows = database.posts;
  }

  // Set Headers
  headers.forEach(h => {
    const th = document.createElement('th');
    th.textContent = h;
    tableHeader.appendChild(th);
  });

  if (rows.length === 0) {
    tableBody.innerHTML = `<tr><td colspan="${headers.length}" class="empty-cell">등록된 데이터가 없습니다.</td></tr>`;
    return;
  }

  // Set Rows
  rows.forEach((row, index) => {
    const tr = document.createElement('tr');

    if (currentAdminTable === 'students') {
      tr.innerHTML = `
        <td><span class="badge badge-code">${row.code}</span></td>
        <td>${row.attendanceNo}번</td>
        <td class="font-semibold">${row.name}</td>
        <td>
          <button class="btn btn-icon btn-danger" onclick="deleteAdminRow('students', ${index})">
            &times;
          </button>
        </td>
      `;
    } else if (currentAdminTable === 'boards') {
      tr.innerHTML = `
        <td><span class="badge badge-id">${row.boardId}</span></td>
        <td class="font-semibold">${row.title}</td>
        <td>
          <button class="btn btn-icon btn-danger" onclick="deleteAdminRow('boards', ${index})">
            &times;
          </button>
        </td>
      `;
    } else if (currentAdminTable === 'posts') {
      const student = database.students.find(s => s.code === row.studentCode);
      const studentDisplay = student ? `${student.name} (${row.studentCode})` : row.studentCode;
      
      const board = database.boards.find(b => b.boardId === row.boardId);
      const boardDisplay = board ? `[${row.boardId}] ${board.title}` : `보드ID: ${row.boardId}`;

      tr.innerHTML = `
        <td><span class="badge badge-id">${boardDisplay}</span></td>
        <td><span class="badge badge-code">${studentDisplay}</span></td>
        <td>
          <div class="image-preview-cell">
            <img src="${row.fileUrl}" alt="작품" onerror="this.src='https://placehold.co/100x80/2e303f/8e92b2?text=Error'">
            <button type="button" class="btn btn-outline-primary" style="padding: 3px 6px; font-size:10px;" onclick="viewImageModal('${row.fileUrl}')">보기</button>
          </div>
        </td>
        <td class="description-cell">${row.description}</td>
        <td>
          <button class="btn btn-icon btn-danger" onclick="deleteAdminRow('posts', ${index})">
            &times;
          </button>
        </td>
      `;
    }

    tableBody.appendChild(tr);
  });
}

function setupAdminFormFields() {
  const dynamicFormFields = document.getElementById('dynamic-form-fields');
  const formTitle = document.getElementById('form-title');
  if (!dynamicFormFields || !formTitle) return;

  dynamicFormFields.innerHTML = '';

  if (currentAdminTable === 'students') {
    formTitle.textContent = '학생 추가';
    dynamicFormFields.innerHTML = `
      <div class="form-group">
        <label for="student-code">학생 코드 (숫자)</label>
        <input type="number" id="student-code" required placeholder="예: 60121" min="1">
      </div>
      <div class="form-group">
        <label for="student-attno">출석 번호 (숫자)</label>
        <input type="number" id="student-attno" required placeholder="예: 21" min="1">
      </div>
      <div class="form-group">
        <label for="student-name">이름 (텍스트)</label>
        <input type="text" id="student-name" required placeholder="예: 박민서">
      </div>
    `;
  } else if (currentAdminTable === 'boards') {
    formTitle.textContent = '보드 주제 추가';
    dynamicFormFields.innerHTML = `
      <div class="form-group">
        <label for="board-id">보드 ID (숫자)</label>
        <input type="number" id="board-id" required placeholder="예: 3" min="1">
      </div>
      <div class="form-group">
        <label for="board-title">주제 제목 (텍스트)</label>
        <input type="text" id="board-title" required placeholder="예: 캐릭터 그리기">
      </div>
    `;
  } else if (currentAdminTable === 'posts') {
    formTitle.textContent = '작품 게시물 추가';

    const boardOptions = database.boards.map(b => `<option value="${b.boardId}">[${b.boardId}] ${b.title}</option>`).join('');
    const studentOptions = database.students.map(s => `<option value="${s.code}">${s.name} (${s.code})</option>`).join('');

    dynamicFormFields.innerHTML = `
      <div class="form-group">
        <label for="admin-post-board">보드 주제 선택</label>
        <select id="admin-post-board" required>
          <option value="">주제를 선택하세요</option>
          ${boardOptions}
        </select>
      </div>
      <div class="form-group">
        <label for="admin-post-student">작성 학생 선택</label>
        <select id="admin-post-student" required>
          <option value="">학생을 선택하세요</option>
          ${studentOptions}
        </select>
      </div>
      <div class="form-group">
        <label for="admin-post-file-url">이미지 URL 주소</label>
        <input type="url" id="admin-post-file-url" required placeholder="https://example.com/art.jpg">
      </div>
      <div class="form-group">
        <label for="admin-post-desc">작품 설명</label>
        <textarea id="admin-post-desc" rows="3" required placeholder="작품에 대한 간단한 설명을 입력하세요."></textarea>
      </div>
    `;
  }
}

function handleAdminFormSubmit(e) {
  e.preventDefault();

  if (currentAdminTable === 'students') {
    const code = parseInt(document.getElementById('student-code').value);
    const attendanceNo = parseInt(document.getElementById('student-attno').value);
    const name = document.getElementById('student-name').value.trim();

    if (database.students.some(s => s.code === code)) {
      alert("이미 존재하는 학생 코드입니다.");
      return;
    }

    database.students.push({ code, attendanceNo, name });
    saveDatabase();
    showToast(`${name} 학생 등록 완료!`);
    e.target.reset();
  } else if (currentAdminTable === 'boards') {
    const boardId = parseInt(document.getElementById('board-id').value);
    const title = document.getElementById('board-title').value.trim();

    if (database.boards.some(b => b.boardId === boardId)) {
      alert("이미 존재하는 보드 ID입니다.");
      return;
    }

    database.boards.push({ boardId, title });
    saveDatabase();
    showToast(`"${title}" 보드 주제 추가 완료!`);
    e.target.reset();
  } else if (currentAdminTable === 'posts') {
    const boardId = parseInt(document.getElementById('admin-post-board').value);
    const studentCode = parseInt(document.getElementById('admin-post-student').value);
    const fileUrl = document.getElementById('admin-post-file-url').value.trim();
    const description = document.getElementById('admin-post-desc').value.trim();

    database.posts.push({ boardId, studentCode, fileUrl, description });
    saveDatabase();
    showToast("작품 정보 추가 완료!");
    e.target.reset();
  }
}

// Delete row from admin table
function deleteAdminRow(tableName, index) {
  if (confirm("이 행 데이터를 정말로 삭제하시겠습니까?")) {
    database[tableName].splice(index, 1);
    saveDatabase();
    showToast("데이터가 삭제되었습니다.");
  }
}

function exportAdminCSV() {
  let headers = [];
  let rows = [];
  let filename = `db-${currentAdminTable}.csv`;

  if (currentAdminTable === 'students') {
    headers = ['Code', 'AttendanceNo', 'Name'];
    rows = database.students.map(r => [r.code, r.attendanceNo, r.name]);
  } else if (currentAdminTable === 'boards') {
    headers = ['BoardID', 'Title'];
    rows = database.boards.map(r => [r.boardId, r.title]);
  } else if (currentAdminTable === 'posts') {
    headers = ['BoardID', 'StudentCode', 'FileUrl', 'Description'];
    rows = database.posts.map(r => [r.boardId, r.studentCode, r.fileUrl, r.description]);
  }

  let csvContent = '\uFEFF'; // UTF-8 BOM
  csvContent += headers.map(h => `"${h.replace(/"/g, '""')}"`).join(',') + '\n';
  rows.forEach(row => {
    csvContent += row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(',') + '\n';
  });

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', filename);
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  showToast(`${currentAdminTable} 테이블 CSV 내보내기 완료!`);
}

// ==================== 9. OTHER GENERAL HELPERS ====================
// View image full screen modal helper
function viewImageModal(src) {
  const modal = document.createElement('div');
  modal.className = 'image-modal';
  modal.innerHTML = `
    <div class="image-modal-content">
      <span class="image-modal-close">&times;</span>
      <img src="${src}" alt="Full size" onerror="this.src='https://placehold.co/800x600/2e303f/8e92b2?text=Image+Load+Error'">
    </div>
  `;
  document.body.appendChild(modal);

  modal.querySelector('.image-modal-close').addEventListener('click', () => modal.remove());
  modal.addEventListener('click', (e) => {
    if (e.target === modal) modal.remove();
  });
}

// Toast notification helper
function showToast(message) {
  const toast = document.createElement('div');
  toast.className = 'toast-notification';
  toast.textContent = message;
  document.body.appendChild(toast);

  setTimeout(() => toast.classList.add('show'), 10);
  setTimeout(() => {
    toast.classList.remove('show');
    setTimeout(() => toast.remove(), 300);
  }, 3000);
}

// ==================== 10. DOM EVENT BINDINGS ====================
document.addEventListener('DOMContentLoaded', () => {
  // Initialize Database state and check Session
  initApp();

  // Login form trigger
  const loginForm = document.getElementById('login-form');
  if (loginForm) loginForm.addEventListener('submit', handleLoginSubmit);

  // Logout button trigger
  const logoutBtn = document.getElementById('logout-btn');
  if (logoutBtn) logoutBtn.addEventListener('click', showLoginContainer);

  // Switch View Mode trigger (Student vs. Teacher mode)
  const toggleViewBtn = document.getElementById('toggle-view-btn');
  if (toggleViewBtn) {
    toggleViewBtn.addEventListener('click', () => {
      appMode = (appMode === 'student') ? 'teacher' : 'student';
      switchViewMode();
    });
  }

  // Floating button [+] to open student upload modal
  const fabBtn = document.getElementById('floating-add-btn');
  if (fabBtn) fabBtn.addEventListener('click', openUploadModal);

  // Modal Cancel / Close triggers
  const closeModalBtn = document.getElementById('close-modal-btn');
  if (closeModalBtn) closeModalBtn.addEventListener('click', closeUploadModal);
  
  const cancelUploadBtn = document.getElementById('cancel-upload-btn');
  if (cancelUploadBtn) cancelUploadBtn.addEventListener('click', closeUploadModal);

  // Modal file input trigger
  const modalFileInput = document.getElementById('modal-file-upload');
  if (modalFileInput) {
    modalFileInput.addEventListener('change', handleModalFileChange);
  }

  // Drag and drop listeners
  initDragAndDrop();

  // Student upload submit trigger
  const uploadForm = document.getElementById('upload-form');
  if (uploadForm) uploadForm.addEventListener('submit', handleUploadSubmit);

  // Teacher Admin form submit trigger
  const adminForm = document.getElementById('data-form');
  if (adminForm) adminForm.addEventListener('submit', handleAdminFormSubmit);

  // Reset database trigger
  const resetBtn = document.getElementById('reset-db-btn');
  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      if (confirm("모든 데이터를 기본 설정 상태로 완전히 초기화하시겠습니까?")) {
        resetToDefault();
        showToast("데이터베이스 초기화 완료!");
      }
    });
  }

  // Export CSV trigger
  const exportCsvBtn = document.getElementById('export-csv-btn');
  if (exportCsvBtn) {
    exportCsvBtn.addEventListener('click', exportAdminCSV);
  }
});
