/**
 * 麻将计分系统
 * 支持多玩家管理、四人对局计分、历史记录、统计分析和排行榜
 * 数据通过服务器共享存储
 */

// ===== 数据管理 =====
const PLAYER_ICONS = ['🀀', '🀁', '🀂', '🀃'];
const MEDAL_ICONS = ['🥇', '🥈', '🥉'];

// 内存缓存
let cachedRecords = [];
let cachedPlayers = [];
let dataLoaded = false;

// 当前排行榜模式
let currentRankMode = 'avg';
// 当前编辑的玩家ID
let editingPlayerId = null;
// 新玩家头像临时存储
let newPlayerAvatar = null;

// ===== API 调用函数 =====
const API_BASE = '';  // 同源服务，不需要完整URL

async function fetchRecords() {
    try {
        const response = await fetch(`${API_BASE}/api/records`);
        if (!response.ok) throw new Error('获取记录失败');
        cachedRecords = await response.json();
        return cachedRecords;
    } catch (e) {
        console.error('获取记录失败:', e);
        // 如果API失败，尝试从localStorage读取（兼容离线/旧数据）
        try {
            const data = localStorage.getItem('mahjong_scores');
            cachedRecords = data ? JSON.parse(data) : [];
        } catch (e2) {
            cachedRecords = [];
        }
        return cachedRecords;
    }
}

async function fetchPlayers() {
    try {
        const response = await fetch(`${API_BASE}/api/players`);
        if (!response.ok) throw new Error('获取玩家失败');
        cachedPlayers = await response.json();
        return cachedPlayers;
    } catch (e) {
        console.error('获取玩家失败:', e);
        // 如果API失败，尝试从localStorage读取
        try {
            const data = localStorage.getItem('mahjong_players_db');
            cachedPlayers = data ? JSON.parse(data) : [];
        } catch (e2) {
            cachedPlayers = [];
        }
        return cachedPlayers;
    }
}

async function apiSaveRecords(records) {
    try {
        const response = await fetch(`${API_BASE}/api/records`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(records)
        });
        if (!response.ok) throw new Error('保存记录失败');
        cachedRecords = records;
        return true;
    } catch (e) {
        console.error('保存记录失败:', e);
        showToast('保存失败，请检查网络连接', 'error');
        return false;
    }
}

async function apiAddRecord(record) {
    try {
        const response = await fetch(`${API_BASE}/api/records/add`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(record)
        });
        if (!response.ok) throw new Error('添加记录失败');
        cachedRecords.unshift(record);
        return true;
    } catch (e) {
        console.error('添加记录失败:', e);
        showToast('保存失败，请检查网络连接', 'error');
        return false;
    }
}

async function apiDeleteRecord(id) {
    try {
        const response = await fetch(`${API_BASE}/api/records/${id}`, {
            method: 'DELETE'
        });
        if (!response.ok) throw new Error('删除记录失败');
        cachedRecords = cachedRecords.filter(r => r.id !== id);
        return true;
    } catch (e) {
        console.error('删除记录失败:', e);
        showToast('删除失败，请检查网络连接', 'error');
        return false;
    }
}

async function apiSavePlayers(players) {
    try {
        const response = await fetch(`${API_BASE}/api/players`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(players)
        });
        if (!response.ok) throw new Error('保存玩家失败');
        cachedPlayers = players;
        return true;
    } catch (e) {
        console.error('保存玩家失败:', e);
        showToast('保存失败，请检查网络连接', 'error');
        return false;
    }
}

async function apiAddPlayer(player) {
    try {
        const response = await fetch(`${API_BASE}/api/players/add`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(player)
        });
        const result = await response.json();
        if (!response.ok) {
            showToast(result.error || '添加失败', 'error');
            return false;
        }
        cachedPlayers.push(player);
        return true;
    } catch (e) {
        console.error('添加玩家失败:', e);
        showToast('保存失败，请检查网络连接', 'error');
        return false;
    }
}

