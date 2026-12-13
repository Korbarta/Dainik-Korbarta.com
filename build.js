// build.js — দৈনিক করবার্তা SEO builder (প্রফেশনাল লেআউট)
const fs = require('fs');
const path = require('path');

const SITE_URL = 'https://dainikkorbarta.com';

// [নতুন] ইংরেজি নাম — টাইটেল ও ডেসক্রিপশনে কমন কিওয়ার্ড হিসেবে ব্যবহার হবে
const SITE_NAME_EN = 'Dainik Korbarta';

const BN_WEEKDAYS = ['রবিবার','সোমবার','মঙ্গলবার','বুধবার','বৃহস্পতিবার','শুক্রবার','শনিবার'];
const BN_MONTHS = ['জানুয়ারি','ফেব্রুয়ারি','মার্চ','এপ্রিল','মে','জুন','জুলাই','আগস্ট','সেপ্টেম্বর','অক্টোবর','নভেম্বর','ডিসেম্বর'];
const BN_DIGITS = ['০','১','২','৩','৪','৫','৬','৭','৮','৯'];
const EN_MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const HIJRI_MONTHS_BN = ['মহররম','সফর','রবিউল আউয়াল','রবিউস সানি','জমাদিউল আউয়াল','জমাদিউস সানি','রজব','শাবান','রমজান','শাওয়াল','জিলকদ','জিলহজ'];

// [নতুন] বঙ্গাব্দের মাসের নাম
const BANGLA_CAL_MONTHS = ['বৈশাখ','জ্যৈষ্ঠ','আষাঢ়','শ্রাবণ','ভাদ্র','আশ্বিন','কার্তিক','অগ্রহায়ণ','পৌষ','মাঘ','ফাল্গুন','চৈত্র'];

// [নতুন] 'সাহিত্য পাতা' যোগ করা হয়েছে
const CATEGORY_ORDER = ['সারাদেশ','জাতীয়','অর্থনীতি','খেলা','বিনোদন','রাজনীতি','বিজ্ঞান ও প্রযুক্তি','আন্তর্জাতিক','যোগাযোগ','মতামত','সাহিত্য পাতা'];

// [নতুন] 'সাহিত্য পাতা' যোগ করা হয়েছে (কোনো লেখা না থাকলেও মেনুতে দেখাবে)
// [পরিবর্তিত] মেনুর বিভাগগুলো ঠিক এই ক্রমে দেখাবে (প্রচ্ছদ ও সর্বশেষ-এর পরে)
const NAV_ORDER = ['সারাদেশ','জাতীয়','রাজনীতি','অর্থনীতি','বাণিজ্য','আন্তর্জাতিক','জেলা সংবাদ','স্বাস্থ্য','আবহাওয়া','বিজ্ঞান ও প্রযুক্তি','খেলা','বিনোদন','মফস্বল সংবাদ','সাহিত্য পাতা','পাঠক সংবাদ','মতামত'];
const NAV_EXTRA_CATEGORIES = NAV_ORDER;

// [নতুন] খবরের পাতার তারিখের রং (হালকা সবুজ, গাঢ় নয়)
const DATE_COLOR = '#43A047';

// [নতুন] twistcircle ব্যানার — ছবি GitHub রিপোর মূল জায়গায় 'twistcircle-banner.png' নামে থাকবে
// [পরিবর্তিত] অ্যাপ এখন Google Play-তে চালু — ক্লিক করলে সরাসরি Play Store-এ twistcircle-এর পাতায় যাবে
// [নতুন] ?v=2 যোগ করা হয়েছে, যাতে পাঠকদের ব্রাউজার পুরনো ছবি না দেখিয়ে নতুন ছবিটা আনে
const TWISTCIRCLE_BANNER_IMG = '/twistcircle-banner.png?v=2';
const TWISTCIRCLE_LINK = 'https://play.google.com/store/apps/details?id=com.twistcircle.app';

function toBnNumber(n){
  return String(n).split('').map(ch => /[0-9]/.test(ch) ? BN_DIGITS[ch] : ch).join('');
}
function formatDateBn(d){
  return `${BN_WEEKDAYS[d.getDay()]}, ${toBnNumber(d.getDate())} ${BN_MONTHS[d.getMonth()]} ${toBnNumber(d.getFullYear())}`;
}
function formatDateTimeBn(d){
  let h = d.getHours();
  const ampm = h >= 12 ? 'PM' : 'AM';
  h = h % 12; if (h === 0) h = 12;
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${formatDateBn(d)}, ${toBnNumber(h)}:${toBnNumber(mm)} ${ampm}`;
}
function formatDateEn(d){
  return `${toBnNumber(d.getDate())} ${BN_MONTHS[d.getMonth()]} ${toBnNumber(d.getFullYear())}`;
}

// [নতুন] বাংলাদেশের সংশোধিত বাংলা বর্ষপঞ্জি (১৪ এপ্রিল = ১ বৈশাখ) অনুযায়ী বঙ্গাব্দ
function gregorianToBangla(date){
  const y = date.getFullYear();
  const today = Date.UTC(y, date.getMonth(), date.getDate());
  let startYear = y;
  if (today < Date.UTC(y, 3, 14)) startYear = y - 1;
  const start = Date.UTC(startYear, 3, 14);
  let days = Math.round((today - start) / 86400000);
  const nextY = startYear + 1;
  const isLeap = (nextY % 4 === 0 && nextY % 100 !== 0) || nextY % 400 === 0;
  const lengths = [31,31,31,31,31,31,30,30,30,30,isLeap ? 30 : 29,30];
  let m = 0;
  while (m < 11 && days >= lengths[m]) { days -= lengths[m]; m++; }
  return { day: days + 1, month: m, year: startYear - 593 };
}
function formatBanglaCalBn(date){
  const b = gregorianToBangla(date);
  return `${BN_WEEKDAYS[date.getDay()]}, ${toBnNumber(b.day)} ${BANGLA_CAL_MONTHS[b.month]} ${toBnNumber(b.year)} বঙ্গাব্দ`;
}

function gregorianToHijri(date){
  const day = date.getDate();
  const month = date.getMonth() + 1;
  const year = date.getFullYear();
  let jd = Math.floor((1461 * (year + 4800 + Math.floor((month - 14) / 12))) / 4) +
    Math.floor((367 * (month - 2 - 12 * Math.floor((month - 14) / 12))) / 12) -
    Math.floor((3 * Math.floor((year + 4900 + Math.floor((month - 14) / 12)) / 100)) / 4) +
    day - 32075;
  let l = jd - 1948440 + 10632;
  const n = Math.floor((l - 1) / 10631);
  l = l - 10631 * n + 354;
  const j = Math.floor((10985 - l) / 5316) * Math.floor((50 * l) / 17719) + Math.floor(l / 5670) * Math.floor((43 * l) / 15238);
  l = l - Math.floor((30 - j) / 15) * Math.floor((17719 * j) / 50) - Math.floor(j / 16) * Math.floor((15238 * j) / 43) + 29;
  const hMonth = Math.floor((24 * l) / 709);
  const hDay = l - Math.floor((709 * hMonth) / 24);
  const hYear = 30 * n + j - 30;
  return { day: hDay, month: hMonth, year: hYear };
}
function formatHijriBn(date){
  const h = gregorianToHijri(date);
  return `${toBnNumber(h.day)} ${HIJRI_MONTHS_BN[h.month - 1]} ${toBnNumber(h.year)} হিজরি`;
}
function escapeHtml(str){
  return String(str || '')
    .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')
    .replace(/"/g,'&quot;').replace(/'/g,'&#039;');
}
function bodyToHtml(body){
  return (body || '').split(/\n\s*\n/).map(p => `<p>${escapeHtml(p).replace(/\n/g,'<br>')}</p>`).join('\n');
}
function slugify(title, index){
  const base = String(title)
    .trim()
    .replace(/["""'',.!?()\[\]:;]/g, '')
    .replace(/\s+/g, '-');
  // [নতুন] ফোল্ডারের নাম সর্বোচ্চ ২৫৫ byte হতে পারে (বাংলা অক্ষর ৩ byte),
  // তাই লম্বা শিরোনাম হলে নাম ছোট করা হবে — আগের ছোট লিংকগুলো বদলাবে না
  const suffix = `-${index}`;
  const MAX_BYTES = 200;
  let short = base;
  while (Buffer.byteLength(short + suffix, 'utf8') > MAX_BYTES) {
    short = Array.from(short).slice(0, -1).join('');
  }
  short = short.replace(/-+$/, '');
  return `${short}${suffix}`;
}
function catSlugify(cat){
  return String(cat).trim().replace(/\s+/g, '-');
}

// [নতুন] ছবির ঠিকানা পূর্ণাঙ্গ (https://...) করা
function absUrl(u){
  if (!u) return '';
  if (/^https?:\/\//.test(u)) return u;
  return SITE_URL + (String(u).startsWith('/') ? u : '/' + u);
}

// [নতুন] নিরাপদভাবে তারিখকে ISO ফরম্যাটে রূপান্তর (ভুল তারিখ থাকলে build বন্ধ হবে না)
function safeIso(value, fallback){
  const d = new Date(value);
  return isNaN(d.getTime()) ? fallback.toISOString() : d.toISOString();
}

// [নতুন] Google NewsArticle structured data (JSON-LD)
function newsArticleSchema(a, canonical){
  const data = {
    "@context": "https://schema.org",
    "@type": "NewsArticle",
    "mainEntityOfPage": { "@type": "WebPage", "@id": canonical },
    "headline": String(a.title || '').slice(0, 110),
    "image": [a.image ? absUrl(a.image) : `${SITE_URL}/logo.png`],
    "datePublished": safeIso(a.date, BUILD_TIME),
    "dateModified": safeIso(a.updated || a.date, BUILD_TIME),
    "author": a.reporter
      ? [{ "@type": "Person", "name": String(a.reporter) }]
      : [{ "@type": "Organization", "name": SITE_TITLE, "url": SITE_URL }],
    "publisher": {
      "@type": "Organization",
      "name": SITE_TITLE,
      "logo": { "@type": "ImageObject", "url": `${SITE_URL}/logo.png` }
    },
    "description": String(a.body || '').replace(/\s+/g, ' ').trim().slice(0, 160)
  };
  const json = JSON.stringify(data).replace(/</g, '\\u003c');
  return '<script type="application/ld+json">' + json + '</script>';
}

function readJson(p){ return JSON.parse(fs.readFileSync(p, 'utf8')); }

const articlesData = readJson('content/articles.json');
const settings = readJson('content/settings.json');
const articles = articlesData.articles || [];

if (fs.existsSync('article')) fs.rmSync('article', { recursive: true, force: true });
// [নতুন] ছোট লিংকের ফোল্ডার (/news/) প্রতিবার নতুন করে তৈরি হবে
if (fs.existsSync('news')) fs.rmSync('news', { recursive: true, force: true });
if (fs.existsSync('category')) fs.rmSync('category', { recursive: true, force: true });
fs.mkdirSync('article');
fs.mkdirSync('news');

const urls = [`${SITE_URL}/`];
// [নতুন] সাইটম্যাপে প্রতিটি পাতার শেষ আপডেটের সময় (lastmod)
const lastmodMap = {};

const SITE_TITLE = settings.site_title || 'দৈনিক করবার্তা';
const SITE_TAGLINE = settings.tagline || '';
const BUILD_TIME = new Date();

const foundCategories = [...new Set(articles.map(a => a.category).filter(Boolean))];
const categories = [
  ...CATEGORY_ORDER.filter(c => foundCategories.includes(c)),
  ...foundCategories.filter(c => !CATEGORY_ORDER.includes(c))
];

NAV_EXTRA_CATEGORIES.forEach(c => {
  if (!categories.includes(c)) categories.push(c);
});

// [নতুন] পুরো সাইটের Schema.org তথ্য (সংবাদমাধ্যম + ওয়েবসাইট) — প্রতিটি পাতায় বসবে
function siteSchema(){
  const data = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "NewsMediaOrganization",
        "@id": `${SITE_URL}/#organization`,
        "name": SITE_TITLE,
        "alternateName": SITE_NAME_EN,
        "url": `${SITE_URL}/`,
        "logo": { "@type": "ImageObject", "url": `${SITE_URL}/logo.png` },
        "email": "dainikkorbarta@gmail.com",
        "sameAs": [
          "https://www.facebook.com/share/1JY87mNj5v/",
          "https://x.com/dainikkorbarta"
        ]
      },
      {
        "@type": "WebSite",
        "@id": `${SITE_URL}/#website`,
        "url": `${SITE_URL}/`,
        "name": SITE_TITLE,
        "alternateName": SITE_NAME_EN,
        "inLanguage": "bn",
        "publisher": { "@id": `${SITE_URL}/#organization` }
      }
    ]
  };
  const json = JSON.stringify(data).replace(/</g, '\\u003c');
  return '<script type="application/ld+json">' + json + '</script>';
}

