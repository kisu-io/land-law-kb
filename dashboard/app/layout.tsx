import './globals.css';
import Link from 'next/link';

export const metadata = { title: 'Luật Đất Đai Việt Nam - Knowledge Base', description: 'Tra cứu luật đất đai Việt Nam' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi">
      <body className="bg-gray-50 min-h-screen">
        <nav className="bg-primary text-white shadow-lg">
          <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between">
            <Link href="/" className="font-bold text-xl text-gold">🏛️ Luật Đất Đai VN</Link>
            <div className="flex gap-6 text-sm">
              <Link href="/" className="hover:text-gold transition-colors">Trang chủ</Link>
              <Link href="/documents" className="hover:text-gold transition-colors">Văn bản</Link>
              <Link href="/search" className="hover:text-gold transition-colors">Tìm kiếm</Link>
              <Link href="/ask" className="hover:text-gold transition-colors">Hỏi đáp</Link>
            </div>
          </div>
        </nav>
        <main className="max-w-6xl mx-auto px-4 py-8">{children}</main>
        <footer className="text-center text-gray-400 text-sm py-6 border-t mt-8">
          Cơ sở dữ liệu luật đất đai Việt Nam — Chỉ mang tính tham khảo
        </footer>
      </body>
    </html>
  );
}