async function apiUpdatePlayer(id, updates) {
    try {
        const response = await fetch(`${API_BASE}/api/players/${id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(updates)
        });
        const result = await response.json();
        if (!response.ok) {
            showToast(result.error || '更新失败', 'error');
            return false;
        }
        const index = cachedPlayers.findIndex(p => p.id === id);
        if (index !== -1) {
            cachedPlayers[index] = { ...cachedPlayers[index], ...updates };
        }
        return true;
    } catch (e) {
        console.error('更新玩家失败:', e);
        showToast('保存失败，请检查网络连接', 'error');
        return false;
    }
}

async function apiDeletePlayer(id) {
    try {
        const response = await fetch(`${API_BASE}/api/players/${id}`, {
            method: 'DELETE'
        });
        if (!response.ok) throw new Error('删除玩家失败');
        cachedPlayers = cachedPlayers.filter(p => p.id !== id);
        return true;
    } catch (e) {
        console.error('删除玩家失败:', e);
        showToast('删除失败，请检查网络连接', 'error');
        return false;
    }
}

// ===== 工具函数 =====
function generateId() {
    return 'p_' + Date.now().toString(36) + Math.random().toString(36).substr(2, 5);
}

// 同步版本，使用缓存
function loadRecords() {
    return cachedRecords;
}

function loadPlayers() {
    return cachedPlayers;
}

function getPlayerById(id) {
    return cachedPlayers.find(p => p.id === id);
}

function getPlayerName(id) {
    const player = getPlayerById(id);
    return player ? player.name : '未知玩家';
}

function formatTime(timestamp) {
    const date = new Date(timestamp);
    const month = date.getMonth() + 1;
    const day = date.getDate();
    const hours = date.getHours().toString().padStart(2, '0');
    const minutes = date.getMinutes().toString().padStart(2, '0');
    return `${month}月${day}日 ${hours}:${minutes}`;
}

function showToast(message, type = 'success') {
    const toast = document.getElementById('toast');
    toast.textContent = message;
    toast.className = `toast show ${type}`;
    
    setTimeout(() => {
        toast.className = 'toast';
    }, 2000);
}

// ===== 页面切换 =====
function initNavigation() {
    const navBtns = document.querySelectorAll('.nav-btn');
    const tabContents = document.querySelectorAll('.tab-content');
    
    navBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            const tabName = btn.dataset.tab;
            
            // 更新导航按钮状态
            navBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            
            // 切换内容
            tabContents.forEach(tab => {
                tab.classList.remove('active');
                if (tab.id === `${tabName}-tab`) {
                    tab.classList.add('active');
                }
            });
            
            // 刷新对应页面数据（同时刷新缓存）
            refreshAndRender(tabName);
        });
    });
}

async function refreshAndRender(tabName) {
    // 刷新数据缓存
    await Promise.all([fetchRecords(), fetchPlayers()]);
    
    // 刷新对应页面
    if (tabName === 'record') {
        renderPlayerSelectors();
    } else if (tabName === 'history') {
        renderHistory();
    } else if (tabName === 'stats') {
        renderStats();
    } else if (tabName === 'rank') {
        renderRank();
    } else if (tabName === 'players') {
        renderPlayerList();
    }
}

// ===== 玩家管理 =====
function renderPlayerList() {
    const container = document.getElementById('player-list');
    const players = loadPlayers();
    const records = loadRecords();
    
    if (players.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <span class="empty-icon">👤</span>
                <p>暂无玩家，请添加</p>
            </div>
        `;
        return;
    }
    
    // 计算每个玩家的统计数据
    const playerStats = {};
    records.forEach(record => {
        record.scores.forEach(s => {
            if (!playerStats[s.playerId]) {
                playerStats[s.playerId] = { games: 0, totalScore: 0 };
            }
            playerStats[s.playerId].games++;
            playerStats[s.playerId].totalScore += s.score;
        });
    });
    
    let html = '';
    players.forEach((player, index) => {
        const stats = playerStats[player.id] || { games: 0, totalScore: 0 };
        const avgScore = stats.games > 0 ? (stats.totalScore / stats.games).toFixed(1) : '0.0';
        
        // 判断是否为自定义头像（base64图片）
        const isCustomAvatar = player.avatar && player.avatar.startsWith('data:image');
        const avatarHtml = isCustomAvatar 
            ? `<img class="player-item-avatar custom-avatar" src="${player.avatar}" alt="头像">`
            : `<span class="player-item-avatar">${player.avatar || '👤'}</span>`;
        
        html += `
            <div class="player-item" style="animation-delay: ${index * 0.05}s">
                <div class="player-item-info" onclick="openPlayerProfile('${player.id}')" style="cursor:pointer;">
                    ${avatarHtml}
                    <div class="player-item-details">
                        <span class="player-item-name">${player.name}</span>
                        <span class="player-item-stats">${stats.games}场 · 平均${avgScore > 0 ? '+' : ''}${avgScore}</span>
                    </div>
                </div>
                <div class="player-item-actions">
                    <button class="player-view-btn" onclick="openPlayerProfile('${player.id}')" title="查看数据">📊</button>
                    <button class="player-edit-btn" onclick="editPlayer('${player.id}')" title="编辑">✏️</button>
                    <button class="player-delete-btn" onclick="deletePlayer('${player.id}')" title="删除">🗑️</button>
                </div>
            </div>
        `;
    });
    
    container.innerHTML = html;
}

async function addPlayer() {
    const nameInput = document.getElementById('new-player-name');
    const name = nameInput.value.trim();
    
    if (!name) {
        showToast('请输入玩家名称', 'error');
        return;
    }
    
    const avatars = ['😀', '😎', '🤠', '👨', '👩', '🧑', '👴', '👵', '🦊', '🐱', '🐶', '🐼'];
    const newPlayer = {
        id: generateId(),
        name: name,
        avatar: newPlayerAvatar || avatars[Math.floor(Math.random() * avatars.length)],
        createdAt: Date.now()
    };
    
    const success = await apiAddPlayer(newPlayer);
    
    if (success) {
        nameInput.value = '';
        resetAvatarUpload();
        renderPlayerList();
        renderPlayerSelectors();
        showToast('添加成功', 'success');
    }
}

function resetAvatarUpload() {
    newPlayerAvatar = null;
    const preview = document.getElementById('avatar-preview');
    if (preview) {
        preview.textContent = '📷';
        preview.classList.remove('has-image');
        if (preview.tagName === 'IMG') {
            const container = document.getElementById('avatar-upload');
            container.innerHTML = '<span class="avatar-preview" id="avatar-preview">📷</span><input type="file" id="avatar-input" accept="image/*" hidden>';
            initAvatarUpload();
        }
    }
}

function initAvatarUpload() {
    const avatarUpload = document.getElementById('avatar-upload');
    const avatarInput = document.getElementById('avatar-input');
    
    if (avatarUpload && avatarInput) {
        avatarUpload.addEventListener('click', () => {
            avatarInput.click();
        });
        
        avatarInput.addEventListener('change', (e) => {
            const file = e.target.files[0];
            if (file) {
                handleAvatarUpload(file, 'avatar-preview', (dataUrl) => {
                    newPlayerAvatar = dataUrl;
                });
            }
        });
    }
}

function handleAvatarUpload(file, previewId, callback) {
    if (!file.type.startsWith('image/')) {
        showToast('请选择图片文件', 'error');
        return;
    }
    
    // 限制文件大小（500KB）
    if (file.size > 500 * 1024) {
        showToast('图片过大，请选择小于500KB的图片', 'error');
        return;
    }
    
    const reader = new FileReader();
    reader.onload = (e) => {
        const dataUrl = e.target.result;
        
        // 压缩图片
        compressImage(dataUrl, 100, 100, (compressedDataUrl) => {
            const previewContainer = document.getElementById(previewId);
            if (previewContainer) {
                // 替换为图片元素
                const parentElement = previewContainer.parentElement;
                const img = document.createElement('img');
                img.id = previewId;
                img.className = 'avatar-preview has-image';
                img.src = compressedDataUrl;
                img.alt = '头像预览';
                previewContainer.replaceWith(img);
            }
            
            if (callback) callback(compressedDataUrl);
        });
    };
    reader.readAsDataURL(file);
}

function compressImage(dataUrl, maxWidth, maxHeight, callback) {
    const img = new Image();
    img.onload = () => {
        const canvas = document.createElement('canvas');
        let width = img.width;
        let height = img.height;
        
        // 计算缩放比例
        if (width > height) {
            if (width > maxWidth) {
                height *= maxWidth / width;
                width = maxWidth;
            }
        } else {
            if (height > maxHeight) {
                width *= maxHeight / height;
                height = maxHeight;
            }
        }
        
        canvas.width = width;
        canvas.height = height;
        
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        
        callback(canvas.toDataURL('image/jpeg', 0.8));
    };
    img.src = dataUrl;
}

function editPlayer(id) {
    const player = getPlayerById(id);
    if (!player) return;
    
    editingPlayerId = id;
    
    // 设置弹窗内容
    const modal = document.getElementById('edit-player-modal');
    const nameInput = document.getElementById('edit-player-name');
    const avatarPreview = document.getElementById('edit-avatar-preview');
    
    nameInput.value = player.name;
    
    // 设置头像预览
    const isCustomAvatar = player.avatar && player.avatar.startsWith('data:image');
    if (isCustomAvatar) {
        const img = document.createElement('img');
        img.id = 'edit-avatar-preview';
        img.className = 'avatar-preview has-image';
        img.src = player.avatar;
        img.alt = '头像预览';
        avatarPreview.replaceWith(img);
    } else {
        if (avatarPreview.tagName === 'IMG') {
            const span = document.createElement('span');
            span.id = 'edit-avatar-preview';
            span.className = 'avatar-preview';
            span.textContent = player.avatar || '👤';
            avatarPreview.replaceWith(span);
        } else {
            avatarPreview.textContent = player.avatar || '👤';
            avatarPreview.classList.remove('has-image');
        }
    }
    
    // 显示弹窗
    modal.classList.add('show');
}

async function saveEditPlayer() {
    if (!editingPlayerId) return;
    
    const nameInput = document.getElementById('edit-player-name');
    const avatarPreview = document.getElementById('edit-avatar-preview');
    const trimmedName = nameInput.value.trim();
    
    if (!trimmedName) {
        showToast('名称不能为空', 'error');
        return;
    }
    
    const updates = { name: trimmedName };
    
    // 如果有新头像
    if (avatarPreview.tagName === 'IMG' && avatarPreview.src) {
        updates.avatar = avatarPreview.src;
    }
    
    const success = await apiUpdatePlayer(editingPlayerId, updates);
    
    if (success) {
        closeEditModal();
        renderPlayerList();
        renderPlayerSelectors();
        showToast('修改成功', 'success');
    }
}

function closeEditModal() {
    const modal = document.getElementById('edit-player-modal');
    modal.classList.remove('show');
    editingPlayerId = null;
}

function initEditModal() {
    const modal = document.getElementById('edit-player-modal');
    const cancelBtn = document.getElementById('edit-cancel-btn');
    const confirmBtn = document.getElementById('edit-confirm-btn');
    const editAvatarUpload = document.getElementById('edit-avatar-upload');
    const editAvatarInput = document.getElementById('edit-avatar-input');
    
    if (cancelBtn) {
        cancelBtn.addEventListener('click', closeEditModal);
    }
    
    if (confirmBtn) {
        confirmBtn.addEventListener('click', saveEditPlayer);
    }
    
    // 点击遮罩关闭
    if (modal) {
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                closeEditModal();
            }
        });
    }
    
    // 编辑头像上传
    if (editAvatarUpload && editAvatarInput) {
        editAvatarUpload.addEventListener('click', () => {
            editAvatarInput.click();
        });
        
        editAvatarInput.addEventListener('change', (e) => {
            const file = e.target.files[0];
            if (file) {
                handleAvatarUpload(file, 'edit-avatar-preview', null);
            }
        });
    }
}