// [পরিবর্তিত] সম্পূর্ণ Open Graph, Twitter কার্ড, Schema ও আপডেটের সময় যোগ করা হয়েছে
// [পরিবর্তিত] হোমপেজ এখন ৩ কলাম: বামে বিজ্ঞাপন বক্স, মাঝে খবর, ডানে সর্বশেষ
// [নতুন] প্রধান খবর ও খবরের পাতার ছবি এখন সবসময় একই মাপে (১৬:৯) দেখাবে
// [পরিবর্তিত] ছবি কাটার সময় ওপরের অংশ রাখা হয় — যাতে মানুষের মাথা/মুখ কেটে না যায়
function pageHead(title, desc, canonical, ogImage, extraHead, ogType, updatedIso){
  const img = ogImage ? absUrl(ogImage) : `${SITE_URL}/logo.png`;
  const updated = updatedIso || BUILD_TIME.toISOString();
  return `<meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-7391506783919297" crossorigin="anonymous"></script>
  <title>${escapeHtml(title)}</title>
  <meta name="description" content="${escapeHtml(desc)}">
  <link rel="canonical" href="${canonical}">
  <meta property="og:type" content="${ogType || 'website'}">
  <meta property="og:site_name" content="${escapeHtml(SITE_TITLE)}">
  <meta property="og:locale" content="bn_BD">
  <meta property="og:title" content="${escapeHtml(title)}">
  <meta property="og:description" content="${escapeHtml(desc)}">
  <meta property="og:url" content="${canonical}">
  <meta property="og:image" content="${escapeHtml(img)}">
  <meta property="og:image:alt" content="${escapeHtml(title)}">
  <meta property="og:updated_time" content="${updated}">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:site" content="@dainikkorbarta">
  <meta name="twitter:title" content="${escapeHtml(title)}">
  <meta name="twitter:description" content="${escapeHtml(desc)}">
  <meta name="twitter:image" content="${escapeHtml(img)}">
  ${siteSchema()}
  <link rel="stylesheet" href="/style.css">
  <style>
    @keyframes marquee { 0% { transform: translateX(100%); } 100% { transform: translateX(-100%); } }
    .breaking-track { display:inline-block; white-space:nowrap; animation: marquee 25s linear infinite; }
    .home-grid { display:grid; grid-template-columns:190px minmax(0,1fr) 300px; gap:24px; align-items:start; }
    /* [পরিবর্তিত] কম্পিউটারে খবর পাশাপাশি ৩টি করে; ছোট স্ক্রিনে ২টি, মোবাইলে ১টি */
    .home-grid .news-grid { grid-template-columns:repeat(3, minmax(0,1fr)); gap:16px; }
    @media (max-width: 1250px) { .home-grid .news-grid { grid-template-columns:repeat(2, minmax(0,1fr)); } }
    .promo-col { position:sticky; top:12px; }
    /* [নতুন] কম্পিউটারে ডানের "সর্বশেষ" স্ক্রল করার সময় সাথে সাথে থাকবে, ফলে নিচে ফাঁকা দেখাবে না */
    .home-grid > .sidebar-col { position:sticky; top:12px; }
    @media (max-width: 1050px) {
      .home-grid { grid-template-columns:190px minmax(0,1fr); }
      .home-grid > .sidebar-col { grid-column:1 / -1; position:static; }
    }
    @media (max-width: 800px) {
      .home-grid { grid-template-columns:minmax(0,1fr); }
      .promo-col { position:static; }
      .promo-box { min-height:0; }
      /* [নতুন] মোবাইলে আগে খবর, তারপর বিজ্ঞাপন বক্স, শেষে সর্বশেষ */
      .home-grid > .news-col { order:-1; }
    }
    @media (max-width: 520px) { .home-grid .news-grid { grid-template-columns:minmax(0,1fr); } }
    .promo-box { width:100%; min-height:288px; box-sizing:border-box; background:#EAF3DE; border:2px solid #3B6D11; border-radius:8px; padding:14px 10px; text-align:center; display:flex; flex-direction:column; justify-content:space-between; gap:10px; }
    .promo-box .promo-label { background:#3B6D11; color:#fff; font-size:12px; padding:4px; border-radius:4px; }
    .promo-box .promo-main { margin:0; font-size:15px; font-weight:bold; line-height:1.55; color:#27500A; }
    .promo-box .promo-ad { margin:0; font-size:15px; font-weight:bold; line-height:1.55; color:#993C1D; }
    .promo-box .promo-contact { border-top:1px dashed #3B6D11; padding-top:8px; font-size:12px; line-height:1.7; color:#27500A; word-break:break-all; }
    .promo-box .promo-contact a { color:#27500A; text-decoration:none; }
    .news-row { display:flex; gap:14px; align-items:flex-start; text-decoration:none; color:inherit; padding:14px 0; border-bottom:1px solid #eee; }
    .news-row .row-img { width:150px; height:100px; object-fit:cover; object-position:center top; border-radius:6px; flex-shrink:0; }
    .news-row .row-text { flex:1; min-width:0; }
    .news-row .row-title { font-size:1.05rem; margin:4px 0; line-height:1.45; }
    .news-row .row-excerpt { font-size:14px; color:#555; margin:4px 0 6px; line-height:1.55; display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; overflow:hidden; }
    @media (max-width: 480px) {
      .news-row .row-img { width:110px; height:78px; }
      .news-row .row-title { font-size:1rem; }
    }
    .news-grid { display:grid; grid-template-columns:repeat(3, minmax(0,1fr)); gap:18px; }
    @media (max-width: 900px) { .news-grid { grid-template-columns:repeat(2, minmax(0,1fr)); } }
    @media (max-width: 520px) { .news-grid { grid-template-columns:minmax(0,1fr); } }
    .hero-img { width:100%; aspect-ratio:16/9; max-height:280px; object-fit:contain; object-position:center; display:block; border-radius:8px; margin-bottom:12px; background:#f0f4f2; }
    /* [পরিবর্তিত] প্রধান খবরের ছবি সর্বোচ্চ ২৮০ পিক্সেল উঁচু; ছবির কোনো অংশ কাটবে না (ফাঁকা অংশে হালকা রং), যাতে খাড়া বা বড় ছবিতেও শিরোনাম প্রথম স্ক্রিনেই দেখা যায় */
    .article-img { width:100%; aspect-ratio:16/9; object-fit:cover; object-position:center top; display:block; border-radius:8px; margin-bottom:16px; background:#f0f4f2; }
    .news-card { display:flex; flex-direction:column; text-decoration:none; color:inherit; background:#fff; border:1px solid #e6e6e6; border-radius:8px; overflow:hidden; }
    .news-card:hover { border-color:#1a5276; }
    .news-card .card-img { width:100%; aspect-ratio:16/10; object-fit:cover; object-position:center top; display:block; background:#f0f4f2; }
    .news-card .card-noimg { width:100%; aspect-ratio:16/10; display:flex; align-items:center; justify-content:center; background:#eef4f0; }
    .news-card .card-noimg img { width:64px; height:64px; border-radius:50%; opacity:.85; }
    .news-card .card-body { padding:10px 12px 12px; display:flex; flex-direction:column; flex:1; }
    .news-card .card-title { font-size:1rem; margin:4px 0 6px; line-height:1.45; }
    .news-card .card-excerpt { font-size:13.5px; color:#555; margin:0 0 8px; line-height:1.55; display:-webkit-box; -webkit-line-clamp:3; -webkit-box-orient:vertical; overflow:hidden; }
    .news-card .meta { margin-top:auto; font-size:12px; }
    .share-bar { display:flex; flex-wrap:wrap; align-items:center; gap:8px; margin:26px 0 0; padding:14px 0; border-top:1px solid #e6e6e6; border-bottom:1px solid #e6e6e6; }
    .share-label { font-weight:700; color:#1a5276; margin-right:4px; }
    .share-btn { display:inline-flex; align-items:center; gap:6px; padding:8px 12px; border-radius:6px; color:#fff !important; text-decoration:none; font-size:14px; font-family:inherit; border:0; cursor:pointer; line-height:1; }
    .share-btn:hover { opacity:.88; }
    .related-news { margin-top:36px; padding-top:18px; border-top:2px solid #1a5276; }
    .related-news h2 { margin:0 0 14px; font-size:1.25rem; color:#1a5276; }
    .related-grid { display:grid; grid-template-columns:repeat(2, minmax(0,1fr)); gap:16px; }
    @media (max-width: 520px) { .related-grid { grid-template-columns:minmax(0,1fr); } }
    .tc-banner { display:block; margin:0 auto; text-align:center; }
    .tc-banner img { display:block; width:100%; height:auto; border-radius:10px; }
    .tc-banner-home { margin-top:16px; }
    .tc-banner-article { max-width:360px; margin:32px auto 0; }
    @media (max-width: 800px) { .tc-banner-home { max-width:320px; } }
  </style>
  <!-- Google tag (gtag.js) -->
  <script async src="https://www.googletagmanager.com/gtag/js?id=G-MX0Q3361L2"></script>
  <script>
    window.dataLayer = window.dataLayer || [];
    function gtag(){dataLayer.push(arguments);}
    gtag('js', new Date());
    gtag('config', 'G-MX0Q3361L2');
  </script>
  ${extraHead || ''}`;
}

function categoryNav(){
  const links = NAV_ORDER.map(c =>
    `<a href="/category/${catSlugify(c)}/" style="padding:8px 14px;text-decoration:none;color:#222;font-size:14px;white-space:nowrap;">${escapeHtml(c)}</a>`
  ).join('');
  // [পরিবর্তিত] মেনু মাঝখানে (দুই পাশে সমান জায়গা), নিচে একটি স্পষ্ট লাইন; জায়গা কম হলে আগের মতো পাশে স্ক্রল হবে
  return `<nav style="border-top:1px solid #eee;border-bottom:2px solid #1a5276;overflow-x:auto;white-space:nowrap;background:#fafafa;">
    <div style="display:flex;width:max-content;margin:0 auto;">
    <a href="/" style="padding:8px 14px;text-decoration:none;color:#1a5276;font-weight:bold;font-size:14px;white-space:nowrap;">প্রচ্ছদ</a><a href="/" style="padding:8px 14px;text-decoration:none;color:#222;font-size:14px;white-space:nowrap;">সর্বশেষ</a>${links}
    </div>
  </nav>`;
}

function breakingNewsBar(){
  const latest3 = sortedArticles.slice(0, 3).map(a => escapeHtml(a.title));
  const text = latest3.join('   ●   ');
  return `<div style="background:#1a5276;color:#fff;display:flex;align-items:center;overflow:hidden;">
    <span style="background:#123a58;padding:8px 14px;font-weight:bold;font-size:13px;flex-shrink:0;white-space:nowrap;">ব্রেকিং নিউজ</span>
    <div style="overflow:hidden;flex:1;">
      <div class="breaking-track" style="padding:8px 0;font-size:13px;">${text || 'কোনো সংবাদ নেই'}</div>
    </div>
  </div>`;
}

