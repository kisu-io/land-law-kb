import { formatDate } from '../utils/vietnamese.js';

const MAX_MSG = 4000;

export function formatAnswer(answer, sources) {
  let msg = answer;

  if (sources && sources.length > 0) {
    msg += '\n\n📚 <b>Nguồn tham khảo:</b>';
    for (const s of sources) {
      const num = s.doc_number ? `[${s.doc_number}] ` : '';
      const expired = s.status === 'het_hieu_luc' ? ' ⚠️ (Hết hiệu lực)' : '';
      msg += `\n• ${num}${s.title}${expired}`;
    }
  }

  return splitMessage(msg);
}

export function formatDocumentCard(doc) {
  const typeLabels = {
    luat: 'Luật', bo_luat: 'Bộ luật', nghi_dinh: 'Nghị định',
    thong_tu: 'Thông tư', quyet_dinh: 'Quyết định', khac: 'Văn bản khác',
  };
  const statusLabel = doc.status === 'con_hieu_luc' ? '✅ Còn hiệu lực'
    : doc.status === 'het_hieu_luc' ? '❌ Hết hiệu lực'
    : '⚠️ Sắp hết hiệu lực';

  return [
    `📄 <b>${doc.title}</b>`,
    doc.doc_number ? `Số hiệu: <code>${doc.doc_number}</code>` : '',
    `Loại: ${typeLabels[doc.doc_type] || doc.doc_type}`,
    doc.issuing_body ? `Cơ quan: ${doc.issuing_body}` : '',
    doc.issue_date ? `Ngày ban hành: ${formatDate(doc.issue_date)}` : '',
    `Trạng thái: ${statusLabel}`,
    doc.source_url ? `🔗 <a href="${doc.source_url}">Xem văn bản gốc</a>` : '',
  ].filter(Boolean).join('\n');
}

export function splitMessage(text) {
  if (text.length <= MAX_MSG) return [text];

  const parts = [];
  let remaining = text;
  while (remaining.length > 0) {
    if (remaining.length <= MAX_MSG) {
      parts.push(remaining);
      break;
    }
    // Find last newline before limit
    let split = remaining.lastIndexOf('\n', MAX_MSG);
    if (split < MAX_MSG / 2) split = MAX_MSG;
    parts.push(remaining.slice(0, split));
    remaining = remaining.slice(split).trimStart();
  }
  return parts;
}