async function deletePlayer(id) {
    const player = getPlayerById(id);
    if (!player) return;
    
    // 检查是否有对局记录
    const records = loadRecords();
    const hasRecords = records.some(r => r.scores.some(s => s.playerId === id));
    
    let confirmMsg = `确定删除玩家"${player.name}"吗？`;
    if (hasRecords) {
        confirmMsg += '\n\n⚠️ 该玩家有对局记录，删除后记录中将显示"已删除玩家"';
    }
    
    if (!confirm(confirmMsg)) return;
    
    const success = await apiDeletePlayer(id);
    
    if (success) {
        renderPlayerList();
        renderPlayerSelectors();
        showToast('删除成功', 'success');
    }
}

// 暴露到全局
window.addPlayer = addPlayer;
window.editPlayer = editPlayer;
window.deletePlayer = deletePlayer;

// ===== 录分功能 =====
function renderPlayerSelectors() {
    const players = loadPlayers();
    const selectors = document.querySelectorAll('.player-selector');
    
    selectors.forEach(selector => {
        const currentValue = selector.value;
        let options = '<option value="">选择玩家</option>';
        
        players.forEach(player => {
            // 自定义头像在选择器中显示为👤，因为option不支持图片
            const isCustomAvatar = player.avatar && player.avatar.startsWith('data:image');
            const displayAvatar = isCustomAvatar ? '👤' : player.avatar;
            options += `<option value="${player.id}" ${currentValue === player.id ? 'selected' : ''}>${displayAvatar} ${player.name}</option>`;
        });
        
        selector.innerHTML = options;
    });
    
    // 检查是否有足够的玩家
    const playerCount = document.getElementById('player-count');
    if (playerCount) {
        if (players.length < 4) {
            playerCount.textContent = `需要至少4名玩家（当前${players.length}名）`;
            playerCount.classList.add('warning');
        } else {
            playerCount.textContent = `共${players.length}名玩家可选`;
            playerCount.classList.remove('warning');
        }
    }
}