function searchBox(){
  return `<form action="https://www.google.com/search" method="get" target="_blank" style="display:flex;gap:0;">
    <input type="hidden" name="as_sitesearch" value="dainikkorbarta.com">
    <input type="text" name="q" placeholder="অনুসন্ধান করুন..." style="padding:6px 10px;border:1px solid #ccc;border-radius:4px 0 0 4px;font-size:13px;width:160px;">
    <button type="submit" style="padding:6px 12px;border:1px solid #1a5276;background:#1a5276;color:#fff;border-radius:0 4px 4px 0;cursor:pointer;font-size:13px;">খুঁজুন</button>
  </form>`;
}

function topBar(){
  return `<div style="background:#f5f5f5;border-bottom:1px solid #eee;">
    <div class="wrap" style="display:flex;justify-content:flex-end;padding:4px 20px;">
      <a href="/epaper/" style="font-size:13px;color:#1a5276;text-decoration:none;font-weight:bold;">📰 ই-পেপার</a>
    </div>
  </div>`;
}

// [নতুন] হেডারের ডান পাশে আজকের দিন, সূর্যোদয় ও সূর্যাস্ত (ঢাকার সময়, প্রতিদিন নিজে থেকে আপডেট হয়)
function sunBox(){
  return `<style>
    .sun-box { position:absolute; right:20px; top:50%; transform:translateY(-50%); border:1px solid #cfe3d6; background:#f7fbf8; border-radius:10px; padding:10px 14px; text-align:left; font-size:13px; line-height:1.8; color:#333; min-width:170px; }
    .sun-box .sun-day { font-weight:bold; color:#2e8b57; font-size:14px; border-bottom:1px dashed #b9d8c4; margin-bottom:4px; padding-bottom:2px; }
    @media (max-width: 900px) { .sun-box { position:static; transform:none; margin:6px auto 0; text-align:center; } }
  </style>
  <div class="sun-box" id="sun-box">
    <div class="sun-day" id="sun-day">আজ</div>
    <div>🌅 সূর্যোদয়: <span id="sun-rise">-</span></div>
    <div>🌇 সূর্যাস্ত: <span id="sun-set">-</span></div>
  </div>
  <script>
  (function(){
    var LAT=23.8103, LNG=90.4125, TZ=6; // ঢাকা
    var bnDigits=['০','১','২','৩','৪','৫','৬','৭','৮','৯'];
    var bnWeekdays=['রবিবার','সোমবার','মঙ্গলবার','বুধবার','বৃহস্পতিবার','শুক্রবার','শনিবার'];
    function toBn(n){ return String(n).split('').map(function(ch){ return /[0-9]/.test(ch)?bnDigits[ch]:ch; }).join(''); }
    function rad(d){ return d*Math.PI/180; }
    function deg(r){ return r*180/Math.PI; }
    // NOAA পদ্ধতিতে সূর্যোদয়/সূর্যাস্ত (মিনিট, স্থানীয় সময়)
    function sunTimes(y,m,d){
      var a=Math.floor((14-m)/12), yy=y+4800-a, mm=m+12*a-3;
      var jd=d+Math.floor((153*mm+2)/5)+365*yy+Math.floor(yy/4)-Math.floor(yy/100)+Math.floor(yy/400)-32045;
      var t=(jd-2451545)/36525;
      var L0=(280.46646+t*(36000.76983+t*0.0003032))%360;
      var M=357.52911+t*(35999.05029-0.0001537*t);
      var e=0.016708634-t*(0.000042037+0.0000001267*t);
      var C=Math.sin(rad(M))*(1.914602-t*(0.004817+0.000014*t))+Math.sin(rad(2*M))*(0.019993-0.000101*t)+Math.sin(rad(3*M))*0.000289;
      var omega=125.04-1934.136*t;
      var lambda=L0+C-0.00569-0.00478*Math.sin(rad(omega));
      var eps0=23+(26+((21.448-t*(46.815+t*(0.00059-t*0.001813))))/60)/60;
      var eps=eps0+0.00256*Math.cos(rad(omega));
      var decl=deg(Math.asin(Math.sin(rad(eps))*Math.sin(rad(lambda))));
      var yv=Math.tan(rad(eps/2)); yv*=yv;
      var eqt=4*deg(yv*Math.sin(2*rad(L0))-2*e*Math.sin(rad(M))+4*e*yv*Math.sin(rad(M))*Math.cos(2*rad(L0))-0.5*yv*yv*Math.sin(4*rad(L0))-1.25*e*e*Math.sin(2*rad(M)));
      var ha=deg(Math.acos(Math.cos(rad(90.833))/(Math.cos(rad(LAT))*Math.cos(rad(decl)))-Math.tan(rad(LAT))*Math.tan(rad(decl))));
      var noon=720-4*LNG-eqt+TZ*60;
      return { rise: noon-4*ha, set: noon+4*ha };
    }
    function fmt(mins, isRise){
      var total=Math.round(mins), h=Math.floor(total/60), mi=total%60;
      var label = isRise ? (h<6?'ভোর':'সকাল') : (h<18?'বিকেল':'সন্ধ্যা');
      var h12 = h>12 ? h-12 : h;
      return label+' '+toBn(h12)+'টা '+toBn(mi<10?'0'+mi:mi)+' মিনিটে';
    }
    // দর্শক যে দেশেই থাকুন, ঢাকার তারিখ অনুযায়ী দেখাবে
    var now=new Date();
    var dhaka=new Date(now.getTime()+now.getTimezoneOffset()*60000+TZ*3600000);
    var st=sunTimes(dhaka.getFullYear(), dhaka.getMonth()+1, dhaka.getDate());
    var dayEl=document.getElementById('sun-day');
    if(dayEl) dayEl.textContent='আজ '+bnWeekdays[dhaka.getDay()];
    var r=document.getElementById('sun-rise'); if(r) r.textContent=fmt(st.rise,true);
    var s=document.getElementById('sun-set'); if(s) s.textContent=fmt(st.set,false);
  })();
  </script>`;
}

// [পরিবর্তিত] মাঝের তারিখ এখন বঙ্গাব্দে (যেমন: সোমবার, ১৩ আশ্বিন ১৪৩৩ বঙ্গাব্দ)
function siteHeader(){
  return `${topBar()}
  <style>
    /* [নতুন] কম্পিউটারে হেডারের উপর-নিচের ফাঁকা জায়গা কমানো (নকশা আগের মতোই) */
    .masthead { padding:0 0 6px; }
    /* [নতুন] হেডারের পটভূমি সবুজ (লোগোর রঙের সাথে মিলিয়ে) */
    .masthead { background:linear-gradient(180deg,#ebf6e2 0%,#d8edc9 100%); }
    /* [নতুন] মোবাইলে হেডার ছোট ও ফাঁকা জায়গা কম */
    @media (max-width: 600px) {
      .masthead { padding:6px 0 8px !important; }
      .masthead .mh-wrap { padding:8px 12px !important; gap:4px !important; }
      .masthead .mh-brand { gap:10px !important; }
      .masthead .mh-logo { height:44px !important; width:44px !important; }
      .masthead h1 { font-size:1.9rem !important; line-height:1.2; }
      .masthead .tagline { font-size:14px; margin-top:2px !important; }
      .masthead #today-date { font-size:12.5px !important; margin-top:4px !important; line-height:1.5; }
      .masthead .sun-box { display:flex; flex-wrap:wrap; justify-content:center; gap:2px 12px; padding:5px 10px; margin-top:2px !important; font-size:12px; line-height:1.6; min-width:0; border-radius:8px; }
      .masthead .sun-box .sun-day { width:100%; font-size:12.5px; margin-bottom:2px; padding-bottom:1px; }
      .masthead .mh-meta { gap:6px !important; }
      .masthead .mh-meta p { font-size:12px !important; }
    }
  </style>
  <header class="masthead">
    <div class="wrap mh-wrap" style="display:flex;flex-direction:column;align-items:center;text-align:center;gap:4px;padding:6px 20px 10px;position:relative;">
      <a href="/" style="text-decoration:none;color:inherit;">
        <div class="mh-brand" style="display:flex;align-items:center;justify-content:center;gap:14px;">
          <img class="mh-logo" src="/logo.png" alt="${escapeHtml(SITE_TITLE)}" style="height:64px;width:64px;border-radius:50%;flex-shrink:0;">
          <h1 style="margin:0;text-align:center;">${escapeHtml(SITE_TITLE)}</h1>
        </div>
        <p class="tagline" style="margin:2px auto 0;text-align:center;">${escapeHtml(SITE_TAGLINE)}</p>
        <p id="today-date" style="margin:4px auto 0;font-size:15px;color:#555;text-align:center;">${formatDateEn(BUILD_TIME)} | ${formatBanglaCalBn(BUILD_TIME)} | ${formatHijriBn(BUILD_TIME)}</p>
        <script>
        (function(){
          var bnDigits=['০','১','২','৩','৪','৫','৬','৭','৮','৯'];
          var bnWeekdays=['রবিবার','সোমবার','মঙ্গলবার','বুধবার','বৃহস্পতিবার','শুক্রবার','শনিবার'];
          var bnCalMonths=['বৈশাখ','জ্যৈষ্ঠ','আষাঢ়','শ্রাবণ','ভাদ্র','আশ্বিন','কার্তিক','অগ্রহায়ণ','পৌষ','মাঘ','ফাল্গুন','চৈত্র'];
          var enMonths=['জানুয়ারি','ফেব্রুয়ারি','মার্চ','এপ্রিল','মে','জুন','জুলাই','আগস্ট','সেপ্টেম্বর','অক্টোবর','নভেম্বর','ডিসেম্বর'];
          var hijriMonths=['মহররম','সফর','রবিউল আউয়াল','রবিউস সানি','জমাদিউল আউয়াল','জমাদিউস সানি','রজব','শাবান','রমজান','শাওয়াল','জিলকদ','জিলহজ'];
          function toBn(n){ return String(n).split('').map(function(ch){ return /[0-9]/.test(ch)?bnDigits[ch]:ch; }).join(''); }
          function banglaCal(d){
            var y=d.getFullYear();
            var today=Date.UTC(y,d.getMonth(),d.getDate());
            var startYear=(today<Date.UTC(y,3,14))?y-1:y;
            var days=Math.round((today-Date.UTC(startYear,3,14))/86400000);
            var ny=startYear+1;
            var leap=(ny%4===0&&ny%100!==0)||ny%400===0;
            var lengths=[31,31,31,31,31,31,30,30,30,30,leap?30:29,30];
            var m=0;
            while(m<11&&days>=lengths[m]){ days-=lengths[m]; m++; }
            return bnWeekdays[d.getDay()]+', '+toBn(days+1)+' '+bnCalMonths[m]+' '+toBn(startYear-593)+' বঙ্গাব্দ';
          }
          function enDate(d){ return toBn(d.getDate())+' '+enMonths[d.getMonth()]+' '+toBn(d.getFullYear()); }
          function toHijri(date){
            var day=date.getDate(), month=date.getMonth()+1, year=date.getFullYear();
            var jd=Math.floor((1461*(year+4800+Math.floor((month-14)/12)))/4)+Math.floor((367*(month-2-12*Math.floor((month-14)/12)))/12)-Math.floor((3*Math.floor((year+4900+Math.floor((month-14)/12))/100))/4)+day-32075;
            var l=jd-1948440+10632;
            var n=Math.floor((l-1)/10631);
            l=l-10631*n+354;
            var j=Math.floor((10985-l)/5316)*Math.floor((50*l)/17719)+Math.floor(l/5670)*Math.floor((43*l)/15238);
            l=l-Math.floor((30-j)/15)*Math.floor((17719*j)/50)-Math.floor(j/16)*Math.floor((15238*j)/43)+29;
            var hMonth=Math.floor((24*l)/709);
            var hDay=l-Math.floor((709*hMonth)/24);
            var hYear=30*n+j-30;
            return {day:hDay,month:hMonth,year:hYear};
          }
          function hijriDate(d){
            var h=toHijri(d);
            return toBn(h.day)+' '+hijriMonths[h.month-1]+' '+toBn(h.year)+' হিজরি';
          }
          var now=new Date();
          var el=document.getElementById('today-date');
          if(el) el.textContent = enDate(now)+' | '+banglaCal(now)+' | '+hijriDate(now);
        })();
        </script>
      </a>
      ${sunBox()}
      <div class="mh-meta" style="display:flex;align-items:center;gap:14px;flex-wrap:wrap;justify-content:center;">
        <p style="margin:0;font-size:14px;color:#555;">সর্বশেষ আপডেট: ${formatDateTimeBn(BUILD_TIME)}</p>
        ${searchBox()}
      </div>
    </div>
  </header>
  ${breakingNewsBar()}
  ${categoryNav()}`;
}

