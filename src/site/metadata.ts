import { hasStory, locales, type Catalog, type Entry } from '../content/catalog.js';
import { worlds, type World } from '../content/events.js';
import { escape as e } from '../text.js';

export const brand = { lead: 'The Road to', name: 'Doomsday' };
export const siteTitle = `${brand.lead} ${brand.name}`;
export const origin = 'https://doomsday.fatihguzel.dev';
const shareImage = `${origin}/og.png`;

export type PageInfo = {
  title: string;
  description: string;
  entry?: Entry;
  world?: World;
};

function structuredData(model: Catalog, info: PageInfo, canonical: string) {
  const { entry, title, description } = info;
  const world = entry?.world ?? info.world;
  const code = entry?.lang ?? model.code;
  const base = code === model.code ? model.base : '/';
  const home = origin + base;
  const site = {
    '@type': 'WebSite',
    '@id': origin + '/#website',
    url: origin + '/',
    name: siteTitle,
    inLanguage: locales.map((l) => l.code),
  };
  const breadcrumbs = [{ name: model.ui.timeline, item: home }];
  if (world)
    breadcrumbs.push({
      name: model.ui.worlds[world],
      item: home + 'universes/' + worlds[world].path + '/',
    });
  if (entry) breadcrumbs.push({ name: entry.title, item: canonical });
  const page = {
    '@type': entry ? 'WebPage' : 'CollectionPage',
    '@id': canonical,
    url: canonical,
    name: entry?.title ?? title,
    inLanguage: code,
    description,
    isPartOf: { '@id': site['@id'] },
    breadcrumb: world
      ? {
          '@type': 'BreadcrumbList',
          itemListElement: breadcrumbs.map((crumb, i) => ({
            '@type': 'ListItem',
            position: i + 1,
            ...crumb,
          })),
        }
      : undefined,
    mainEntity: entry
      ? {
          '@type': 'Article',
          headline: entry.title,
          description,
          inLanguage: code,
          mainEntityOfPage: { '@id': canonical },
          image: origin + '/events/' + entry.id + '/cover.webp',
          articleSection: model.ui.worlds[entry.world],
        }
      : {
          '@type': 'ItemList',
          itemListElement: [...model.entries.values()]
            .filter((item) => !world || item.world === world)
            .map((item, i) => ({
              '@type': 'ListItem',
              position: i + 1,
              name: item.title,
              url: home + 'events/' + item.id + '/',
            })),
        },
  };
  // JSON is parsed as raw text inside a script, so markup in translations must stay inert.
  return JSON.stringify({ '@context': 'https://schema.org', '@graph': [site, page] }).replaceAll(
    '<',
    '\\u003c',
  );
}

export function metadata(model: Catalog, route: string, info: PageInfo) {
  const { title, description, entry } = info;
  const code = entry?.lang ?? model.code;
  const canonical = origin + (code === model.code ? model.base : '/') + route;
  const translations = entry ? locales.filter((l) => hasStory(l.code, entry.id)) : locales;
  const headTitle = route ? e(title) + ' | ' + siteTitle : siteTitle + ' | ' + e(title);
  const summary = e(description);
  const { language, region } = new Intl.Locale(code).maximize();
  return `<title>${headTitle}</title>
  <meta name="description" content="${summary}">
  <meta name="robots" content="max-image-preview:large">
  <meta name="theme-color" content="#080b0b">
  <link rel="canonical" href="${canonical}">
  <meta property="og:site_name" content="${siteTitle}">
  <meta property="og:type" content="${entry ? 'article' : 'website'}">
  <meta property="og:locale" content="${language}_${region}">
  <meta property="og:url" content="${canonical}">
  <meta property="og:title" content="${headTitle}">
  <meta property="og:description" content="${summary}">
  <meta property="og:image" content="${shareImage}">
  <meta property="og:image:type" content="image/png">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:image:alt" content="${siteTitle}">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${headTitle}">
  <meta name="twitter:description" content="${summary}">
  <meta name="twitter:image" content="${shareImage}">
  <meta name="twitter:image:alt" content="${siteTitle}">
  ${translations.map((l) => `<link rel="alternate" hreflang="${l.code}" href="${origin}${l.base}${route}">`).join('\n  ')}
  <link rel="alternate" hreflang="x-default" href="${origin}/${route}">
  <script type="application/ld+json">${structuredData(model, info, canonical)}</script>`;
}