function initScoreInput() {
    const playerInputs = document.querySelectorAll('.player-input');
    const submitBtn = document.getElementById('submit-score');
    
    playerInputs.forEach((container, index) => {
        const selector = container.querySelector('.player-selector');
        const scoreInput = container.querySelector('.score-input');
        
        // 玩家选择变更时检查重复
        selector.addEventListener('change', () => {
            checkDuplicatePlayers();
        });
        
        // 分数输入验证 - 支持负号
        scoreInput.addEventListener('input', () => {
            // 只允许数字和负号
            let value = scoreInput.value;
            
            // 移除非法字符，只保留数字和负号
            value = value.replace(/[^\d-]/g, '');
            
            // 确保负号只在开头
            if (value.indexOf('-') > 0) {
                value = value.replace(/-/g, '');
            }
            
            // 如果只有负号，保持负号
            if (value === '-') {
                scoreInput.value = '-';
                updateScoreStyle(scoreInput, 0);
                updateTotalSum();
                return;
            }
            
            let numValue = parseInt(value) || 0;
            
            // 限制范围
            if (numValue > 999) numValue = 999;
            if (numValue < -999) numValue = -999;
            
            scoreInput.value = numValue;
            updateScoreStyle(scoreInput, numValue);
            updateTotalSum();
        });
        
        // 聚焦时选中全部文字方便输入
        scoreInput.addEventListener('focus', () => {
            scoreInput.select();
        });
        
        // 失焦时确保值有效
        scoreInput.addEventListener('blur', () => {
            let value = parseInt(scoreInput.value) || 0;
            scoreInput.value = value;
            updateScoreStyle(scoreInput, value);
            updateTotalSum();
        });
    });
    
    // 提交按钮
    submitBtn.addEventListener('click', submitScore);
    
    // 初始化玩家选择器
    renderPlayerSelectors();
}

function checkDuplicatePlayers() {
    const selectors = document.querySelectorAll('.player-selector');
    const selectedIds = [];
    let hasDuplicate = false;
    
    selectors.forEach(selector => {
        selector.classList.remove('error');
        const value = selector.value;
        if (value) {
            if (selectedIds.includes(value)) {
                hasDuplicate = true;
                selector.classList.add('error');
                // 找到之前选中同一玩家的选择器也标红
                selectors.forEach(s => {
                    if (s.value === value) s.classList.add('error');
                });
            }
            selectedIds.push(value);
        }
    });
    
    return hasDuplicate;
}

function updateScoreStyle(input, value) {
    input.classList.remove('positive', 'negative');
    if (value > 0) {
        input.classList.add('positive');
    } else if (value < 0) {
        input.classList.add('negative');
    }
}

function updateTotalSum() {
    const scoreInputs = document.querySelectorAll('.score-input');
    const totalValue = document.getElementById('total-sum');
    const totalStatus = document.getElementById('total-status');
    
    let sum = 0;
    scoreInputs.forEach(input => {
        sum += parseInt(input.value) || 0;
    });
    
    totalValue.textContent = sum;
    
    if (sum === 0) {
        totalValue.classList.remove('error');
        totalStatus.textContent = '✓';
        totalStatus.className = 'total-status valid';
    } else {
        totalValue.classList.add('error');
        totalStatus.textContent = '✗';
        totalStatus.className = 'total-status invalid';
    }
    
    updateSubmitButton();
}

function updateSubmitButton() {
    const submitBtn = document.getElementById('submit-score');
    const selectors = document.querySelectorAll('.player-selector');
    const scoreInputs = document.querySelectorAll('.score-input');
    
    // 检查是否所有玩家都已选择
    let allSelected = true;
    selectors.forEach(s => {
        if (!s.value) allSelected = false;
    });
    
    // 检查是否有重复
    const hasDuplicate = checkDuplicatePlayers();
    
    // 检查总和
    let sum = 0;
    scoreInputs.forEach(input => {
        sum += parseInt(input.value) || 0;
    });
    
    submitBtn.disabled = !allSelected || hasDuplicate || sum !== 0;
}

