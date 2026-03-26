'use client';
import { useState } from 'react';

interface Source {
  id: number;
  doc_number?: string;
  title: string;
  status: string;
  source_url?: string;
}

interface QAResult {
  answer: string;
  sources: Source[];
  cached?: boolean;
}

export default function AskPage() {
  const [question, setQuestion] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<QAResult | null>(null);
  const [error, setError] = useState('');
  const [history, setHistory] = useState<Array<{ question: string; result: QAResult }>>([]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!question.trim() || loading) return;

    setLoading(true);
    setError('');
    setResult(null);

    try {
      const res = await fetch('/api/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Lỗi không xác định');
      setResult(data);
      setHistory(prev => [{ question, result: data }, ...prev.slice(0, 9)]);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const exampleQuestions = [
    'Thời hạn sử dụng đất ở là bao lâu?',
    'Điều kiện để được cấp sổ đỏ là gì?',
    'Quy định về chuyển nhượng quyền sử dụng đất như thế nào?',
    'Đất nông nghiệp có được chuyển sang đất ở không?',
  ];

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-800">💬 Hỏi đáp Luật Đất Đai</h1>
        <p className="text-gray-500 mt-1">Đặt câu hỏi bằng tiếng Việt, AI sẽ trả lời dựa trên văn bản pháp luật hiện hành</p>
      </div>

      <form onSubmit={handleSubmit} className="bg-white rounded-xl shadow p-6 space-y-4">
        <textarea
          value={question}
          onChange={e => setQuestion(e.target.value)}
          placeholder="Ví dụ: Thời hạn sử dụng đất nông nghiệp giao cho hộ gia đình là bao nhiêu năm?"
          rows={3}
          className="w-full border border-gray-200 rounded-lg px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary resize-none"
        />
        <div className="flex items-center justify-between">
          <div className="flex flex-wrap gap-2">
            {exampleQuestions.map(q => (
              <button key={q} type="button" onClick={() => setQuestion(q)}
                className="text-xs bg-gray-100 hover:bg-gray-200 text-gray-600 px-3 py-1 rounded-full transition-colors">
                {q.slice(0, 40)}...
              </button>
            ))}
          </div>
          <button type="submit" disabled={loading || !question.trim()}
            className="bg-primary text-white px-6 py-2 rounded-lg text-sm font-medium hover:bg-primary-light disabled:opacity-50 disabled:cursor-not-allowed transition-colors shrink-0 ml-4">
            {loading ? 'Đang xử lý...' : 'Đặt câu hỏi'}
          </button>
        </div>
      </form>

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-4 text-red-700 text-sm">
          ❌ {error}
        </div>
      )}

      {loading && (
        <div className="bg-white rounded-xl shadow p-8 text-center text-gray-400">
          <div className="animate-pulse">🔍 Đang tìm kiếm văn bản liên quan và tạo câu trả lời...</div>
        </div>
      )}

      {result && !loading && (
        <div className="bg-white rounded-xl shadow p-6 space-y-4">
          {result.cached && <span className="text-xs bg-yellow-100 text-yellow-700 px-2 py-1 rounded">Từ cache</span>}
          <div className="prose prose-sm max-w-none text-gray-800 whitespace-pre-wrap leading-relaxed">
            {result.answer}
          </div>
          {result.sources.length > 0 && (
            <div className="border-t pt-4">
              <h3 className="text-sm font-semibold text-gray-600 mb-2">📚 Nguồn tham khảo:</h3>
              <div className="space-y-1">
                {result.sources.map(s => (
                  <div key={s.id} className="flex items-center gap-2 text-sm">
                    <span className={`text-xs px-1.5 py-0.5 rounded ${s.status === 'con_hieu_luc' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                      {s.status === 'con_hieu_luc' ? 'HH' : 'HHL'}
                    </span>
                    {s.doc_number && <code className="text-xs bg-gray-100 px-1 rounded">{s.doc_number}</code>}
                    <span className="text-gray-700">{s.title}</span>
                    {s.source_url && (
                      <a href={s.source_url} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline text-xs">↗</a>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {history.length > 1 && (
        <div className="bg-white rounded-xl shadow p-6">
          <h2 className="font-semibold text-gray-700 mb-4">Câu hỏi gần đây</h2>
          <div className="space-y-2">
            {history.slice(1).map((h, i) => (
              <button key={i} onClick={() => { setQuestion(h.question); setResult(h.result); }}
                className="w-full text-left text-sm text-gray-600 hover:text-primary py-2 border-b last:border-0 hover:bg-gray-50 px-2 rounded transition-colors">
                {h.question}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
