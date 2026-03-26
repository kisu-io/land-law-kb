import { fetchUrl, sleep } from '../utils/http.js';
import { htmlToText } from '../utils/html-parser.js';
import { normalize } from '../utils/vietnamese.js';
import { insertDocument, findByHash, hashContent } from '../db/documents.js';
import { startCrawl, finishCrawl, failCrawl } from '../db/crawl-log.js';
import { logger } from '../utils/logger.js';

export class BaseCrawler {
  constructor(name, options = {}) {
    this.name = name;
    this.delay = parseInt(process.env.CRAWL_DELAY_MS) || 2000;
    this.maxPages = parseInt(process.env.CRAWL_MAX_PAGES) || 50;
    this.options = options;
  }

  // Override: return array of document URLs from a listing page
  async parseListing(html, url) { return []; }

  // Override: parse a document page into metadata + content
  async parseDocument(html, url) { return null; }

  // Override: return array of listing page URLs to crawl
  async getListingUrls() { return []; }

  async crawl() {
    const logId = startCrawl(this.name);
    const stats = { found: 0, new: 0, updated: 0, errors: 0 };

    try {
      const listingUrls = await this.getListingUrls();
      logger.info(`[${this.name}] Starting crawl`, { pages: listingUrls.length });

      for (const listingUrl of listingUrls.slice(0, this.maxPages)) {
        try {
          const { body } = await fetchUrl(listingUrl);
          const docUrls = await this.parseListing(body, listingUrl);
          logger.info(`[${this.name}] Found ${docUrls.length} docs on ${listingUrl}`);

          for (const docUrl of docUrls) {
            stats.found++;
            try {
              await sleep(this.delay);
              const result = await this.crawlDocument(docUrl);
              if (result === 'new') stats.new++;
              else if (result === 'updated') stats.updated++;
            } catch (err) {
              stats.errors++;
              logger.error(`[${this.name}] Failed to crawl doc`, { url: docUrl, error: err.message });
            }
          }

          await sleep(this.delay);
        } catch (err) {
          stats.errors++;
          logger.error(`[${this.name}] Failed to crawl listing`, { url: listingUrl, error: err.message });
        }
      }

      finishCrawl(logId, stats);
      logger.info(`[${this.name}] Crawl complete`, stats);
      return stats;
    } catch (err) {
      failCrawl(logId, stats);
      logger.error(`[${this.name}] Crawl failed`, { error: err.message });
      throw err;
    }
  }

  async crawlDocument(url) {
    const { body } = await fetchUrl(url);
    const doc = await this.parseDocument(body, url);
    if (!doc || !doc.content || !doc.title) return 'skip';

    doc.content = normalize(doc.content);
    doc.source = this.name;
    doc.source_url = url;

    // Check dedup before insert
    const hash = hashContent(doc.content);
    const existing = findByHash(hash);
    if (existing) return 'skip';

    const { changes } = insertDocument(doc);
    return changes > 0 ? 'new' : 'skip';
  }
}
