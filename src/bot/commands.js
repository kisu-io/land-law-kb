import { query } from '../rag/index.js';
import { listDocuments, findByDocNumber, getStats } from '../db/documents.js';
import { formatAnswer, formatDocumentCard } from './formatting.js';
import { logger } from '../utils/logger.js';

// Per-user rate limiting (in-memory)
const rateLimits = new Map();
const RATE_LIMIT_MS = 5000;

function isRateLimited(userId) {
  const last = rateLimits.get(userId);
  if (last && Date.now() - last < RATE_LIMIT_MS) return true;
  rateLimits.set(userId, Date.now());
  return false;
}

export async function handleCommand(text, userId) {
  const trimmed = text.trim();

  if (trimmed === '/start' || trimmed === '/help') {
    return [HELP_TEXT];
  }

  if (trimmed === '/thongke') {
    return [await handleStats()];
  }

  if (trimmed === '/moinhat') {
    return await handleRecent();
  }

  const hoiMatch = trimmed.match(/^\/hoi\s+(.+)$/si);
  if (hoiMatch) {
    if (isRateLimited(userId)) return ['⏳ Vui lòng chờ 5 giây giữa các câu hỏi.'];
    return await handleAsk(hoiMatch[1], userId);
  }

  const timMatch = trimmed.match(/^\/tim\s+(.+)$/si);
  if (timMatch) {
    return await handleSearch(timMatch[1]);
  }

  const vanbanMatch = trimmed.match(/^\/vanban\s+(.+)$/si);
  if (vanbanMatch) {
    return await handleDocLookup(vanbanMatch[1]);
  }

  return ['❓ Lệnh không hợp lệ. Gõ /help để xem danh sách lệnh.'];
}

async function handleAsk(question, userId) {
  try {
    const { answer, sources } = await query(question, { channel: 'telegram', userId: String(userId) });
    return formatAnswer(answer, sources);
  } catch (err) {
    logger.error('Bot ask error', { error: err.message });
    return ['❌ Có lỗi xảy ra khi xử lý câu hỏi. Vui lòng thử lại sau.'];
  }
}

async function handleSearch(keywords) {
  const { documents } = listDocuments({ q: keywords, limit: 5 });
  if (documents.length === 0) return [`🔍 Không tìm thấy văn bản nào cho: "${keywords}"`];

  const header = `🔍 Tìm thấy ${documents.length} văn bản cho "<b>${keywords}</b>":\n`;
  const items = documents.map((d, i) => {
    const num = d.doc_number ? ` [${d.doc_number}]` : '';
    return `${i + 1}. ${d.title}${num}`;
  }).join('\n');

  return [header + items];
}

async function handleDocLookup(docNumber) {
  const doc = findByDocNumber(docNumber.trim());
  if (!doc) return [`❌ Không tìm thấy văn bản số: ${docNumber}`];
  return [formatDocumentCard(doc)];
}

async function handleRecent() {
  const { documents } = listDocuments({ limit: 5 });
  if (documents.length === 0) return ['📂 Chưa có văn bản nào trong cơ sở dữ liệu.'];

  const lines = ['📋 <b>5 văn bản mới nhất:</b>\n'];
  for (const d of documents) {
    const num = d.doc_number ? ` [${d.doc_number}]` : '';
    lines.push(`• ${d.title}${num}`);
  }
  return [lines.join('\n')];
}

async function handleStats() {
  const stats = getStats();
  return `📊 <b>Thống kê cơ sở dữ liệu:</b>
• Tổng số văn bản: <b>${stats.total}</b>
• Theo loại: ${stats.byType.map(t => `${t.doc_type}: ${t.count}`).join(', ')}
• Theo nguồn: ${stats.bySource.map(s => `${s.source}: ${s.count}`).join(', ')}`;
}

const HELP_TEXT = `🏛️ <b>Bot Luật Đất Đai Việt Nam</b>

Các lệnh:
/hoi [câu hỏi] - Hỏi về luật đất đai
/tim [từ khóa] - Tìm kiếm văn bản
/vanban [số hiệu] - Tra cứu văn bản theo số
/moinhat - 5 văn bản mới nhất
/thongke - Thống kê cơ sở dữ liệu
/help - Hiển thị hướng dẫn này

Ví dụ:
• /hoi Thời hạn sử dụng đất ở là bao lâu?
• /tim luật đất đai 2024
• /vanban 45/2013/QH13`;