function siteFooter(){
  return `<footer style="background:linear-gradient(135deg,#2e8b57 0%,#3aa1c7 55%,#4fc3f7 100%);color:#fff;">
    <div class="wrap">
      <span style="color:#fff;">© ${toBnNumber(new Date().getFullYear())} <a href="/" style="color:#fff;text-decoration:underline;">হোমপেজ</a> ${escapeHtml(SITE_TITLE)}</span>
      <div style="margin:14px 0;text-align:center;display:flex;justify-content:center;gap:16px;">
        <a href="https://www.facebook.com/share/1JY87mNj5v/" target="_blank" rel="noopener" style="display:inline-block;" aria-label="Facebook">
          <svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="#fff"><path d="M22 12.06C22 6.51 17.52 2 12 2S2 6.51 2 12.06c0 5.02 3.66 9.18 8.44 9.94v-7.03H7.9v-2.91h2.54V9.85c0-2.51 1.49-3.9 3.77-3.9 1.09 0 2.24.2 2.24.2v2.46h-1.26c-1.24 0-1.63.78-1.63 1.57v1.88h2.78l-.44 2.91h-2.34V22c4.78-.76 8.44-4.92 8.44-9.94z"/></svg>
        </a>
        <a href="https://x.com/dainikkorbarta" target="_blank" rel="noopener" style="display:inline-block;" aria-label="X (Twitter)">
          <svg xmlns="http://www.w3.org/2000/svg" width="26" height="26" viewBox="0 0 24 24" fill="#fff"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>
        </a>
      </div>
      <div style="margin-top:10px;display:flex;gap:16px;flex-wrap:wrap;justify-content:center;font-size:13px;">
        <a href="/about-us/" style="color:#fff;">আমাদের সম্পর্কে</a>
        <a href="/contact-us/" style="color:#fff;">যোগাযোগ</a>
        <a href="/editorial-policy/" style="color:#fff;">সম্পাদকীয় নীতি</a>
        <a href="/privacy-policy/" style="color:#fff;">গোপনীয়তা নীতি</a>
        <a href="/terms-and-conditions/" style="color:#fff;">শর্তাবলী</a>
        <a href="/advertise/" style="color:#fff;">বিজ্ঞাপন দিন</a>
      </div>
    </div>
  </footer>`;
}

const sortedArticles = [...articles].sort((a, b) => new Date(b.date) - new Date(a.date));
const slugMap = [];
articles.forEach((a, i) => { slugMap.push({ index: i, slug: slugify(a.title, i) }); });
function slugOf(article){
  const idx = articles.indexOf(article);
  return slugMap.find(s => s.index === idx).slug;
}

// [নতুন] ছোট লিংক: প্রকাশের তারিখ ও সময় থেকে একটি স্থায়ী নম্বর (যেমন /news/2610041230/)
// নতুন খবর যোগ বা পুরোনো খবর মুছলেও অন্য খবরের লিংক বদলাবে না
function pad2(n){ return String(n).padStart(2, '0'); }
function baseNewsId(a, i){
  const d = new Date(a.date);
  if (isNaN(d.getTime())) return 'n' + i;
  return String(d.getUTCFullYear()).slice(2) + pad2(d.getUTCMonth() + 1) + pad2(d.getUTCDate()) +
    pad2(d.getUTCHours()) + pad2(d.getUTCMinutes());
}
const newsIds = [];
{
  const used = new Set();
  articles.forEach((a, i) => {
    const base = baseNewsId(a, i);
    let id = base;
    let k = 2;
    while (used.has(id)) { id = `${base}-${k}`; k++; }
    used.add(id);
    newsIds[i] = id;
  });
}
function urlOf(article){
  return `/news/${newsIds[articles.indexOf(article)]}/`;
}

function articlePageHtml(a, urlPath){
  const d = new Date(a.date);
  const title = `${escapeHtml(a.title)} - ${escapeHtml(SITE_TITLE)}`;
  const desc = escapeHtml((a.body || '').replace(/\n/g,' ').slice(0, 150));
  const canonical = `${SITE_URL}${urlPath}`;

  return `<!DOCTYPE html>
<html lang="bn">
<head>
  ${pageHead(title, desc, canonical, a.image,
    newsArticleSchema(a, canonical) +
    `<meta property="article:published_time" content="${safeIso(a.date, BUILD_TIME)}">` +
    `<meta property="article:modified_time" content="${safeIso(a.updated || a.date, BUILD_TIME)}">` +
    (a.category ? `<meta property="article:section" content="${escapeHtml(a.category)}">` : ''),
    'article', safeIso(a.updated || a.date, BUILD_TIME))}
</head>
<body>
  ${siteHeader()}
  <main class="wrap" style="max-width:760px;padding:36px 20px 60px;">
    <p><a href="/">← হোমপেজে ফিরুন</a></p>
    ${a.image ? `<img src="${escapeHtml(a.image)}" alt="${escapeHtml(a.title)}" class="article-img">` : ''}
    <span class="cat-tag">${escapeHtml(a.category)}</span>
    <h1 style="font-size:clamp(1.5rem,4vw,2.1rem);margin:10px 0 12px;line-height:1.35;">${escapeHtml(a.title)}</h1>
    <div class="meta"><strong style="color:${DATE_COLOR};font-weight:700;">${formatDateBn(d)}</strong>${a.reporter ? ' | প্রতিবেদক: ' + escapeHtml(a.reporter) : ''}</div>
    <div class="body-text" style="margin-top:20px;">${bodyToHtml(a.body)}</div>
    ${shareButtons(a, canonical)}
    ${relatedNews(a)}
    ${twistcircleBanner('article')}
    ${adBanner()}
  </main>
  ${siteFooter()}
</body>
</html>`;
}

// [নতুন] প্রতিটি খবরের নিচে সামাজিক মাধ্যমে শেয়ার করার বাটন
// (Facebook, WhatsApp, Messenger-এর বদলে Telegram, X এবং লিংক কপি — কোনো বাইরের স্ক্রিপ্ট লাগে না)
function shareButtons(a, canonical){
  const u = encodeURIComponent(canonical);
  const t = encodeURIComponent(String(a.title || ''));
  const ic = (d) => `<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="#fff" aria-hidden="true"><path d="${d}"/></svg>`;
  const FB = 'M22 12.06C22 6.51 17.52 2 12 2S2 6.51 2 12.06c0 5.02 3.66 9.18 8.44 9.94v-7.03H7.9v-2.91h2.54V9.85c0-2.51 1.49-3.9 3.77-3.9 1.09 0 2.24.2 2.24.2v2.46h-1.26c-1.24 0-1.63.78-1.63 1.57v1.88h2.78l-.44 2.91h-2.34V22c4.78-.76 8.44-4.92 8.44-9.94z';
  const XX = 'M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z';
  const WA = 'M12 2a10 10 0 0 0-8.66 15l-1.32 4.98 5.1-1.3A10 10 0 1 0 12 2zm0 2a8 8 0 1 1-4.1 14.87l-.3-.18-2.75.7.72-2.66-.2-.32A8 8 0 0 1 12 4zm-3.1 3.6c-.2 0-.5.07-.75.35-.26.28-.98.96-.98 2.33s1 2.7 1.14 2.89c.14.18 1.95 3.1 4.8 4.22 2.37.94 2.85.75 3.37.7.51-.05 1.66-.68 1.9-1.33.23-.66.23-1.22.16-1.33-.07-.12-.26-.19-.54-.33-.28-.14-1.66-.82-1.92-.91-.26-.1-.44-.14-.63.14-.19.28-.72.91-.89 1.1-.16.18-.33.2-.6.07-.29-.14-1.2-.45-2.28-1.41-.84-.75-1.41-1.68-1.58-1.96-.16-.28-.02-.43.13-.57.12-.13.28-.33.42-.5.14-.16.19-.28.28-.46.1-.19.05-.35-.02-.5-.07-.13-.62-1.52-.87-2.08-.22-.53-.45-.46-.62-.47h-.5z';
  const TG = 'M21.5 3.2 2.9 10.4c-1.27.5-1.26 1.2-.23 1.52l4.78 1.49 1.84 5.6c.22.62.11.86.76.86.5 0 .72-.23 1-.5l2.3-2.24 4.79 3.54c.88.49 1.52.24 1.74-.82l3.14-14.8c.32-1.29-.5-1.87-1.52-1.85zM8.9 13.2l9.27-5.85c.46-.28.89-.13.54.18l-7.95 7.17-.31 3.3z';
  const LK = 'M10.6 13.4a1 1 0 0 1 0-1.4l3.4-3.4a1 1 0 1 1 1.4 1.4L12 13.4a1 1 0 0 1-1.4 0zM13 6.5l1.4-1.4a4 4 0 0 1 5.6 5.6L18.6 12a1 1 0 0 1-1.4-1.4l1.4-1.4a2 2 0 0 0-2.8-2.8L14.4 7.9A1 1 0 0 1 13 6.5zm-2 11-1.4 1.4a4 4 0 0 1-5.6-5.6L5.4 12a1 1 0 0 1 1.4 1.4L5.4 14.8a2 2 0 0 0 2.8 2.8l1.4-1.4a1 1 0 0 1 1.4 1.4z';
  const btn = (href, bg, d, label) =>
    `<a href="${href}" target="_blank" rel="noopener" class="share-btn" style="background:${bg};">${ic(d)}<span>${label}</span></a>`;
  return `<div class="share-bar">
    <span class="share-label">শেয়ার করুন:</span>
    ${btn('https://www.facebook.com/sharer/sharer.php?u=' + u, '#1877F2', FB, 'Facebook')}
    ${btn('https://wa.me/?text=' + t + '%20' + u, '#25D366', WA, 'WhatsApp')}
    ${btn('https://t.me/share/url?url=' + u + '&text=' + t, '#229ED9', TG, 'Telegram')}
    ${btn('https://twitter.com/intent/tweet?url=' + u + '&text=' + t, '#000000', XX, 'X')}
    <button type="button" class="share-btn" style="background:#555;" onclick="(function(b){var l=${escapeHtml(JSON.stringify(canonical))};function ok(){b.querySelector('span').textContent='কপি হয়েছে';setTimeout(function(){b.querySelector('span').textContent='লিংক কপি';},2000);}if(navigator.clipboard&&window.isSecureContext){navigator.clipboard.writeText(l).then(ok,function(){prompt('লিংক কপি করুন:',l);});}else{prompt('লিংক কপি করুন:',l);}})(this)">${ic(LK)}<span>লিংক কপি</span></button>
  </div>`;
}

// [নতুন] সম্পর্কিত খবর: প্রথমে একই বিভাগের সর্বশেষ খবর, কম পড়লে অন্য সর্বশেষ খবর দিয়ে পূরণ (সর্বোচ্চ ৪টি)
function relatedNews(current, max){
  max = max || 4;
  const others = sortedArticles.filter(x => x !== current);
  const sameCat = current.category ? others.filter(x => x.category === current.category) : [];
  const picked = sameCat.slice(0, max);
  for (const x of others){
    if (picked.length >= max) break;
    if (!picked.includes(x)) picked.push(x);
  }
  if (!picked.length) return '';
  return `<section class="related-news">
    <h2>সম্পর্কিত খবর</h2>
    <div class="related-grid">${picked.map(x => articleGridCard(x)).join('')}</div>
  </section>`;
}

