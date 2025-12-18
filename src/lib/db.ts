import initSqlJs from 'sql.js';
import fs from 'fs';
import path from 'path';

const DB_PATH = process.env.DB_PATH || './bot.db';
let db: any;

export async function getDb() {
  if (db) return db;

  const SQL = await initSqlJs({
    locateFile: (file) => path.join(process.cwd(), 'node_modules', 'sql.js', 'dist', file)
  });
  
  if (fs.existsSync(DB_PATH)) {
    const buffer = fs.readFileSync(DB_PATH);
    db = new SQL.Database(buffer);
  } else {
    db = new SQL.Database();
  }
  return db;
}

export function saveDb(database: any) {
  const data = database.export();
  fs.writeFileSync(DB_PATH, Buffer.from(data));
}

export async function getStats() {
  const database = await getDb();
  const stmt = database.prepare('SELECT message_count FROM stats WHERE id = 1');
  let count = 0;
  if (stmt.step()) {
    count = stmt.getAsObject().message_count;
  }
  stmt.free();
  
  const channels = await getAllChannels();
  return {
    totalMessages: count,
    activeNodes: channels.length,
    uptime: '100%'
  };
}

export async function getAllChannels() {
  const database = await getDb();
  const stmt = database.prepare('SELECT * FROM channels');
  const result = [];
  while (stmt.step()) {
    result.push(stmt.getAsObject());
  }
  stmt.free();
  return result;
}

export async function getAutoReplies() {
  const database = await getDb();
  const stmt = database.prepare('SELECT * FROM auto_replies');
  const result = [];
  while (stmt.step()) {
    result.push(stmt.getAsObject());
  }
  stmt.free();
  return result;
}

export async function updateAutoReply(groupId: number, replyText: string) {
  const database = await getDb();
  database.run('DELETE FROM auto_replies WHERE group_id = ?', [groupId]);
  database.run('INSERT INTO auto_replies (group_id, reply_text) VALUES (?, ?)', [groupId, replyText]);
  saveDb(database);
}

export async function getContent() {
  const database = await getDb();
  const stmt = database.prepare('SELECT * FROM content WHERE id = 1');
  if (stmt.step()) {
    const row = stmt.getAsObject();
    stmt.free();
    return row;
  }
  stmt.free();
  return null;
}

export async function updateContent(text: string) {
  const database = await getDb();
  database.run('UPDATE content SET message_text = ? WHERE id = 1', [text]);
  saveDb(database);
}

export async function getButtons() {
  const database = await getDb();
  const stmt = database.prepare('SELECT * FROM buttons');
  const result = [];
  while (stmt.step()) {
    result.push(stmt.getAsObject());
  }
  stmt.free();
  return result;
}

export async function updateButton(id: number, text: string, url: string) {
  const database = await getDb();
  database.run('UPDATE buttons SET button_text = ?, button_url = ? WHERE id = ?', [text, url, id]);
  saveDb(database);
}

export async function updateMedia(fileId: string, type: string) {
  const database = await getDb();
  database.run('UPDATE content SET media_file_id = ?, media_type = ? WHERE id = 1', [fileId, type]);
  saveDb(database);
}

export async function removeChannel(groupId: number) {
  const database = await getDb();
  database.run('DELETE FROM channels WHERE group_id = ?', [groupId]);
  database.run('DELETE FROM auto_replies WHERE group_id = ?', [groupId]);
  saveDb(database);
}

export async function updateDiscussionGroup(channelId: number, discussionGroupId: number) {
  const database = await getDb();
  database.run('UPDATE channels SET discussion_group_id = ? WHERE channel_id = ?', [discussionGroupId, channelId]);
  saveDb(database);
}

export async function addChannel(groupId: number, channelId: number, channelName: string) {
  const database = await getDb();
  database.run('INSERT OR REPLACE INTO channels (group_id, channel_id, channel_name) VALUES (?, ?, ?)', [groupId, channelId, channelName]);
  saveDb(database);
}

export async function getButtonClickStats() {
  const database = await getDb();
  const now = Date.now();
  const dayAgo = now - 24 * 60 * 60 * 1000;
  const weekAgo = now - 7 * 24 * 60 * 60 * 1000;
  const monthAgo = now - 30 * 24 * 60 * 60 * 1000;

  const buttons = await getButtons();
  const stats: any[] = [];

  for (const btn of buttons) {
    let total = 0, day = 0, week = 0, month = 0;
    
    try {
      const stmtTotal = database.prepare('SELECT COUNT(*) as cnt FROM button_clicks WHERE button_id = ?');
      stmtTotal.bind([btn.id]);
      if (stmtTotal.step()) total = stmtTotal.getAsObject().cnt || 0;
      stmtTotal.free();

      const stmtDay = database.prepare('SELECT COUNT(*) as cnt FROM button_clicks WHERE button_id = ? AND clicked_at >= ?');
      stmtDay.bind([btn.id, dayAgo]);
      if (stmtDay.step()) day = stmtDay.getAsObject().cnt || 0;
      stmtDay.free();

      const stmtWeek = database.prepare('SELECT COUNT(*) as cnt FROM button_clicks WHERE button_id = ? AND clicked_at >= ?');
      stmtWeek.bind([btn.id, weekAgo]);
      if (stmtWeek.step()) week = stmtWeek.getAsObject().cnt || 0;
      stmtWeek.free();

      const stmtMonth = database.prepare('SELECT COUNT(*) as cnt FROM button_clicks WHERE button_id = ? AND clicked_at >= ?');
      stmtMonth.bind([btn.id, monthAgo]);
      if (stmtMonth.step()) month = stmtMonth.getAsObject().cnt || 0;
      stmtMonth.free();
    } catch (e) {
      // Table might not exist
    }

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

export async function recordButtonClick(buttonId: number) {
  const database = await getDb();
  const timestamp = Date.now();
  console.log(`📊 Recording click: buttonId=${buttonId}, timestamp=${timestamp}`);
  database.run('INSERT INTO button_clicks (button_id, clicked_at) VALUES (?, ?)', [buttonId, timestamp]);
  saveDb(database);
  console.log(`✅ Click saved to DB`);
}
