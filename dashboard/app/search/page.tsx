import Link from 'next/link';
import { getDb } from '@/lib/db';

interface SearchResult {
  id: number;
  doc_number?: string;
  title: string;
  doc_type: string;
  status: string;
  issuing_body?: string;
  issue_date?: string;
  source: string;
}

function searchDocuments(query: string, limit = 20): SearchResult[] {
  try {
    const db = getDb();
    const results = db.prepare(`
      SELECT d.id, d.doc_number, d.title, d.doc_type, d.status, d.issuing_body, d.issue_date, d.source
      FROM documents_fts fts
      JOIN documents d ON d.id = fts.rowid
      WHERE documents_fts MATCH ?
      ORDER BY rank
      LIMIT ?
    `).all(query, limit) as SearchResult[];
    return results;
  } catch { return []; }
}

const TYPE_LABELS: Record<string, string> = {
  luat: 'Luật', bo_luat: 'Bộ luật', nghi_dinh: 'Nghị định',
  thong_tu: 'Thông tư', quyet_dinh: 'Quyết định', khac: 'Khác',
};

export default function SearchPage({ searchParams }: { searchParams: { q?: string } }) {
  const q = searchParams.q || '';
  const results = q ? searchDocuments(q) : [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-800">🔍 Tìm kiếm văn bản</h1>
      </div>

      <form className="bg-white rounded-xl shadow p-4 flex gap-3">
        <input name="q" defaultValue={q} placeholder="Nhập từ khóa tìm kiếm..."
          className="flex-1 border border-gray-200 rounded-lg px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary" />
        <button type="submit" className="bg-primary text-white px-6 py-2 rounded-lg text-sm font-medium hover:bg-primary-light transition-colors">
          Tìm kiếm
        </button>
        <Link href="/ask" className="bg-gold text-primary-dark px-4 py-2 rounded-lg text-sm font-medium hover:bg-gold-light transition-colors">
          Hỏi AI
        </Link>
      </form>

      {q && (
        <div>
          <p className="text-sm text-gray-500 mb-4">
            {results.length > 0 ? `Tìm thấy ${results.length} kết quả cho "${q}"` : `Không tìm thấy kết quả cho "${q}"`}
          </p>
          <div className="space-y-3">
            {results.map(doc => (
              <Link key={doc.id} href={`/documents/${doc.id}`}
                className="block bg-white rounded-xl shadow p-5 hover:shadow-md transition-shadow group">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1">
                    <h3 className="font-medium text-gray-800 group-hover:text-primary">{doc.title}</h3>
                    <div className="flex items-center gap-3 mt-2 text-xs text-gray-400">
                      {doc.doc_number && <span className="bg-gray-100 px-2 py-0.5 rounded font-mono">{doc.doc_number}</span>}
                      <span>{TYPE_LABELS[doc.doc_type] || doc.doc_type}</span>
                      {doc.issuing_body && <span>{doc.issuing_body}</span>}
                      {doc.issue_date && <span>{doc.issue_date}</span>}
                    </div>
                  </div>
                  <span className={`text-xs px-2 py-1 rounded-full shrink-0 ${doc.status === 'con_hieu_luc' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                    {doc.status === 'con_hieu_luc' ? 'Còn hiệu lực' : 'Hết hiệu lực'}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