// [নতুন] twistcircle ব্যানার (হোমপেজে বাম পাশে, খবরের পাতায় নিচে)
function twistcircleBanner(place){
  return `<a href="${TWISTCIRCLE_LINK}" target="_blank" rel="noopener" class="tc-banner tc-banner-${place}" aria-label="twistcircle — Google Play থেকে ডাউনলোড করুন">
    <img src="${TWISTCIRCLE_BANNER_IMG}" alt="twistcircle — বট-মুক্ত সামাজিক যোগাযোগের মাধ্যম, এখন Google Play-তে পাওয়া যাচ্ছে" width="720" height="720" loading="lazy">
  </a>`;
}

// [নতুন] পুরোনো লম্বা লিংকে (/article/...) কেউ এলে স্বয়ংক্রিয়ভাবে নতুন ছোট লিংকে পাঠানো হবে
function redirectPageHtml(urlPath){
  const full = `${SITE_URL}${urlPath}`;
  return `<!DOCTYPE html>
<html lang="bn">
<head>
  <meta charset="UTF-8">
  <title>${escapeHtml(SITE_TITLE)}</title>
  <link rel="canonical" href="${full}">
  <meta http-equiv="refresh" content="0; url=${urlPath}">
  <script>location.replace(${JSON.stringify(urlPath)});</script>
</head>
<body>
  <p>এই খবরটি নতুন ঠিকানায় আছে: <a href="${urlPath}">${full}</a></p>
</body>
</html>`;
}

articles.forEach((a) => {
  const urlPath = urlOf(a);
  const id = newsIds[articles.indexOf(a)];
  const dir = path.join('news', id);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'index.html'), articlePageHtml(a, urlPath));
  urls.push(`${SITE_URL}${urlPath}`);
  lastmodMap[`${SITE_URL}${urlPath}`] = safeIso(a.updated || a.date, BUILD_TIME);

  const oldDir = path.join('article', slugOf(a));
  fs.mkdirSync(oldDir, { recursive: true });
  fs.writeFileSync(path.join(oldDir, 'index.html'), redirectPageHtml(urlPath));
});

fs.mkdirSync('content', { recursive: true });
fs.writeFileSync('content/article-slugs.json', JSON.stringify(slugMap, null, 2));

// [নতুন] সারির জন্য সংক্ষিপ্তসার (না থাকলে বিস্তারিত সংবাদের শুরুর অংশ)
function shortExcerpt(a){
  const src = a.excerpt || a.body || '';
  const clean = String(src).replace(/\s+/g, ' ').trim();
  return clean.length > 160 ? clean.slice(0, 160) + '…' : clean;
}

// [পরিবর্তিত] ছোট সংবাদগুলো এখন row আকারে: বামে ছবি, ডানে বিভাগ, শিরোনাম, সংক্ষিপ্তসার ও তারিখ
function articleCard(a, big){
  const link = urlOf(a);
  const d = new Date(a.date);
  if (big){
    return `<a href="${link}" style="display:block;text-decoration:none;color:inherit;">
      ${a.image ? `<img src="${escapeHtml(a.image)}" alt="${escapeHtml(a.title)}" class="hero-img">` : ''}
      <span class="cat-tag">${escapeHtml(a.category)}</span>
      <h2 style="font-size:1.6rem;margin:8px 0 6px;line-height:1.4;">${escapeHtml(a.title)}</h2>
      <div class="meta">${formatDateBn(d)}</div>
    </a>`;
  }
  const ex = shortExcerpt(a);
  return `<a href="${link}" class="news-row">
    ${a.image ? `<img src="${escapeHtml(a.image)}" alt="${escapeHtml(a.title)}" class="row-img">` : ''}
    <div class="row-text">
      <span class="cat-tag">${escapeHtml(a.category)}</span>
      <h3 class="row-title">${escapeHtml(a.title)}</h3>
      ${ex ? `<p class="row-excerpt">${escapeHtml(ex)}</p>` : ''}
      <div class="meta" style="font-size:12px;">${formatDateBn(d)}</div>
    </div>
  </a>`;
}

// [নতুন] পাশাপাশি কার্ডের জন্য: ওপরে ছবি (না থাকলে লোগো), নিচে বিভাগ, শিরোনাম, সংক্ষিপ্তসার ও তারিখ
function articleGridCard(a){
  const link = urlOf(a);
  const d = new Date(a.date);
  const ex = shortExcerpt(a);
  const pic = a.image
    ? `<img src="${escapeHtml(a.image)}" alt="${escapeHtml(a.title)}" class="card-img" loading="lazy">`
    : `<div class="card-noimg"><img src="/logo.png" alt=""></div>`;
  return `<a href="${link}" class="news-card">
    ${pic}
    <div class="card-body">
      <span class="cat-tag">${escapeHtml(a.category)}</span>
      <h3 class="card-title">${escapeHtml(a.title)}</h3>
      ${ex ? `<p class="card-excerpt">${escapeHtml(ex)}</p>` : ''}
      <div class="meta">${formatDateBn(d)}</div>
    </div>
  </a>`;
}

function adBanner(){
  const ad = settings.advertisement;
  if (!ad || !ad.ad_image) return '';
  const img = `<img src="${escapeHtml(ad.ad_image)}" alt="${escapeHtml(ad.advertiser_name || 'বিজ্ঞাপন')}" style="max-width:100%;border-radius:6px;">`;
  return `<div style="margin:20px 0;text-align:center;">
    <div style="font-size:11px;color:#999;margin-bottom:4px;">বিজ্ঞাপন</div>
    ${ad.ad_link ? `<a href="${escapeHtml(ad.ad_link)}" target="_blank" rel="noopener sponsored">${img}</a>` : img}
  </div>`;
}

// [নতুন] হোমপেজের বাম পাশের বিজ্ঞাপন বক্স (প্রায় ২×৩ ইঞ্চি)
function promoBox(){
  return `<aside class="promo-col">
    <div class="promo-box">
      <div class="promo-label">বিজ্ঞাপন</div>
      <p class="promo-main">অনলাইন নিউজ পোর্টাল দৈনিক করবার্তা'য় আপনার এলাকার খবর দেখুন</p>
      <p class="promo-ad"><a href="/advertise/" style="color:inherit;text-decoration:underline;">আপনার পণ্যের বিজ্ঞাপন দিন</a></p>
      <div class="promo-contact">
        যোগাযোগ<br>
        <a href="tel:+8801860317788">০১৮৬০৩১৭৭৮৮</a><br>
        <a href="mailto:dainikkorbarta@gmail.com">dainikkorbarta@gmail.com</a>
      </div>
    </div>
    ${twistcircleBanner('home')}
  </aside>`;
}

function latestSidebar(list){
  const items = list.slice(0, 8).map(a => {
    return `<a href="${urlOf(a)}" style="display:block;text-decoration:none;color:#222;padding:10px 0;border-bottom:1px solid #eee;font-size:14px;line-height:1.5;">${escapeHtml(a.title)}</a>`;
  }).join('');
  return `<aside class="sidebar-col" style="background:#fafafa;border-radius:8px;padding:16px;">
    ${adBanner()}
    <h3 style="margin:0 0 10px;font-size:1.1rem;border-bottom:2px solid #1a5276;padding-bottom:8px;">সর্বশেষ</h3>
    ${items || '<p>কোনো সংবাদ নেই।</p>'}
  </aside>`;
}

// [পরিবর্তিত] হোমপেজের টাইটেল ও ডেসক্রিপশনে কমন কিওয়ার্ড আছে, ডেসক্রিপশন ১৬০ অক্ষরের মধ্যে (SEO)
// [পরিবর্তিত] বামে বিজ্ঞাপন বক্স যোগ হয়েছে (পেজ আরও চওড়া করে বক্স আরও বামে নেওয়া হয়েছে); মাঝে খবর পাশাপাশি ২টি করে; মোবাইলে সব একটার নিচে আরেকটা
function homePageHtml(){
  const title = `${SITE_TITLE}${SITE_TAGLINE ? ' — ' + SITE_TAGLINE : ''} | ${SITE_NAME_EN}`;
  const desc = `${SITE_TITLE} (${SITE_NAME_EN})${SITE_TAGLINE ? ' — ' + SITE_TAGLINE + '।' : '।'} রাজনীতি, খেলা, প্রযুক্তি, স্বাস্থ্য ও জেলার সর্বশেষ বাংলা সংবাদ।`;
  const canonical = `${SITE_URL}/`;

  const hero = sortedArticles[0];
  const rest = sortedArticles.slice(1);
  const rowCards = rest.map(a => articleGridCard(a)).join('');

  return `<!DOCTYPE html>
<html lang="bn">
<head>
  ${pageHead(title, desc, canonical, null)}
</head>
<body>
  ${siteHeader()}
  <main class="wrap home-grid" style="max-width:1400px;padding:24px 20px 60px;">
    ${promoBox()}
    <div class="news-col" style="min-width:0;">
      ${hero ? articleCard(hero, true) : '<p>এখনো কোনো সংবাদ প্রকাশিত হয়নি।</p>'}
      <div class="news-grid" style="margin-top:20px;">${rowCards}</div>
    </div>
    ${latestSidebar(sortedArticles)}
  </main>
  ${siteFooter()}
</body>
</html>`;
}

fs.writeFileSync('index.html', homePageHtml());

categories.forEach(cat => {
  const catArticles = sortedArticles.filter(a => a.category === cat);
  const slug = catSlugify(cat);
  const title = `${escapeHtml(cat)} - ${escapeHtml(SITE_TITLE)}`;
  const canonical = `${SITE_URL}/category/${slug}/`;
  const items = catArticles.map(a => articleGridCard(a)).join('');

  const html = `<!DOCTYPE html>
<html lang="bn">
<head>
  ${pageHead(title, `${escapeHtml(cat)} বিভাগের সর্বশেষ সংবাদ`, canonical, null)}
</head>
<body>
  ${siteHeader()}
  <main class="wrap" style="max-width:1100px;padding:24px 20px 60px;">
    <h2 style="border-bottom:2px solid #1a5276;padding-bottom:10px;">${escapeHtml(cat)}</h2>
    ${items ? `<div class="news-grid">${items}</div>` : '<p>এই বিভাগে এখনো কোনো সংবাদ নেই।</p>'}
  </main>
  ${siteFooter()}
</body>
</html>`;
  const dir = path.join('category', slug);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'index.html'), html);
  urls.push(canonical);
});

function staticPageHtml(title, desc, bodyHtml, canonical){
  return `<!DOCTYPE html>
<html lang="bn">
<head>
  ${pageHead(title, desc, canonical, null)}
</head>
<body>
  ${siteHeader()}
  <main class="wrap" style="max-width:760px;padding:36px 20px 60px;">
    ${bodyHtml}
  </main>
  ${siteFooter()}
</body>
</html>`;
}

