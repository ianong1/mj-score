/**
 * 麻将计分系统 - 后端服务器
 * 提供数据共享存储功能
 */

const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// 数据文件路径
const DATA_DIR = path.join(__dirname, 'data');
const RECORDS_FILE = path.join(DATA_DIR, 'records.json');
const PLAYERS_FILE = path.join(DATA_DIR, 'players.json');

// 确保数据目录存在
if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
}

// 初始化数据文件
function initDataFile(filePath, defaultValue = []) {
    if (!fs.existsSync(filePath)) {
        fs.writeFileSync(filePath, JSON.stringify(defaultValue, null, 2), 'utf-8');
    }
}

initDataFile(RECORDS_FILE, []);
initDataFile(PLAYERS_FILE, []);

// 中间件
app.use(express.json({ limit: '10mb' })); // 支持较大的请求体（用于头像图片）
app.use(express.static(__dirname)); // 提供静态文件服务

// CORS 支持（如果需要跨域访问）
app.use((req, res, next) => {
    res.header('Access-Control-Allow-Origin', '*');
    res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
    res.header('Access-Control-Allow-Headers', 'Content-Type');
    if (req.method === 'OPTIONS') {
        return res.sendStatus(200);
    }
    next();
});

// 读取数据文件
function readData(filePath) {
    try {
        const data = fs.readFileSync(filePath, 'utf-8');
        return JSON.parse(data);
    } catch (e) {
        console.error(`读取文件失败 ${filePath}:`, e);
        return [];
    }
}

// 写入数据文件
function writeData(filePath, data) {
    try {
        fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf-8');
        return true;
    } catch (e) {
        console.error(`写入文件失败 ${filePath}:`, e);
        return false;
    }
}

// ===== API 路由 =====

// 获取所有对局记录
app.get('/api/records', (req, res) => {
    const records = readData(RECORDS_FILE);
    res.json(records);
});

// 保存所有对局记录
app.post('/api/records', (req, res) => {
    const records = req.body;
    if (writeData(RECORDS_FILE, records)) {
        res.json({ success: true });
    } else {
        res.status(500).json({ success: false, error: '保存失败' });
    }
});

// 添加单条对局记录
app.post('/api/records/add', (req, res) => {
    const record = req.body;
    const records = readData(RECORDS_FILE);
    records.unshift(record);
    if (writeData(RECORDS_FILE, records)) {
        res.json({ success: true });
    } else {
        res.status(500).json({ success: false, error: '保存失败' });
    }
});

// 删除单条对局记录
app.delete('/api/records/:id', (req, res) => {
    const id = parseInt(req.params.id);
    let records = readData(RECORDS_FILE);
    records = records.filter(r => r.id !== id);
    if (writeData(RECORDS_FILE, records)) {
        res.json({ success: true });
    } else {
        res.status(500).json({ success: false, error: '删除失败' });
    }
});

// 获取所有玩家
app.get('/api/players', (req, res) => {
    const players = readData(PLAYERS_FILE);
    res.json(players);
});

// 保存所有玩家
app.post('/api/players', (req, res) => {
    const players = req.body;
    if (writeData(PLAYERS_FILE, players)) {
        res.json({ success: true });
    } else {
        res.status(500).json({ success: false, error: '保存失败' });
    }
});

// 添加单个玩家
app.post('/api/players/add', (req, res) => {
    const player = req.body;
    const players = readData(PLAYERS_FILE);
    
    // 检查是否重名
    if (players.some(p => p.name === player.name)) {
        return res.status(400).json({ success: false, error: '该玩家已存在' });
    }
    
    players.push(player);
    if (writeData(PLAYERS_FILE, players)) {
        res.json({ success: true });
    } else {
        res.status(500).json({ success: false, error: '保存失败' });
    }
});

// 更新玩家信息
app.put('/api/players/:id', (req, res) => {
    const id = req.params.id;
    const updates = req.body;
    let players = readData(PLAYERS_FILE);
    
    // 检查是否与其他玩家重名
    if (updates.name && players.some(p => p.name === updates.name && p.id !== id)) {
        return res.status(400).json({ success: false, error: '该名称已被使用' });
    }
    
    const index = players.findIndex(p => p.id === id);
    if (index !== -1) {
        players[index] = { ...players[index], ...updates };
        if (writeData(PLAYERS_FILE, players)) {
            res.json({ success: true });
        } else {
            res.status(500).json({ success: false, error: '保存失败' });
        }
    } else {
        res.status(404).json({ success: false, error: '玩家不存在' });
    }
});

// 删除玩家
app.delete('/api/players/:id', (req, res) => {
    const id = req.params.id;
    let players = readData(PLAYERS_FILE);
    players = players.filter(p => p.id !== id);
    if (writeData(PLAYERS_FILE, players)) {
        res.json({ success: true });
    } else {
        res.status(500).json({ success: false, error: '删除失败' });
    }
});

// 默认路由 - 返回首页
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

// 启动服务器
app.listen(PORT, () => {
    console.log(`🀄 麻将计分系统服务器已启动`);
    console.log(`📍 访问地址: http://localhost:${PORT}`);
    console.log(`📁 数据存储: ${DATA_DIR}`);
});

