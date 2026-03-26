import Link from 'next/link';
import { getDb } from '@/lib/db';

const TYPE_LABELS: Record<string, string> = {
  luat: 'Luật', bo_luat: 'Bộ luật', nghi_dinh: 'Nghị định',
  thong_tu: 'Thông tư', quyet_dinh: 'Quyết định', khac: 'Khác',
};

function getDocuments(params: { page?: string; type?: string; status?: string; source?: string }) {
  try {
    const db = getDb();
    const page = Math.max(1, parseInt(params.page || '1'));
    const limit = 20;
    const offset = (page - 1) * limit;
    const conditions: string[] = [];
    const args: any[] = [];

    if (params.type) { conditions.push('doc_type = ?'); args.push(params.type); }
    if (params.status) { conditions.push('status = ?'); args.push(params.status); }
    if (params.source) { conditions.push('source = ?'); args.push(params.source); }

    const where = conditions.length ? 'WHERE ' + conditions.join(' AND ') : '';

    const docs = db.prepare(`
      SELECT id, doc_number, title, doc_type, status, issuing_body, issue_date, source
      FROM documents ${where}
      ORDER BY crawled_at DESC LIMIT ? OFFSET ?
    `).all(...args, limit, offset) as any[];

    const total = (db.prepare(`SELECT COUNT(*) as c FROM documents ${where}`).get(...args) as any).c;
    return { docs, total, page, pages: Math.ceil(total / limit) };
  } catch { return { docs: [], total: 0, page: 1, pages: 0 }; }
}

export default function DocumentsPage({ searchParams }: { searchParams: Record<string, string> }) {
  const { docs, total, page, pages } = getDocuments(searchParams);

  const buildUrl = (p: number) => {
    const params = new URLSearchParams({ ...searchParams, page: String(p) });
    return `/documents?${params}`;
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-800">📚 Văn bản pháp luật</h1>
        <span className="text-sm text-gray-500">{total} văn bản</span>
      </div>

      {/* Filters */}
      <form className="bg-white rounded-xl shadow p-4 flex flex-wrap gap-3">
        <select name="type" defaultValue={searchParams.type || ''}
          className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary">
          <option value="">Tất cả loại</option>
          {Object.entries(TYPE_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
        <select name="status" defaultValue={searchParams.status || ''}
          className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary">
          <option value="">Tất cả trạng thái</option>
          <option value="con_hieu_luc">Còn hiệu lực</option>
          <option value="het_hieu_luc">Hết hiệu lực</option>
        </select>
        <select name="source" defaultValue={searchParams.source || ''}
          className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary">
          <option value="">Tất cả nguồn</option>
          <option value="thuvienphapluat">Thư viện pháp luật</option>
          <option value="luatvietnam">Luật Việt Nam</option>
        </select>
        <button type="submit" className="bg-primary text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-primary-light transition-colors">
          Lọc
        </button>
        <Link href="/documents" className="text-gray-500 hover:text-gray-700 px-4 py-2 text-sm">Xóa lọc</Link>
      </form>

      {/* Document list */}
      <div className="space-y-3">
        {docs.length === 0 ? (
          <div className="bg-white rounded-xl shadow p-8 text-center text-gray-400">
            Không có văn bản nào. Chạy <code className="bg-gray-100 px-2 py-1 rounded">npm run crawl</code> để thu thập dữ liệu.
          </div>
        ) : docs.map((doc: any) => (
          <Link key={doc.id} href={`/documents/${doc.id}`}
            className="block bg-white rounded-xl shadow p-5 hover:shadow-md transition-shadow group">
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1 min-w-0">
                <h3 className="font-medium text-gray-800 group-hover:text-primary truncate">{doc.title}</h3>
                <div className="flex flex-wrap items-center gap-3 mt-2 text-xs text-gray-400">
                  {doc.doc_number && <span className="bg-gray-100 px-2 py-0.5 rounded font-mono">{doc.doc_number}</span>}
                  <span className="bg-blue-50 text-blue-600 px-2 py-0.5 rounded">{TYPE_LABELS[doc.doc_type] || doc.doc_type}</span>
                  {doc.issuing_body && <span>{doc.issuing_body}</span>}
                  {doc.issue_date && <span>{doc.issue_date}</span>}
                </div>
              </div>
              <span className={`text-xs px-2 py-1 rounded-full shrink-0 ${doc.status === 'con_hieu_luc' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                {doc.status === 'con_hieu_luc' ? 'Còn HH' : 'Hết HH'}
              </span>
            </div>
          </Link>
        ))}
      </div>

      {/* Pagination */}
      {pages > 1 && (
        <div className="flex justify-center gap-2">
          {page > 1 && <Link href={buildUrl(page - 1)} className="px-4 py-2 bg-white shadow rounded-lg text-sm hover:bg-gray-50">← Trước</Link>}
          <span className="px-4 py-2 text-sm text-gray-500">Trang {page}/{pages}</span>
          {page < pages && <Link href={buildUrl(page + 1)} className="px-4 py-2 bg-white shadow rounded-lg text-sm hover:bg-gray-50">Sau →</Link>}
        </div>
      )}
    </div>
  );
}
