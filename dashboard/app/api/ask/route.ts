import { NextRequest, NextResponse } from 'next/server';

// Dynamic import to avoid bundling issues with native modules
async function getQuery() {
  const { query } = await import('../../../../src/rag/index.js' as any);
  return query;
}

export async function POST(req: NextRequest) {
  try {
    const { question } = await req.json();
    if (!question || typeof question !== 'string' || question.trim().length === 0) {
      return NextResponse.json({ error: 'Câu hỏi không được để trống' }, { status: 400 });
    }

    const query = await getQuery();
    const result = await query(question.trim(), { channel: 'web' });
    return NextResponse.json(result);
  } catch (err: any) {
    console.error('Ask API error:', err);
    return NextResponse.json({ error: err.message || 'Lỗi hệ thống' }, { status: 500 });
  }
}
