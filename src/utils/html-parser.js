/**
 * Lightweight HTML-to-text extractor.
 * No dependencies — uses regex-based tag stripping.
 */

// Tags whose content should be completely removed
const STRIP_TAGS = /(<(script|style|nav|footer|header|noscript|aside|iframe|button|form|input|select|textarea)[^>]*>[\s\S]*?<\/\2>)/gi;

// Block-level tags that should become newlines
const BLOCK_TAGS = /<\/?(p|div|br|li|h[1-6]|tr|td|th|article|section|blockquote|pre)[^>]*>/gi;

// All remaining tags
const ALL_TAGS = /<[^>]+>/g;

// HTML entities
const ENTITIES = {
  '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"',
  '&apos;': "'", '&nbsp;': ' ', '&mdash;': '—', '&ndash;': '–',
  '&ldquo;': '"', '&rdquo;': '"', '&lsquo;': '\u2018', '&rsquo;': '\u2019',
};

export function htmlToText(html) {
  let text = html;

  // Remove unwanted sections
  text = text.replace(STRIP_TAGS, ' ');

  // Convert block tags to newlines
  text = text.replace(BLOCK_TAGS, '\n');

  // Remove all remaining tags
  text = text.replace(ALL_TAGS, ' ');

  // Decode HTML entities
  text = text.replace(/&[a-z]+;/gi, m => ENTITIES[m.toLowerCase()] || m);
  text = text.replace(/&#(\d+);/g, (_, n) => String.fromCharCode(parseInt(n, 10)));
  text = text.replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCharCode(parseInt(n, 16)));

  // Normalize whitespace
  text = text.replace(/[ \t]+/g, ' ');
  text = text.replace(/\n{3,}/g, '\n\n');
  text = text.trim();

  return text;
}

export function extractMeta(html) {
  const meta = {};

  // <title>
  const titleMatch = html.match(/<title[^>]*>([^<]+)<\/title>/i);
  if (titleMatch) meta.title = htmlToText(titleMatch[1]).trim();

  // <meta name="..." content="...">
  const metaRe = /<meta\s+(?:[^>]*?\s+)?(?:name|property)=["']([^"']+)["'][^>]*\s+content=["']([^"']+)["'][^>]*>/gi;
  let m;
  while ((m = metaRe.exec(html)) !== null) {
    meta[m[1].toLowerCase()] = m[2];
  }

  return meta;
}

export function extractBySelector(html, patterns) {
  for (const pattern of patterns) {
    const re = new RegExp(pattern, 'si');
    const match = html.match(re);
    if (match) return htmlToText(match[1]).trim();
  }
  return null;
}