const staticPages = [
  {
    slug: 'about-us',
    title: `আমাদের সম্পর্কে - ${SITE_TITLE}`,
    desc: `${SITE_TITLE} সম্পর্কে জানুন`,
    body: `
      <h1 style="border-bottom:2px solid #1a5276;padding-bottom:10px;">আমাদের সম্পর্কে</h1>
      <div class="body-text" style="margin-top:16px;">
        <p>${escapeHtml(SITE_TITLE)} একটি বাংলা অনলাইন সংবাদমাধ্যম, যার লক্ষ্য পাঠকদের কাছে সঠিক, নির্ভরযোগ্য ও সময়োপযোগী সংবাদ পৌঁছে দেওয়া।</p>
        <p>আমরা জাতীয়, আন্তর্জাতিক, রাজনীতি, অর্থনীতি, খেলাধূলা, বিনোদন, বিজ্ঞান ও প্রযুক্তি এবং স্বাস্থ্য বিষয়ক সংবাদ নিয়মিত প্রকাশ করে থাকি।</p>
        <p>আপনার যেকোনো মতামত, পরামর্শ বা সংবাদ পাঠাতে আমাদের সাথে যোগাযোগ পাতার মাধ্যমে যোগাযোগ করতে পারেন।</p>
      </div>`
  },
  {
    slug: 'contact-us',
    title: `যোগাযোগ - ${SITE_TITLE}`,
    desc: `${SITE_TITLE}-এর সাথে যোগাযোগ করুন`,
    body: `
      <h1 style="border-bottom:2px solid #1a5276;padding-bottom:10px;">যোগাযোগ</h1>
      <div class="body-text" style="margin-top:16px;">
        <p><strong>মোঃ আমিনুল ইসলাম</strong><br>সম্পাদক</p>
        <p>মোবাইল নম্বর: ০১৮৬০৩১৭৭৮৮</p>
        <p>ইমেইল: <a href="mailto:dainikkorbarta@gmail.com">dainikkorbarta@gmail.com</a></p>
      </div>`
  },
  {
    // [নতুন] সম্পাদকীয় নীতি
    slug: 'editorial-policy',
    title: `সম্পাদকীয় নীতি - ${SITE_TITLE}`,
    desc: `${SITE_TITLE}-এর সম্পাদকীয় নীতি: বস্তুনিষ্ঠতা, তথ্য যাচাই, সংশোধন, গোপনীয়তা ও সাংবাদিকতার নৈতিকতা`,
    body: `
      <h1 style="border-bottom:2px solid #1a5276;padding-bottom:10px;">সম্পাদকীয় নীতি</h1>
      <div class="body-text" style="margin-top:16px;">
        <p>${escapeHtml(SITE_TITLE)} একটি স্বাধীন বাংলা অনলাইন সংবাদমাধ্যম। সত্য, বস্তুনিষ্ঠ ও দায়িত্বশীল সাংবাদিকতার মাধ্যমে পাঠকের আস্থা অর্জনই আমাদের মূল লক্ষ্য। আমাদের প্রতিটি সংবাদ, ছবি, ভিডিও ও লেখা নিচের নীতিমালা অনুসরণ করে প্রকাশিত হয়।</p>

        <h2>১. বস্তুনিষ্ঠতা ও নিরপেক্ষতা</h2>
        <p>আমরা কোনো রাজনৈতিক দল, গোষ্ঠী, প্রতিষ্ঠান বা ব্যক্তির পক্ষে বা বিপক্ষে পক্ষপাতমূলক সংবাদ প্রকাশ করি না। বিতর্কিত বা অভিযোগমূলক বিষয়ে সংশ্লিষ্ট সব পক্ষের বক্তব্য নেওয়ার চেষ্টা করা হয়। কোনো পক্ষ বক্তব্য দিতে অস্বীকৃতি জানালে বা যোগাযোগ সম্ভব না হলে তা সংবাদে উল্লেখ করা হয়।</p>

        <h2>২. তথ্য যাচাই ও সূত্র</h2>
        <p>প্রকাশের আগে প্রতিটি তথ্য যথাসম্ভব একাধিক নির্ভরযোগ্য সূত্র থেকে যাচাই করা হয়। প্রত্যক্ষদর্শী, সংশ্লিষ্ট কর্তৃপক্ষ, সরকারি নথি ও প্রামাণ্য দলিলকে অগ্রাধিকার দেওয়া হয়। সামাজিক যোগাযোগমাধ্যমে ছড়িয়ে পড়া তথ্য, ছবি বা ভিডিও যাচাই ছাড়া সংবাদ হিসেবে প্রকাশ করা হয় না। অন্য সংবাদমাধ্যমের তথ্য ব্যবহার করলে সূত্র উল্লেখ করা হয়।</p>

        <h2>৩. সূত্রের গোপনীয়তা</h2>
        <p>জনস্বার্থে তথ্য প্রদানকারী কোনো সূত্র পরিচয় গোপন রাখতে চাইলে আমরা তা রক্ষা করি। তবে বেনামি সূত্রের তথ্য অন্য উপায়ে যাচাই না করে প্রকাশ করা হয় না, এবং বেনামি সূত্র ব্যবহার করে কারও বিরুদ্ধে ব্যক্তিগত আক্রমণ করা হয় না।</p>

        <h2>৪. ভুল সংশোধন নীতি</h2>
        <p>সতর্কতা সত্ত্বেও কোনো সংবাদে ভুল তথ্য প্রকাশিত হলে, ভুল চিহ্নিত হওয়ামাত্র তা দ্রুত সংশোধন করা হয়। গুরুত্বপূর্ণ সংশোধনের ক্ষেত্রে সংবাদের সঙ্গে সংশোধনীর বিষয়টি স্পষ্টভাবে উল্লেখ করা হয়। কোনো সংবাদ নিয়ে সংশ্লিষ্ট ব্যক্তি বা প্রতিষ্ঠানের আপত্তি থাকলে তাদের প্রতিবাদ বা ব্যাখ্যা প্রকাশের সুযোগ দেওয়া হয়।</p>

        <h2>৫. ব্যক্তিগত গোপনীয়তা ও মানবিক মর্যাদা</h2>
        <p>জনস্বার্থের প্রয়োজন ছাড়া কারও ব্যক্তিগত জীবনে অনুপ্রবেশ করা হয় না। যৌন নির্যাতনের শিকার ব্যক্তি এবং শিশুদের (১৮ বছরের কম বয়সী) নাম, ছবি, ঠিকানা বা পরিচয় প্রকাশ পায় এমন কোনো তথ্য প্রকাশ করা হয় না। আদালতে দোষী প্রমাণিত না হওয়া পর্যন্ত অভিযুক্ত ব্যক্তিকে অপরাধী হিসেবে উপস্থাপন করা হয় না। দুর্ঘটনা, মৃত্যু ও শোকের সংবাদ পরিবেশনে সংবেদনশীলতা বজায় রাখা হয়।</p>

        <h2>৬. ছবি ও ভিডিও</h2>
        <p>বিভ্রান্তি সৃষ্টি করতে পারে এমনভাবে ছবি বা ভিডিও সম্পাদনা বা বিকৃত করা হয় না। অতিরিক্ত রক্তাক্ত, বীভৎস বা পাঠকের জন্য বিচলিতকর দৃশ্য প্রকাশ থেকে বিরত থাকা হয়। পুরোনো বা প্রতীকী ছবি ব্যবহার করলে তা স্পষ্টভাবে উল্লেখ করা হয়।</p>

        <h2>৭. সংবাদ ও মতামতের পার্থক্য</h2>
        <p>সংবাদ ও মতামত আলাদাভাবে প্রকাশ করা হয়। "মতামত" বিভাগে প্রকাশিত লেখা সংশ্লিষ্ট লেখকের নিজস্ব মত; তা ${escapeHtml(SITE_TITLE)}-এর অবস্থান হিসেবে গণ্য হবে না। শিরোনাম অবশ্যই সংবাদের মূল বিষয়ের সঙ্গে সঙ্গতিপূর্ণ হবে; পাঠক টানতে বিভ্রান্তিকর বা অতিরঞ্জিত শিরোনাম (ক্লিকবেইট) ব্যবহার করা হয় না।</p>

        <h2>৮. বিজ্ঞাপন ও সংবাদের স্বাধীনতা</h2>
        <p>বিজ্ঞাপন ও সংবাদ সম্পূর্ণ আলাদা রাখা হয়। প্রতিটি বিজ্ঞাপন "বিজ্ঞাপন" হিসেবে স্পষ্টভাবে চিহ্নিত থাকে। কোনো বিজ্ঞাপনদাতা বা পৃষ্ঠপোষক আমাদের সংবাদের বিষয়বস্তু বা সম্পাদকীয় সিদ্ধান্তে প্রভাব খাটাতে পারেন না। অর্থের বিনিময়ে প্রকাশিত কোনো কনটেন্ট সংবাদ হিসেবে উপস্থাপন করা হয় না।</p>

        <h2>৯. স্বার্থের সংঘাত</h2>
        <p>সংবাদ সংগ্রহ বা প্রকাশের বিনিময়ে আমাদের কোনো প্রতিবেদক বা সম্পাদক কারও কাছ থেকে অর্থ, উপহার বা সুবিধা গ্রহণ করেন না। কোনো সংবাদের সঙ্গে প্রতিষ্ঠান বা সংশ্লিষ্ট কারও ব্যক্তিগত বা ব্যবসায়িক স্বার্থ জড়িত থাকলে তা পাঠকের কাছে প্রকাশ করা হয়।</p>

        <h2>১০. পাঠক সংবাদ</h2>
        <p>পাঠকদের পাঠানো সংবাদ, ছবি ও লেখা "পাঠক সংবাদ" বিভাগে প্রকাশ করা হয়। প্রকাশের আগে তা যাচাই ও সম্পাদনা করা হয়, এবং প্রয়োজনে প্রকাশ না করার অধিকার সম্পাদক সংরক্ষণ করেন। পাঠানো তথ্যের সত্যতার দায় প্রেরকের ওপরও বর্তায়।</p>

        <h2>১১. আইন, সমাজ ও নৈতিকতা</h2>
        <p>আমরা বাংলাদেশের সংবিধান ও প্রচলিত আইন মেনে চলি এবং বাংলাদেশ প্রেস কাউন্সিল প্রণীত সাংবাদিকতার আচরণবিধি অনুসরণের চেষ্টা করি। ধর্মীয়, জাতিগত বা সাম্প্রদায়িক বিদ্বেষ ছড়ায়, সহিংসতায় উসকানি দেয়, গুজব ছড়ায় বা জাতীয় নিরাপত্তা ও জনশৃঙ্খলা বিঘ্নিত করে এমন কোনো কনটেন্ট প্রকাশ করা হয় না। আত্মহত্যার সংবাদে পদ্ধতির বিস্তারিত বর্ণনা দেওয়া হয় না।</p>

        <h2>১২. কপিরাইট</h2>
        <p>অন্যের লেখা, ছবি বা ভিডিও অনুমতি ও সূত্র উল্লেখ ছাড়া ব্যবহার করা হয় না। ${escapeHtml(SITE_TITLE)}-এ প্রকাশিত মৌলিক কনটেন্ট লিখিত অনুমতি ছাড়া পুনঃপ্রকাশ করা যাবে না; তবে সূত্র উল্লেখ করে সংবাদের লিংক শেয়ার করা যাবে।</p>

        <h2>১৩. অভিযোগ ও যোগাযোগ</h2>
        <p>কোনো সংবাদ সম্পর্কে অভিযোগ, সংশোধনের অনুরোধ বা প্রতিবাদ জানাতে সরাসরি সম্পাদকের সঙ্গে যোগাযোগ করুন। প্রতিটি অভিযোগ গুরুত্বের সঙ্গে বিবেচনা করে যথাসম্ভব দ্রুত ব্যবস্থা নেওয়া হয়।</p>
        <p><strong>মোঃ আমিনুল ইসলাম</strong>, সম্পাদক<br>
        মোবাইল: <a href="tel:+8801860317788">০১৮৬০৩১৭৭৮৮</a><br>
        ইমেইল: <a href="mailto:dainikkorbarta@gmail.com">dainikkorbarta@gmail.com</a></p>

        <h2>নীতিমালার পরিবর্তন</h2>
        <p>প্রয়োজনে ${escapeHtml(SITE_TITLE)} কর্তৃপক্ষ এই সম্পাদকীয় নীতি হালনাগাদ করতে পারে। যেকোনো পরিবর্তন এই পাতায় প্রকাশ করা হবে।</p>
      </div>`
  },
  {
    slug: 'privacy-policy',
    title: `গোপনীয়তা নীতি - ${SITE_TITLE}`,
    desc: `${SITE_TITLE}-এর গোপনীয়তা নীতি`,
    body: `
      <h1 style="border-bottom:2px solid #1a5276;padding-bottom:10px;">গোপনীয়তা নীতি</h1>
      <div class="body-text" style="margin-top:16px;">
        <p>${escapeHtml(SITE_TITLE)} পাঠকদের ব্যক্তিগত তথ্যের গোপনীয়তাকে গুরুত্ব সহকারে বিবেচনা করে। এই ওয়েবসাইট ব্যবহারের মাধ্যমে আপনি নিচের নীতিতে সম্মত হচ্ছেন বলে গণ্য হবে।</p>
        <p><strong>তথ্য সংগ্রহ:</strong> আমরা সাধারণত ভিজিটরদের ব্যক্তিগত তথ্য সংগ্রহ করি না, তবে ভিজিটর কাউন্টার ও অ্যানালিটিক্স টুলের মাধ্যমে সাধারণ ব্যবহার পরিসংখ্যান (ব্রাউজার, ভিজিটের সময়, পৃষ্ঠা ভিউ ইত্যাদি) সংগ্রহ হতে পারে।</p>
        <p><strong>কুকিজ:</strong> ওয়েবসাইটের কার্যকারিতা উন্নত করতে কুকিজ ব্যবহার করা হতে পারে।</p>
        <p><strong>তৃতীয় পক্ষ:</strong> আমাদের সাইটে ব্যবহৃত কোনো তৃতীয় পক্ষের বিজ্ঞাপন বা সেবার গোপনীয়তা নীতি তাদের নিজস্ব নিয়ম অনুযায়ী পরিচালিত হয়।</p>
        <p>এই নীতিতে যেকোনো পরিবর্তন এই পাতায় প্রকাশ করা হবে।</p>
      </div>`
  },
  {
    // [নতুন] বিজ্ঞাপন দিন পেজ
    slug: 'advertise',
    title: `বিজ্ঞাপন দিন - ${SITE_TITLE}`,
    desc: `${SITE_TITLE}-এ বিজ্ঞাপন দিন: বিজ্ঞাপনের জায়গা, রেট ও যোগাযোগ`,
    body: `
      <style>
        .ad-cards { display:grid; grid-template-columns:repeat(auto-fit,minmax(200px,1fr)); gap:14px; margin:14px 0 22px; }
        .ad-card { border:1px solid #cfe3d6; border-radius:10px; padding:14px 16px; background:#f7fbf8; }
        .ad-card h3 { margin:0 0 6px; font-size:16px; color:#1a5276; }
        .ad-card .ad-price { font-size:20px; font-weight:bold; color:#2e8b57; margin:4px 0; }
        .ad-card p { margin:4px 0; font-size:14px; line-height:1.6; }
        .ad-offer { background:#fff4e5; border:1px dashed #e67e22; border-radius:10px; padding:12px 16px; margin:18px 0; font-size:15px; }
        .ad-package { border:2px solid #2e8b57; border-radius:10px; padding:16px; margin:18px 0; background:#f2faf5; }
        .ad-btns { display:flex; flex-wrap:wrap; gap:10px; margin-top:12px; }
        .ad-btn { display:inline-block; padding:10px 18px; border-radius:8px; color:#fff !important; text-decoration:none; font-weight:bold; font-size:15px; }
      </style>
      <h1 style="border-bottom:2px solid #1a5276;padding-bottom:10px;">বিজ্ঞাপন দিন</h1>
      <div class="body-text" style="margin-top:16px;">
        <p>অনলাইন নিউজ পোর্টাল ${escapeHtml(SITE_TITLE)}-এ বিজ্ঞাপন দিয়ে আপনার প্রতিষ্ঠান, পণ্য বা সেবা সহজেই এলাকার পাঠকদের কাছে পৌঁছে দিন। আমাদের ওয়েবসাইট ও Facebook পেজে প্রতিদিন পাঠকেরা স্থানীয় ও জাতীয় সংবাদ পড়েন।</p>

        <div class="ad-offer">🎁 <strong>বিশেষ অফার:</strong> নতুন বিজ্ঞাপনদাতাদের জন্য প্রথম মাসে <strong>৫০% ছাড়</strong>।</div>

        <h2>ওয়েবসাইট বিজ্ঞাপন (মাসিক)</h2>
        <div class="ad-cards">
          <div class="ad-card"><h3>হোমপেজ বিজ্ঞাপন বক্স</h3><div class="ad-price">২,৫০০ টাকা</div><p>হোমপেজের পাশের বক্সে পুরো মাস আপনার বিজ্ঞাপন।</p></div>
          <div class="ad-card"><h3>সংবাদের নিচে বিজ্ঞাপন</h3><div class="ad-price">২,০০০ টাকা</div><p>প্রতিটি সংবাদ পাতার নিচে পুরো মাস আপনার বিজ্ঞাপন।</p></div>
          <div class="ad-card"><h3>হোমপেজ + সংবাদের নিচে</h3><div class="ad-price">৪,০০০ টাকা</div><p>দুই জায়গায় একসাথে, বেশি পাঠকের কাছে পৌঁছানোর জন্য।</p></div>
        </div>

        <h2>প্রমোশনাল কনটেন্ট</h2>
        <div class="ad-cards">
          <div class="ad-card"><h3>প্রতিষ্ঠান পরিচিতি</h3><div class="ad-price">১,০০০ টাকা</div><p>ওয়েবসাইট ও Facebook পেজে আপনার প্রতিষ্ঠানের পরিচিতিমূলক লেখা। স্পষ্টভাবে "বিজ্ঞাপন" হিসেবে চিহ্নিত থাকবে।</p></div>
          <div class="ad-card"><h3>শুভেচ্ছা বিজ্ঞাপন</h3><div class="ad-price">৫০০–১,৫০০ টাকা</div><p>ঈদ, পূজা, জাতীয় দিবস ও বিশেষ উপলক্ষে শুভেচ্ছা বার্তা।</p></div>
        </div>

        <div class="ad-package">
          <h2 style="margin-top:0;">বিশেষ প্যাকেজ: "ব্যবসা প্রচার"</h2>
          <p>হোমপেজ বিজ্ঞাপন ১ মাস + Facebook পেজে ২টি পোস্ট + ১টি প্রতিষ্ঠান পরিচিতি</p>
          <div class="ad-price" style="font-size:22px;font-weight:bold;color:#2e8b57;">মাত্র ৩,৫০০ টাকা</div>
        </div>

        <h2>বিজ্ঞাপনের নিয়ম</h2>
        <p>সব বিজ্ঞাপন "বিজ্ঞাপন" হিসেবে চিহ্নিত থাকে এবং সংবাদ থেকে আলাদা রাখা হয়। বিভ্রান্তিকর, অবৈধ বা অশালীন কোনো বিজ্ঞাপন গ্রহণ করা হয় না। বিজ্ঞাপন প্রকাশের আগে কর্তৃপক্ষ তা যাচাই করে নেয়।</p>

        <h2>যোগাযোগ</h2>
        <p><strong>মোঃ আমিনুল ইসলাম</strong>, সম্পাদক<br>
        মোবাইল: <a href="tel:+8801860317788">০১৮৬০৩১৭৭৮৮</a><br>
        ইমেইল: <a href="mailto:dainikkorbarta@gmail.com">dainikkorbarta@gmail.com</a></p>
        <div class="ad-btns">
          <a class="ad-btn" style="background:#25D366;" href="https://wa.me/8801860317788?text=${encodeURIComponent('আসসালামু আলাইকুম, দৈনিক করবার্তায় বিজ্ঞাপন দিতে চাই।')}" target="_blank" rel="noopener">WhatsApp-এ মেসেজ দিন</a>
          <a class="ad-btn" style="background:#2e8b57;" href="tel:+8801860317788">সরাসরি কল করুন</a>
        </div>
      </div>`
  },
  {
    slug: 'terms-and-conditions',
    title: `শর্তাবলী - ${SITE_TITLE}`,
    desc: `${SITE_TITLE}-এর ব্যবহারের শর্তাবলী`,
    body: `
      <h1 style="border-bottom:2px solid #1a5276;padding-bottom:10px;">শর্তাবলী</h1>
      <div class="body-text" style="margin-top:16px;">
        <p>এই ওয়েবসাইট ব্যবহারের মাধ্যমে আপনি নিম্নলিখিত শর্তাবলীতে সম্মত হচ্ছেন।</p>
        <p><strong>কনটেন্ট ব্যবহার:</strong> এই সাইটের সংবাদ ও লেখা শুধুমাত্র ব্যক্তিগত ব্যবহারের জন্য। লিখিত অনুমতি ছাড়া কোনো কনটেন্ট পুনঃপ্রকাশ বা বাণিজ্যিকভাবে ব্যবহার করা যাবে না।</p>
        <p><strong>নির্ভুলতা:</strong> আমরা সঠিক তথ্য দেওয়ার চেষ্টা করি, তবে কোনো তথ্যগত ভুলের জন্য দায়ী থাকা হবে না।</p>
        <p><strong>পরিবর্তন:</strong> কর্তৃপক্ষ যেকোনো সময় এই শর্তাবলী পরিবর্তনের অধিকার রাখে।</p>
      </div>`
  }
];