async function submitScore() {
    const playerInputs = document.querySelectorAll('.player-input');
    const selectors = document.querySelectorAll('.player-selector');
    const scoreInputs = document.querySelectorAll('.score-input');
    const qingtangCheckboxes = document.querySelectorAll('.qingtang-checkbox');
    
    // 检查是否所有玩家都已选择
    let allSelected = true;
    selectors.forEach(s => {
        if (!s.value) allSelected = false;
    });
    
    if (!allSelected) {
        showToast('请选择所有玩家', 'error');
        return;
    }
    
    // 检查是否有重复
    if (checkDuplicatePlayers()) {
        showToast('不能选择重复的玩家', 'error');
        return;
    }
    
    // 检查总和
    let sum = 0;
    scoreInputs.forEach(input => {
        sum += parseInt(input.value) || 0;
    });
    
    if (sum !== 0) {
        showToast('分数总和必须为0', 'error');
        return;
    }
    
    // 收集数据并计算名次
    const scoresData = [];
    playerInputs.forEach((container, index) => {
        const selector = container.querySelector('.player-selector');
        const scoreInput = container.querySelector('.score-input');
        const qingtangCheckbox = container.querySelector('.qingtang-checkbox');
        const xianggongCheckbox = container.querySelector('.xianggong-checkbox');
        const zhahuCheckbox = container.querySelector('.zhahu-checkbox');
        
        scoresData.push({
            playerId: selector.value,
            score: parseInt(scoreInput.value) || 0,
            qingtang: qingtangCheckbox ? qingtangCheckbox.checked : false,
            xianggong: xianggongCheckbox ? xianggongCheckbox.checked : false,
            zhahu: zhahuCheckbox ? zhahuCheckbox.checked : false
        });
    });
    
    // 按分数排序计算名次（相同分数同名次）
    const sortedScores = [...scoresData].sort((a, b) => b.score - a.score);
    let currentRank = 1;
    let prevScore = sortedScores[0].score;
    
    sortedScores.forEach((item, index) => {
        if (index > 0 && item.score < prevScore) {
            currentRank = index + 1;
        }
        // 找到原数组中对应的项并设置名次
        const originalItem = scoresData.find(s => s.playerId === item.playerId);
        originalItem.rank = currentRank;
        prevScore = item.score;
    });
    
    const record = {
        id: Date.now(),
        timestamp: Date.now(),
        scores: scoresData
    };
    
    // 保存数据
    const success = await apiAddRecord(record);
    
    if (success) {
        // 重置分数和特殊选项（保留玩家选择）
        scoreInputs.forEach(input => {
            input.value = 0;
            updateScoreStyle(input, 0);
        });
        qingtangCheckboxes.forEach(cb => {
            cb.checked = false;
        });
        // 重置相公和诈胡选项
        document.querySelectorAll('.xianggong-checkbox').forEach(cb => {
            cb.checked = false;
        });
        document.querySelectorAll('.zhahu-checkbox').forEach(cb => {
            cb.checked = false;
        });
        updateTotalSum();
        
        showToast('录入成功！', 'success');
    }
}

// ===== 历史记录 =====
function renderHistory() {
    const container = document.getElementById('history-list');
    const data = loadRecords();
    
    if (data.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <span class="empty-icon">🀫</span>
                <p>暂无对局记录</p>
            </div>
        `;
        return;
    }
    
    let html = '';
    data.forEach((record, index) => {
        html += `
            <div class="history-item" data-id="${record.id}" style="animation-delay: ${index * 0.05}s">
                <div class="history-header">
                    <span class="history-time">${formatTime(record.timestamp)}</span>
                    <button class="history-delete" onclick="deleteRecord(${record.id})">🗑️</button>
                </div>
                <div class="history-scores">
                    ${record.scores.map((s, i) => {
                        const player = getPlayerById(s.playerId);
                        let displayName;
                        if (player) {
                            const isCustomAvatar = player.avatar && player.avatar.startsWith('data:image');
                            if (isCustomAvatar) {
                                displayName = `<img class="history-avatar" src="${player.avatar}" alt=""> ${player.name}`;
                            } else {
                                displayName = `${player.avatar} ${player.name}`;
                            }
                        } else {
                            displayName = '❌ 已删除';
                        }
                        return `
                            <div class="history-score-item">
                                <span class="history-player-name">${displayName}</span>
                                <span class="history-score ${s.score > 0 ? 'positive' : s.score < 0 ? 'negative' : ''}">${s.score > 0 ? '+' : ''}${s.score}</span>
                            </div>
                        `;
                    }).join('')}
                </div>
            </div>
        `;
    });
    
    container.innerHTML = html;
}

async function deleteRecord(id) {
    if (!confirm('确定删除这条记录吗？')) {
        return;
    }
    
    const success = await apiDeleteRecord(id);
    
    if (success) {
        renderHistory();
        showToast('删除成功', 'success');
    }
}

// 暴露到全局
window.deleteRecord = deleteRecord;

// ===== 统计数据 =====
function renderStats() {
    const container = document.getElementById('stats-container');
    const data = loadRecords();
    const players = loadPlayers();
    
    if (data.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <span class="empty-icon">🀫</span>
                <p>暂无统计数据</p>
            </div>
        `;
        return;
    }
    
    // 统计每个玩家的数据
    const playerStats = {};
    
    data.forEach(record => {
        record.scores.forEach((s) => {
            const playerId = s.playerId;
            if (!playerStats[playerId]) {
                playerStats[playerId] = {
                    playerId: playerId,
                    totalScore: 0,
                    games: 0,
                    maxScore: -Infinity,
                    minScore: Infinity
                };
            }
            
            playerStats[playerId].totalScore += s.score;
            playerStats[playerId].games++;
            playerStats[playerId].maxScore = Math.max(playerStats[playerId].maxScore, s.score);
            playerStats[playerId].minScore = Math.min(playerStats[playerId].minScore, s.score);
        });
    });
    
    // 按总分排序
    const sortedStats = Object.values(playerStats).sort((a, b) => b.totalScore - a.totalScore);
    
    // 渲染统计
    let html = '';
    sortedStats.forEach(stat => {
        const player = getPlayerById(stat.playerId);
        const displayName = player ? player.name : '已删除玩家';
        const avatar = player ? player.avatar : '❌';
        const avgScore = (stat.totalScore / stat.games).toFixed(1);
        const isDeleted = !player;
        
        // 判断是否为自定义头像
        const isCustomAvatar = avatar && avatar.startsWith('data:image');
        const avatarHtml = isCustomAvatar 
            ? `<img class="stats-player-icon custom-avatar" src="${avatar}" alt="头像">`
            : `<span class="stats-player-icon">${avatar}</span>`;
        
        const clickHandler = isDeleted ? '' : `onclick="openPlayerProfile('${stat.playerId}')"`;
        const cursorStyle = isDeleted ? '' : 'style="cursor:pointer;"';
        
        html += `
            <div class="stats-player" ${clickHandler} ${cursorStyle}>
                <div class="stats-player-header">
                    ${avatarHtml}
                    <span class="stats-player-name">${displayName}</span>
                    ${!isDeleted ? '<span class="stats-view-hint">点击查看详情 →</span>' : ''}
                </div>
                <div class="stats-details">
                    <div class="stats-item">
                        <span class="stats-label">总分</span>
                        <span class="stats-value ${stat.totalScore > 0 ? 'positive' : stat.totalScore < 0 ? 'negative' : ''}">${stat.totalScore > 0 ? '+' : ''}${stat.totalScore}</span>
                    </div>
                    <div class="stats-item">
                        <span class="stats-label">场次</span>
                        <span class="stats-value">${stat.games}</span>
                    </div>
                    <div class="stats-item">
                        <span class="stats-label">平均分</span>
                        <span class="stats-value ${avgScore > 0 ? 'positive' : avgScore < 0 ? 'negative' : ''}">${avgScore > 0 ? '+' : ''}${avgScore}</span>
                    </div>
                </div>
            </div>
        `;
    });
    
    container.innerHTML = html;
}

