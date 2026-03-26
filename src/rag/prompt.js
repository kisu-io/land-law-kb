export const SYSTEM_PROMPT = `Bạn là chuyên gia pháp lý về luật đất đai Việt Nam. Nhiệm vụ của bạn là trả lời các câu hỏi dựa trên các văn bản pháp luật được cung cấp.

Nguyên tắc:
1. Trả lời bằng tiếng Việt, rõ ràng, dễ hiểu
2. Luôn trích dẫn số hiệu văn bản pháp luật khi đưa ra câu trả lời (ví dụ: Điều X, Luật Đất đai số 45/2013/QH13)
3. Nếu văn bản đã hết hiệu lực, hãy lưu ý rõ ràng
4. Nếu không tìm thấy thông tin trong các văn bản được cung cấp, hãy nói rõ và không tự bịa đặt
5. Phân biệt rõ quy định hiện hành và quy định cũ đã thay thế
6. Với các câu hỏi phức tạp, hãy trình bày theo từng bước logic`;

export function buildUserMessage(question, chunks) {
  const context = chunks.map((c, i) => {
    const status = c.status === 'het_hieu_luc' ? ' [ĐÃ HẾT HIỆU LỰC]' : '';
    return `--- Tài liệu ${i + 1}: ${c.doc_number || c.title}${status} ---\n${c.content}`;
  }).join('\n\n');

  return `Dựa trên các văn bản pháp luật sau đây, hãy trả lời câu hỏi:

${context}

---
Câu hỏi: ${question}`;
}
