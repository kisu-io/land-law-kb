import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getDb } from '@/lib/db';

function getDocument(id: string) {
  try {
    const db = getDb();
    return db.prepare('SELECT * FROM documents WHERE id = ?').get(parseInt(id)) as any;
  } catch { return null; }
}

const TYPE_LABELS: Record<string, string> = {
  luat: 'Luật', bo_luat: 'Bộ luật', nghi_dinh: 'Nghị định',
  thong_tu: 'Thông tư', quyet_dinh: 'Quyết định', khac: 'Khác',
};

export default function DocumentPage({ params }: { params: { id: string } }) {
  const doc = getDocument(params.id);
  if (!doc) notFound();

  const topics = doc.topics ? JSON.parse(doc.topics) : [];

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2 text-sm text-gray-400">
        <Link href="/documents" className="hover:text-primary">← Danh sách văn bản</Link>
      </div>

      {/* Header */}
      <div className="bg-white rounded-xl shadow p-6">
        <div className="flex items-start justify-between gap-4">
          <h1 className="text-xl font-bold text-gray-800 flex-1">{doc.title}</h1>
          <span className={`text-sm px-3 py-1 rounded-full shrink-0 ${doc.status === 'con_hieu_luc' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
            {doc.status === 'con_hieu_luc' ? '✅ Còn hiệu lực' : '❌ Hết hiệu lực'}
          </span>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mt-6 text-sm">
          {doc.doc_number && (
            <div>
              <div className="text-gray-400 text-xs mb-1">Số hiệu</div>
              <div className="font-mono font-medium text-gray-700">{doc.doc_number}</div>
            </div>
          )}
          <div>
            <div className="text-gray-400 text-xs mb-1">Loại văn bản</div>
            <div className="text-gray-700">{TYPE_LABELS[doc.doc_type] || doc.doc_type}</div>
          </div>
          {doc.issuing_body && (
            <div>
              <div className="text-gray-400 text-xs mb-1">Cơ quan ban hành</div>
              <div className="text-gray-700">{doc.issuing_body}</div>
            </div>
          )}
          {doc.issue_date && (
            <div>
              <div className="text-gray-400 text-xs mb-1">Ngày ban hành</div>
              <div className="text-gray-700">{doc.issue_date}</div>
            </div>
          )}
          {doc.effective_date && (
            <div>
              <div className="text-gray-400 text-xs mb-1">Ngày hiệu lực</div>
              <div className="text-gray-700">{doc.effective_date}</div>
            </div>
          )}
          <div>
            <div className="text-gray-400 text-xs mb-1">Nguồn</div>
            <a href={doc.source_url} target="_blank" rel="noopener noreferrer"
              className="text-primary hover:underline">{doc.source} ↗</a>
          </div>
        </div>

        {topics.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-2">
            {topics.map((t: string) => (
              <span key={t} className="text-xs bg-blue-50 text-blue-600 px-3 py-1 rounded-full">{t}</span>
            ))}
          </div>
        )}

        <div className="mt-4 flex gap-3">
          <Link href={`/ask?q=${encodeURIComponent('Hỏi về: ' + doc.title)}`}
            className="text-sm bg-primary text-white px-4 py-2 rounded-lg hover:bg-primary-light transition-colors">
            💬 Hỏi về văn bản này
          </Link>
          {doc.source_url && (
            <a href={doc.source_url} target="_blank" rel="noopener noreferrer"
              className="text-sm border border-primary text-primary px-4 py-2 rounded-lg hover:bg-blue-50 transition-colors">
              🔗 Xem bản gốc
            </a>
          )}
        </div>
      </div>

      {/* Content */}
      <div className="bg-white rounded-xl shadow p-6">
        <h2 className="font-semibold text-gray-700 mb-4">Nội dung văn bản</h2>
        <div className="prose prose-sm max-w-none text-gray-700 whitespace-pre-wrap leading-relaxed text-sm font-mono bg-gray-50 rounded-lg p-4 max-h-[600px] overflow-y-auto">
          {doc.content}
        </div>
      </div>
    </div>
  );
}