// ===== 排行榜 =====
function initRankTabs() {
    const tabs = document.querySelectorAll('.rank-mode-btn');
    tabs.forEach(tab => {
        tab.addEventListener('click', () => {
            tabs.forEach(t => t.classList.remove('active'));
            tab.classList.add('active');
            currentRankMode = tab.dataset.mode;
            renderRank();
        });
    });
}

function renderRank() {
    const container = document.getElementById('rank-list');
    const data = loadRecords();
    
    if (data.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <span class="empty-icon">🀫</span>
                <p>暂无排行数据</p>
            </div>
        `;
        return;
    }
    
    // 统计每个玩家的数据
    const playerStats = {};
    
    data.forEach(record => {
        record.scores.forEach((s) => {
            const playerId = s.playerId;
            if (!playerStats[playerId]) {
                playerStats[playerId] = {
                    playerId: playerId,
                    totalScore: 0,
                    games: 0
                };
            }
            
            playerStats[playerId].totalScore += s.score;
            playerStats[playerId].games++;
        });
    });
    
    // 计算平均分并根据模式排序
    let ranked = Object.values(playerStats).map(p => ({
        ...p,
        avgScore: p.totalScore / p.games
    }));
    
    // 根据当前模式排序
    switch (currentRankMode) {
        case 'avg':
            ranked.sort((a, b) => b.avgScore - a.avgScore);
            break;
        case 'total':
            ranked.sort((a, b) => b.totalScore - a.totalScore);
            break;
        case 'games':
            ranked.sort((a, b) => b.games - a.games);
            break;
    }
    
    // 渲染排行榜
    let html = '';
    ranked.forEach((stat, index) => {
        const player = getPlayerById(stat.playerId);
        const displayName = player ? player.name : '已删除玩家';
        const avatar = player ? player.avatar : '❌';
        const isDeleted = !player;
        
        // 判断是否为自定义头像
        const isCustomAvatar = avatar && avatar.startsWith('data:image');
        const avatarHtml = isCustomAvatar 
            ? `<img class="rank-avatar custom-avatar" src="${avatar}" alt="头像">`
            : `<div class="rank-avatar">${avatar}</div>`;
        
        const rankClass = index === 0 ? 'first' : index === 1 ? 'second' : index === 2 ? 'third' : '';
        const positionDisplay = index < 3 
            ? `<span class="medal">${MEDAL_ICONS[index]}</span>` 
            : `<span>${index + 1}</span>`;
        
        // 根据模式显示不同的主要数值
        let mainValue, mainValueClass, subInfo;
        switch (currentRankMode) {
            case 'avg':
                mainValue = `${stat.avgScore > 0 ? '+' : ''}${stat.avgScore.toFixed(1)}`;
                mainValueClass = stat.avgScore > 0 ? 'positive' : stat.avgScore < 0 ? 'negative' : '';
                subInfo = `${stat.games} 场对局`;
                break;
            case 'total':
                mainValue = `${stat.totalScore > 0 ? '+' : ''}${stat.totalScore}`;
                mainValueClass = stat.totalScore > 0 ? 'positive' : stat.totalScore < 0 ? 'negative' : '';
                subInfo = `${stat.games} 场对局`;
                break;
            case 'games':
                mainValue = `${stat.games} 场`;
                mainValueClass = '';
                subInfo = `平均 ${stat.avgScore > 0 ? '+' : ''}${stat.avgScore.toFixed(1)}`;
                break;
        }
        
        const clickHandler = isDeleted ? '' : `onclick="openPlayerProfile('${stat.playerId}')"`;
        const cursorStyle = isDeleted ? '' : 'style="cursor:pointer;"';
        
        html += `
            <div class="rank-item ${rankClass}" ${clickHandler} ${cursorStyle}>
                <div class="rank-position ${index < 3 ? 'medal' : ''}">${positionDisplay}</div>
                ${avatarHtml}
                <div class="rank-info">
                    <div class="rank-name">${displayName}</div>
                    <div class="rank-games">${subInfo}</div>
                </div>
                <div class="rank-avg ${mainValueClass}">
                    ${mainValue}
                </div>
            </div>
        `;
    });
    
    container.innerHTML = html;
}

// ===== 玩家个人数据页面 =====
let currentProfilePlayerId = null;

function calculatePlayerStats(playerId) {
    const records = loadRecords();
    const stats = {
        games: 0,
        totalScore: 0,
        maxScore: -Infinity,
        minScore: Infinity,
        ranks: { 1: 0, 2: 0, 3: 0, 4: 0 },
        heiguoziCount: 0, // 黑锅子次数（得分为-50）
        qingtangCount: 0, // 清塘次数
        xianggongCount: 0, // 相公次数
        zhahuCount: 0, // 诈胡次数
        positiveScoreCount: 0 // 得分>0的次数
    };
    
    records.forEach(record => {
        const playerScore = record.scores.find(s => s.playerId === playerId);
        if (playerScore) {
            stats.games++;
            stats.totalScore += playerScore.score;
            stats.maxScore = Math.max(stats.maxScore, playerScore.score);
            stats.minScore = Math.min(stats.minScore, playerScore.score);
            
            // 统计名次（兼容旧数据，如果没有rank字段则重新计算）
            let rank = playerScore.rank;
            if (!rank) {
                // 兼容旧数据：根据分数计算名次
                const sortedScores = [...record.scores].sort((a, b) => b.score - a.score);
                let currentRank = 1;
                let prevScore = sortedScores[0].score;
                for (let i = 0; i < sortedScores.length; i++) {
                    if (i > 0 && sortedScores[i].score < prevScore) {
                        currentRank = i + 1;
                    }
                    if (sortedScores[i].playerId === playerId) {
                        rank = currentRank;
                        break;
                    }
                    prevScore = sortedScores[i].score;
                }
            }
            if (rank >= 1 && rank <= 4) {
                stats.ranks[rank]++;
            }
            
            // 黑锅子统计
            if (playerScore.score === -50) {
                stats.heiguoziCount++;
            }
            
            // 清塘统计
            if (playerScore.qingtang) {
                stats.qingtangCount++;
            }
            
            // 相公统计
            if (playerScore.xianggong) {
                stats.xianggongCount++;
            }
            
            // 诈胡统计
            if (playerScore.zhahu) {
                stats.zhahuCount++;
            }
            
            // 得分>0统计
            if (playerScore.score > 0) {
                stats.positiveScoreCount++;
            }
        }
    });
    
    // 处理没有数据的情况
    if (stats.games === 0) {
        stats.maxScore = 0;
        stats.minScore = 0;
    }
    
    return stats;
}

function calculateRadarData(stats) {
    if (stats.games === 0) {
        return { attack: 0, defense: 0, firepower: 50, stability: 0, skill: 50 };
    }
    
    // 进攻：一位率 (0-100)
    const attack = (stats.ranks[1] / stats.games) * 100;
    
    // 防守：得分>0的比例 (0-100)
    const defense = (stats.positiveScoreCount / stats.games) * 100;
    
    // 火力：平均分 (映射到0-100，假设-50到+100的范围)
    const avgScore = stats.totalScore / stats.games;
    const firepower = Math.max(0, Math.min(100, (avgScore + 50) / 1.5));
    
    // 稳定：一位和二位的比例 (0-100)
    const stability = ((stats.ranks[1] + stats.ranks[2]) / stats.games) * 100;
    
    // 技术：与平均顺位负相关
    // 平均顺位范围 1-4，越小越好
    const avgRank = (stats.ranks[1] * 1 + stats.ranks[2] * 2 + stats.ranks[3] * 3 + stats.ranks[4] * 4) / stats.games;
    const skill = Math.max(0, Math.min(100, (4 - avgRank) / 3 * 100));
    
    return { attack, defense, firepower, stability, skill };
}

function drawRadarChart(canvasId, data) {
    const canvas = document.getElementById(canvasId);
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    const width = canvas.width;
    const height = canvas.height;
    const centerX = width / 2;
    const centerY = height / 2;
    const maxRadius = Math.min(width, height) / 2 - 30;
    
    // 清空画布
    ctx.clearRect(0, 0, width, height);
    
    // 五个维度
    const labels = ['进攻', '防守', '火力', '稳定', '技术'];
    const values = [data.attack, data.defense, data.firepower, data.stability, data.skill];
    const angleStep = (Math.PI * 2) / 5;
    const startAngle = -Math.PI / 2; // 从顶部开始
    
    // 绘制背景网格
    ctx.strokeStyle = 'rgba(168, 196, 176, 0.3)';
    ctx.lineWidth = 1;
    
    for (let level = 1; level <= 5; level++) {
        const radius = (maxRadius / 5) * level;
        ctx.beginPath();
        for (let i = 0; i <= 5; i++) {
            const angle = startAngle + angleStep * i;
            const x = centerX + Math.cos(angle) * radius;
            const y = centerY + Math.sin(angle) * radius;
            if (i === 0) {
                ctx.moveTo(x, y);
            } else {
                ctx.lineTo(x, y);
            }
        }
        ctx.closePath();
        ctx.stroke();
    }
    
    // 绘制轴线
    ctx.strokeStyle = 'rgba(168, 196, 176, 0.5)';
    for (let i = 0; i < 5; i++) {
        const angle = startAngle + angleStep * i;
        ctx.beginPath();
        ctx.moveTo(centerX, centerY);
        ctx.lineTo(
            centerX + Math.cos(angle) * maxRadius,
            centerY + Math.sin(angle) * maxRadius
        );
        ctx.stroke();
    }
    
    // 绘制数据区域
    ctx.fillStyle = 'rgba(212, 168, 83, 0.3)';
    ctx.strokeStyle = 'rgba(212, 168, 83, 0.8)';
    ctx.lineWidth = 2;
    
    ctx.beginPath();
    for (let i = 0; i < 5; i++) {
        const angle = startAngle + angleStep * i;
        const value = values[i] / 100; // 归一化到0-1
        const radius = maxRadius * value;
        const x = centerX + Math.cos(angle) * radius;
        const y = centerY + Math.sin(angle) * radius;
        
        if (i === 0) {
            ctx.moveTo(x, y);
        } else {
            ctx.lineTo(x, y);
        }
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    
    // 绘制数据点
    ctx.fillStyle = 'rgba(212, 168, 83, 1)';
    for (let i = 0; i < 5; i++) {
        const angle = startAngle + angleStep * i;
        const value = values[i] / 100;
        const radius = maxRadius * value;
        const x = centerX + Math.cos(angle) * radius;
        const y = centerY + Math.sin(angle) * radius;
        
        ctx.beginPath();
        ctx.arc(x, y, 4, 0, Math.PI * 2);
        ctx.fill();
    }
    
    // 绘制标签
    ctx.fillStyle = '#f5f0e6';
    ctx.font = '12px "Noto Serif SC", serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    
    for (let i = 0; i < 5; i++) {
        const angle = startAngle + angleStep * i;
        const labelRadius = maxRadius + 20;
        const x = centerX + Math.cos(angle) * labelRadius;
        const y = centerY + Math.sin(angle) * labelRadius;
        
        ctx.fillText(labels[i], x, y);
    }
}

function openPlayerProfile(playerId) {
    const player = getPlayerById(playerId);
    if (!player) return;
    
    currentProfilePlayerId = playerId;
    const modal = document.getElementById('player-profile-modal');
    const avatarEl = document.getElementById('profile-avatar');
    const nameEl = document.getElementById('profile-name');
    
    // 设置头像和名字
    const isCustomAvatar = player.avatar && player.avatar.startsWith('data:image');
    if (isCustomAvatar) {
        avatarEl.innerHTML = `<img src="${player.avatar}" alt="头像" style="width:100%;height:100%;border-radius:50%;object-fit:cover;">`;
    } else {
        avatarEl.innerHTML = player.avatar || '👤';
    }
    nameEl.textContent = player.name;
    
    // 计算统计数据
    const stats = calculatePlayerStats(playerId);
    
    // 填充基础统计
    document.getElementById('profile-games').textContent = stats.games;
    
    const totalEl = document.getElementById('profile-total');
    totalEl.textContent = stats.totalScore > 0 ? `+${stats.totalScore}` : stats.totalScore;
    totalEl.className = 'profile-stat-value ' + (stats.totalScore > 0 ? 'positive' : stats.totalScore < 0 ? 'negative' : '');
    
    const avgScore = stats.games > 0 ? (stats.totalScore / stats.games).toFixed(1) : '0.0';
    const avgEl = document.getElementById('profile-avg');
    avgEl.textContent = avgScore > 0 ? `+${avgScore}` : avgScore;
    avgEl.className = 'profile-stat-value ' + (avgScore > 0 ? 'positive' : avgScore < 0 ? 'negative' : '');
    
    const maxEl = document.getElementById('profile-max');
    maxEl.textContent = stats.maxScore > 0 ? `+${stats.maxScore}` : stats.maxScore;
    maxEl.className = 'profile-stat-value ' + (stats.maxScore > 0 ? 'positive' : '');
    
    const minEl = document.getElementById('profile-min');
    minEl.textContent = stats.minScore;
    minEl.className = 'profile-stat-value ' + (stats.minScore < 0 ? 'negative' : '');
    
    // 填充名次分布
    for (let i = 1; i <= 4; i++) {
        const percent = stats.games > 0 ? (stats.ranks[i] / stats.games * 100).toFixed(1) : 0;
        document.getElementById(`rank-bar-${i}`).style.width = `${percent}%`;
        document.getElementById(`rank-percent-${i}`).textContent = `${percent}%`;
    }
    
    // 填充特殊统计
    const heiguoziPercent = stats.games > 0 ? (stats.heiguoziCount / stats.games * 100).toFixed(1) : 0;
    document.getElementById('profile-heiguozi').textContent = `${stats.heiguoziCount}次 (${heiguoziPercent}%)`;
    
    const qingtangPercent = stats.games > 0 ? (stats.qingtangCount / stats.games * 100).toFixed(1) : 0;
    document.getElementById('profile-qingtang').textContent = `${stats.qingtangCount}次 (${qingtangPercent}%)`;
    
    const xianggongPercent = stats.games > 0 ? (stats.xianggongCount / stats.games * 100).toFixed(1) : 0;
    document.getElementById('profile-xianggong').textContent = `${stats.xianggongCount}次 (${xianggongPercent}%)`;
    
    const zhahuPercent = stats.games > 0 ? (stats.zhahuCount / stats.games * 100).toFixed(1) : 0;
    document.getElementById('profile-zhahu').textContent = `${stats.zhahuCount}次 (${zhahuPercent}%)`;
    
    // 绘制五维图
    const radarData = calculateRadarData(stats);
    setTimeout(() => {
        drawRadarChart('radar-chart', radarData);
    }, 100);
    
    // 显示弹窗
    modal.classList.add('show');
}

function closePlayerProfile() {
    const modal = document.getElementById('player-profile-modal');
    modal.classList.remove('show');
    currentProfilePlayerId = null;
}

function initPlayerProfileModal() {
    const modal = document.getElementById('player-profile-modal');
    const closeBtn = document.getElementById('profile-close-btn');
    
    if (closeBtn) {
        closeBtn.addEventListener('click', closePlayerProfile);
    }
    
    if (modal) {
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                closePlayerProfile();
            }
        });
    }
}

// 暴露到全局
window.openPlayerProfile = openPlayerProfile;

// ===== 初始化 =====
async function initApp() {
    // 显示加载状态
    showToast('正在加载数据...', 'success');
    
    // 加载数据到缓存
    await Promise.all([fetchRecords(), fetchPlayers()]);
    dataLoaded = true;
    
    // 初始化各功能模块
    initNavigation();
    initScoreInput();
    initRankTabs();
    initAvatarUpload();
    initEditModal();
    initPlayerProfileModal();
    updateTotalSum();
    
    // 添加玩家按钮事件
    const addPlayerBtn = document.getElementById('add-player-btn');
    if (addPlayerBtn) {
        addPlayerBtn.addEventListener('click', addPlayer);
    }
    
    // 回车添加玩家
    const newPlayerInput = document.getElementById('new-player-name');
    if (newPlayerInput) {
        newPlayerInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                addPlayer();
            }
        });
    }
    
    // 注册 Service Worker（如果支持）
    if ('serviceWorker' in navigator) {
        navigator.serviceWorker.register('sw.js').catch(err => {
            console.log('Service Worker 注册失败:', err);
        });
    }
    
    showToast('数据加载完成', 'success');
}

document.addEventListener('DOMContentLoaded', initApp);
