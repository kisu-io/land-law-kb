import { BaseCrawler } from './base.js';
import { htmlToText, extractBySelector } from '../utils/html-parser.js';
import { normalizeDocType, normalizeStatus, parseDate } from '../utils/vietnamese.js';

const BASE_URL = 'https://luatvietnam.vn';
const CATEGORIES = ['/dat-dai/', '/nha-o/'];

export class LuatvietnamCrawler extends BaseCrawler {
  constructor() {
    super('luatvietnam');
  }

  async getListingUrls() {
    const urls = [];
    for (const cat of CATEGORIES) {
      for (let page = 1; page <= Math.ceil(this.maxPages / CATEGORIES.length); page++) {
        urls.push(`${BASE_URL}${cat}?page=${page}`);
      }
    }
    return urls;
  }

  async parseListing(html) {
    const linkRe = /href="(\/[^"]+(?:luat|nghi-dinh|thong-tu|quyet-dinh)[^"]*\.html)"/gi;
    const links = new Set();
    let m;
    while ((m = linkRe.exec(html)) !== null) {
      links.add(BASE_URL + m[1]);
    }
    return [...links];
  }

  async parseDocument(html, url) {
    const title = extractBySelector(html, [
      '<h1[^>]*class="[^"]*title[^"]*"[^>]*>(.*?)<\/h1>',
      '<h1[^>]*>(.*?)<\/h1>',
    ]);

    if (!title) return null;

    const docNumMatch = html.match(/Số hiệu[:\s]*<[^>]+>([^<]+)</)
      || html.match(/([0-9]+\/[0-9]{4}\/[A-Z\-]+)/);
    const doc_number = docNumMatch ? docNumMatch[1].trim() : null;

    const typeMatch = html.match(/Loại văn bản[:\s]*<[^>]+>([^<]+)</);
    const doc_type = typeMatch ? normalizeDocType(typeMatch[1]) : 'khac';

    const bodyMatch = html.match(/Cơ quan[:\s]*<[^>]+>([^<]+)</);
    const issuing_body = bodyMatch ? htmlToText(bodyMatch[1]).trim() : null;

    const issueDateMatch = html.match(/Ngày ban hành[:\s]*([0-9\/]+)/);
    const issue_date = issueDateMatch ? parseDate(issueDateMatch[1]) : null;

    const effDateMatch = html.match(/Ngày hiệu lực[:\s]*([0-9\/]+)/);
    const effective_date = effDateMatch ? parseDate(effDateMatch[1]) : null;

    const statusMatch = html.match(/Tình trạng[:\s]*<[^>]+>([^<]+)</);
    const status = statusMatch ? normalizeStatus(statusMatch[1]) : 'con_hieu_luc';

    const content = extractBySelector(html, [
      '<div[^>]*class="[^"]*doc-content[^"]*"[^>]*>([\s\S]*?)<\/div>',
      '<div[^>]*class="[^"]*content[^"]*"[^>]*>([\s\S]*?)<\/div>',
    ]) || htmlToText(html).slice(0, 50000);

    if (!content || content.length < 100) return null;

    return { title, doc_number, doc_type, issuing_body, issue_date, effective_date, status, content, topics: ['đất đai'] };
  }
}