staticPages.forEach(p => {
  const canonical = `${SITE_URL}/${p.slug}/`;
  const dir = path.join(p.slug);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'index.html'), staticPageHtml(p.title, p.desc, p.body, canonical));
  urls.push(canonical);
});

{
  const canonical = `${SITE_URL}/epaper/`;
  const html = staticPageHtml(
    `ই-পেপার - ${SITE_TITLE}`,
    `${SITE_TITLE}-এর ই-পেপার সংস্করণ`,
    `<h1 style="border-bottom:2px solid #1a5276;padding-bottom:10px;">ই-পেপার</h1>
     <div class="body-text" style="margin-top:16px;">
       <p>আজকের ই-পেপার সংস্করণ শীঘ্রই প্রকাশিত হবে।</p>
     </div>`,
    canonical
  );
  fs.mkdirSync('epaper', { recursive: true });
  fs.writeFileSync(path.join('epaper', 'index.html'), html);
  urls.push(canonical);
}

// [নতুন] ফটোকার্ড তৈরির পাতা (/photocard/) — শুধু সম্পাদকের ব্যবহারের জন্য
// খবর বেছে নিলে ব্রাউজারেই ১০৮০×১০৮০ ছবি তৈরি হবে, ডাউনলোড বা সরাসরি ফেসবুকে শেয়ার করা যাবে
// এই পাতা Google-এ আসবে না (noindex + robots.txt), সাইটম্যাপেও নেই, কোনো মেনুতেও লিংক নেই
function photocardPageHtml(){
  const list = sortedArticles.map(a => {
    const d = new Date(a.date);
    return {
      t: String(a.title || ''),
      c: String(a.category || ''),
      i: a.image || '',
      d: isNaN(d.getTime()) ? '' : formatDateBn(d),
      u: urlOf(a)
    };
  });
  const json = JSON.stringify(list).replace(/</g, '\\u003c');
  return `<!DOCTYPE html>
<html lang="bn">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="robots" content="noindex, nofollow">
  <title>ফটোকার্ড - ${escapeHtml(SITE_TITLE)}</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Hind+Siliguri:wght@500;700&display=swap" rel="stylesheet">
  <style>
    * { box-sizing:border-box; }
    body { margin:0; font-family:'Hind Siliguri', sans-serif; background:#f3f6f4; color:#222; }
    .pc-wrap { max-width:640px; margin:0 auto; padding:16px; }
    h1 { font-size:1.4rem; margin:4px 0 4px; color:#1a5276; }
    .pc-hint { margin:0 0 14px; color:#555; font-size:14px; }
    .pc-search { width:100%; padding:12px; font-size:16px; border:1px solid #ccc; border-radius:8px; margin-bottom:10px; font-family:inherit; }
    .pc-list { max-height:260px; overflow-y:auto; background:#fff; border:1px solid #ddd; border-radius:8px; }
    .pc-item { display:block; width:100%; text-align:left; background:none; border:0; border-bottom:1px solid #eee; padding:10px 12px; font-size:15px; font-family:inherit; cursor:pointer; line-height:1.45; }
    .pc-item small { display:block; color:#777; font-size:12px; }
    .pc-item.active { background:#EAF3DE; }
    .pc-edit { margin-top:14px; }
    .pc-edit label { font-size:14px; color:#444; }
    .pc-edit textarea { width:100%; font-size:16px; padding:10px; border:1px solid #ccc; border-radius:8px; font-family:inherit; margin-top:4px; }
    .pc-styles { display:flex; gap:8px; margin-top:10px; flex-wrap:wrap; }
    .pc-styles button { flex:1; min-width:90px; padding:10px; border:2px solid #ccc; border-radius:8px; background:#fff; font-family:inherit; font-size:14px; cursor:pointer; }
    .pc-styles button.on { border-color:#3B6D11; background:#EAF3DE; font-weight:700; }
    canvas { width:100%; height:auto; display:block; margin-top:14px; border-radius:8px; box-shadow:0 2px 10px rgba(0,0,0,.15); background:#fff; }
    .pc-actions { display:flex; gap:10px; margin-top:14px; }
    .pc-actions button { flex:1; padding:14px; font-size:16px; font-family:inherit; font-weight:700; border:0; border-radius:8px; color:#fff; cursor:pointer; }
    .pc-dl { background:#3B6D11; }
    .pc-share { background:#1a5276; }
    .pc-msg { margin-top:10px; font-size:14px; color:#993C1D; min-height:1em; }
  </style>
</head>
<body>
  <div class="pc-wrap">
    <h1>ফটোকার্ড তৈরি</h1>
    <p class="pc-hint">খবর বেছে নিন → ফটোকার্ড তৈরি হবে → ডাউনলোড বা শেয়ার করুন।</p>
    <input class="pc-search" id="pcSearch" type="search" placeholder="খবর খুঁজুন…">
    <div class="pc-list" id="pcList"></div>
    <div class="pc-edit">
      <label for="pcTitle">শিরোনাম (দরকার হলে ছোট করে লিখুন):</label>
      <textarea id="pcTitle" rows="3"></textarea>
    </div>
    <div class="pc-styles" id="pcStyles">
      <button type="button" data-s="green" class="on">সবুজ</button>
      <button type="button" data-s="red">লাল (ব্রেকিং)</button>
      <button type="button" data-s="blue">নীল</button>
    </div>
    <canvas id="pcCanvas" width="1080" height="1080"></canvas>
    <div class="pc-actions">
      <button type="button" class="pc-dl" id="pcDownload">ডাউনলোড</button>
      <button type="button" class="pc-share" id="pcShare">শেয়ার</button>
    </div>
    <p class="pc-msg" id="pcMsg"></p>
  </div>
  <script>
  (function(){
    var NEWS = ${json};
    var SITE_NAME = ${JSON.stringify(SITE_TITLE)};
    var SITE_DOMAIN = 'dainikkorbarta.com';
    var THEMES = {
      green: { band:'#27500A', accent:'#7CB342', tag:'#993C1D' },
      red:   { band:'#8E1B1B', accent:'#F4B400', tag:'#1a5276' },
      blue:  { band:'#1a3a5c', accent:'#4FC3F7', tag:'#993C1D' }
    };
    var FONT = "'Hind Siliguri', sans-serif";
    var canvas = document.getElementById('pcCanvas');
    var ctx = canvas.getContext('2d');
    var listEl = document.getElementById('pcList');
    var titleEl = document.getElementById('pcTitle');
    var msgEl = document.getElementById('pcMsg');
    var current = null, theme = 'green', imgCache = {}, logo = null, drawToken = 0;

    function loadImg(src){
      return new Promise(function(res){
        if (!src) return res(null);
        if (imgCache[src]) return res(imgCache[src]);
        var im = new Image();
        im.onload = function(){ imgCache[src] = im; res(im); };
        im.onerror = function(){ res(null); };
        im.src = src;
      });
    }

    function wrapLines(text, maxW){
      var words = String(text).replace(/\\s+/g,' ').trim().split(' ');
      var lines = [], line = '';
      words.forEach(function(w){
        var test = line ? line + ' ' + w : w;
        if (ctx.measureText(test).width > maxW && line){ lines.push(line); line = w; }
        else line = test;
      });
      if (line) lines.push(line);
      return lines;
    }

    function coverDraw(im, x, y, w, h){
      var r = Math.max(w / im.width, h / im.height);
      var sw = w / r, sh = h / r;
      var sx = (im.width - sw) / 2;
      var sy = Math.max(0, (im.height - sh) * 0.2); // উপরের দিক বেশি রাখা, যাতে মাথা না কাটে
      ctx.drawImage(im, sx, sy, sw, sh, x, y, w, h);
    }

    function roundRect(x, y, w, h, r){
      ctx.beginPath();
      ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r);
      ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r);
      ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
    }

    async function draw(){
      if (!current) return;
      var token = ++drawToken;
      var th = THEMES[theme];
      var W = 1080, H = 1080, PHOTO_H = 600;
      var photo = await loadImg(current.i);
      if (token !== drawToken) return;

      ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, W, H);

      // ছবি
      if (photo) coverDraw(photo, 0, 0, W, PHOTO_H);
      else {
        ctx.fillStyle = '#EAF3DE'; ctx.fillRect(0, 0, W, PHOTO_H);
        if (logo) ctx.drawImage(logo, W/2 - 150, PHOTO_H/2 - 150, 300, 300);
      }

      // উপরে বাম কোণে লোগো ও নাম
      ctx.fillStyle = 'rgba(255,255,255,0.93)';
      roundRect(28, 28, 400, 96, 48); ctx.fill();
      if (logo){
        ctx.save(); ctx.beginPath(); ctx.arc(76, 76, 40, 0, Math.PI*2); ctx.clip();
        ctx.drawImage(logo, 36, 36, 80, 80); ctx.restore();
      }
      ctx.fillStyle = th.band; ctx.font = '700 44px ' + FONT;
      ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
      ctx.fillText(SITE_NAME, 130, 80);

      // শিরোনামের অংশ
      ctx.fillStyle = th.band; ctx.fillRect(0, PHOTO_H, W, H - PHOTO_H);
      ctx.fillStyle = th.accent; ctx.fillRect(0, PHOTO_H, W, 12);

      // বিভাগ ট্যাগ
      if (current.c){
        ctx.font = '700 32px ' + FONT;
        var tw = ctx.measureText(current.c).width + 44;
        ctx.fillStyle = th.tag; roundRect(48, PHOTO_H - 30, tw, 58, 10); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.textBaseline = 'middle';
        ctx.fillText(current.c, 70, PHOTO_H);
      }

      // শিরোনাম — লম্বা হলে ফন্ট ছোট হবে
      var title = titleEl.value.trim() || current.t;
      var maxW = W - 110, size = 64, lines;
      for (; size >= 38; size -= 2){
        ctx.font = '700 ' + size + 'px ' + FONT;
        lines = wrapLines(title, maxW);
        if (lines.length * size * 1.4 <= 300) break;
      }
      ctx.fillStyle = '#ffffff'; ctx.textBaseline = 'top'; ctx.textAlign = 'center';
      var lh = size * 1.4;
      var blockH = lines.length * lh;
      var startY = PHOTO_H + 50 + Math.max(0, (300 - blockH) / 2);
      lines.forEach(function(l, k){ ctx.fillText(l, W/2, startY + k * lh); });

      // নিচের লাইন: তারিখ ও ওয়েবসাইট
      ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(0, H - 100, W, 100);
      ctx.font = '500 32px ' + FONT; ctx.fillStyle = '#ffffff'; ctx.textBaseline = 'middle';
      ctx.textAlign = 'left'; ctx.fillText(current.d, 48, H - 50);
      ctx.textAlign = 'right'; ctx.fillText('বিস্তারিত কমেন্টে  |  ' + SITE_DOMAIN, W - 48, H - 50);
      ctx.textAlign = 'left';
    }

    function renderList(q){
      q = (q || '').trim();
      listEl.innerHTML = '';
      NEWS.filter(function(n){ return !q || n.t.indexOf(q) !== -1; }).slice(0, 60).forEach(function(n){
        var b = document.createElement('button');
        b.type = 'button'; b.className = 'pc-item' + (n === current ? ' active' : '');
        b.textContent = n.t;
        var s = document.createElement('small'); s.textContent = (n.c ? n.c + ' · ' : '') + n.d;
        b.appendChild(s);
        b.onclick = function(){ select(n); };
        listEl.appendChild(b);
      });
    }

    function select(n){
      current = n; titleEl.value = n.t; msgEl.textContent = '';
      renderList(document.getElementById('pcSearch').value);
      draw();
    }

    function fileName(){
      return 'photocard-' + (current ? current.u.replace(/[^0-9a-z]/gi,'') : 'news') + '.png';
    }

    function toBlob(){ return new Promise(function(res){ canvas.toBlob(res, 'image/png'); }); }

    document.getElementById('pcDownload').onclick = async function(){
      if (!current){ msgEl.textContent = 'আগে একটি খবর বেছে নিন।'; return; }
      var blob = await toBlob();
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob); a.download = fileName();
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function(){ URL.revokeObjectURL(a.href); }, 4000);
      msgEl.textContent = 'ডাউনলোড হয়েছে — ফোনের Downloads বা গ্যালারিতে পাবেন।';
    };

    document.getElementById('pcShare').onclick = async function(){
      if (!current){ msgEl.textContent = 'আগে একটি খবর বেছে নিন।'; return; }
      var blob = await toBlob();
      var file = new File([blob], fileName(), { type:'image/png' });
      if (navigator.canShare && navigator.canShare({ files:[file] })){
        try { await navigator.share({ files:[file], text: (titleEl.value.trim() || current.t) }); }
        catch(e){}
      } else {
        msgEl.textContent = 'এই ব্রাউজারে সরাসরি শেয়ার হয় না — ডাউনলোড করে পোস্ট করুন।';
      }
    };

    document.getElementById('pcSearch').oninput = function(){ renderList(this.value); };
    titleEl.oninput = function(){ draw(); };
    Array.prototype.forEach.call(document.querySelectorAll('#pcStyles button'), function(b){
      b.onclick = function(){
        theme = b.getAttribute('data-s');
        Array.prototype.forEach.call(document.querySelectorAll('#pcStyles button'), function(x){ x.classList.toggle('on', x === b); });
        draw();
      };
    });

    Promise.all([
      document.fonts ? document.fonts.load('700 40px "Hind Siliguri"') : null,
      document.fonts ? document.fonts.load('500 40px "Hind Siliguri"') : null,
      loadImg('/logo.png').then(function(im){ logo = im; })
    ]).catch(function(){}).then(function(){
      renderList('');
      if (NEWS.length) select(NEWS[0]);
    });
  })();
  </script>
</body>
</html>`;
}
fs.mkdirSync('photocard', { recursive: true });
fs.writeFileSync(path.join('photocard', 'index.html'), photocardPageHtml());

const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map(u => `  <url><loc>${u}</loc><lastmod>${lastmodMap[u] || BUILD_TIME.toISOString()}</lastmod></url>`).join('\n')}
</urlset>
`;
fs.writeFileSync('sitemap.xml', sitemap);

fs.writeFileSync('robots.txt', `User-agent: *
Allow: /
Disallow: /admin/
Disallow: /photocard/
Sitemap: ${SITE_URL}/sitemap.xml
`);

fs.writeFileSync('ads.txt', `google.com, pub-7391506783919297, DIRECT, f08c47fec0942fa0
`);

console.log(`✓ Build সম্পূর্ণ – ${articles.length}টি আর্টিকেল, ${categories.length}টি ক্যাটাগরি পেজ তৈরি হয়েছে`);
