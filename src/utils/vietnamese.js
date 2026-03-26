/**
 * Vietnamese text utilities.
 * Preserves diacritics — never removes or transliterates.
 */

// Normalize Unicode to NFC (canonical decomposition + canonical composition)
export function normalize(text) {
  return text.normalize('NFC').replace(/\r\n/g, '\n').replace(/\r/g, '\n');
}

// Normalize document type names to internal codes
const DOC_TYPE_MAP = {
  'luật': 'luat',
  'bộ luật': 'bo_luat',
  'nghị định': 'nghi_dinh',
  'thông tư': 'thong_tu',
  'thông tư liên tịch': 'thong_tu_lien_tich',
  'quyết định': 'quyet_dinh',
  'chỉ thị': 'chi_thi',
  'nghị quyết': 'nghi_quyet',
  'công văn': 'cong_van',
  'quy chuẩn': 'quy_chuan',
  'tiêu chuẩn': 'tieu_chuan',
};

export function normalizeDocType(raw) {
  if (!raw) return 'khac';
  const lower = raw.toLowerCase().trim();
  return DOC_TYPE_MAP[lower] || lower.replace(/\s+/g, '_');
}

// Status normalization
const STATUS_MAP = {
  'còn hiệu lực': 'con_hieu_luc',
  'hết hiệu lực': 'het_hieu_luc',
  'sắp hết hiệu lực': 'sap_het_hieu_luc',
  'chưa có hiệu lực': 'chua_co_hieu_luc',
};

export function normalizeStatus(raw) {
  if (!raw) return 'con_hieu_luc';
  const lower = raw.toLowerCase().trim();
  return STATUS_MAP[lower] || 'con_hieu_luc';
}

// Parse Vietnamese date formats: DD/MM/YYYY or DD-MM-YYYY
export function parseDate(str) {
  if (!str) return null;
  const m = str.match(/(\d{1,2})[\/\-\.](\d{1,2})[\/\-\.](\d{4})/);
  if (!m) return null;
  const [, d, mo, y] = m;
  return `${y}-${mo.padStart(2, '0')}-${d.padStart(2, '0')}`;
}

// Format ISO date to Vietnamese DD/MM/YYYY
export function formatDate(iso) {
  if (!iso) return '';
  const [y, m, d] = iso.split('-');
  return `${d}/${m}/${y}`;
}
