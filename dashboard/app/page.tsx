import Link from 'next/link';
import { getDb } from '@/lib/db';

function getStats() {
  try {
    const db = getDb();
    const total = (db.prepare('SELECT COUNT(*) as c FROM documents').get() as any).c;
    const byType = db.prepare('SELECT doc_type, COUNT(*) as c FROM documents GROUP BY doc_type').all();
    const recent = db.prepare('SELECT id, doc_number, title, doc_type, status, crawled_at FROM documents ORDER BY crawled_at DESC LIMIT 5').all();
    return { total, byType, recent };
  } catch {
    return { total: 0, byType: [], recent: [] };
  }
}

export default function HomePage() {
  const stats = getStats();
  const typeLabels: Record<string, string> = {
    luat: 'Luật', bo_luat: 'Bộ luật', nghi_dinh: 'Nghị định',
    thong_tu: 'Thông tư', quyet_dinh: 'Quyết định', khac: 'Khác',
  };

  return (
    <div className="space-y-8">
      {/* Hero */}
      <div className="bg-primary text-white rounded-2xl p-8 text-center shadow-lg">
        <h1 className="text-3xl font-bold mb-2">Tra Cứu Luật Đất Đai Việt Nam</h1>
        <p className="text-blue-200 mb-6">Cơ sở dữ liệu {stats.total} văn bản pháp luật về đất đai</p>
        <form action="/search" className="max-w-xl mx-auto flex gap-2">
          <input name="q" placeholder="Tìm kiếm văn bản pháp luật..." required
            className="flex-1 px-4 py-3 rounded-lg text-gray-900 text-sm focus:outline-none focus:ring-2 focus:ring-gold" />
          <button type="submit" className="bg-gold text-primary-dark font-semibold px-6 py-3 rounded-lg hover:bg-gold-light transition-colors">
            Tìm kiếm
          </button>
        </form>
        <p className="mt-4 text-sm text-blue-200">
          hoặc <Link href="/ask" className="underline hover:text-gold">Đặt câu hỏi cho AI →</Link>
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl p-5 shadow text-center">
          <div className="text-3xl font-bold text-primary">{stats.total}</div>
          <div className="text-gray-500 text-sm mt-1">Tổng văn bản</div>
        </div>
        {(stats.byType as any[]).slice(0, 3).map((t: any) => (
          <div key={t.doc_type} className="bg-white rounded-xl p-5 shadow text-center">
            <div className="text-3xl font-bold text-primary">{t.c}</div>
            <div className="text-gray-500 text-sm mt-1">{typeLabels[t.doc_type] || t.doc_type}</div>
          </div>
        ))}
      </div>

      {/* Recent documents */}
      <div className="bg-white rounded-xl shadow p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-gray-800">Văn bản mới nhất</h2>
          <Link href="/documents" className="text-primary text-sm hover:underline">Xem tất cả →</Link>
        </div>
        {(stats.recent as any[]).length === 0 ? (
          <p className="text-gray-400 text-center py-8">Chưa có văn bản. Chạy <code className="bg-gray-100 px-2 py-1 rounded">npm run crawl</code> để bắt đầu.</p>
        ) : (
          <div className="divide-y">
            {(stats.recent as any[]).map((doc: any) => (
              <Link key={doc.id} href={`/documents/${doc.id}`} className="flex items-start gap-3 py-3 hover:bg-gray-50 -mx-2 px-2 rounded group">
                <span className={`text-xs px-2 py-1 rounded-full mt-1 shrink-0 ${doc.status === 'con_hieu_luc' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                  {doc.status === 'con_hieu_luc' ? 'Hiệu lực' : 'Hết hiệu lực'}
                </span>
                <div>
                  <div className="font-medium text-gray-800 group-hover:text-primary text-sm">{doc.title}</div>
                  {doc.doc_number && <div className="text-xs text-gray-400 mt-0.5">{doc.doc_number}</div>}
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>

      {/* Quick actions */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Link href="/ask" className="bg-white rounded-xl shadow p-6 hover:shadow-md transition-shadow group">
          <div className="text-2xl mb-2">💬</div>
          <h3 className="font-semibold text-gray-800 group-hover:text-primary">Hỏi đáp AI</h3>
          <p className="text-sm text-gray-500 mt-1">Đặt câu hỏi về luật đất đai, nhận câu trả lời có trích dẫn nguồn</p>
        </Link>
        <Link href="/documents" className="bg-white rounded-xl shadow p-6 hover:shadow-md transition-shadow group">
          <div className="text-2xl mb-2">📚</div>
          <h3 className="font-semibold text-gray-800 group-hover:text-primary">Duyệt văn bản</h3>
          <p className="text-sm text-gray-500 mt-1">Xem toàn bộ văn bản pháp luật, lọc theo loại và trạng thái</p>
        </Link>
        <Link href="/search" className="bg-white rounded-xl shadow p-6 hover:shadow-md transition-shadow group">
          <div className="text-2xl mb-2">🔍</div>
          <h3 className="font-semibold text-gray-800 group-hover:text-primary">Tìm kiếm toàn văn</h3>
          <p className="text-sm text-gray-500 mt-1">Tìm kiếm theo từ khóa trong toàn bộ nội dung văn bản</p>
        </Link>
      </div>
    </div>
  );
}
