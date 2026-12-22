/**
 * Crawlers and link-preview bots: next.config `htmlLimitedBots` gives them a page's metadata in <head>
 * instead of the stream, and the proxy settles a record address for them before the page is sent.
 * Next's own list (html-bots.js) plus Googlebot and the crawlers of AI search, which it leaves out.
 */
export const CRAWLERS = /Googlebot|GPTBot|OAI-SearchBot|ChatGPT-User|ClaudeBot|Claude-SearchBot|PerplexityBot|Amazonbot|PetalBot|SeznamBot|Mail\.RU_Bot|TelegramBot|[\w-]+-Google|Google-[\w-]+|Chrome-Lighthouse|Slurp|DuckDuckBot|baiduspider|yandex|sogou|bitlybot|tumblr|vkShare|quora link preview|redditbot|ia_archiver|Bingbot|BingPreview|applebot|facebookexternalhit|facebookcatalog|Twitterbot|LinkedInBot|Slackbot|Discordbot|WhatsApp|SkypeUriPreview|Yeti|googleweblight/i;
