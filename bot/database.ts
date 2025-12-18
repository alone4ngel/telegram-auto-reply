import initSqlJs from 'sql.js';
import fs from 'fs';

const DB_PATH = process.env.DB_PATH || './bot.db';
export let db: any;

export async function initDatabase() {
  const SQL = await initSqlJs({
    locateFile: (file) => `./node_modules/sql.js/dist/${file}`
  });
  
  if (fs.existsSync(DB_PATH)) {
    const buffer = fs.readFileSync(DB_PATH);
    db = new SQL.Database(buffer);
    
    // Миграция: добавляем discussion_group_id если его нет
    try {
      db.run('ALTER TABLE channels ADD COLUMN discussion_group_id INTEGER');
      saveDatabase();
    } catch (e) {
      // Игнорируем если колонка уже есть
    }
    
    // Миграция: добавляем таблицу button_clicks если её нет
    try {
      db.run(`
        CREATE TABLE IF NOT EXISTS button_clicks (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          button_id INTEGER NOT NULL,
          clicked_at INTEGER NOT NULL
        )
      `);
      saveDatabase();
    } catch (e) {
      // Игнорируем если таблица уже есть
    }
  } else {
    db = new SQL.Database();
    
    db.run(`
      CREATE TABLE admins (
        user_id INTEGER PRIMARY KEY
      )
    `);
    
db.run(`
        CREATE TABLE channels (
          group_id INTEGER PRIMARY KEY,
          channel_id INTEGER NOT NULL,
          channel_name TEXT NOT NULL,
          discussion_group_id INTEGER
        )
      `);
    
      db.run(`
        CREATE TABLE auto_replies (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          group_id INTEGER NOT NULL,
          reply_text TEXT NOT NULL,
          FOREIGN KEY (group_id) REFERENCES channels(group_id)
        )
      `);
      
      db.run(`
        CREATE TABLE content (
          id INTEGER PRIMARY KEY,
          message_text TEXT,
          media_file_id TEXT,
          media_type TEXT
        )
      `);
      
      db.run(`
        CREATE TABLE buttons (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          button_text TEXT NOT NULL,
          button_url TEXT NOT NULL
        )
      `);
      
      db.run(`
        CREATE TABLE stats (
          id INTEGER PRIMARY KEY,
          message_count INTEGER DEFAULT 0
        )
      `);
      
      db.run(`
        CREATE TABLE button_clicks (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          button_id INTEGER NOT NULL,
          clicked_at INTEGER NOT NULL
        )
      `);
      
      db.run('INSERT INTO content (id, message_text) VALUES (1, "Сообщение от бота")');
      db.run('INSERT INTO buttons (button_text, button_url) VALUES ("Кнопка 1", "https://example.com")');
      db.run('INSERT INTO buttons (button_text, button_url) VALUES ("Кнопка 2", "https://example.com")');
      db.run('INSERT INTO stats (id, message_count) VALUES (1, 0)');
    
    const adminIds = process.env.ADMIN_IDS?.split(',').map(Number) || [];
    adminIds.forEach(id => {
      db.run('INSERT INTO admins (user_id) VALUES (?)', [id]);
    });
    
    saveDatabase();
  }
}

export function saveDatabase() {
  const data = db.export();
  fs.writeFileSync(DB_PATH, Buffer.from(data));
}

export function isAdmin(userId: number) {
  const stmt = db.prepare('SELECT user_id FROM admins WHERE user_id = ?');
  stmt.bind([userId]);
  const hasRows = stmt.step();
  stmt.free();
  return hasRows;
}

export function getChannel(chatId: number) {
  const stmt = db.prepare('SELECT * FROM channels WHERE group_id = ? OR discussion_group_id = ?');
  stmt.bind([chatId, chatId]);
  if (stmt.step()) {
    const row = stmt.getAsObject();
    stmt.free();
    return row;
  }
  stmt.free();
  return null;
}

export function getChannelByChannelId(channelId: number) {
  const stmt = db.prepare('SELECT * FROM channels WHERE channel_id = ?');
  stmt.bind([channelId]);
  if (stmt.step()) {
    const row = stmt.getAsObject();
    stmt.free();
    return row;
  }
  stmt.free();
  return null;
}

export function setChannel(channelId: number, channelName: string, groupId: number) {
  db.run('INSERT OR REPLACE INTO channels (group_id, channel_id, channel_name) VALUES (?, ?, ?)', 
    [groupId, channelId, channelName]);
  saveDatabase();
}

export function setDiscussionGroup(channelId: number, discussionGroupId: number) {
  db.run('UPDATE channels SET discussion_group_id = ? WHERE channel_id = ?', 
    [discussionGroupId, channelId]);
  saveDatabase();
}

