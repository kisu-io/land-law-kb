import { ThuvienphaplutCrawler } from './thuvienphapluat.js';
import { LuatvietnamCrawler } from './luatvietnam.js';
import { logger } from '../utils/logger.js';

const CRAWLERS = {
  thuvienphapluat: ThuvienphaplutCrawler,
  luatvietnam: LuatvietnamCrawler,
};

export async function runCrawlers(sources = 'all') {
  const toRun = sources === 'all'
    ? Object.keys(CRAWLERS)
    : sources.split(',').map(s => s.trim());

  const results = {};
  for (const name of toRun) {
    const CrawlerClass = CRAWLERS[name];
    if (!CrawlerClass) {
      logger.warn(`Unknown crawler: ${name}`);
      continue;
    }
    logger.info(`Starting crawler: ${name}`);
    try {
      const crawler = new CrawlerClass();
      results[name] = await crawler.crawl();
    } catch (err) {
      logger.error(`Crawler ${name} failed`, { error: err.message });
      results[name] = { error: err.message };
    }
  }
  return results;
}
