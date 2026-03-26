import { BaseCrawler } from './base.js';
import { htmlToText, extractBySelector, extractMeta } from '../utils/html-parser.js';
import { normalizeDocType, normalizeStatus, parseDate } from '../utils/vietnamese.js';

const BASE_URL = 'https://thuvienphapluat.vn';
const LAND_CATEGORIES = [
  '/van-ban/Bat-dong-san/',
  '/van-ban/Xay-dung-Do-thi/',
  '/van-ban/Quyen-dan-su/',
];

export class ThuvienphaplutCrawler extends BaseCrawler {
  constructor() {
    super('thuvienphapluat');
  }

  async getListingUrls() {
    const urls = [];
    for (const cat of LAND_CATEGORIES) {
      for (let page = 1; page <= Math.ceil(this.maxPages / LAND_CATEGORIES.length); page++) {
        urls.push(`${BASE_URL}${cat}?page=${page}`);
      }
    }
    return urls;
  }

  async parseListing(html, url) {
    // Extract document links: /archive/xxx-xxx-xxx.aspx pattern
    const linkRe = /href="(\/archive\/[^"]+\.aspx)"/g;
    const links = new Set();
    let m;
    while ((m = linkRe.exec(html)) !== null) {
      links.add(BASE_URL + m[1]);
    }
    return [...links];
  }

  async parseDocument(html, url) {
    // Title
    const title = extractBySelector(html, [
      '<h1[^>]*class="[^"]*title[^"]*"[^>]*>(.*?)<\/h1>',
      '<h1[^>]*>(.*?)<\/h1>',
    ]) || extractMeta(html).title;

    if (!title) return null;

    // Document number - look for patterns like "Số: XX/YYYY/QH..."
    const docNumMatch = html.match(/Số[:\s]+([0-9\/\-A-ZĐẮẶ]+\/[0-9]{4}\/[A-Z\-]+)/i)
      || html.match(/([0-9]+\/[0-9]{4}\/[A-Z\-]+)/);
    const doc_number = docNumMatch ? docNumMatch[1].trim() : null;

    // Document type
    const typeMatch = html.match(/Loại văn bản[:\s]*<[^>]+>([^<]+)</)
      || html.match(/class="[^"]*doc-type[^"]*"[^>]*>([^<]+)</i);
    const doc_type = typeMatch ? normalizeDocType(typeMatch[1]) : 'khac';

    // Issuing body
    const bodyMatch = html.match(/Cơ quan ban hành[:\s]*<[^>]+>([^<]+)</)
      || html.match(/Nơi ban hành[:\s]*<[^>]+>([^<]+)</);
    const issuing_body = bodyMatch ? htmlToText(bodyMatch[1]).trim() : null;

    // Dates
    const issueDateMatch = html.match(/Ngày ban hành[:\s]*<[^>]+>([^<]+)</)
      || html.match(/Ngày ký[:\s]*<[^>]+>([^<]+)</);
    const issue_date = issueDateMatch ? parseDate(issueDateMatch[1]) : null;

    const effDateMatch = html.match(/Ngày hiệu lực[:\s]*<[^>]+>([^<]+)</);
    const effective_date = effDateMatch ? parseDate(effDateMatch[1]) : null;

    // Status
    const statusMatch = html.match(/Tình trạng[:\s]*<[^>]+>([^<]+)</);
    const status = statusMatch ? normalizeStatus(statusMatch[1]) : 'con_hieu_luc';

    // Extract main content
    const content = extractBySelector(html, [
      '<div[^>]*class="[^"]*fulltext[^"]*"[^>]*>([\s\S]*?)<\/div>',
      '<div[^>]*id="[^"]*content[^"]*"[^>]*>([\s\S]*?)<\/div>',
      '<article[^>]*>([\s\S]*?)<\/article>',
    ]) || htmlToText(html).slice(0, 50000);

    if (!content || content.length < 100) return null;

    return {
      title,
      doc_number,
      doc_type,
      issuing_body,
      issue_date,
      effective_date,
      status,
      content,
      topics: ['đất đai', 'bất động sản'],
    };
  }
}