export function getDiscussionGroup(channelId: number): number | null {
  const stmt = db.prepare('SELECT discussion_group_id FROM channels WHERE channel_id = ?');
  stmt.bind([channelId]);
  if (stmt.step()) {
    const row = stmt.getAsObject();
    stmt.free();
    return row.discussion_group_id as number | null;
  }
  stmt.free();
  return null;
}

export function removeChannel(groupId: number) {
  db.run('DELETE FROM channels WHERE group_id = ?', [groupId]);
  db.run('DELETE FROM auto_replies WHERE group_id = ?', [groupId]);
  saveDatabase();
}

export function getAutoReply(groupId: number) {
  const stmt = db.prepare('SELECT reply_text FROM auto_replies WHERE group_id = ?');
  stmt.bind([groupId]);
  if (stmt.step()) {
    const row = stmt.getAsObject();
    stmt.free();
    return row.reply_text as string;
  }
  stmt.free();
  return null;
}

export function setAutoReply(groupId: number, replyText: string) {
  db.run('DELETE FROM auto_replies WHERE group_id = ?', [groupId]);
  db.run('INSERT INTO auto_replies (group_id, reply_text) VALUES (?, ?)', [groupId, replyText]);
  saveDatabase();
}

export function getContent() {
  const stmt = db.prepare('SELECT * FROM content WHERE id = 1');
  stmt.bind([]);
  if (stmt.step()) {
    const row = stmt.getAsObject();
    stmt.free();
    return row;
  }
  stmt.free();
  return null;
}

export function setContent(messageText: string, mediaFileId?: string, mediaType?: string) {
  db.run('UPDATE content SET message_text = ?, media_file_id = ?, media_type = ? WHERE id = 1',
    [messageText, mediaFileId || null, mediaType || null]);
  saveDatabase();
}

export function getButtons() {
  const stmt = db.prepare('SELECT * FROM buttons');
  stmt.bind([]);
  const buttons = [];
  while (stmt.step()) {
    buttons.push(stmt.getAsObject());
  }
  stmt.free();
  return buttons;
}

export function setButton(id: number, buttonText: string, buttonUrl: string) {
  db.run('UPDATE buttons SET button_text = ?, button_url = ? WHERE id = ?',
    [buttonText, buttonUrl, id]);
  saveDatabase();
}

export function incrementMessageCount() {
  db.run('UPDATE stats SET message_count = message_count + 1 WHERE id = 1');
  saveDatabase();
}

export function getMessageCount() {
  const stmt = db.prepare('SELECT message_count FROM stats WHERE id = 1');
  stmt.bind([]);
  if (stmt.step()) {
    const row = stmt.getAsObject();
    stmt.free();
    return row.message_count as number;
  }
  stmt.free();
  return 0;
}

export function getAllChannels() {
  const stmt = db.prepare('SELECT * FROM channels');
  stmt.bind([]);
  const channels = [];
  while (stmt.step()) {
    channels.push(stmt.getAsObject());
  }
  stmt.free();
  return channels;
}

export function recordButtonClick(buttonId: number) {
  db.run('INSERT INTO button_clicks (button_id, clicked_at) VALUES (?, ?)', [buttonId, Date.now()]);
  saveDatabase();
}

export function getButtonClickStats() {
  const now = Date.now();
  const dayAgo = now - 24 * 60 * 60 * 1000;
  const weekAgo = now - 7 * 24 * 60 * 60 * 1000;
  const monthAgo = now - 30 * 24 * 60 * 60 * 1000;

  const buttons = getButtons();
  const stats: any[] = [];

  for (const btn of buttons) {
    const stmtTotal = db.prepare('SELECT COUNT(*) as cnt FROM button_clicks WHERE button_id = ?');
    stmtTotal.bind([btn.id]);
    stmtTotal.step();
    const total = stmtTotal.getAsObject().cnt || 0;
    stmtTotal.free();

    const stmtDay = db.prepare('SELECT COUNT(*) as cnt FROM button_clicks WHERE button_id = ? AND clicked_at >= ?');
    stmtDay.bind([btn.id, dayAgo]);
    stmtDay.step();
    const day = stmtDay.getAsObject().cnt || 0;
    stmtDay.free();

    const stmtWeek = db.prepare('SELECT COUNT(*) as cnt FROM button_clicks WHERE button_id = ? AND clicked_at >= ?');
    stmtWeek.bind([btn.id, weekAgo]);
    stmtWeek.step();
    const week = stmtWeek.getAsObject().cnt || 0;
    stmtWeek.free();

    const stmtMonth = db.prepare('SELECT COUNT(*) as cnt FROM button_clicks WHERE button_id = ? AND clicked_at >= ?');
    stmtMonth.bind([btn.id, monthAgo]);
    stmtMonth.step();
    const month = stmtMonth.getAsObject().cnt || 0;
    stmtMonth.free();

    stats.push({
      buttonId: btn.id,
      buttonText: btn.button_text,
      total,
      day,
      week,
      month
    });
  }

  return stats;
}
