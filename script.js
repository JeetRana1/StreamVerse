// Apply user display preferences before rendering the page.
(() => {
    try {
        const interfaceStyle = localStorage.getItem('streamverse:interface-style-v2') || 'normal';
        document.documentElement.dataset.interfaceStyle = interfaceStyle === 'ticket' ? 'ticket' : 'normal';
        const preferences = JSON.parse(localStorage.getItem('streamverse:customization') || '{}');
        if (preferences.accent && preferences.accent !== 'default') {
            document.documentElement.dataset.streamverseAccent = preferences.accent;
        } else {
            document.documentElement.removeAttribute('data-streamverse-accent');
        }
        if (preferences.density) document.documentElement.dataset.streamverseDensity = preferences.density;
        if (preferences.autoplay) document.documentElement.dataset.streamverseAutoplay = 'true';
        if (preferences.reduceMotion) document.documentElement.classList.add('streamverse-reduce-motion');
    } catch (_) { /* use defaults */ }
})();

// ------------------ API CONFIGURATION -------------------------------------
const RUNTIME_CONFIG = window.__STREAMVERSE_CONFIG__ || {};

function normalizeMetaApiBase(value, fallback) {
    const raw = String(value || '').trim();
    if (!raw) return String(fallback || '').trim();
    const cleaned = raw.replace(/\/+$/, '');
    if (/\/meta\/tmdb$/i.test(cleaned)) return cleaned;
    return `${cleaned}/meta/tmdb`;
}

const LOCAL_API = String(
    normalizeMetaApiBase(
        RUNTIME_CONFIG.LOCAL_META_API_BASE ||
        RUNTIME_CONFIG.LOCAL_API_BASE,
        'http://localhost:3000/meta/tmdb'
    )
);
const PROD_API = String(
    normalizeMetaApiBase(
        RUNTIME_CONFIG.PROD_META_API_BASE ||
        RUNTIME_CONFIG.PROD_API_BASE ||
        RUNTIME_CONFIG.META_API_BASE ||
        RUNTIME_CONFIG.API_BASE,
        'https://streamverse-api.duckdns.org/meta/tmdb'
    )
);
const FALLBACK_API = String(
    normalizeMetaApiBase(
        RUNTIME_CONFIG.FALLBACK_API_BASE,
        'https://consumet-api.vercel.app/meta/tmdb'
    )
);
const YOUTUBE_API_KEY = String(
    RUNTIME_CONFIG.YOUTUBE_API_KEY ||
    RUNTIME_CONFIG.YT_API_KEY ||
    RUNTIME_CONFIG.GOOGLE_API_KEY ||
    ''
).trim();
const PROD_API_HOST = (() => {
    try { return new URL(PROD_API).host; } catch (_) { return ''; }
})();
const FALLBACK_API_HOST = (() => {
    try { return new URL(FALLBACK_API).host; } catch (_) { return ''; }
})();

// Genre mapping for TMDB genre IDs to names
const GENRE_MAP = {
    // Movie genres
    28: 'Action',
    12: 'Adventure',
    16: 'Animation',
    35: 'Comedy',
    80: 'Crime',
    99: 'Documentary',
    18: 'Drama',
    10751: 'Family',
    14: 'Fantasy',
    36: 'History',
    27: 'Horror',
    10402: 'Music',
    9648: 'Mystery',
    10749: 'Romance',
    878: 'Science Fiction',
    10770: 'TV Movie',
    53: 'Thriller',
    10752: 'War',
    37: 'Western',
    // TV genres
    10759: 'Action & Adventure',
    10762: 'Kids',
    10763: 'News',
    10764: 'Reality',
    10765: 'Sci-Fi & Fantasy',
    10766: 'Soap',
    10767: 'Talk',
    10768: 'War & Politics'
};

const TMDB_GENRE_FILTERS = [
    { id: 28, name: 'Action', icon: 'fa-fire', color: '#ff4d4d', movieIds: [28], tvIds: [10759] },
    { id: 12, name: 'Adventure', icon: 'fa-compass', color: '#22c55e', movieIds: [12], tvIds: [10759] },
    { id: 16, name: 'Animation', icon: 'fa-palette', color: '#f472b6', movieIds: [16], tvIds: [16] },
    { id: 35, name: 'Comedy', icon: 'fa-face-laugh', color: '#fbbf24', movieIds: [35], tvIds: [35] },
    { id: 80, name: 'Crime', icon: 'fa-mask', color: '#94a3b8', movieIds: [80], tvIds: [80] },
    { id: 99, name: 'Documentary', icon: 'fa-video', color: '#0ea5e9', movieIds: [99], tvIds: [99] },
    { id: 18, name: 'Drama', icon: 'fa-masks-theater', color: '#a78bfa', movieIds: [18], tvIds: [18] },
    { id: 10751, name: 'Family', icon: 'fa-house-user', color: '#22c55e', movieIds: [10751], tvIds: [10751] },
    { id: 14, name: 'Fantasy', icon: 'fa-wand-sparkles', color: '#f43f5e', movieIds: [14], tvIds: [10765] },
    { id: 36, name: 'History', icon: 'fa-book-atlas', color: '#d97706', movieIds: [36], tvIds: [] },
    { id: 27, name: 'Horror', icon: 'fa-ghost', color: '#e11d48', movieIds: [27], tvIds: [] },
    { id: 10402, name: 'Music', icon: 'fa-music', color: '#c084fc', movieIds: [10402], tvIds: [] },
    { id: 9648, name: 'Mystery', icon: 'fa-magnifying-glass', color: '#6366f1', movieIds: [9648], tvIds: [9648] },
    { id: 10749, name: 'Romance', icon: 'fa-heart', color: '#ec4899', movieIds: [10749], tvIds: [] },
    { id: 878, name: 'Science Fiction', icon: 'fa-shuttle-space', color: '#22d3ee', movieIds: [878], tvIds: [10765] },
    { id: 10770, name: 'TV Movie', icon: 'fa-tv', color: '#60a5fa', movieIds: [10770], tvIds: [] },
    { id: 53, name: 'Thriller', icon: 'fa-bolt', color: '#fb7185', movieIds: [53], tvIds: [] },
    { id: 10752, name: 'War', icon: 'fa-shield-halved', color: '#b91c1c', movieIds: [10752], tvIds: [10768] },
    { id: 37, name: 'Western', icon: 'fa-hat-cowboy', color: '#f59e0b', movieIds: [37], tvIds: [] },
    { id: 10759, name: 'Action & Adventure', icon: 'fa-person-running', color: '#ff4d4d', movieIds: [], tvIds: [10759] },
    { id: 10762, name: 'Kids', icon: 'fa-child', color: '#60a5fa', movieIds: [], tvIds: [10762] },
    { id: 10763, name: 'News', icon: 'fa-newspaper', color: '#ef4444', movieIds: [], tvIds: [10763] },
    { id: 10764, name: 'Reality', icon: 'fa-film', color: '#f97316', movieIds: [], tvIds: [10764] },
    { id: 10765, name: 'Sci-Fi & Fantasy', icon: 'fa-dragon', color: '#22d3ee', movieIds: [], tvIds: [10765] },
    { id: 10766, name: 'Soap', icon: 'fa-heart', color: '#fb7185', movieIds: [], tvIds: [10766] },
    { id: 10767, name: 'Talk', icon: 'fa-microphone', color: '#8b5cf6', movieIds: [], tvIds: [10767] },
    { id: 10768, name: 'War & Politics', icon: 'fa-flag', color: '#b91c1c', movieIds: [], tvIds: [10768] }
];

const TMDB_GENRE_FILTER_BY_ID = new Map(TMDB_GENRE_FILTERS.map((entry) => [entry.id, entry]));

function getGenreNames(genres) {
    if (!genres) return [];
    if (Array.isArray(genres)) {
        return genres.map(g => {
            if (typeof g === 'string') return g.toLowerCase().trim();
            if (typeof g === 'object' && g.name) return g.name.toLowerCase().trim();
            if (typeof g === 'number') return (GENRE_MAP[g] || '').toLowerCase().trim();
            return '';
        }).filter(g => g);
    }
    if (typeof genres === 'string') {
        return genres.split(',').map(g => g.trim().toLowerCase());
    }
    return [];
}

/* --- Watchlist Logic --- */
let currentModalMovie = null;

function getWatchlist() {
    return JSON.parse(localStorage.getItem('streamverse_watchlist') || '[]');
}

function saveWatchlist(list) {
    localStorage.setItem('streamverse_watchlist', JSON.stringify(list));
    window.dispatchEvent(new Event('storage'));
}

function isInWatchlist(id) {
    return getWatchlist().some(item => String(item.id) === String(id));
}

function handleWatchlistToggle(id, type, provider) {
    if (!currentModalMovie) return;
    
    let list = getWatchlist();
    const index = list.findIndex(item => String(item.id) === String(id));
    const btn = document.getElementById('modal-watchlist-btn');

    if (index > -1) {
        const removedItem = list[index];
        list.splice(index, 1);
        Promise.resolve(window.StreamVerseAuth?.deleteWatchlistItem?.(removedItem)).catch((error) => console.warn('[auth] watchlist delete failed:', error));
        window.StreamVerseAuth?.notify?.(`${removedItem.title || 'Title'} removed from your library`);
        if (btn) {
            btn.innerHTML = '<i class="fa-solid fa-plus"></i> Add to List';
            btn.classList.remove('btn-in-list');
            btn.classList.add('btn-add-list');
        }
    } else {
        const item = {
            id, type, provider,
            title: getTitle(currentModalMovie),
            poster: getPoster(currentModalMovie),
            year: getYear(currentModalMovie),
            rating: getRating(currentModalMovie),
            addedAt: Date.now()
        };
        list.unshift(item); // Change push to unshift, to show newest first
        Promise.resolve(window.StreamVerseAuth?.saveWatchlistItem?.(item)).catch((error) => console.warn('[auth] watchlist save failed:', error));
        window.StreamVerseAuth?.notify?.(`${item.title || 'Title'} added to your library`);
        if (btn) {
            btn.innerHTML = '<i class="fa-solid fa-check"></i> In Your List';
            btn.classList.add('btn-in-list');
            btn.classList.remove('btn-add-list');
        }
    }
    saveWatchlist(list);
}

let shareCopyTimer;
async function copyMovieShareUrl() {
    const btn = document.getElementById('modal-share-btn');
    const type = currentModalMovie?.media_type === 'tv' || currentModalMovie?.type === 'tv' ? 'tv' : 'movie';
    const id = currentModalMovie?.id || new URL(window.location.href).searchParams.get('movie');
    const title = getTitle(currentModalMovie) || 'StreamVerse';
    const slug = String(title).trim().replace(/[^a-z0-9]+/gi, '-').replace(/^-+|-+$/g, '');
    const url = `${window.location.origin}/type=${type}/id=${encodeURIComponent(id)}/${encodeURIComponent(slug)}`;
    try {
        if (navigator.clipboard?.writeText) {
            await navigator.clipboard.writeText(url);
        } else {
            const input = document.createElement('textarea');
            input.value = url;
            input.style.position = 'fixed';
            input.style.opacity = '0';
            document.body.appendChild(input);
            input.select();
            document.execCommand('copy');
            input.remove();
        }
        if (!btn) return;
        clearTimeout(shareCopyTimer);
        btn.classList.add('is-copied');
        btn.innerHTML = '<i class="fa-solid fa-check"></i> Copied';
        btn.setAttribute('aria-label', 'Copied');
        shareCopyTimer = setTimeout(() => {
            btn.classList.remove('is-copied');
            btn.innerHTML = '<i class="fa-solid fa-share-nodes"></i>';
            btn.setAttribute('aria-label', 'Share');
        }, 2200);
    } catch (_) {
        if (typeof toast === 'function') toast('Unable to copy link');
    }
}

async function hydrateSharePreview() {
    const params = new URLSearchParams(window.location.search);
    const movieId = params.get('movie');
    if (!movieId) return;

    const type = params.get('type') === 'tv' ? 'tv' : 'movie';
    const fallbackTitle = params.get('title') || 'StreamVerse';
    const fallbackImage = params.get('image') || '';
    const setMeta = (selector, value, attribute = 'content') => {
        if (!value) return;
        const element = document.querySelector(selector);
        if (element) element.setAttribute(attribute, value);
    };
    const apply = (title, image) => {
        const cleanTitle = title || fallbackTitle;
        document.title = `${cleanTitle} | StreamVerse`;
        setMeta('meta[name="description"]', `Watch ${cleanTitle} on StreamVerse.`);
        setMeta('meta[property="og:title"]', cleanTitle);
        setMeta('meta[property="og:description"]', `Watch ${cleanTitle} on StreamVerse.`);
        setMeta('meta[name="twitter:title"]', cleanTitle);
        setMeta('meta[name="twitter:description"]', `Watch ${cleanTitle} on StreamVerse.`);
        setMeta('meta[property="og:image"]', image || fallbackImage);
        setMeta('meta[name="twitter:image"]', image || fallbackImage);
    };

    apply(fallbackTitle, fallbackImage);
    try {
        const details = await fetchJsonWithFallback(`/info/${encodeURIComponent(movieId)}?type=${type}`);
        apply(getTitle(details), getPoster(details));
    } catch (_) { }
}

hydrateSharePreview();

function toggleDescription() {
    const descEl = document.getElementById('modal-desc-text');
    const toggleBtn = document.getElementById('desc-toggle-btn');
    if (!descEl || !toggleBtn) return;

    const expanded = !descEl.classList.toggle('truncated');
    toggleBtn.innerHTML = expanded
        ? 'Read Less <i class="fa-solid fa-chevron-up"></i>'
        : 'Read More <i class="fa-solid fa-chevron-down"></i>';
}
const IMG_BASE = 'https://image.tmdb.org/t/p/';
// Mobile browsers and cold production API instances can take longer than a
// desktop connection to establish TLS and receive the first response. Seven
// seconds caused every initial homepage request to fail on phones, which then
// incorrectly displayed the Under Construction screen.
const API_TIMEOUT_MS = 20000;
const CACHE_TTL_MS = 5 * 60 * 1000;
const CACHE_PREFIX = 'sv_cache_v2:';
const DETAIL_CACHE_TTL_MS = 30 * 60 * 1000;

// ------------------ API SWITCHER ------------------------------------------
function toggleApi(source) {
    const next = String(source || '').toLowerCase() === 'local' ? 'local' : 'prod';
    localStorage.setItem('api_source', next);
    window.location.reload();
}

function getDefaultApiSource() {
    return isDevHost() ? 'local' : 'prod';
}

function isDevHost() {
    const host = String(window.location.hostname || '').toLowerCase();
    return host === 'localhost' || host === '0.0.0.0' || host.endsWith('.local') ||
        /^127(?:\.\d{1,3}){3}$/.test(host) ||
        /^10(?:\.\d{1,3}){3}$/.test(host) ||
        /^192\.168(?:\.\d{1,3}){2}$/.test(host) ||
        /^169\.254(?:\.\d{1,3}){2}$/.test(host) ||
        /^172\.(?:1[6-9]|2\d|3[01])(?:\.\d{1,3}){2}$/.test(host) ||
        host === '::1' || host.startsWith('fc') || host.startsWith('fd') || /^fe[89ab]/.test(host);
}

function getCurrentApiSource() {
    if (isDevHost()) return 'local';
    // Never let a saved "local" toggle break the deployed site on phones.
    // Installed/PWA browsers can retain this value from a previous LAN
    // session, causing production to request the user's phone at :3000.
    if (!isDevHost()) return 'prod';
    return 'prod';
}

let BASE_URL = getCurrentApiSource() === 'local' ? LOCAL_API : PROD_API;
let FALLBACK_DISABLED = false;

function getCacheKey(key) {
    return `${CACHE_PREFIX}${BASE_URL}:${key}`;
}

function readCache(key) {
    try {
        const raw = localStorage.getItem(getCacheKey(key));
        if (!raw) return null;
        const parsed = JSON.parse(raw);
        if (!parsed || typeof parsed !== 'object') return null;
        if (!parsed.ts || !parsed.data) return null;
        if (Date.now() - parsed.ts > CACHE_TTL_MS) return null;
        return parsed.data;
    } catch (_) {
        return null;
    }
}

function writeCache(key, data) {
    try {
        localStorage.setItem(getCacheKey(key), JSON.stringify({ ts: Date.now(), data }));
    } catch (_) {
        // Ignore cache write errors (quota/private mode)
    }
}

async function fetchJson(url, timeoutMs = API_TIMEOUT_MS, externalSignal = null) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
        const signal = externalSignal || controller.signal;
        const res = await fetch(url, { signal });
        if (!res.ok) {
            const err = new Error(`HTTP ${res.status}`);
            err.status = res.status;
            throw err;
        }
        const text = await res.text();
        // Sanity check: If we see source code clues (common in misconfigured fallbacks), abort JSON parse
        if (text.trim().startsWith('require(') || text.trim().startsWith('import ') || text.trim().startsWith('module.exports')) {
            const codeErr = new Error('API returned source code instead of JSON');
            codeErr.isSourceLeak = true;
            throw codeErr;
        }
        // Check for HTML responses
        if (text.trim().startsWith('<') || text.includes('<html') || text.includes('<body')) {
            const htmlErr = new Error('API returned HTML instead of JSON');
            htmlErr.isHtmlResponse = true;
            throw htmlErr;
        }
        try {
            return JSON.parse(text);
        } catch (e) {
            console.error('Failed to parse JSON response:', text.slice(0, 100));
            throw new Error(`Invalid JSON response: ${e.message}`);
        }
    } catch (err) {
        if (err?.name === 'AbortError') {
            const timeoutErr = new Error('Request timed out');
            timeoutErr.isTimeout = true;
            throw timeoutErr;
        }
        throw err;
    } finally {
        clearTimeout(timer);
    }
}
async function fetchJsonWithFallback(urlOrPath, timeoutMs = API_TIMEOUT_MS, externalSignal = null) {
    let fullUrl = urlOrPath.startsWith('http') ? urlOrPath : `${BASE_URL}${urlOrPath}`;
    try {
        return await fetchJson(fullUrl, timeoutMs, externalSignal);
    } catch (err) {
        if (getCurrentApiSource() === 'prod' && FALLBACK_API) {
            console.warn(`Primary API failed, trying fallback: ${urlOrPath}`);
            let fallbackUrl = urlOrPath;
            if (urlOrPath.startsWith(BASE_URL)) {
                fallbackUrl = urlOrPath.replace(BASE_URL, FALLBACK_API);
            } else if (!urlOrPath.startsWith('http')) {
                fallbackUrl = `${FALLBACK_API}${urlOrPath}`;
            } else {
                // Handle provider-specific absolute URLs without hardcoding a single production host
                fallbackUrl = PROD_API_HOST && FALLBACK_API_HOST
                    ? urlOrPath.replace(PROD_API_HOST, FALLBACK_API_HOST)
                    : urlOrPath;
            }
            try {
                return await fetchJson(fallbackUrl, timeoutMs + 3000, externalSignal);
            } catch (fallbackErr) {
                console.error('Fallback API also failed:', fallbackErr);
                throw err; // Throw original error if fallback also fails
            }
        }
        throw err;
    }
}

// ------------------ DOM ELEMENTS ------------------------------------------
const heroContainer = document.getElementById('hero-info');
const heroSection = document.getElementById('hero-section');
const trendingGrid = document.getElementById('trending-grid');
const latestGrid = document.getElementById('latest-grid');
const latestSection = document.getElementById('latest-section');
const latestMoreBtn = document.getElementById('latest-more-btn');
const latestCategoryControl = document.getElementById('latest-category-control');
const latestCategoryTrigger = document.getElementById('latest-category-trigger');
const latestCategoryMenu = document.getElementById('latest-category-menu');
const latestCategoryLabel = document.getElementById('latest-category-label');
let latestPage = 1;
let latestItems = [];
let latestCategory = 'latest';
let latestLoadInFlight = false;
let latestLoadController = null;
const popularTvGrid = document.getElementById('popular-tv-grid');
const topRatedGrid = document.getElementById('top-rated-grid');
const allMediaGrid = document.getElementById('all-media-grid');
const allMediaMoreBtn = document.getElementById('all-media-more-btn');
const searchInput = document.getElementById('search-input');
const searchContainer = document.getElementById('search-container');
const searchPage = document.getElementById('search-page');
const searchPageGrid = document.getElementById('search-page-grid');
const searchTitle = document.getElementById('search-title');
const contentRows = document.getElementById('content-rows');
const movieModal = document.getElementById('movie-modal');
const modalBody = document.getElementById('modal-body');
const closeModal = document.querySelector('.close-modal');
const header = document.getElementById('main-header');
const updatesHeaderBtn = document.getElementById('updates-header-btn');
const updatesModal = document.getElementById('updates-modal');
const updatesModalClose = document.getElementById('updates-modal-close');
// Keep the node and its listeners, but never leave a closed overlay in the
// document: descendants can override pointer-events on a transparent parent.
updatesModal?.remove();
// Keep this in sync with the version shown in the patch-notes modal so each
// new release opens the update notice once for returning visitors.
const UPDATES_VERSION = '1.14.0';
const openUpdates = () => {
    if (!updatesModal) return;
    document.body.appendChild(updatesModal);
    updatesModal.hidden = false;
    updatesModal.inert = false;
    updatesModal.style.removeProperty('display');
    updatesModal?.classList.add('active');
    updatesModal?.setAttribute('aria-hidden', 'false');
    document.body.classList.add('modal-open');
};
const closeUpdates = () => {
    updatesModal?.classList.remove('active');
    updatesModal?.setAttribute('aria-hidden', 'true');
    if (updatesModal) {
        updatesModal.hidden = true;
        updatesModal.inert = true;
        updatesModal.style.setProperty('display', 'none', 'important');
        updatesModal.remove();
    }
    if (!movieModal?.classList.contains('active')) document.body.classList.remove('modal-open');
    localStorage.setItem('streamverse:updates-seen', UPDATES_VERSION);
};
updatesHeaderBtn?.addEventListener('click', openUpdates);
updatesModalClose?.addEventListener('click', closeUpdates);
updatesModal?.querySelector('#updates-history-btn')?.addEventListener('click', (event) => {
    const history = updatesModal.querySelector('#updates-history');
    if (!history) return;
    const open = history.hidden;
    history.hidden = !open;
    event.currentTarget.classList.toggle('active', open);
    event.currentTarget.innerHTML = open
        ? '<i class="fa-solid fa-arrow-left"></i> Current release'
        : '<i class="fa-solid fa-clock-rotate-left"></i> Previous releases';
});
updatesModal?.addEventListener('click', (event) => { if (event.target === updatesModal) closeUpdates(); });
if (localStorage.getItem('streamverse:updates-seen') !== UPDATES_VERSION) openUpdates();

const mobileMenuToggle = document.getElementById('mobile-menu-toggle');
const genreFilterBtn = document.getElementById('genre-filter-btn');
const genreFilterPanel = document.getElementById('genre-filter-panel');
const cacheClearBtn = document.getElementById('cache-clear-btn');
// const mobileNav = document.getElementById('mobile-nav'); // Removed
const dramasGrid = document.getElementById('dramas-grid');
const continueWatchingSection = document.getElementById('continue-watching-section');
const continueWatchingGrid = document.getElementById('continue-watching-grid');
const heroDotsEl = document.getElementById('hero-dots');
const errorPage = document.getElementById('error-page');

// ------------------ ERROR HANDLING ----------------------------------------
function showErrorPage() {
    // Hide main content
    if (heroSection) heroSection.style.display = 'none';
    if (contentRows) contentRows.style.display = 'none';
    if (searchPage) searchPage.style.display = 'none';
    // Show error page
    if (errorPage) errorPage.style.display = 'flex';
}
const heroPrevBtn = document.getElementById('hero-prev');
const heroNextBtn = document.getElementById('hero-next');
const heroControls = document.getElementById('hero-controls');


// ------------------ STATE -------------------------------------------------
let heroItems = [];
let heroIndex = 0;
let heroInterval;
const HERO_ROTATION_MS = 8000;
let heroProgressRaf = null;
let heroProgressStartedAt = 0;
let heroProgressPausedAt = 0;
let heroProgressElapsedBeforePause = 0;
const detailsMemoryCache = new Map();
const detailsInFlight = new Map();
const play4uQuality = { ...window.play4uQualityIndex };
const qualityUpdatesKey = 'sv_play4u_updates:' + window.play4uQualityVersion;
const internetArchiveMediaIds = new Set([
    '1398', '14752', '19025', '19404', '205022', '21210', '23790',
    '256040', '26022', '26247', '262838', '350312', '39523', '40998',
    '54357', '587030', '626392', '653221', '67178', '799177', '838209',
    '88329', '1068452', '1069945', '1166133', '1511417', '1741345',
    '1744462',
]);
let qualityUpdates = {};
try { qualityUpdates = JSON.parse(localStorage.getItem(qualityUpdatesKey)) || {}; } catch (_) { }
Object.assign(play4uQuality, qualityUpdates);

function qualityKeys(item, type) {
    const tmdb = item.tmdbId || item.tmdb_id || item.mappings?.tmdb || item.mapping?.tmdb || item.tmdb || item.id;
    const imdb = item.imdbId || item.imdb_id || item.id;
    return [
        /^\d+$/.test(tmdb) && `${type}:${tmdb}`,
        /^tt\d+$/.test(imdb) && `${type}:${imdb}`,
    ].filter(Boolean);
}

function rememberPlay4uPage(items) {
    const changed = new Set();
    for (const item of items) {
        const quality = item.quality;
        if (quality !== 'HD' && quality !== 'CAM') continue;
        for (const key of qualityKeys(item, getType(item))) {
            if (play4uQuality[key] === quality) continue;
            qualityUpdates[key] = play4uQuality[key] = quality;
            changed.add(key);
        }
    }
    if (!changed.size) return;
    try { localStorage.setItem(qualityUpdatesKey, JSON.stringify(qualityUpdates)); } catch (_) { }
    document.querySelectorAll('[data-quality-keys]').forEach(badge => {
        const keys = badge.dataset.qualityKeys.split(' ');
        if (!keys.some(key => changed.has(key))) return;
        const quality = keys.map(key => play4uQuality[key]).find(Boolean);
        badge.textContent = quality;
        badge.classList.remove('quality-unknown');
        badge.classList.toggle('latest-hd', quality === 'HD');
        badge.classList.toggle('latest-cam', quality === 'CAM');
    });
}
const hdhubQualityMemory = new Map();
async function enrichHdhubQualities(items) {
    const candidates = (items || []).filter(item => item && (item.title || item.name));
    await Promise.all(candidates.map(async item => {
        const title = String(item.title || item.name);
        const year = String(item.release_date || item.first_air_date || '').slice(0, 4);
        const key = `${title.toLowerCase()}|${year}`;
        if (!hdhubQualityMemory.has(key)) {
            try {
                const url = `${BASE_URL.replace('/meta/tmdb', '')}/catalog/hdhub4u/quality?title=${encodeURIComponent(title)}&year=${encodeURIComponent(year)}`;
                const result = await fetchJson(url, 8000);
                hdhubQualityMemory.set(key, result?.quality || null);
            } catch (_) { hdhubQualityMemory.set(key, null); }
        }
        const quality = hdhubQualityMemory.get(key);
        if (!quality) return;
        for (const badge of document.querySelectorAll('[data-quality-keys]')) {
            const keys = badge.dataset.qualityKeys.split(' ');
            if (!qualityKeys(item, getType(item)).some(k => keys.includes(k))) continue;
            badge.textContent = quality;
            badge.classList.remove('quality-unknown', 'quality-pending', 'latest-hd', 'latest-cam');
            badge.classList.add(quality === 'CAM' ? 'latest-cam' : 'latest-hd');
        }
    }));
}
const cardHydrationsInFlight = new WeakSet();
const similarMemoryCache = new Map();
const SIMILAR_CACHE_TTL_MS = 10 * 60 * 1000;
let activeModalRequestId = 0;
let searchVersion = 0;
let hydrationObserver = null;
let continueSelectionMode = false;
let continueSelectedKeys = new Set();
let continueRenderSignature = '';
let continueWatchingExpanded = false;
const homepageFeaturedMediaKeys = new Set();
let activeGenreFilterId = null;
let activeGenreFilterIds = [];
let activeGenreTypeFilter = 'all';
let activeGenreMatchMode = 'all';
let activeGenreSortBy = 'popularity.desc';
let activeGenreMinVotes = 20;
let genreFilterPanelOpen = false;
let genreFilterRequestVersion = 0;
let genreResultsRequestVersion = 0;
let activeGenreDiscoverState = null;
let genreResultsObserver = null;
const continuePosterCache = new Map();
const continuePosterInFlight = new Map();

const continueClearToggleBtn = document.getElementById('continue-clear-toggle');
const continueClearConfirmBtn = document.getElementById('continue-clear-confirm');
const continueClearAllBtn = document.getElementById('continue-clear-all');
const continueClearCancelBtn = document.getElementById('continue-clear-cancel');

// ------------------ SCROLL HANDLER ----------------------------------------
window.addEventListener('scroll', () => {
    header.classList.toggle('scrolled', window.scrollY > 50);
});
// Initial check
header.classList.toggle('scrolled', window.scrollY > 50);

// ------------------ INIT --------------------------------------------------
document.addEventListener('DOMContentLoaded', async () => {
    startActiveUsersCounter();
    renderGenreFilterPanel();
    updateGenreFilterButtonState();

    if (genreFilterBtn) {
        genreFilterBtn.addEventListener('click', (event) => {
            event.stopPropagation();
            toggleGenreFilterPanel();
        });
    }

    if (genreFilterPanel) {
        genreFilterPanel.addEventListener('click', (event) => {
            event.stopPropagation();
        });
    }

    if (cacheClearBtn) {
        cacheClearBtn.addEventListener('click', clearOldAppCache);
    }

    document.addEventListener('click', (event) => {
        if (!genreFilterPanelOpen) return;
        if (genreFilterPanel && genreFilterPanel.contains(event.target)) return;
        if (genreFilterBtn && genreFilterBtn.contains(event.target)) return;
        closeGenreFilterPanel();
    });

    document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape' && genreFilterPanelOpen) {
            closeGenreFilterPanel();
        }
    });

    updateSwitcherState();
    initHeroManualControls();
    initContinueWatchingControls();
    applyContinueGridLayout();
    loadContinueWatching();
    window.addEventListener('streamverse-auth-ready', () => loadContinueWatching());

    const sharedMovieId = new URLSearchParams(window.location.search).get('movie');
    const sharedMovieType = new URLSearchParams(window.location.search).get('type') === 'tv' ? 'tv' : 'movie';
    if (sharedMovieId) {
        setTimeout(() => openDetails(sharedMovieId, sharedMovieType), 0);
    }

    const promises = [
        fetchPlay4uLatest(),
        fetchTrending(),
        fetchSection('tv', popularTvGrid, 'tv'),
        fetchSection('movie', topRatedGrid, 'movie', 'week')
    ];

    const results = await Promise.allSettled(promises);
    // Keep the first homepage render responsive; this larger secondary section
    // can load once the browser has finished the initial work.
    const loadAllMedia = () => fetchAllMediaSection().catch((err) => {
        console.error('All Movies / TV init failed:', err?.message || err);
        return false;
    });
    if ('requestIdleCallback' in window) {
        window.requestIdleCallback(loadAllMedia, { timeout: 1500 });
    } else {
        window.setTimeout(loadAllMedia, 250);
    }
    const allFailed = results.every(result => result.status === 'rejected' || result.value === false);

    if (allFailed) {
        showErrorPage();
    }
});

function startActiveUsersCounter() {
    const badge = document.getElementById('active-users-counter');
    if (!badge || !window.crypto?.randomUUID) return;
    const id = sessionStorage.getItem('sv_presence_id') || crypto.randomUUID();
    sessionStorage.setItem('sv_presence_id', id);
    const endpoint = `${new URL(BASE_URL).origin}/presence/heartbeat`;
    const beat = async () => {
        try {
            const response = await fetch(endpoint, {
                method: 'POST', headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ id }),
            });
            const data = await response.json();
            const count = Number(data.active);
            if (Number.isFinite(count)) {
                const value = badge.querySelector('b');
                const previous = Number(value.textContent) || 0;
                if (count !== previous) {
                    badge.classList.remove('users-count-up', 'users-count-down');
                    void badge.offsetWidth;
                    badge.classList.add(count > previous ? 'users-count-up' : 'users-count-down');
                }
                value.textContent = String(count);
                badge.setAttribute('aria-label', `${count} ${count === 1 ? 'user' : 'users'} online`);
            }
        } catch (_) { }
    };
    beat();
    // Poll frequently so every already-open page reflects joins/leaves quickly.
    setInterval(beat, 2000);
    window.addEventListener('pagehide', () => {
        try {
            navigator.sendBeacon(endpoint.replace('/heartbeat', '/leave'),
                new Blob([JSON.stringify({ id })], { type: 'application/json' }));
        } catch (_) { }
    }, { once: true });
}

window.addEventListener('resize', () => {
    applyContinueGridLayout();
});

// ------------------ HELPERS -----------------------------------------------
async function clearOldAppCache() {
    let removed;
    try {
        removed = await window.StreamVerseStorage.clearCache();
    } catch (err) {
        console.warn('Failed to clear cache:', err);
        window.StreamVerseAuth?.notify?.('Unable to clear all cache. Please retry.', 'error');
        return;
    }

    if (cacheClearBtn) {
        cacheClearBtn.classList.add('cleared');
        cacheClearBtn.title = `Cleared ${removed} cached item${removed === 1 ? '' : 's'}`;
        cacheClearBtn.innerHTML = '<i class="fa-solid fa-check"></i><span>Cleared</span>';
    }

    window.StreamVerseAuth?.notify?.(
        `Cache cleared${removed ? ` — removed ${removed} item${removed === 1 ? '' : 's'}` : ''}.`,
        'success',
    );
    window.setTimeout(() => window.location.reload(), 900);
}

function isTmdbImageUrl(value) {
    try {
        const parsed = new URL(String(value || '').trim(), window.location.href);
        return parsed.hostname === 'image.tmdb.org';
    } catch (_) {
        return false;
    }
}

// Consumet returns full URLs for images already, but sometimes relative paths.
function imgUrl(path, size = 'w500') {
    const raw = String(path || '').trim();
    const isBad = !raw || raw.length < 5 || (/^[a-z][a-z0-9+.-]*:/i.test(raw) && !/^https?:\/\//i.test(raw)) ||
        raw.includes('placehold.co') || raw.includes('dramaool.png') ||
        raw.includes('no-image') || raw.includes('default-poster') ||
        raw.includes('originalnull') || raw.includes('originalundefined');

    if (isBad) {
        return 'https://placehold.co/300x450/1a1a2e/e50914?text=No+Image';
    }

    if (raw.startsWith('http') || raw.startsWith('//')) {
        const url = raw.startsWith('//') ? 'https:' + raw : raw.replace('http:', 'https:');
        return (isTmdbImageUrl(url) || /^https:\/\/(?:[a-z0-9-]+\.)?anilist\.co\//i.test(url)) ? url : 'https://placehold.co/300x450/1a1a2e/e50914?text=No+Image';
    }

    // TMDB relative paths always start with /
    if (raw.startsWith('/')) {
        if (/^\/t\/p\//i.test(raw)) return `https://image.tmdb.org${raw}`;
        return `${IMG_BASE}${size}${raw}`;
    }

    if (raw.length > 0 && !raw.includes('/') && !raw.includes('.')) {
        return `${IMG_BASE}${size}/${raw}`;
    }

    return 'https://placehold.co/300x450/1a1a2e/e50914?text=No+Image';
}

function coverUrl(path) {
    return imgUrl(path, 'w1280');
}

function getTitle(item) {
    if (!item) return 'Unknown';
    const fields = [
        item.title, item.name, item.originalTitle, item.original_title,
        item.originalName, item.original_name, item.romaji, item.english,
        item.altTitles?.[0], item.synonyms?.[0]
    ];
    let t = '';
    for (const f of fields) {
        if (f && typeof f === 'string' && f.trim() && f !== 'Unknown' && f !== 'null' && f !== 'undefined') {
            t = f.trim();
            break;
        }
    }
    if (!t) return 'Unknown';
    // Play4u latest-feed titles sometimes include playback metadata. Keep
    // provider/episode labels out of cards and detail headings.
    t = t
        .replace(/\s*S\d{1,2}E\d{1,3}\s*:\s*[^—–-]+?\s*[—–-]\s*Play4u\s*$/i, '')
        .replace(/\s*[—–-]\s*Play4u\s*$/i, '')
        .trim();
    // Clean up Dramacool specific titles (remove episode info for the grid)
    if (item.provider === 'dramacool') {
        t = t.replace(/\s*\(.*?\)\s*/g, ' ').replace(/Episode\s+\d+.*/i, '').trim();
    }
    return t;
}
function getYear(item) {
    if (!item) return 'N/A';
    const raw = item.releaseDate || item.release_date || item.first_air_date ||
        item.startDate?.year || item.airDate || item.premiered || item.year || '';
    if (typeof raw === 'object' && raw?.year) return String(raw.year);
    const str = String(raw).trim();
    const y = str.slice(0, 4);
    return (y && /^\d{4}$/.test(y)) ? y : 'N/A';
}
function getReleaseDateLabel(item) {
    if (!item) return 'N/A';
    const raw = item.releaseDate || item.release_date || item.first_air_date || '';
    if (typeof raw === 'object' && raw?.year) {
        const date = new Date(Number(raw.year), Number(raw.month || 1) - 1, Number(raw.day || 1));
        return Number.isNaN(date.getTime()) ? getYear(item) : date.toLocaleDateString(undefined, {
            year: 'numeric', month: 'long', day: 'numeric',
        });
    }
    const value = String(raw || '').trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return getYear(item);
    const [year, month, day] = value.split('-').map(Number);
    const date = new Date(year, month - 1, day);
    if (Number.isNaN(date.getTime())) return getYear(item);
    return date.toLocaleDateString(undefined, {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
    });
}

function getPreReleaseLabel(item = {}, type = 'movie') {
    if (String(type).toLowerCase() !== 'movie') return '';
    const date = getMovieReleaseDate(item);
    if (!date || date.getTime() <= Date.now()) return '';
    return getReleaseCountdownMarkup(item, type);
}
function getRating(item) {
    const r = item.rating || item.vote_average || item.score || item.averageScore;
    const n = parseFloat(r || 0);
    // AniList scores are 0-100, TMDB/Consumet are 0-10
    if (n > 10) return (n / 10).toFixed(1);
    return n.toFixed(1);
}

function hasPositiveRating(item) {
    return Number(getRating(item) || 0) > 0;
}

function hasUsableMediaId(item) {
    const id = item?.id;
    if (typeof id === 'number') return Number.isFinite(id);
    if (typeof id === 'string') return /^\d+$/.test(id.trim());
    return false;
}

function getPoster(item) {
    const candidates = [
        item?.poster_path,
        item?.posterPath,
        item?.tmdbPoster,
        item?.tmdbPosterUrl,
        item?.poster,
        item?.posterUrl,
        item?.image,
        item?.img,
        item?.thumbnail,
        item?.coverImage?.large,
        item?.coverImage?.medium,
    ];
    for (const candidate of candidates) {
        const poster = imgUrl(candidate);
        if (!poster.includes('placehold.co')) return poster;
    }
    return imgUrl('');
}
function getCover(item) {
    const candidates = [
        item?.backdrop_path,
        item?.backdropPath,
        item?.tmdbBackdrop,
        item?.cover,
        item?.image,
        item?.poster_path,
        item?.posterPath,
        item?.poster,
        item?.coverImage?.extraLarge,
    ];
    for (const candidate of candidates) {
        const cover = imgUrl(candidate, 'w1280');
        if (!cover.includes('placehold.co')) return cover;
    }
    return imgUrl('', 'w1280');
}
function getType(item) {
    if (!item) return 'movie';
    const t = String(item.type || item.media_type || item.format || '').toLowerCase();

    // Explicit indicators
    if (['tv series', 'tv', 'tv_series', 'show', 'special', 'ova', 'ona', 'tv_short'].includes(t)) {
        return 'tv';
    }
    if (t === 'movie' || t === 'film' || t === 'movie_short') return 'movie';

    // TMDB-style date signals are more reliable than episode counters in mixed payloads.
    const hasFirstAirDate = Boolean(item.first_air_date || item.firstAirDate);
    const hasReleaseDate = Boolean(item.release_date || item.releaseDate);
    if (hasFirstAirDate && !hasReleaseDate) return 'tv';
    if (hasReleaseDate && !hasFirstAirDate) return 'movie';

    // Conservative fallback: infer TV only from clear structural signals.
    const hasSeasons = Array.isArray(item.seasons) && item.seasons.length > 0;
    const hasManyEps = Array.isArray(item.episodes) && item.episodes.length > 1;

    if (hasSeasons || hasManyEps) {
        return 'tv';
    }

    return 'movie';
}

function getItemProvider(item) {
    const explicit = String(item?.provider || item?.source || item?.sourceProvider || '').trim().toLowerCase();
    if (explicit === 'animesalt') return 'anikoto';
    if (explicit) return explicit;

    const source = String(item?.url || item?.link || item?.sourceUrl || item?.href || item?.id || '').trim().toLowerCase();
    if (!source) return '';

    if (source.includes('dramacool')) return 'dramacool';
    if (source.includes('flixhq')) return 'flixhq';
    if (source.includes('animesalt') || source.includes('justanime') || source.includes('satoru')) return 'anikoto';
    if (source.includes('hdstream4u') || source.includes('hubstream')) return 'hdstream4u';

    return '';
}

function isInternetArchiveItem(item, provider = '') {
    const values = [
        provider,
        item?.provider,
        item?.source,
        item?.sourceProvider,
        item?.url,
        item?.link,
        item?.sourceUrl,
        item?.href,
        item?.id,
    ];
    if (values.some((value) => /(?:archive\.org|internet\s+archive)/i.test(String(value || '')))) {
        return true;
    }

    const mediaId = String(
        item?.tmdbId ||
        item?.tmdb_id ||
        item?.mappings?.tmdb ||
        item?.mapping?.tmdb ||
        item?.tmdb ||
        item?.id ||
        '',
    ).trim();
    return internetArchiveMediaIds.has(mediaId);
}

function getDefaultPlaybackProvider(type, provider = '', animeLike = false) {
    const explicit = String(provider || '').trim().toLowerCase();
    if (explicit) return explicit;
    return '';
}

function getDetailKey(id, type, provider = '') {
    const canonicalId = provider ? id : normalizeTmdbId(id);
    return `trailer-v2:${provider || 'meta'}:${type}:${canonicalId}`;
}

function normalizeTmdbId(id) {
    const raw = String(id || '').trim();
    if (!raw) return raw;
    if (/^\d+$/.test(raw)) return raw;

    // Avoid guessing from slug tails (they can be provider episode IDs, not TMDB IDs).
    // Prefer explicit TMDB mapping fields at call sites when available.
    return raw;
}

function getCanonicalTmdbId(item, fallbackId = '') {
    const mapped =
        item?.mappings?.tmdb ||
        item?.mapping?.tmdb ||
        item?.tmdbId ||
        item?.tmdb ||
        fallbackId ||
        item?.id ||
        '';
    return normalizeTmdbId(mapped);
}

function readDetailCache(id, type, provider = '') {
    const key = getDetailKey(id, type, provider);
    const mem = detailsMemoryCache.get(key);
    if (mem && Date.now() - mem.ts < DETAIL_CACHE_TTL_MS) return mem.data;
    try {
        const raw = localStorage.getItem(`${CACHE_PREFIX}detail:${key}`);
        if (!raw) return null;
        const parsed = JSON.parse(raw);
        if (!parsed?.ts || !parsed?.data) return null;
        if (Date.now() - parsed.ts > DETAIL_CACHE_TTL_MS) return null;
        detailsMemoryCache.set(key, { ts: parsed.ts, data: parsed.data });
        return parsed.data;
    } catch (_) {
        return null;
    }
}

// Compatibility alias used by Similar Finds pipeline.
function readFreshDetailCache(id, type, provider = '') {
    return readDetailCache(id, type, provider);
}

function readStaleDetailCache(id, type, provider = '') {
    const key = getDetailKey(id, type, provider);
    const mem = detailsMemoryCache.get(key);
    if (mem?.data) return mem.data;
    try {
        const raw = localStorage.getItem(`${CACHE_PREFIX}detail:${key}`);
        if (!raw) return null;
        const parsed = JSON.parse(raw);
        return parsed?.data || null;
    } catch (_) {
        return null;
    }
}

function writeDetailCache(id, type, provider = '', data) {
    const key = getDetailKey(id, type, provider);
    const payload = { ts: Date.now(), data };
    detailsMemoryCache.set(key, payload);
    try {
        localStorage.setItem(`${CACHE_PREFIX}detail:${key}`, JSON.stringify(payload));
    } catch (_) {
        // Ignore cache write errors
    }
}

// ------------------ CONTINUE WATCHING -------------------------------------
let continueWatchingLoadVersion = 0;
async function loadContinueWatching() {
    if (!continueWatchingGrid || !continueWatchingSection) return;
    const loadVersion = ++continueWatchingLoadVersion;
    // Render the local snapshot first. Remote history enrichment is optional
    // and must not make an existing Continue Watching section disappear.
    const renderLocalHistory = () => {
        const raw = localStorage.getItem('sv_continue_watching');
        if (!raw) return false;
        try {
            const items = window.StreamVerseStorage.mergeHistory(JSON.parse(raw));
            const validItems = Array.isArray(items)
                ? items.filter((item) => item && String(item.id || '').trim() && String(item.type || '').trim())
                : [];
            if (!validItems.length) return false;
            const signature = JSON.stringify(validItems.map((item) => [getContinueItemKey(item), item.lastUpdated || item.updatedAt || 0]));
            continueRenderSignature = signature;
            renderContinueWatching(validItems);
            updateContinueWatchingControls(validItems.length);
            return true;
        } catch (_) {
            return false;
        }
    };
    const renderedLocalHistory = renderLocalHistory();
    if (!renderedLocalHistory) {
        continueWatchingSection.style.setProperty('display', 'none', 'important');
    }
    try {
        await window.StreamVerseStorage.refreshHistory();
    } catch (_) {
        // Local history remains usable when the remote refresh is unavailable.
    }
    if (loadVersion !== continueWatchingLoadVersion) return;
    applyContinueGridLayout();

    const raw = localStorage.getItem('sv_continue_watching');
    if (!raw) {
        continueWatchingSection.style.setProperty('display', 'none', 'important');
        updateContinueWatchingControls(0);
        return;
    }

    try {
        const items = window.StreamVerseStorage.mergeHistory(JSON.parse(raw));
        const validItems = Array.isArray(items)
            ? items.filter((item) => item && String(item.id || '').trim() && String(item.type || '').trim())
            : [];

        const signature = JSON.stringify(validItems.map((item) => [getContinueItemKey(item), item.lastUpdated || item.updatedAt || 0]));
        if (signature === continueRenderSignature && !continueSelectionMode) {
            updateContinueWatchingControls(validItems.length);
            return;
        }
        continueRenderSignature = signature;

        if (validItems.length === 0) {
            continueWatchingSection.style.setProperty('display', 'none', 'important');
            continueWatchingGrid.innerHTML = '';
            updateContinueWatchingControls(0);
            return;
        }

        renderContinueWatching(validItems);
        updateContinueWatchingControls(validItems.length);
        try {
            if (sessionStorage.getItem('sv_return_to_continue') === '1') {
                sessionStorage.removeItem('sv_return_to_continue');
                requestAnimationFrame(() => {
                    continueWatchingSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
                });
            }
        } catch (_) {}
    } catch (e) {
        console.error('Error loading continue watching:', e);
        continueWatchingSection.style.display = 'none';
        continueWatchingGrid.innerHTML = '';
        updateContinueWatchingControls(0);
    }
}

function applyContinueGridLayout() {
    if (!continueWatchingGrid) return;
    const width = window.innerWidth || document.documentElement.clientWidth || 0;
    let cols = 6;
    if (width <= 560) cols = 1;
    else if (width <= 768) cols = 3;

    continueWatchingGrid.style.setProperty('display', 'grid', 'important');
    continueWatchingGrid.style.setProperty('grid-template-columns', `repeat(${cols}, minmax(0, 1fr))`, 'important');
    continueWatchingGrid.style.setProperty('gap', width <= 560 ? '0.9rem' : '1.2rem', 'important');
    continueWatchingGrid.style.setProperty('align-items', 'start', 'important');
    continueWatchingGrid.style.setProperty('grid-auto-flow', 'row', 'important');
}

function getContinueItemKey(item) {
    return window.StreamVerseStorage.key(item);
}

function getContinueWatchingItems() {
    try {
        const raw = localStorage.getItem('sv_continue_watching');
        if (!raw) return [];
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? window.StreamVerseStorage.mergeHistory(parsed) : [];
    } catch (_) {
        return [];
    }
}

function notifyContinueWatchingRemoved(items) {
    const titles = items.map((item) => item?.title || item?.name || 'Title').filter(Boolean);
    if (!titles.length) return;
    window.StreamVerseAuth?.notify?.(titles.length === 1 ? `${titles[0]} has been removed` : `${titles.length} titles have been removed`);
}

function removeContinueWatchingEntry(id, type) {
    try {
        const items = getContinueWatchingItems();
        const removed = items.filter((row) => (
            window.StreamVerseStorage.sameWork(row, { id, type, namespace: 'tmdb' })
        ));
        window.StreamVerseStorage.removeTitles(removed);
        notifyContinueWatchingRemoved(removed);
    } catch (_) {
        // Ignore storage failures.
    }
}

function initContinueWatchingControls() {
    if (!continueClearToggleBtn || !continueClearConfirmBtn || !continueClearCancelBtn) return;

    continueClearToggleBtn.addEventListener('click', () => {
        continueSelectionMode = true;
        continueSelectedKeys = new Set();
        loadContinueWatching();
    });

    continueClearCancelBtn.addEventListener('click', () => {
        continueSelectionMode = false;
        continueSelectedKeys = new Set();
        continueRenderSignature = '';
        loadContinueWatching();
    });

    continueClearConfirmBtn.addEventListener('click', () => {
        if (!continueSelectedKeys.size) return;
        const items = getContinueWatchingItems();
        const removed = items.filter((item) => continueSelectedKeys.has(getContinueItemKey(item)));
        // Switch out of selection mode before storage notifications fire.
        // The storage event can refresh the section synchronously; doing this
        // first prevents the old circular selection controls being left on
        // the cards by the render-signature fast path.
        continueSelectionMode = false;
        continueSelectedKeys = new Set();
        continueRenderSignature = '';
        clearContinueSelectionVisuals();
        window.StreamVerseStorage.removeTitles(removed);
        notifyContinueWatchingRemoved(removed);
        loadContinueWatching();
    });

    if (continueClearAllBtn) {
        continueClearAllBtn.addEventListener('click', () => {
            const removed = getContinueWatchingItems();
            continueSelectionMode = false;
            continueSelectedKeys = new Set();
            continueRenderSignature = '';
            clearContinueSelectionVisuals();
            window.StreamVerseStorage.removeTitles(removed);
            notifyContinueWatchingRemoved(removed);
            localStorage.removeItem('sv_continue_watching');
            loadContinueWatching();
        });
    }
}

function updateContinueWatchingControls(totalCount = 0) {
    if (!continueClearToggleBtn || !continueClearConfirmBtn || !continueClearCancelBtn) return;

    const hasItems = Number(totalCount) > 0;
    continueWatchingSection?.classList.toggle('continue-selection-active', hasItems && continueSelectionMode);
    continueClearToggleBtn.style.display = hasItems && !continueSelectionMode ? 'inline-flex' : 'none';
    continueClearConfirmBtn.style.display = hasItems && continueSelectionMode ? 'inline-flex' : 'none';
    if (continueClearAllBtn) {
        continueClearAllBtn.style.display = hasItems && continueSelectionMode ? 'inline-flex' : 'none';
    }
    continueClearCancelBtn.style.display = hasItems && continueSelectionMode ? 'inline-flex' : 'none';

    const selectedCount = continueSelectedKeys.size;
    continueClearConfirmBtn.innerHTML = `<i class="fa-solid fa-trash-can"></i> ${selectedCount > 0 ? `Clear Selected (${selectedCount})` : 'Clear Selected'}`;
    continueClearConfirmBtn.disabled = selectedCount === 0;
    continueClearConfirmBtn.style.opacity = selectedCount === 0 ? '0.55' : '1';
    continueClearConfirmBtn.style.cursor = selectedCount === 0 ? 'not-allowed' : 'pointer';
}

function clearContinueSelectionVisuals() {
    continueWatchingSection?.classList.remove('continue-selection-active');
    continueWatchingGrid?.querySelectorAll('.continue-select-toggle').forEach((toggle) => toggle.remove());
    continueWatchingGrid?.querySelectorAll('.continue-card.selection-mode, .continue-card.selected').forEach((card) => {
        card.classList.remove('selection-mode', 'selected');
    });
}

function toggleContinueSelection(item) {
    const key = getContinueItemKey(item);
    if (continueSelectedKeys.has(key)) {
        continueSelectedKeys.delete(key);
    } else {
        continueSelectedKeys.add(key);
    }
    loadContinueWatching();
}

function renderContinueWatching(items) {
    if (!Array.isArray(items) || items.length === 0) {
        continueWatchingGrid.innerHTML = '';
        continueWatchingSection.style.setProperty('display', 'none', 'important');
        updateContinueWatchingControls(0);
        return;
    }

    continueWatchingGrid.innerHTML = '';
    // Visibility is set after cards are rendered below.

    const maxInitialCards = 6;
    const initialItems = continueSelectionMode || continueWatchingExpanded
        ? items.slice()
        : items.slice(0, maxInitialCards);
    const remainingItems = continueSelectionMode || continueWatchingExpanded
        ? []
        : items.slice(maxInitialCards);

    // Render initial cards
    initialItems.forEach(item => {
        const card = createContinueWatchingCard(item);
        continueWatchingGrid.appendChild(card);
    });

    // Add a toggle tile when the list can be expanded or collapsed.
    if (remainingItems.length > 0) {
        const moreButton = document.createElement('div');
        moreButton.className = 'continue-more-button';
        moreButton.innerHTML = `
            <div class="more-button-content">
                <i class="fa-solid fa-layer-group"></i>
                <span>Show ${remainingItems.length} more</span>
            </div>
        `;

        moreButton.onclick = () => {
            continueWatchingExpanded = true;
            renderContinueWatching(items);
        };

        continueWatchingGrid.appendChild(moreButton);
    } else if (!continueSelectionMode && continueWatchingExpanded && items.length > maxInitialCards) {
        const lessButton = document.createElement('div');
        lessButton.className = 'continue-more-button continue-less-button';
        lessButton.innerHTML = `
            <div class="more-button-content">
                <i class="fa-solid fa-angles-up"></i>
                <span>Show less</span>
            </div>
        `;
        lessButton.onclick = () => {
            continueWatchingExpanded = false;
            renderContinueWatching(items);
        };
        continueWatchingGrid.appendChild(lessButton);
    }

    if (!continueWatchingGrid.querySelector('.continue-card')) {
        continueWatchingSection.style.setProperty('display', 'none', 'important');
    } else {
        continueWatchingSection.style.setProperty('display', 'block', 'important');
    }
}

function enforceContinueWatchingVisibility() {
    if (!continueWatchingSection || !continueWatchingGrid) return;
    const hasCards = Boolean(continueWatchingGrid.querySelector('.continue-card'));
    continueWatchingSection.style.setProperty('display', hasCards ? 'block' : 'none', 'important');
}

if (continueWatchingGrid && continueWatchingSection) {
    new MutationObserver(enforceContinueWatchingVisibility).observe(continueWatchingGrid, { childList: true, subtree: true });
    enforceContinueWatchingVisibility();
}

function isBadContinuePoster(url) {
    const value = String(url || '');
    if (!value) return true;
    const low = value.toLowerCase();
    return low.includes('placehold.co') || low.includes('no+image') || low.includes('dramaool.png') || low.includes('default-poster') || low.includes('null');
}

function normalizeContinuePosterIdentity(value) {
    return String(value || '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
}

function isLikelySameContinueTitle(seedTitle, candidateTitle) {
    const a = normalizeContinuePosterIdentity(seedTitle);
    const b = normalizeContinuePosterIdentity(candidateTitle);
    if (!a || !b) return false;
    return a === b || a.includes(b) || b.includes(a);
}

async function resolveContinueWatchingTmdbPoster(item) {
    if (window.StreamVerseStorage.namespace(item) !== 'tmdb') return '';
    const type = String(item?.type || 'movie').toLowerCase() === 'tv' ? 'tv' : 'movie';
    const id = String(item?.id || '').trim();
    const cacheKey = `${type}:${id}`;
    if (!id) return '';

    const cached = continuePosterCache.get(cacheKey);
    if (cached) return cached;
    if (continuePosterInFlight.has(cacheKey)) return continuePosterInFlight.get(cacheKey);

    const promise = (async () => {
        try {
            // Prefer canonical TMDB payload (no provider override).
            const details = await fetchDetails(id, type, '');
            const detailsTitle = getTitle(details);
            const seedTitle = item?.title || '';
            const poster = getPoster(details);
            if (poster && !isBadContinuePoster(poster) && isLikelySameContinueTitle(seedTitle, detailsTitle)) {
                continuePosterCache.set(cacheKey, poster);
                return poster;
            }
        } catch (_) {
            // Ignore and fallback below.
        }

        // Fallback: search by title and choose best identity match.
        try {
            const seedTitle = String(item?.title || '').trim();
            if (!seedTitle) return '';
            const payload = await fetchJsonWithFallback(`/${encodeURIComponent(seedTitle)}`, 5000);
            const rows = Array.isArray(payload?.results) ? payload.results : [];
            const best = rows
                .filter((candidate) => String(getType(candidate) || '').toLowerCase() === type)
                .map((candidate) => {
                    const sameTitle = isLikelySameContinueTitle(seedTitle, getTitle(candidate));
                    const score = (sameTitle ? 120 : 0) + Number(getRating(candidate) || 0);
                    return { candidate, score, sameTitle };
                })
                .sort((a, b) => b.score - a.score)[0];
            if (best?.sameTitle && best.score >= 120) {
                const poster = getPoster(best.candidate);
                if (poster && !isBadContinuePoster(poster)) {
                    continuePosterCache.set(cacheKey, poster);
                    return poster;
                }
            }
        } catch (_) {
            // Ignore; keep existing poster.
        }

        return '';
    })();

    continuePosterInFlight.set(cacheKey, promise);
    try {
        return await promise;
    } finally {
        continuePosterInFlight.delete(cacheKey);
    }
}

function resolveContinueSeasonInfo(item) {
    const specialText = String(item?.seasonTitle || item?.seasonName || item?.category || '').trim();
    const isSpecial = /bonus|netflix special|specials?/i.test(specialText) || Number(item?.seasonNo) === 0;
    const seasonNoRaw = Number(item?.seasonNo);
    const seasonNo = isSpecial
        ? 0
        : Number.isFinite(seasonNoRaw) && seasonNoRaw > 0
            ? seasonNoRaw
            : (() => {
                const legacySeasonIndex = Number(item?.seasonIndex);
                if (Number.isFinite(legacySeasonIndex) && legacySeasonIndex >= 0) return legacySeasonIndex + 1;
                const legacySeason = Number(item?.season);
                if (Number.isFinite(legacySeason) && legacySeason >= 0) return legacySeason + 1;
                return 1;
            })();
    const specialName = specialText && !/^season\s*\d+$/i.test(specialText) ? specialText : 'Specials';
    return { seasonNo, isSpecial, specialName };
}

function createContinueWatchingCard(item) {
    const card = document.createElement('div');
    const itemKey = getContinueItemKey(item);
    const isSelected = continueSelectedKeys.has(itemKey);
    card.className = `movie-card continue-card ${continueSelectionMode ? 'selection-mode' : ''} ${isSelected ? 'selected' : ''}`.trim();

    const watchedPercent = Math.min(100, (item.currentTime / item.duration) * 100) || 0;
    const timeLeft = Math.max(0, item.duration - item.currentTime);

    const formatTime = (seconds) => {
        if (!seconds || seconds < 0) return '0:00';
        const h = Math.floor(seconds / 3600);
        const m = Math.floor((seconds % 3600) / 60);
        const s = Math.floor(seconds % 60);
        if (h > 0) return `${h}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
        return `${m}:${s.toString().padStart(2, '0')}`;
    };

    const lastWatchedDate = new Date(item.lastUpdated).toLocaleDateString();

    const getPrettyAudio = (token, label) => {
        // Prefer the rich display label saved directly from the active track
        const rawLabel = String(label || token || '').trim();
        if (!rawLabel) return 'SUB';

        // Some providers save a generic display label (for example
        // "Subbed") while the actual language is stored in `audio`.
        const low = `${String(token || '')} ${String(label || '')}`.toLowerCase();

        // Known keyword mappings
        if (low.includes('hindi') || /\bhin\b/.test(low)) return 'HI';
        if (low.includes('japan') || low === 'jpn' || low === 'jp') return 'JPN';
        if (low.includes('english') || low === 'eng' || low === 'en') return 'ENG';
        if (low.includes('tamil') || low === 'tam') return 'TAMIL';
        if (low.includes('telugu') || low === 'tel') return 'TEL';
        if (low.includes('kannada') || low === 'kan') return 'KAN';
        if (low.includes('malayalam') || low === 'mal') return 'MAL';
        if (low.includes('korean') || low === 'kor' || low === 'ko') return 'KOR';
        if (low.includes('chinese') || low === 'chi' || low === 'zh') return 'CHI';
        if (low.includes('dubbed') || low === 'dub') return 'DUB';
        if (low === 'subbed' || low === 'sub') return 'SUB';
        if (low === 'auto') return 'AUTO';

        // For anything else (e.g. "Bangla", "Punjabi"): title-case and cap at 6 chars
        const titleCased = rawLabel.charAt(0).toUpperCase() + rawLabel.slice(1);
        return titleCased.length > 6 ? titleCased.substring(0, 6).toUpperCase() : titleCased.toUpperCase();
    };
    const audioLabel = getPrettyAudio(item.audio, item.audioLabel);

const { seasonNo, isSpecial, specialName } = resolveContinueSeasonInfo(item);
    const episodeNoRaw = Number(item?.episodeNo);
    const episodeNo = Number.isFinite(episodeNoRaw) && episodeNoRaw > 0
        ? episodeNoRaw
        : (() => {
            const legacyEpisodeIndex = Number(item?.episodeIndex);
            if (Number.isFinite(legacyEpisodeIndex) && legacyEpisodeIndex >= 0) return legacyEpisodeIndex + 1;
            const legacyEpisode = Number(item?.episode);
            if (Number.isFinite(legacyEpisode) && legacyEpisode >= 0) return legacyEpisode + 1;
            return 1;
        })();
    const tvLabel = item.type === 'tv'
        ? (isSpecial ? ` - ${specialName}` : ` - S${seasonNo}E${episodeNo}`)
        : '';
    const seasonEpisodeBadge = item.type === 'tv'
            ? (isSpecial
                ? `<span class="season-episode-badge"><i class="fa-solid fa-list-ol"></i><span>Special EP${episodeNo}</span></span>`
                : `<span class="season-episode-badge"><i class="fa-solid fa-list-ol"></i><span>S${seasonNo}E${episodeNo}</span></span>`)
        : '';
    const typeBadge = item.type === 'tv'
        ? '<span class="season-episode-badge type-label-badge"><i class="fa-solid fa-tv"></i><span>TV</span></span>'
        : '<span class="season-episode-badge type-label-badge"><i class="fa-solid fa-film"></i><span>Movie</span></span>';

    card.innerHTML = `
        <img class="continue-card-poster" src="${imgUrl(item.poster)}" alt="${item.title}" loading="lazy"
             onerror="this.src='https://placehold.co/300x450/1a1a2e/e50914?text=No+Image'">
        ${continueSelectionMode ? `<button type="button" class="continue-select-toggle ${isSelected ? 'selected' : ''}" aria-label="Select item for clearing"><i class="fa-solid fa-check"></i></button>` : ''}
        ${seasonEpisodeBadge}
        <div class="movie-card-meta-left">
            ${typeBadge}
        </div>
        <div class="quality-badge latest-audio audio-badge">
            <i class="fa-solid fa-language audio-icon" aria-hidden="true"></i>
            ${audioLabel}
        </div>
        <div class="continue-play-overlay">
            <i class="fa-solid fa-play"></i>
        </div>
        <div class="progress-container">
            <div class="progress-bar" style="width: ${watchedPercent}%"></div>
        </div>
        <div class="movie-card-info">
            <h3 class="movie-card-title">${item.title}${tvLabel}</h3>
            <div class="continue-meta">
                <span>${formatTime(item.currentTime)} watched ${formatTime(timeLeft)} left</span>
                <span>Last watched: ${lastWatchedDate}</span>
            </div>
            <div class="continue-progress-label">${Math.round(watchedPercent)}% watched</div>
        </div>
    `;

    const selectToggle = card.querySelector('.continue-select-toggle');
    if (selectToggle) {
        selectToggle.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            toggleContinueSelection(item);
        });
    }

    card.onclick = () => {
        if (continueSelectionMode) {
            toggleContinueSelection(item);
            return;
        }
        const providerPart = item.provider ? `&provider=${encodeURIComponent(item.provider)}` : '';
        const extraTvParams = new URLSearchParams();
        if (item.type === 'tv') {
            extraTvParams.set('season', String(seasonNo));
            extraTvParams.set('episode', String(episodeNo));
            if (item.seasonTitle) extraTvParams.set('seasonTitle', String(item.seasonTitle));
            if (item.seasonKey) extraTvParams.set('seasonKey', String(item.seasonKey));
            if (item.episodeId) extraTvParams.set('episodeId', String(item.episodeId));
            const absoluteEpisodeNo = Number(item.absoluteEpisodeNo || item.absoluteEpisode || 0);
            if (Number.isFinite(absoluteEpisodeNo) && absoluteEpisodeNo > 0) {
                extraTvParams.set('absoluteEpisode', String(absoluteEpisodeNo));
            }
        }
        const seasonEpisodePart = item.type === 'tv' ? `&${extraTvParams.toString()}` : '';
        const apiSource = getCurrentApiSource();
        const url = window.StreamVerseStorage.replayUrl(item, apiSource);
        window.location.href = url;
    };

    // Hydrate poster to TMDB art in background without blocking first render.
    const posterEl = card.querySelector('.continue-card-poster');
    if (posterEl) {
        resolveContinueWatchingTmdbPoster(item).then((tmdbPoster) => {
            if (!tmdbPoster || !posterEl.isConnected) return;
            posterEl.src = tmdbPoster;
        }).catch(() => { });
    }

    return card;
}

function normalizeDetailPayload(payload, id) {
    let movie = payload;
    if (movie?.data) movie = movie.data;
    if (Array.isArray(movie?.results) && movie.results.length) {
        movie = movie.results[0];
    }
    if (Array.isArray(movie) && movie.length) {
        movie = movie[0];
    }
    if (!movie || typeof movie !== 'object') throw new Error('Empty response');

    // Error handling for API returned messages
    if (movie.message && !movie.id && !movie.title && !movie.name) {
        throw new Error(movie.message);
    }

    if (!movie.id) movie.id = id;

    // Ensure title field is always populated for getTitle() to work
    if (!movie.title && !movie.name) {
        movie.title = movie.originalTitle || movie.original_title ||
            movie.originalName || movie.original_name || movie.romaji || movie.english || '';
    }

    // Standardize duration/runtime
    if (!movie.duration && (movie.runtime || movie.runTime)) {
        movie.duration = movie.runtime || movie.runTime;
    }

    // Standardize release dates
    if (!movie.releaseDate && (movie.release_date || movie.first_air_date || movie.startDate)) {
        movie.releaseDate = movie.release_date || movie.first_air_date || movie.startDate;
    }

    return movie;
}

function getDetailsUrl(id, type, provider = '') {
    const canonicalId = provider ? id : normalizeTmdbId(id);
    const safeType = (String(type || '').trim().toLowerCase() === 'tv') ? 'tv' : 'movie';
    return provider
    ? `${BASE_URL.replace('/meta/tmdb', '/movies/' + provider)}/info?id=${encodeURIComponent(canonicalId)}&type=${safeType}`
        : `${BASE_URL}/info/${canonicalId}?type=${safeType}`;
}

async function fetchDetails(id, type, provider = '', forceRefresh = false) {
    const key = getDetailKey(id, type, provider);
    const cached = readDetailCache(id, type, provider);
    if (cached && !forceRefresh) return cached;

    const inFlight = detailsInFlight.get(key);
    if (inFlight) return inFlight;

    const promise = (async () => {
        const url = getDetailsUrl(id, type, provider);
        const alternateType = type === 'tv' ? 'movie' : (type === 'movie' ? 'tv' : type);
        let data;
        let lastError;

        try {
            // Main path: one request chain (primary -> fallback) without noisy probe loops.
            data = await fetchJsonWithFallback(url, 9000);
        } catch (e) {
            lastError = e;
        }

        // Only try alternate type when primary likely failed due mismatch (404).
        if (!data && !provider && (type === 'tv' || type === 'movie')) {
            const status = Number(lastError?.status || 0);
            if (status === 404) {
                try {
                    data = await fetchJsonWithFallback(getDetailsUrl(id, alternateType, provider), 10000);
                } catch (e2) {
                    lastError = e2;
                }
            }
        }

        if (!data) throw lastError || new Error('Failed to fetch details');

        // Play4u cards can carry an IMDb id for newly indexed shows before
        // TMDB search has indexed them. Resolve that IMDb id through Play4u,
        // which already maps it to the canonical TMDB id, then reload the
        // richer TMDB metadata instead of displaying "Unknown".
        if (!provider && /^tt\d+$/i.test(String(id || '').trim())) {
            const looksUnknown = !data.title && !data.name || String(data.title || data.name || '').trim().toLowerCase() === 'unknown';
            if (looksUnknown || !Array.isArray(data.episodes) || data.episodes.length === 0) {
                try {
                    const metadataType = String(type || '').toLowerCase() === 'tv' ? 'tv' : 'movie';
                    const play4uUrl = `${BASE_URL.replace('/meta/tmdb', '/movies/play4u')}/info?id=${encodeURIComponent(String(id).trim())}&type=${metadataType}`;
                    const play4uData = await fetchJsonWithFallback(play4uUrl, 12000);
                    const resolvedTmdbId = play4uData?.tmdbId || play4uData?.tmdb_id;
                    if (resolvedTmdbId) {
                        const tmdbData = await fetchJsonWithFallback(
                            `${BASE_URL}/info/${encodeURIComponent(String(resolvedTmdbId))}?type=${metadataType}`,
                            12000,
                        );
                        if (tmdbData) {
                            data = tmdbData;
                            id = String(resolvedTmdbId);
                        }
                    }
                } catch (_) { /* retain the original response as a fallback */ }
            }
        }

        const movie = normalizeDetailPayload(data, id);
        writeDetailCache(id, type, provider, movie);
        return movie;
    })();

    detailsInFlight.set(key, promise);
    try {
        return await promise;
    } finally {
        detailsInFlight.delete(key);
    }
}

function getGenreInfo(genre) {
    const g = genre.toLowerCase();
    let icon = 'fa-tag', color = '#94a3b8';
    
    if (g.includes('action')) { icon = 'fa-fire'; color = '#ff4d4d'; }
    else if (g.includes('adventure')) { icon = 'fa-compass'; color = '#4ade80'; }
    else if (g.includes('animation')) { icon = 'fa-palette'; color = '#f472b6'; }
    else if (g.includes('comedy')) { icon = 'fa-face-laugh'; color = '#fbbf24'; }
    else if (g.includes('crime')) { icon = 'fa-mask'; color = '#94a3b8'; }
    else if (g.includes('documentary')) { icon = 'fa-video'; color = '#0ea5e9'; }
    else if (g.includes('drama')) { icon = 'fa-masks-theater'; color = '#a78bfa'; }
    else if (g.includes('family')) { icon = 'fa-house-user'; color = '#22c55e'; }
    else if (g.includes('fantasy')) { icon = 'fa-wand-sparkles'; color = '#f43f5e'; }
    else if (g.includes('history')) { icon = 'fa-book-atlas'; color = '#d97706'; }
    else if (g.includes('horror')) { icon = 'fa-ghost'; color = '#e11d48'; }
    else if (g.includes('music')) { icon = 'fa-music'; color = '#c084fc'; }
    else if (g.includes('mystery')) { icon = 'fa-magnifying-glass'; color = '#6366f1'; }
    else if (g.includes('romance')) { icon = 'fa-heart'; color = '#ec4899'; }
    else if (g.includes('sci-fi') || g.includes('science')) { icon = 'fa-shuttle-space'; color = '#22d3ee'; }
    else if (g.includes('thriller')) { icon = 'fa-bolt'; color = '#fb7185'; }
    else if (g.includes('war')) { icon = 'fa-shield-halved'; color = '#b91c1c'; }
    else if (g.includes('western')) { icon = 'fa-hat-cowboy'; color = '#f59e0b'; }
    else if (g.includes('anime')) { icon = 'fa-dragon'; color = '#f472b6'; }
    else if (g.includes('kids')) { icon = 'fa-child'; color = '#60a5fa'; }
    else if (g.includes('news')) { icon = 'fa-newspaper'; color = '#ef4444'; }

    return { icon, color };
}

// Reverse genre map for name to ID
const GENRE_NAME_TO_ID = {};
Object.entries(GENRE_MAP).forEach(([id, name]) => {
    GENRE_NAME_TO_ID[name.toLowerCase()] = parseInt(id);
});

const HOME_GENRE_FILTER_NAMES = [
    'Action',
    'Adventure',
    'Animation',
    'Comedy',
    'Crime',
    'Drama',
    'Family',
    'Fantasy',
    'Horror',
    'Mystery',
    'Romance',
    'Science Fiction',
    'Thriller'
];

function getHomeGenreFilters() {
    return TMDB_GENRE_FILTERS
        .map((entry) => ({
            id: entry.id,
            name: entry.name,
            icon: entry.icon || 'fa-film',
            color: entry.color || '#e50914',
            movieIds: Array.isArray(entry.movieIds) ? entry.movieIds.slice() : [],
            tvIds: Array.isArray(entry.tvIds) ? entry.tvIds.slice() : []
        }))
        .filter(Boolean);
}

function getActiveGenreLabel() {
    if (!Array.isArray(activeGenreFilterIds) || !activeGenreFilterIds.length) return 'Genre';
    if (activeGenreFilterIds.length === 1) {
        const id = activeGenreFilterIds[0];
        const name = GENRE_MAP[id] || 'Genre';
        return `${name} (${id})`;
    }
    return `${activeGenreFilterIds.length} Genres`;
}

function getActiveGenreScopeLabel() {
    if (activeGenreTypeFilter === 'movie') return 'Movies';
    if (activeGenreTypeFilter === 'tv') return 'TV Shows';
    return 'All Media';
}

function getActiveGenreMatchLabel() {
    return activeGenreMatchMode === 'all' ? 'Match All' : 'Match Any';
}

function getActiveGenreSortLabel() {
    const map = {
        'popularity.desc': 'Popular',
        'vote_average.desc': 'Top Rated',
        'vote_count.desc': 'Most Voted',
        'primary_release_date.desc': 'Newest Movies',
        'first_air_date.desc': 'Newest TV'
    };
    return map[activeGenreSortBy] || 'Popular';
}

function setActiveGenreScope(type) {
    const next = String(type || 'all').trim();
    activeGenreTypeFilter = next === 'movie' || next === 'tv' ? next : 'all';
    renderGenreFilterPanel();
    applyGenreFilter().catch(() => { });
}

function setActiveGenreMatchMode(mode) {
    const next = String(mode || 'all').trim();
    activeGenreMatchMode = next === 'any' ? 'any' : 'all';
    renderGenreFilterPanel();
    applyGenreFilter().catch(() => { });
}

function setActiveGenreSortBy(sortBy) {
    const next = String(sortBy || 'popularity.desc').trim();
    activeGenreSortBy = next || 'popularity.desc';
    renderGenreFilterPanel();
    applyGenreFilter().catch(() => { });
}

function getActiveGenreLabels() {
    if (!Array.isArray(activeGenreFilterIds) || !activeGenreFilterIds.length) return [];
    return activeGenreFilterIds
    .map((id) => `${GENRE_MAP[id] || 'Genre'} (${id})`)
        .filter(Boolean);
}

function getGenreResultsTitleText() {
    const labels = getActiveGenreLabels();
    if (!labels.length) return 'Genre';
    if (labels.length === 1) return labels[0];
    return labels.join(' + ');
}

function normalizeGenreSelection(ids) {
    const seen = new Set();
    const out = [];
    (ids || []).forEach((value) => {
        const n = Number(value);
        if (!Number.isFinite(n) || n <= 0 || !GENRE_MAP[n] || seen.has(n)) return;
        seen.add(n);
        out.push(n);
    });
    return out;
}

function syncActiveGenrePrimary() {
    activeGenreFilterId = (activeGenreFilterIds && activeGenreFilterIds.length) ? activeGenreFilterIds[0] : null;
}

function filterItemsByActiveGenres(items) {
    const selected = normalizeGenreSelection(activeGenreFilterIds);
    if (selected.length <= 1) return Array.isArray(items) ? items : [];

    // TMDB discover results are already exact; do not re-filter them.
    if (activeGenreDiscoverState?.source === 'discover') {
        return Array.isArray(items) ? items : [];
    }

    return (items || []).filter((item) => {
        const ids = getGenreIds(item);
        return ids.length ? selected.some((gid) => ids.includes(gid)) : false;
    });
}

function updateGenreFilterButtonState() {
    if (!genreFilterBtn) return;
    const label = getActiveGenreLabel();
    genreFilterBtn.classList.toggle('active', Array.isArray(activeGenreFilterIds) && activeGenreFilterIds.length > 0);
    genreFilterBtn.setAttribute('aria-expanded', String(genreFilterPanelOpen));
    genreFilterBtn.title = (Array.isArray(activeGenreFilterIds) && activeGenreFilterIds.length > 0)
        ? `Genre: ${label} | ${getActiveGenreScopeLabel()} | ${getActiveGenreMatchLabel()} | ${getActiveGenreSortLabel()}`
        : 'Filter by genre';

    const labelNode = genreFilterBtn.querySelector('span');
    if (labelNode) {
        labelNode.textContent = label;
    }
}

function ensureGenreResultsSection() {
    if (!contentRows) return null;

    let section = document.getElementById('genre-results-section');
    if (section) return section;

    section = document.createElement('section');
    section.className = 'row-section';
    section.id = 'genre-results-section';
    section.style.display = 'none';
    section.innerHTML = `
        <div class="section-title-row">
            <h2 class="section-title" id="genre-results-title">Genre Results</h2>
            <button type="button" class="continue-action-btn" id="genre-results-more-btn" style="display:none;">Load More</button>
        </div>
        <p class="genre-results-meta" id="genre-results-meta"></p>
        <div class="movie-grid" id="genre-results-grid"></div>
        <div id="genre-results-sentinel" class="genre-results-sentinel" aria-hidden="true"></div>
    `;

    const firstRow = contentRows.querySelector('.row-section');
    if (firstRow) {
        contentRows.insertBefore(section, firstRow);
    } else {
        contentRows.appendChild(section);
    }

    const moreBtn = section.querySelector('#genre-results-more-btn');
    if (moreBtn) {
        moreBtn.addEventListener('click', () => {
            if (!activeGenreFilterId) return;
            loadMoreGenreResults(activeGenreFilterId).catch(() => { });
        });
    }

    if (!genreResultsObserver) {
        genreResultsObserver = new IntersectionObserver((entries) => {
            for (const entry of entries) {
                if (!entry.isIntersecting) continue;
                if (!activeGenreFilterId || !activeGenreDiscoverState) continue;
                if (activeGenreDiscoverState.loadingMore) continue;
                if (!activeGenreDiscoverState.hasMoreMovie && !activeGenreDiscoverState.hasMoreTv && !activeGenreDiscoverState.hasMoreMix) continue;
                loadMoreGenreResults(activeGenreFilterId).catch(() => { });
                break;
            }
        }, {
            root: null,
            rootMargin: '800px 0px',
            threshold: 0.1
        });
    }

    return section;
}

function updateGenreResultsSentinel() {
    const sentinel = document.getElementById('genre-results-sentinel');
    if (!sentinel || !genreResultsObserver) return;
    genreResultsObserver.disconnect();
    genreResultsObserver.observe(sentinel);
}

function isGenreResultsSentinelVisible() {
    const sentinel = document.getElementById('genre-results-sentinel');
    if (!sentinel) return false;
    const rect = sentinel.getBoundingClientRect();
    const viewportHeight = window.innerHeight || document.documentElement.clientHeight || 0;
    return rect.top <= viewportHeight + 1200;
}

function maybeAutoLoadMoreGenreResults() {
    if (genreResultsAutoLoadQueued) return;
    if (!activeGenreDiscoverState || !activeGenreFilterId) return;
    if (activeGenreDiscoverState.loadingMore) return;
    if (!isGenreResultsSentinelVisible()) return;
    if (!activeGenreDiscoverState.hasMoreMovie && !activeGenreDiscoverState.hasMoreTv && !activeGenreDiscoverState.hasMoreMix && !activeGenreDiscoverState.hasMore) return;

    genreResultsAutoLoadQueued = true;
    setTimeout(() => {
        genreResultsAutoLoadQueued = false;
        if (!activeGenreDiscoverState || !activeGenreFilterId) return;
        if (activeGenreDiscoverState.loadingMore) return;
        if (!isGenreResultsSentinelVisible()) return;
        if (!activeGenreDiscoverState.hasMoreMovie && !activeGenreDiscoverState.hasMoreTv && !activeGenreDiscoverState.hasMoreMix && !activeGenreDiscoverState.hasMore) return;
        loadMoreGenreResults(activeGenreFilterId).catch(() => { });
    }, 120);
}

function getGenreDiscoverCacheKey(genreId, options = {}) {
    const selectedIds = Array.isArray(options.selectedGenreIds) ? normalizeGenreSelection(options.selectedGenreIds) : [];
    const typeFilter = String(options.typeFilter || 'all').trim() || 'all';
    const matchMode = String(options.matchMode || 'all').trim() || 'all';
    const sortBy = String(options.sortBy || 'popularity.desc').trim() || 'popularity.desc';
    const mediaScope = String(options.mediaScope || 'all').trim() || 'all';
    if (!selectedIds.length) {
        return `search-verified:v4:genre:${genreId}:all`;
    }
    return `search-verified:v4:genre:${selectedIds.join('-')}:type:${typeFilter}:match:${matchMode}:sort:${sortBy}:scope:${mediaScope}`;
}

const VERIFIED_GENRE_PAGE_LIMIT = 1000;
const VERIFIED_GENRE_INITIAL_TARGET = 72;
const VERIFIED_GENRE_MORE_TARGET = 60;
const VERIFIED_GENRE_PAGE_SIZE = VERIFIED_GENRE_MORE_TARGET;
const mediaGenreResolutionCache = new Map();
let genreResultsAutoLoadQueued = false;

function getMediaIdentityKey(item, fallbackType = 'movie') {
    const type = inferMediaType(item, fallbackType === 'tv' ? 'tv' : 'movie');
    const id = String(item?.id || '').trim();
    return id ? `${type}:${id}` : '';
}

function getGenreFilterConfig(genreId) {
    return TMDB_GENRE_FILTER_BY_ID.get(Number(genreId)) || null;
}

function getGenreQueryIdsForType(selectedGenreIds, mediaType) {
    const type = String(mediaType || 'all').trim();
    const ids = [];

    normalizeGenreSelection(selectedGenreIds).forEach((genreId) => {
        const config = getGenreFilterConfig(genreId);
        if (!config) return;

        if (type === 'movie') {
            ids.push(...(config.movieIds || []));
            return;
        }

        if (type === 'tv') {
            ids.push(...(config.tvIds || []));
            return;
        }

        ids.push(...(config.movieIds || []), ...(config.tvIds || []));
    });

    return Array.from(new Set(ids.filter((value) => Number.isFinite(Number(value)) && Number(value) > 0).map(Number)));
}

function getGenreIdsForSelectionOnItemType(selectedGenreIds, mediaType) {
    const type = String(mediaType || 'movie').trim() === 'tv' ? 'tv' : 'movie';
    return normalizeGenreSelection(selectedGenreIds).flatMap((genreId) => {
        const config = getGenreFilterConfig(genreId);
        if (!config) return [];
        return type === 'tv'
            ? (config.tvIds || [])
            : (config.movieIds || []);
    });
}

function itemMatchesSelectedGenres(item, selectedGenreIds, matchMode = 'all') {
    const type = inferMediaType(item, 'movie');
    const itemGenreIds = getGenreIds(item);
    if (!itemGenreIds.length) return false;

    const selected = normalizeGenreSelection(selectedGenreIds);
    if (!selected.length) return false;

    const matches = selected.map((genreId) => {
        const allowedIds = getGenreIdsForSelectionOnItemType([genreId], type);
        return allowedIds.some((allowed) => itemGenreIds.includes(allowed));
    });

    return String(matchMode || 'all').trim() === 'any'
        ? matches.some(Boolean)
        : matches.every(Boolean);
}

async function fetchGenreDiscoverPage(mediaType, page, selectedGenreIds, options = {}) {
    const type = String(mediaType || 'movie').trim() === 'tv' ? 'tv' : 'movie';
    const selectedIds = normalizeGenreSelection(selectedGenreIds);
    if (!selectedIds.length) {
        return { page: Number(page) || 1, totalPages: 0, totalResults: 0, hasNextPage: false, results: [] };
    }

    const matchMode = String(options.matchMode || activeGenreMatchMode || 'all').trim() === 'any' ? 'any' : 'all';
    const sortBy = String(options.sortBy || activeGenreSortBy || 'popularity.desc').trim() || 'popularity.desc';
    const pageNumber = Math.max(1, Number(page) || 1);
    const sourceUrls = [
        `/trending?type=${type}&timePeriod=day&page=${encodeURIComponent(pageNumber)}`,
        `/trending?type=${type}&timePeriod=week&page=${encodeURIComponent(pageNumber)}`,
        `/trending?type=${type}&timePeriod=day&page=${encodeURIComponent(pageNumber + 1)}`
    ];

    const cacheKey = `genre-browse:v2:${type}:${pageNumber}:${selectedIds.join(matchMode === 'any' ? '|' : ',')}:${sortBy}`;
    const cached = readCache(cacheKey);
    if (cached?.results) return cached;

    try {
        const settled = await Promise.allSettled(sourceUrls.map((url) => fetchJsonWithFallback(url, 9000)));
        const rawResults = [];

        settled.forEach((entry) => {
            if (entry.status !== 'fulfilled') return;
            const payload = entry.value;
            const rows = Array.isArray(payload?.results) ? payload.results : [];
            rows.forEach((row) => {
                const rowType = inferMediaType(row, type);
                const normalizedRow = {
                    ...row,
                    media_type: row.media_type || rowType,
                    type: row.type || (rowType === 'tv' ? 'TV Series' : 'Movie')
                };
                rawResults.push(normalizedRow);
            });
        });

        const filtered = dedupeDiscoverItems(rawResults).filter((item) => itemMatchesSelectedGenres(item, selectedIds, matchMode));

        const sortValue = (item, key) => {
            if (key === 'vote_average.desc') return Number(item?.vote_average || item?.rating || 0);
            if (key === 'vote_count.desc') return Number(item?.vote_count || 0);
            if (key === 'primary_release_date.desc') return Date.parse(item?.release_date || item?.first_air_date || 0) || 0;
            if (key === 'first_air_date.desc') return Date.parse(item?.first_air_date || item?.release_date || 0) || 0;
            return Number(item?.popularity || 0);
        };

        filtered.sort((a, b) => sortValue(b, sortBy) - sortValue(a, sortBy));

        const normalized = {
            page: pageNumber,
            totalPages: Math.max(pageNumber + 1, 2),
            totalResults: filtered.length,
            hasNextPage: pageNumber < 10 && filtered.length > 0,
            results: filtered
        };

        writeCache(cacheKey, normalized);
        return normalized;
    } catch (error) {
        return { page: Number(page) || 1, totalPages: 0, totalResults: 0, hasNextPage: false, results: [] };
    }
}

function dedupeDiscoverItems(items) {
    return dedupeByMediaIdentity(items || []);
}

function normalizeDiscoverRows(payload, fallbackType) {
    const rows = Array.isArray(payload?.results) ? payload.results : [];
    return rows.map((row) => {
        const mediaType = inferMediaType(row, fallbackType === 'tv' ? 'tv' : 'movie');
        return {
            ...row,
            media_type: row.media_type || mediaType,
            type: row.type || (mediaType === 'tv' ? 'TV Series' : 'Movie')
        };
    });
}

function payloadHasNextPage(payload, rows, page) {
    if (typeof payload?.hasNextPage === 'boolean') {
        return payload.hasNextPage && Number(page || 0) < VERIFIED_GENRE_PAGE_LIMIT;
    }
    return (rows || []).length >= 20 && Number(page || 0) < VERIFIED_GENRE_PAGE_LIMIT;
}

function getGenreSearchQueries(kind, genreId) {
    const label = String(GENRE_MAP[genreId] || '').trim();
    if (!label) {
        if (kind === 'tv') return ['tv series', 'popular tv'];
        if (kind === 'movie') return ['movie', 'popular movies'];
        return ['popular', 'trending'];
    }

    const lower = label.toLowerCase();
    const compact = lower.replace(/&/g, 'and').replace(/\s+/g, ' ').trim();

    if (kind === 'all') {
        const allVariants = [
            label,
            `${compact} movies`,
            `${compact} tv series`,
            `${compact} trending`
        ];
        return Array.from(new Set(allVariants.filter(Boolean)));
    }

    if (kind === 'tv') {
        if (lower === 'science fiction') {
            return ['science fiction tv series', 'sci fi tv series', 'sci-fi tv'];
        }
        const tvVariants = [
            `${label} tv series`,
            `${compact} tv`,
            `${compact} shows`
        ];
        return Array.from(new Set(tvVariants.filter(Boolean)));
    }

    if (lower === 'science fiction') {
        return ['science fiction movie', 'sci fi movie', 'sci-fi films'];
    }
    const movieVariants = [
        `${label} movie`,
        `${compact} films`,
        `${compact} cinema`
    ];
    return Array.from(new Set(movieVariants.filter(Boolean)));
}

async function fetchDiscoverCatalogPage(type, page = 1, genreId = null) {
    const queries = getGenreSearchQueries(type, genreId);
    const cacheKey = `search:catalog:v2:${type}:${genreId || 'na'}:${page}`;
    const cached = readCache(cacheKey);
    if (cached?.results) return cached;

    const searchPaths = (queries || []).map((query) => `/${encodeURIComponent(query)}?page=${encodeURIComponent(page)}`);
    const trendingPaths = (() => {
        if (type === 'movie' || type === 'tv') {
            return [
                `/trending?type=${type}&timePeriod=day&page=${encodeURIComponent(page)}`,
                `/trending?type=${type}&timePeriod=week&page=${encodeURIComponent(page)}`
            ];
        }
        return [
            `/trending?timePeriod=day&page=${encodeURIComponent(page)}`,
            `/trending?timePeriod=week&page=${encodeURIComponent(page)}`
        ];
    })();

    const requestPaths = Array.from(new Set([...searchPaths, ...trendingPaths]));
    const settled = await Promise.allSettled(
        requestPaths.map((path) => fetchJsonWithFallback(path, 9000))
    );

    const mergedResults = [];
    let hasNextPage = false;

    settled.forEach((entry) => {
        if (entry.status !== 'fulfilled') return;
        const payload = entry.value;
        const rows = normalizeDiscoverRows(payload, type === 'tv' ? 'tv' : 'movie');
        if (rows.length) mergedResults.push(...rows);
        if (payloadHasNextPage(payload, rows, page)) hasNextPage = true;
    });

    const mergedPayload = {
        page: Number(page) || 1,
        hasNextPage,
        results: dedupeByMediaIdentity(mergedResults)
    };

    writeCache(cacheKey, mergedPayload);
    return mergedPayload;
}

async function resolveMediaGenreIds(item, fallbackType = 'movie') {
    const identity = getMediaIdentityKey(item, fallbackType);
    if (!identity) return [];

    const cached = mediaGenreResolutionCache.get(identity);
    if (Array.isArray(cached)) return cached;

    const direct = getGenreIds(item);
    if (direct.length) {
        mediaGenreResolutionCache.set(identity, direct);
        return direct;
    }

    mediaGenreResolutionCache.set(identity, []);
    return [];
}

async function collectGenreMatchesFromCatalogPage(type, page, genreId) {
    const payload = await fetchDiscoverCatalogPage(type, page, genreId);
    const rows = normalizeDiscoverRows(payload, type);
    const matches = [];
    const requestedGenreId = Number(genreId);
    const attachRequestedGenre = (row) => {
        const existing = getGenreIds(row);
        const merged = Array.from(new Set([...existing, requestedGenreId].filter((v) => Number.isFinite(v) && v > 0)));
        return {
            ...row,
            genre_ids: merged
        };
    };
    const genreLabel = String(GENRE_MAP[genreId] || '').toLowerCase().replace(/&/g, 'and').trim();
    const looseGenreTokens = genreLabel.split(/\s+/).filter(Boolean);

    await Promise.all(rows.map(async (row) => {
        const ids = await resolveMediaGenreIds(row, type);
        if (ids.includes(Number(genreId))) {
            matches.push(attachRequestedGenre(row));
            return;
        }

        // Fallback for sparse payloads missing genre IDs.
        const textBlob = `${String(row?.title || row?.name || '')} ${String(row?.overview || '')}`.toLowerCase();
        if (!textBlob) return;

        if (genreLabel && textBlob.includes(genreLabel)) {
            matches.push(attachRequestedGenre(row));
            return;
        }

        if (looseGenreTokens.length >= 2 && looseGenreTokens.every((token) => textBlob.includes(token))) {
            matches.push(attachRequestedGenre(row));
        }
    }));

    if (!matches.length && rows.length) {
        rows.slice(0, 12).forEach((row) => {
            matches.push(attachRequestedGenre(row));
        });
    }

    return {
        matches,
        hasNext: payloadHasNextPage(payload, rows, page)
    };
}

async function advanceGenreDiscoveryState(state, genreId, requestVersion, targetAdditions = VERIFIED_GENRE_INITIAL_TARGET) {
    if (!state) return;

    const genre = Number(genreId);
    let totalAdded = 0;

    while (totalAdded < targetAdditions && (state.hasMoreMovie || state.hasMoreTv || state.hasMoreMix)) {
        if (requestVersion !== genreResultsRequestVersion || activeGenreFilterId !== genre) return;

        const jobs = [];

        if (state.hasMoreMovie) {
            const nextMoviePage = state.moviePage + 1;
            jobs.push(
                collectGenreMatchesFromCatalogPage('movie', nextMoviePage, genre)
                    .then((res) => ({ ok: true, type: 'movie', page: nextMoviePage, res }))
                    .catch(() => ({ ok: false, type: 'movie', page: nextMoviePage, res: null }))
            );
        }

        if (state.hasMoreTv) {
            const nextTvPage = state.tvPage + 1;
            jobs.push(
                collectGenreMatchesFromCatalogPage('tv', nextTvPage, genre)
                    .then((res) => ({ ok: true, type: 'tv', page: nextTvPage, res }))
                    .catch(() => ({ ok: false, type: 'tv', page: nextTvPage, res: null }))
            );
        }

        if (state.hasMoreMix) {
            const nextMixPage = state.mixPage + 1;
            jobs.push(
                collectGenreMatchesFromCatalogPage('all', nextMixPage, genre)
                    .then((res) => ({ ok: true, type: 'mix', page: nextMixPage, res }))
                    .catch(() => ({ ok: false, type: 'mix', page: nextMixPage, res: null }))
            );
        }

        if (!jobs.length) break;

        const settled = await Promise.all(jobs);
        if (requestVersion !== genreResultsRequestVersion || activeGenreFilterId !== genre) return;

        let roundAdditions = [];

        settled.forEach((entry) => {
            if (entry.type === 'movie') {
                if (!entry.ok || !entry.res) {
                    state.movieFailureCount = Number(state.movieFailureCount || 0) + 1;
                    if (state.movieFailureCount >= 2) {
                        state.hasMoreMovie = false;
                    }
                    return;
                }
                state.movieFailureCount = 0;
                state.moviePage = entry.page;
                state.hasMoreMovie = entry.res.hasNext;
                roundAdditions = roundAdditions.concat(entry.res.matches || []);
                return;
            }

            if (entry.type === 'tv') {
                if (!entry.ok || !entry.res) {
                    state.tvFailureCount = Number(state.tvFailureCount || 0) + 1;
                    if (state.tvFailureCount >= 2) {
                        state.hasMoreTv = false;
                    }
                    return;
                }
                state.tvFailureCount = 0;
                state.tvPage = entry.page;
                state.hasMoreTv = entry.res.hasNext;
                roundAdditions = roundAdditions.concat(entry.res.matches || []);
                return;
            }

            if (!entry.ok || !entry.res) {
                state.mixFailureCount = Number(state.mixFailureCount || 0) + 1;
                if (state.mixFailureCount >= 2) {
                    state.hasMoreMix = false;
                }
                return;
            }
            state.mixFailureCount = 0;
            state.mixPage = entry.page;
            state.hasMoreMix = entry.res.hasNext;
            roundAdditions = roundAdditions.concat(entry.res.matches || []);
        });

        const before = (state.items || []).length;
        state.items = dedupeByMediaIdentity([...(state.items || []), ...roundAdditions]).slice(0, 2000);
        const after = state.items.length;
        totalAdded += Math.max(0, after - before);

        if (!roundAdditions.length && !state.hasMoreMovie && !state.hasMoreTv && !state.hasMoreMix) break;
    }
}

function updateGenreResultsMeta(genreId, count) {
    const metaEl = document.getElementById('genre-results-meta');
    if (!metaEl) return;
    const labels = getActiveGenreLabels();
    const labelText = labels.length <= 1 ? (GENRE_MAP[genreId] || labels[0] || 'Selected Genre') : labels.join(' + ');
    const modeHint = activeGenreDiscoverState?.multi ? ' Matching all selected genres.' : '';
    metaEl.textContent = `Showing ${count} ${labelText} titles. Scroll to load more.${modeHint}`;
}

function updateGenreResultsLoadMoreButton(state, loading = false) {
    const btn = document.getElementById('genre-results-more-btn');
    if (!btn) return;
    const hasMore = !!(state?.hasMoreMovie || state?.hasMoreTv || state?.hasMoreMix);
    btn.style.display = hasMore ? 'inline-flex' : 'none';
    btn.disabled = !hasMore || loading;
    btn.textContent = loading ? 'Loading...' : 'Load More';
}

function showGenreResultsLoading(genreId) {
    const section = ensureGenreResultsSection();
    if (!section) return;
    const grid = document.getElementById('genre-results-grid');
    const title = document.getElementById('genre-results-title');
    const label = getGenreResultsTitleText() || GENRE_MAP[genreId] || 'Genre';

    if (title) title.textContent = `${label}`;
    if (grid) {
        grid.innerHTML = `
            <div style="grid-column: 1 / -1; display:flex; align-items:center; justify-content:center; min-height: 220px;">
                <div style="width:42px;height:42px;border:3px solid rgba(255,255,255,.12);border-top-color:var(--primary);border-radius:50%;animation:spin 1s linear infinite;"></div>
            </div>
            <style>@keyframes spin{to{transform:rotate(360deg)}}</style>
        `;
    }
    updateGenreResultsMeta(genreId, 0);
    updateGenreResultsLoadMoreButton(null, true);
}

function renderGenreResults(items, genreId) {
    const section = ensureGenreResultsSection();
    const grid = document.getElementById('genre-results-grid');
    const title = document.getElementById('genre-results-title');
    if (!section || !grid) return;

    section.style.display = 'block';
    if (title) {
        const label = getGenreResultsTitleText() || GENRE_MAP[genreId] || 'Genre';
        title.textContent = `${label}`;
    }

    const filteredItems = filterItemsByActiveGenres(items);

    if (!Array.isArray(filteredItems) || !filteredItems.length) {
        grid.innerHTML = `
            <div class="genre-filter-empty-state" style="display:grid; grid-column: 1 / -1; margin: 0;">
                <i class="fa-solid fa-circle-exclamation"></i>
                <h3>No titles found</h3>
                <p>Try another genre or select <strong>All Genres</strong>.</p>
            </div>
        `;
        updateGenreResultsMeta(genreId, 0);
        return;
    }

    displayGrid(filteredItems, grid);
    updateGenreResultsMeta(genreId, filteredItems.length);
    updateGenreResultsSentinel();
    maybeAutoLoadMoreGenreResults();
}

function toggleBaseRowsForGenreMode(enabled) {
    if (!contentRows) return;

    const searchIsActive = String(searchInput?.value || '').trim().length >= 2 &&
        searchPage?.style.display === 'block';

    contentRows.classList.toggle('genre-mode-active', !!enabled);

    if (heroSection) {
        if (enabled) {
            if (heroSection.dataset.genreModePrevDisplay === undefined) {
                heroSection.dataset.genreModePrevDisplay = heroSection.style.display;
            }
            heroSection.style.display = 'none';
        } else if (heroSection.dataset.genreModePrevDisplay !== undefined) {
            heroSection.style.display = searchIsActive ? 'none' : heroSection.dataset.genreModePrevDisplay;
            delete heroSection.dataset.genreModePrevDisplay;
        } else {
            heroSection.style.display = searchIsActive ? 'none' : '';
        }
    }

    const rows = Array.from(contentRows.querySelectorAll('.row-section'));
    rows.forEach((row) => {
        if (row.id === 'genre-results-section') return;
        if (enabled) {
            if (row.dataset.genreModePrevDisplay === undefined) {
                row.dataset.genreModePrevDisplay = row.style.display;
            }
            row.style.display = 'none';
            return;
        }

        if (row.dataset.genreModePrevDisplay !== undefined) {
            row.style.display = row.dataset.genreModePrevDisplay;
            delete row.dataset.genreModePrevDisplay;
        } else {
            row.style.display = '';
        }
    });

    const section = ensureGenreResultsSection();
    if (section) {
        section.style.display = enabled ? 'block' : 'none';
    }

    if (!enabled && genreResultsObserver) {
        genreResultsObserver.disconnect();
    }
}

function hasMoreInGenreState(state) {
    return !!(state?.hasMoreMovie || state?.hasMoreTv || state?.hasMoreMix);
}

function buildGenreStateFromCache(genreId, cached) {
    return {
        genreId,
        items: Array.isArray(cached?.items) ? cached.items.slice() : [],
        moviePage: Number(cached?.moviePage) || 0,
        tvPage: Number(cached?.tvPage) || 0,
        mixPage: Number(cached?.mixPage) || 0,
        hasMoreMovie: cached?.hasMoreMovie !== undefined
            ? (!!cached.hasMoreMovie || (Array.isArray(cached?.items) && cached.items.length < VERIFIED_GENRE_INITIAL_TARGET))
            : true,
        hasMoreTv: cached?.hasMoreTv !== undefined
            ? (!!cached.hasMoreTv || (Array.isArray(cached?.items) && cached.items.length < VERIFIED_GENRE_INITIAL_TARGET))
            : true,
        hasMoreMix: cached?.hasMoreMix !== undefined
            ? (!!cached.hasMoreMix || (Array.isArray(cached?.items) && cached.items.length < VERIFIED_GENRE_INITIAL_TARGET))
            : true,
        movieFailureCount: 0,
        tvFailureCount: 0,
        mixFailureCount: 0,
        loadingMore: false
    };
}

function persistGenreStateCache(state) {
    if (!state?.genreId) return;
    writeCache(getGenreDiscoverCacheKey(state.genreId), {
        items: state.items,
        moviePage: state.moviePage,
        tvPage: state.tvPage,
        mixPage: state.mixPage,
        hasMoreMovie: state.hasMoreMovie,
        hasMoreTv: state.hasMoreTv,
        hasMoreMix: state.hasMoreMix
    });
}

function getItemIdentity(item) {
    const id = String(item?.id || '').trim();
    if (!id) return '';
    const type = inferMediaType(item, 'movie');
    return `${type}:${id}`;
}

function combineMultiGenreStates(perGenreStates, selectedGenreIds) {
    const selected = normalizeGenreSelection(selectedGenreIds);
    if (!selected.length) return { items: [], matchMode: 'and', hasExactMatches: false };

    const perKey = new Map();
    perGenreStates.forEach((state) => {
        const gid = Number(state?.genreId || 0);
        (state?.items || []).forEach((item) => {
            const key = getItemIdentity(item);
            if (!key) return;
            let bucket = perKey.get(key);
            if (!bucket) {
                bucket = {
                    item,
                    genres: new Set(),
                    votes: 0
                };
                perKey.set(key, bucket);
            }
            bucket.votes += 1;
            if (gid > 0) bucket.genres.add(gid);
            if (!bucket.item?.overview && item?.overview) bucket.item = item;
        });
    });

    const finalizeItem = (entry) => {
        const originalIds = getGenreIds(entry.item);
        const mergedIds = Array.from(new Set([...originalIds, ...entry.genres, ...selected]));
        return {
            ...entry.item,
            genre_ids: mergedIds
        };
    };

    const strictItems = [];

    perKey.forEach((entry) => {
        const candidate = finalizeItem(entry);
        if (entry.votes >= selected.length) {
            strictItems.push(candidate);
        }
    });

    return {
        items: dedupeByMediaIdentity(strictItems),
        matchMode: 'and',
        hasExactMatches: strictItems.length > 0
    };
}

function isGenreSelectionStillActive(selectedGenreIds) {
    const expected = normalizeGenreSelection(selectedGenreIds).join(',');
    const current = normalizeGenreSelection(activeGenreFilterIds).join(',');
    return expected === current;
}

async function loadGenreResults(genreId) {
    const section = ensureGenreResultsSection();
    if (!section) return;

    const requestVersion = ++genreResultsRequestVersion;
    const selectedGenreIds = normalizeGenreSelection(activeGenreFilterIds);
    const typeFilter = activeGenreTypeFilter === 'movie' || activeGenreTypeFilter === 'tv' ? activeGenreTypeFilter : 'all';
    const cacheKey = getGenreDiscoverCacheKey(genreId, {
        selectedGenreIds,
        typeFilter,
        matchMode: activeGenreMatchMode,
        sortBy: activeGenreSortBy,
        mediaScope: typeFilter
    });
    const cached = readCache(cacheKey);

    if (!selectedGenreIds.length) {
        activeGenreDiscoverState = null;
        renderGenreResults([], genreId);
        updateGenreResultsLoadMoreButton(null, false);
        return;
    }

    showGenreResultsLoading(genreId);

    try {
        const state = {
            genreId,
            source: 'catalog',
            multi: selectedGenreIds.length > 1,
            typeFilter,
            selectedGenreIds: selectedGenreIds.slice(),
            matchMode: activeGenreMatchMode,
            sortBy: activeGenreSortBy,
            items: Array.isArray(cached?.items) ? cached.items.slice() : [],
            moviePage: Number(cached?.moviePage) || 0,
            tvPage: Number(cached?.tvPage) || 0,
            mixPage: Number(cached?.mixPage) || 0,
            hasMoreMovie: cached?.hasMoreMovie !== undefined ? !!cached.hasMoreMovie : true,
            hasMoreTv: cached?.hasMoreTv !== undefined ? !!cached.hasMoreTv : true,
            hasMoreMix: cached?.hasMoreMix !== undefined ? !!cached.hasMoreMix : true,
            hasMore: cached?.hasMore !== undefined ? !!cached.hasMore : true,
            loadingMore: false
        };

        await advanceGenreDiscoveryState(state, genreId, requestVersion, VERIFIED_GENRE_INITIAL_TARGET);

        if (requestVersion !== genreResultsRequestVersion || !isGenreSelectionStillActive(selectedGenreIds)) return;

        state.hasMore = !!(state.hasMoreMovie || state.hasMoreTv || state.hasMoreMix);

        activeGenreDiscoverState = state;
        renderGenreResults(state.items, genreId);
        updateGenreResultsLoadMoreButton(state, false);
        updateGenreResultsSentinel();
        maybeAutoLoadMoreGenreResults();

        writeCache(cacheKey, {
            items: state.items,
            moviePage: state.moviePage,
            tvPage: state.tvPage,
            mixPage: state.mixPage,
            hasMoreMovie: state.hasMoreMovie,
            hasMoreTv: state.hasMoreTv,
            hasMoreMix: state.hasMoreMix,
            hasMore: state.hasMore
        });
    } catch (err) {
        if (requestVersion !== genreResultsRequestVersion || !isGenreSelectionStillActive(selectedGenreIds)) return;
        activeGenreDiscoverState = null;
        renderGenreResults([], genreId);
        updateGenreResultsLoadMoreButton(null, false);
        console.error('Genre discover failed:', err?.message || err);
    }
}

async function loadMoreGenreResults(genreId) {
    const state = activeGenreDiscoverState;
    if (!state || state.genreId !== genreId || state.loadingMore) return;
    if (state.source !== 'catalog' && state.source !== 'discover') return;
    if (!state.hasMoreMovie && !state.hasMoreTv && !state.hasMoreMix && !state.hasMore) return;

    state.loadingMore = true;
    updateGenreResultsLoadMoreButton(state, true);

    const requestVersion = genreResultsRequestVersion;
    const selectedGenreIds = normalizeGenreSelection(state.selectedGenreIds || activeGenreFilterIds);

    try {
        await advanceGenreDiscoveryState(state, genreId, requestVersion, VERIFIED_GENRE_PAGE_SIZE);

        if (requestVersion !== genreResultsRequestVersion || !isGenreSelectionStillActive(selectedGenreIds)) {
            state.loadingMore = false;
            updateGenreResultsLoadMoreButton(state, false);
            return;
        }

        state.hasMore = !!(state.hasMoreMovie || state.hasMoreTv || state.hasMoreMix);
        state.loadingMore = false;

        renderGenreResults(state.items, genreId);
        updateGenreResultsLoadMoreButton(state, false);
        updateGenreResultsSentinel();
        maybeAutoLoadMoreGenreResults();

        writeCache(getGenreDiscoverCacheKey(genreId, {
            selectedGenreIds,
            typeFilter: state.typeFilter,
            matchMode: state.matchMode,
            sortBy: state.sortBy,
            mediaScope: state.typeFilter
        }), {
            items: state.items,
            moviePage: state.moviePage,
            tvPage: state.tvPage,
            mixPage: state.mixPage,
            hasMoreMovie: state.hasMoreMovie,
            hasMoreTv: state.hasMoreTv,
            hasMoreMix: state.hasMoreMix,
            hasMore: state.hasMore
        });
    } catch (err) {
        state.loadingMore = false;
        updateGenreResultsLoadMoreButton(state, false);
        console.error('Genre load more failed:', err?.message || err);
    }
}

function renderGenreFilterPanel() {
    if (!genreFilterPanel) return;

    const filters = getHomeGenreFilters();
    const activeLabel = getActiveGenreLabel();

    genreFilterPanel.innerHTML = `
        <div class="genre-filter-advanced">
            <div class="genre-control-group">
                <span class="genre-control-label">Scope</span>
                <div class="genre-toggle-group" id="genre-scope-group">
                    <button type="button" class="genre-toggle-btn ${activeGenreTypeFilter === 'all' ? 'active' : ''}" data-scope="all">All</button>
                    <button type="button" class="genre-toggle-btn ${activeGenreTypeFilter === 'movie' ? 'active' : ''}" data-scope="movie">Movies</button>
                    <button type="button" class="genre-toggle-btn ${activeGenreTypeFilter === 'tv' ? 'active' : ''}" data-scope="tv">TV</button>
                </div>
            </div>
            <div class="genre-control-group">
                <span class="genre-control-label">Match</span>
                <div class="genre-toggle-group" id="genre-match-group">
                    <button type="button" class="genre-toggle-btn ${activeGenreMatchMode === 'all' ? 'active' : ''}" data-match="all">All selected</button>
                    <button type="button" class="genre-toggle-btn ${activeGenreMatchMode === 'any' ? 'active' : ''}" data-match="any">Any selected</button>
                </div>
            </div>
            <div class="genre-control-group genre-sort-control">
                <span class="genre-control-label">Sort</span>
                <div class="genre-sort-dropdown" id="genre-sort-dropdown">
                    <button
                        type="button"
                        id="genre-sort-trigger"
                        class="genre-sort-trigger"
                        aria-haspopup="listbox"
                        aria-expanded="false"
                        aria-label="Sort genre results"
                    >
                        <span id="genre-sort-trigger-label">${getActiveGenreSortLabel()}</span>
                        <i class="fa-solid fa-chevron-down" aria-hidden="true"></i>
                    </button>
                    <div class="genre-sort-menu" id="genre-sort-menu" role="listbox" aria-label="Sort options">
                        <button type="button" class="genre-sort-option ${activeGenreSortBy === 'popularity.desc' ? 'active' : ''}" data-sort="popularity.desc" role="option" aria-selected="${activeGenreSortBy === 'popularity.desc'}">Popular</button>
                        <button type="button" class="genre-sort-option ${activeGenreSortBy === 'vote_average.desc' ? 'active' : ''}" data-sort="vote_average.desc" role="option" aria-selected="${activeGenreSortBy === 'vote_average.desc'}">Top Rated</button>
                        <button type="button" class="genre-sort-option ${activeGenreSortBy === 'vote_count.desc' ? 'active' : ''}" data-sort="vote_count.desc" role="option" aria-selected="${activeGenreSortBy === 'vote_count.desc'}">Most Voted</button>
                        <button type="button" class="genre-sort-option ${activeGenreSortBy === 'primary_release_date.desc' ? 'active' : ''}" data-sort="primary_release_date.desc" role="option" aria-selected="${activeGenreSortBy === 'primary_release_date.desc'}">Newest Movies</button>
                        <button type="button" class="genre-sort-option ${activeGenreSortBy === 'first_air_date.desc' ? 'active' : ''}" data-sort="first_air_date.desc" role="option" aria-selected="${activeGenreSortBy === 'first_air_date.desc'}">Newest TV</button>
                    </div>
                </div>
            </div>
        </div>
        <div class="genre-filter-chip-wrap" id="genre-filter-chip-wrap"></div>
    `;

    const chipWrap = genreFilterPanel.querySelector('#genre-filter-chip-wrap');
    if (!chipWrap) return;

    const allButton = document.createElement('button');
    allButton.type = 'button';
    allButton.className = 'genre-filter-chip';
    allButton.dataset.genreId = '';
    allButton.innerHTML = '<i class="fa-solid fa-border-all"></i><span>All Genres</span>';
    allButton.classList.toggle('active', !activeGenreFilterIds.length);
    allButton.addEventListener('click', () => {
        setActiveGenreFilter(null);
    });
    chipWrap.appendChild(allButton);

    filters.forEach((filter) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'genre-filter-chip';
        button.dataset.genreId = String(filter.id);
        button.style.setProperty('--genre-chip-color', filter.color);
        button.classList.toggle('active', activeGenreFilterIds.includes(filter.id));
        button.innerHTML = `<i class="fa-solid ${filter.icon}"></i><span>${filter.name}</span><small class="genre-chip-id">${filter.id}</small>`;
        button.addEventListener('click', () => {
            setActiveGenreFilter(filter.id, true);
        });
        chipWrap.appendChild(button);
    });

    const scopeGroup = genreFilterPanel.querySelector('#genre-scope-group');
    const matchGroup = genreFilterPanel.querySelector('#genre-match-group');
    const sortDropdown = genreFilterPanel.querySelector('#genre-sort-dropdown');
    const sortTrigger = genreFilterPanel.querySelector('#genre-sort-trigger');
    const sortOptions = Array.from(genreFilterPanel.querySelectorAll('.genre-sort-option'));

    if (scopeGroup) {
        scopeGroup.querySelectorAll('[data-scope]').forEach((btn) => {
            btn.addEventListener('click', () => setActiveGenreScope(btn.dataset.scope));
        });
    }

    if (matchGroup) {
        matchGroup.querySelectorAll('[data-match]').forEach((btn) => {
            btn.addEventListener('click', () => setActiveGenreMatchMode(btn.dataset.match));
        });
    }

    if (sortDropdown && sortTrigger) {
        const closeSortDropdown = () => {
            sortDropdown.classList.remove('open');
            sortTrigger.setAttribute('aria-expanded', 'false');
        };

        sortTrigger.addEventListener('click', (event) => {
            event.stopPropagation();
            const willOpen = !sortDropdown.classList.contains('open');
            sortDropdown.classList.toggle('open', willOpen);
            sortTrigger.setAttribute('aria-expanded', String(willOpen));
        });

        sortOptions.forEach((optionBtn) => {
            optionBtn.addEventListener('click', () => {
                const nextSort = String(optionBtn.dataset.sort || '').trim();
                if (nextSort) setActiveGenreSortBy(nextSort);
                closeSortDropdown();
            });
        });

        genreFilterPanel.onclick = (event) => {
            if (!sortDropdown.contains(event.target)) {
                closeSortDropdown();
            }
        };

        genreFilterPanel.onkeydown = (event) => {
            if (event.key === 'Escape') {
                closeSortDropdown();
            }
        };
    }

    if (genreFilterBtn) {
        genreFilterBtn.setAttribute('title', activeGenreFilterIds.length ? `Genre: ${activeLabel}` : 'Filter by genre');
    }
}

function openGenreFilterPanel() {
    if (!genreFilterPanel || !genreFilterBtn) return;
    positionGenreFilterPanel();
    genreFilterPanel.classList.add('open');
    genreFilterPanel.setAttribute('aria-hidden', 'false');
    genreFilterPanelOpen = true;
    updateGenreFilterButtonState();
}

function closeGenreFilterPanel() {
    if (!genreFilterPanel || !genreFilterBtn) return;
    genreFilterPanel.classList.remove('open');
    genreFilterPanel.setAttribute('aria-hidden', 'true');
    genreFilterPanelOpen = false;
    updateGenreFilterButtonState();
}

function toggleGenreFilterPanel() {
    if (!genreFilterPanelOpen) {
        openGenreFilterPanel();
        return;
    }
    closeGenreFilterPanel();
}

function positionGenreFilterPanel() {
    if (!genreFilterPanel || !genreFilterBtn) return;
    if (window.matchMedia('(max-width: 768px)').matches || window.matchMedia('(orientation: portrait)').matches) {
        genreFilterPanel.style.removeProperty('--genre-panel-left');
        genreFilterPanel.style.removeProperty('--genre-panel-top');
        return;
    }

    const rect = genreFilterBtn.getBoundingClientRect();
    const panelWidth = Math.min(460, window.innerWidth - 32);
    const left = Math.max(16, Math.min(window.innerWidth - panelWidth - 16, rect.left + (rect.width / 2) - (panelWidth / 2)));
    const top = rect.bottom + 12;
    genreFilterPanel.style.setProperty('--genre-panel-left', `${Math.round(left)}px`);
    genreFilterPanel.style.setProperty('--genre-panel-top', `${Math.round(top)}px`);
}

window.addEventListener('resize', () => {
    if (genreFilterPanelOpen) positionGenreFilterPanel();
});

window.addEventListener('scroll', () => {
    if (genreFilterPanelOpen) positionGenreFilterPanel();
}, { passive: true });

function parseCardItem(card) {
    if (!card) return null;
    try {
        return JSON.parse(card.dataset.item || '{}');
    } catch (error) {
        return null;
    }
}

function parseGenreIdsFromDataset(card) {
    if (!card) return [];
    const raw = String(card.dataset.genreIds || '').trim();
    if (!raw) return [];
    return raw
        .split(',')
        .map((value) => Number(value.trim()))
        .filter((value) => Number.isFinite(value) && value > 0);
}

function setCardGenreIds(card, ids) {
    if (!card) return;
    const normalized = Array.from(new Set((ids || [])
        .map((value) => Number(value))
        .filter((value) => Number.isFinite(value) && value > 0)));
    card.dataset.genreIds = normalized.join(',');
}

async function resolveCardGenreIds(card, item) {
    const cachedIds = parseGenreIdsFromDataset(card);
    if (cachedIds.length) return cachedIds;

    const itemGenreIds = getGenreIds(item);
    if (itemGenreIds.length) {
        setCardGenreIds(card, itemGenreIds);
        return itemGenreIds;
    }

    const id = String(item?.id || '').trim();
    if (!id) return [];

    const provider = String(card?.dataset?.provider || item?.provider || '').trim();
    const fallbackType = String(card?.dataset?.type || '').toLowerCase().trim() || 'movie';
    const type = inferMediaType(item, fallbackType === 'tv' ? 'tv' : 'movie');

    try {
        const details = await fetchDetails(id, type, provider);
        const detailGenreIds = getGenreIds(details);
        if (detailGenreIds.length) setCardGenreIds(card, detailGenreIds);
        return detailGenreIds;
    } catch (_) {
        return [];
    }
}

function ensureGenreFilterEmptyStateNode() {
    if (!contentRows) return null;
    let node = document.getElementById('genre-filter-empty-state');
    if (node) return node;

    node = document.createElement('div');
    node.id = 'genre-filter-empty-state';
    node.className = 'genre-filter-empty-state';
    node.setAttribute('role', 'status');
    node.style.display = 'none';
    contentRows.appendChild(node);
    return node;
}

function updateGenreFilterEmptyState(isVisible) {
    const node = ensureGenreFilterEmptyStateNode();
    if (!node) return;

    if (!isVisible || !activeGenreFilterIds.length) {
        node.style.display = 'none';
        node.innerHTML = '';
        return;
    }

    const labels = getActiveGenreLabels();
    const label = labels.length > 1 ? labels.join(' + ') : getActiveGenreLabel();
    node.innerHTML = `
        <i class="fa-solid fa-circle-exclamation"></i>
        <h3>No titles found for ${label}</h3>
        <p>Try another genre or select <strong>All Genres</strong> to see everything.</p>
    `;
    node.style.display = 'grid';
}

function setActiveGenreFilter(genreId, toggleOnly = false) {
    if (!genreId) {
        activeGenreFilterIds = [];
        syncActiveGenrePrimary();
        renderGenreFilterPanel();
        applyGenreFilter().catch(() => { });
        closeGenreFilterPanel();
        return;
    }

    const nextId = Number(genreId);
    if (!Number.isFinite(nextId) || !GENRE_MAP[nextId]) return;

    const next = normalizeGenreSelection(activeGenreFilterIds);
    const idx = next.indexOf(nextId);
    if (toggleOnly) {
        if (idx >= 0) {
            next.splice(idx, 1);
        } else {
            next.push(nextId);
        }
    } else {
        next.length = 0;
        next.push(nextId);
    }

    activeGenreFilterIds = normalizeGenreSelection(next);
    syncActiveGenrePrimary();
    renderGenreFilterPanel();
    applyGenreFilter().catch(() => { });

    if (!toggleOnly) {
        closeGenreFilterPanel();
    }
}

async function applyGenreFilter() {
    if (!contentRows) return;
    ++genreFilterRequestVersion;
    syncActiveGenrePrimary();

    if (!activeGenreFilterIds.length || !activeGenreFilterId) {
        activeGenreDiscoverState = null;
        toggleBaseRowsForGenreMode(false);
        updateGenreFilterButtonState();
        updateGenreFilterEmptyState(false);
        updateGenreResultsLoadMoreButton(null, false);
        return;
    }

    toggleBaseRowsForGenreMode(true);
    updateGenreFilterButtonState();
    updateGenreFilterEmptyState(false);
    await loadGenreResults(activeGenreFilterId);
}

function getGenreIds(media) {
    const out = new Set();
    if (!media) return [];

    const addId = (v) => {
        const n = Number(v);
        if (Number.isFinite(n) && n > 0) out.add(n);
    };

    const fromGenreIds = media.genre_ids;
    if (Array.isArray(fromGenreIds)) {
        fromGenreIds.forEach(addId);
    } else if (typeof fromGenreIds === 'string') {
        fromGenreIds
            .split(',')
            .map((part) => part.trim())
            .forEach(addId);
    }

    const fromGenres = media.genres;
    if (Array.isArray(fromGenres)) {
        fromGenres.forEach((g) => {
            if (typeof g === 'number') {
                addId(g);
                return;
            }
            if (typeof g === 'string') {
                const key = g.toLowerCase().trim();
                if (GENRE_NAME_TO_ID[key]) addId(GENRE_NAME_TO_ID[key]);
                return;
            }
            if (g && typeof g === 'object') {
                if (g.id) addId(g.id);
                if (g.name) {
                    const key = String(g.name).toLowerCase().trim();
                    if (GENRE_NAME_TO_ID[key]) addId(GENRE_NAME_TO_ID[key]);
                }
            }
        });
    } else if (typeof fromGenres === 'string') {
        fromGenres
            .split(',')
            .map((genre) => genre.trim())
            .forEach((genre) => {
                const key = genre.toLowerCase();
                if (GENRE_NAME_TO_ID[key]) addId(GENRE_NAME_TO_ID[key]);
            });
    }

    return Array.from(out);
}

function inferMediaType(item, fallback = 'movie') {
    const mt = String(item?.media_type || item?.type || item?.format || '').toLowerCase().trim();
    if (mt) {
        if (mt === 'movie' || mt === 'film' || mt.includes('movie')) return 'movie';
        if (mt === 'tv' || mt.includes('tv') || mt.includes('series') || mt.includes('show')) return 'tv';
    }

    // Structural hints from payload shape.
    if (item?.name && !item?.title) return 'tv';
    if (item?.title && !item?.name) return 'movie';
    if (item?.first_air_date && !item?.release_date) return 'tv';
    if (item?.release_date && !item?.first_air_date) return 'movie';

    return fallback === 'tv' ? 'tv' : 'movie';
}

function dedupeByMediaIdentity(items) {
    const seen = new Set();
    const out = [];
    for (const item of items || []) {
        const id = String(item?.id || '');
        const type = inferMediaType(item, 'movie');
        const key = `${type}:${id}`;
        if (!id || seen.has(key)) continue;
        seen.add(key);
        out.push(item);
    }
    return out;
}

function normalizeSearchIdentityText(value) {
    return String(value || '')
        .toLowerCase()
        .replace(/[_:]+/g, ' ')
        .replace(/[^a-z0-9]+/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
}

function getSearchResultIdentityKey(item) {
    const type = inferMediaType(item, 'movie');
    const id = String(item?.id || item?.tmdb_id || item?.tmdbId || '').trim();
    if (id) return `id:${id}`;

    const title = normalizeSearchIdentityText(
        item?.title || item?.name || item?.originalTitle || item?.original_title || item?.originalName || item?.original_name || item?.romaji || item?.english || ''
    );
    const year = String(getYear(item) || '').trim();
    return `${type}::${title}::${year}`;
}

function isBetterSearchResult(candidate, current) {
    if (!current) return true;

    const hasRealPoster = (item) => {
        const poster = String(getPoster(item) || '');
        return poster && !poster.includes('placehold.co') && !poster.includes('No+Image');
    };

    const score = (item) => {
        let value = 0;
        if (item?.title || item?.name) value += 3;
        if (item?.originalTitle || item?.original_title || item?.originalName || item?.original_name) value += 2;
        if (item?.overview || item?.description) value += 2;
        if (hasRealPoster(item)) value += 4;
        if (Number(getRating(item) || 0) > 0) value += 1;
        if (String(item?.provider || '').trim()) value += 0.5;
        return value;
    };

    return score(candidate) > score(current);
}

function dedupeSearchResults(items) {
    const byKey = new Map();
    for (const item of items || []) {
        if (!item || typeof item !== 'object') continue;
        const key = getSearchResultIdentityKey(item);
        if (!key || key.includes('unknown')) continue;
        const existing = byKey.get(key);
        if (!existing || isBetterSearchResult(item, existing)) {
            byKey.set(key, item);
        }
    }
    return Array.from(byKey.values());
}

const SEARCH_QUERY_NOISE_WORDS = new Set([
    'the', 'a', 'an', 'and', 'of', 'for', 'to', 'in', 'on', 'at', 'by',
    'new', 'newest', 'latest', 'version', 'one'
]);

function buildSearchTokens(value) {
    return normalizeSearchIdentityText(value)
        .split(' ')
        .map((token) => token.trim())
        .filter((token) => token && token.length >= 2 && !SEARCH_QUERY_NOISE_WORDS.has(token));
}

function extractQueryYear(value) {
    const match = String(value || '').match(/\b(19|20)\d{2}\b/);
    return match ? Number(match[0]) : null;
}

function buildAlternativeSearchQueries(query) {
    const raw = String(query || '').trim();
    if (!raw) return [];

    const alternatives = new Set();
    const strippedNewOne = raw
        .replace(/\b(the\s+)?new\s+one\b/gi, ' ')
        .replace(/\bnew\s+version\b/gi, ' ')
        .replace(/\blatest\s+version\b/gi, ' ')
        .replace(/\s+/g, ' ')
        .trim();

    if (strippedNewOne && strippedNewOne.toLowerCase() !== raw.toLowerCase()) {
        alternatives.add(strippedNewOne);
    }

    const compactTokens = buildSearchTokens(raw).join(' ').trim();
    if (compactTokens && compactTokens.toLowerCase() !== raw.toLowerCase() && compactTokens.length >= 3) {
        alternatives.add(compactTokens);
    }

    const withoutYear = raw
        .replace(/\b(19|20)\d{2}\b/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
    if (withoutYear && withoutYear.toLowerCase() !== raw.toLowerCase()) {
        alternatives.add(withoutYear);
    }

    const compactWithoutYear = buildSearchTokens(withoutYear || raw)
        .filter((token) => !/^((19|20)\d{2})$/.test(token))
        .join(' ')
        .trim();
    if (compactWithoutYear && compactWithoutYear.toLowerCase() !== raw.toLowerCase() && compactWithoutYear.length >= 3) {
        alternatives.add(compactWithoutYear);
    }

    return Array.from(alternatives).slice(0, 3);
}

function getSearchRelevanceScore(item, query) {
    const queryNorm = normalizeSearchIdentityText(query);
    const titleNorm = normalizeSearchIdentityText(getTitle(item));
    const altNorm = normalizeSearchIdentityText(
        item?.originalTitle || item?.original_title || item?.originalName || item?.original_name || ''
    );
    const haystack = `${titleNorm} ${altNorm}`.trim();

    let score = 0;
    if (!queryNorm || !haystack) return score;

    if (titleNorm === queryNorm) score += 320;
    if (haystack === queryNorm) score += 160;
    if (titleNorm.startsWith(queryNorm)) score += 120;
    if (haystack.includes(queryNorm)) score += 85;

    const tokens = buildSearchTokens(queryNorm);
    if (tokens.length) {
        const titleTokens = titleNorm.split(' ').filter(Boolean);
        if (tokens.length === titleTokens.length && tokens.every((token, index) => {
            const candidate = titleTokens[index] || '';
            return candidate === token || (candidate.startsWith(token) && candidate.length - token.length <= 1);
        })) score += 320;
        let overlap = 0;
        for (const token of tokens) {
            if (haystack.includes(token) || haystack.split(' ').some((candidate) =>
                candidate.startsWith(token) && candidate.length - token.length <= 1
            )) overlap += 1;
        }
        score += overlap * 24;
        if (overlap === tokens.length && tokens.length >= 2) score += 95;
    }

    const queryYear = extractQueryYear(queryNorm);
    const itemYear = Number(getYear(item));
    if (queryYear && Number.isFinite(itemYear)) {
        if (itemYear === queryYear) score += 70;
        else if (Math.abs(itemYear - queryYear) <= 1) score += 25;
    }

    if (queryNorm.includes('new') || queryNorm.includes('latest')) {
        if (Number.isFinite(itemYear) && itemYear >= 2020) score += 18;
    }

    const queryWantsTv = /\b(tv|series|show|season|episode)\b/i.test(queryNorm);
    const queryWantsMovie = /\b(movie|film|cinema)\b/i.test(queryNorm);
    const mediaType = inferMediaType(item, 'movie');
    if (queryWantsTv && mediaType === 'tv') score += 30;
    if (queryWantsMovie && mediaType === 'movie') score += 30;

    score += Math.min(10, Number(getRating(item) || 0)) * 0.9;
    score += Math.min(10, Number(item?.popularity || 0) / 18);

    return score;
}

function getSearchTitleMatchTier(item, query) {
    const queryNorm = normalizeSearchIdentityText(query);
    const titleNorm = normalizeSearchIdentityText(getTitle(item));
    if (!queryNorm || !titleNorm) return 0;
    if (titleNorm === queryNorm) return 4;
    const queryTokens = buildSearchTokens(queryNorm);
    const titleTokens = titleNorm.split(' ').filter(Boolean);
    const equivalentTitle = queryTokens.length === titleTokens.length && queryTokens.every((token, index) => {
        const candidate = titleTokens[index] || '';
        return candidate === token || (candidate.startsWith(token) && candidate.length - token.length <= 1);
    });
    if (equivalentTitle) return 4;
    if (titleNorm.startsWith(queryNorm)) return 3;
    if (titleNorm.includes(queryNorm)) return 2;

    const tokens = buildSearchTokens(queryNorm);
    return tokens.length && tokens.every((token) => titleNorm.includes(token) || titleNorm.split(' ').some((candidate) =>
        candidate.startsWith(token) && candidate.length - token.length <= 1
    )) ? 1 : 0;
}

function sortSearchResultsByQuery(items, query) {
    const ranked = [...(items || [])];
    ranked.sort((a, b) => {
        const byTitleTier = getSearchTitleMatchTier(b, query) - getSearchTitleMatchTier(a, query);
        if (byTitleTier !== 0) return byTitleTier;

        const byScore = getSearchRelevanceScore(b, query) - getSearchRelevanceScore(a, query);
        if (byScore !== 0) return byScore;
        return Number(getRating(b) || 0) - Number(getRating(a) || 0);
    });
    return ranked;
}

function shouldRescueSearchResults(items, query) {
    if (!Array.isArray(items) || items.length < 8) return true;
    const top = sortSearchResultsByQuery(items, query)[0];
    if (!top) return true;
    return getSearchRelevanceScore(top, query) < 120;
}

function normalizeGenreToken(v) {
    const raw = String(v || '').toLowerCase().trim();
    if (!raw) return '';
    let t = raw
        .replace(/&/g, ' and ')
        .replace(/\//g, ' ')
        .replace(/\s+/g, ' ')
        .trim();

    // Normalize frequent aliases so matching is reliable.
    if (t === 'sci fi' || t === 'sci-fi' || t === 'science fiction') t = 'science fiction';
    if (t === 'action and adventure') t = 'action adventure';
    if (t === 'war and politics') t = 'war politics';
    return t;
}

function getGenreTokenSet(media) {
    const tokens = new Set();
    const names = getGenreNames(media?.genres || media?.genre_ids || []);
    names.forEach((name) => {
        const base = normalizeGenreToken(name);
        if (base) tokens.add(base);
        // Split compound labels so Action and Adventure can match either bucket.
        base.split(' ').forEach((part) => {
            const p = normalizeGenreToken(part);
            if (p && p.length > 2) tokens.add(p);
        });
    });
    return tokens;
}

function scoreGenreOverlap(seedGenreIds, seedTokens, candidate) {
    const candidateGenreIds = getGenreIds(candidate);
    const candidateTokens = getGenreTokenSet(candidate);

    const idMatches = seedGenreIds.length
        ? seedGenreIds.filter((gid) => candidateGenreIds.includes(gid)).length
        : 0;

    let tokenMatches = 0;
    if (seedTokens.size && candidateTokens.size) {
        seedTokens.forEach((token) => {
            if (candidateTokens.has(token)) tokenMatches += 1;
        });
    }

    const overlap = idMatches + tokenMatches;
    const rating = Number(candidate?.vote_average || candidate?.rating || 0);
    const score = (idMatches * 120) + (tokenMatches * 35) + rating;
    return { overlap, score };
}

function hasExactGenreSet(seedGenreIds, candidate) {
    const seedIds = Array.from(new Set((seedGenreIds || []).map((id) => Number(id)).filter((id) => Number.isFinite(id) && id > 0))).sort((a, b) => a - b);
    const candidateIds = Array.from(new Set(getGenreIds(candidate))).sort((a, b) => a - b);
    if (!seedIds.length || !candidateIds.length) return false;
    if (seedIds.length !== candidateIds.length) return false;
    return seedIds.every((id, index) => candidateIds[index] === id);
}

function hasAllSeedGenres(seedGenreIds, candidate) {
    const seedIds = Array.from(new Set((seedGenreIds || []).map((id) => Number(id)).filter((id) => Number.isFinite(id) && id > 0)));
    const candidateIds = new Set(getGenreIds(candidate));
    if (!seedIds.length || !candidateIds.size) return false;
    return seedIds.every((id) => candidateIds.has(id));
}

function genreSetKey(media) {
    return Array.from(new Set(getGenreIds(media))).sort((a, b) => a - b).join(',');
}

const SIMILAR_STOP_WORDS = new Set([
    'the', 'and', 'for', 'with', 'from', 'that', 'this', 'into', 'over', 'under',
    'their', 'about', 'after', 'before', 'while', 'where', 'what', 'when', 'your',
    'have', 'has', 'had', 'will', 'would', 'there', 'here', 'than', 'then', 'they',
    'them', 'were', 'been', 'being', 'also', 'just', 'only', 'very', 'more', 'some'
]);

function tokenizeText(value) {
    return String(value || '')
        .toLowerCase()
        .replace(/[^a-z0-9\s]+/g, ' ')
        .split(/\s+/)
        .map((t) => t.trim())
        .filter((t) => t && t.length >= 3 && !SIMILAR_STOP_WORDS.has(t));
}

function getMediaSemanticTokenSet(media) {
    const title = [
        media?.title,
        media?.name,
        media?.originalTitle,
        media?.original_title,
        media?.originalName,
        media?.original_name,
    ].filter(Boolean).join(' ');
    const overview = String(media?.overview || media?.description || '');
    const tokens = new Set([...tokenizeText(title), ...tokenizeText(overview)]);
    return tokens;
}

function scoreTokenOverlap(seedTokens, candidateTokens) {
    if (!seedTokens?.size || !candidateTokens?.size) return 0;
    let inter = 0;
    seedTokens.forEach((t) => {
        if (candidateTokens.has(t)) inter += 1;
    });
    const union = new Set([...seedTokens, ...candidateTokens]).size;
    if (!union) return 0;
    return inter / union;
}

function getNumericYear(item) {
    const y = Number(getYear(item));
    if (!Number.isFinite(y) || y <= 0) return null;
    return y;
}

function scoreYearCloseness(seedYear, candidateYear) {
    if (!seedYear || !candidateYear) return 0;
    const diff = Math.abs(seedYear - candidateYear);
    if (diff <= 1) return 1;
    if (diff <= 3) return 0.75;
    if (diff <= 6) return 0.45;
    if (diff <= 10) return 0.2;
    return 0;
}

function withTimeout(promise, timeoutMs = 2500) {
    return new Promise((resolve) => {
        let settled = false;
        const timer = setTimeout(() => {
            if (settled) return;
            settled = true;
            resolve(null);
        }, timeoutMs);

        Promise.resolve(promise)
            .then((value) => {
                if (settled) return;
                settled = true;
                clearTimeout(timer);
                resolve(value);
            })
            .catch(() => {
                if (settled) return;
                settled = true;
                clearTimeout(timer);
                resolve(null);
            });
    });
}

function diversifyResults(items, limit = 24) {
    const selected = [];
    const byPrimaryGenre = new Map();

    for (const item of items || []) {
        if (selected.length >= limit) break;
        const primaryGenre = getGenreIds(item)[0] || 0;
        const count = byPrimaryGenre.get(primaryGenre) || 0;
        if (selected.length < 8 || count < 3) {
            selected.push(item);
            byPrimaryGenre.set(primaryGenre, count + 1);
        }
    }

    if (selected.length < limit) {
        const used = new Set(selected.map((x) => `${inferMediaType(x, 'movie')}:${String(x?.id || '')}`));
        for (const item of items || []) {
            if (selected.length >= limit) break;
            const key = `${inferMediaType(item, 'movie')}:${String(item?.id || '')}`;
            if (used.has(key)) continue;
            selected.push(item);
            used.add(key);
        }
    }

    return selected.slice(0, limit);
}

async function fetchSimilar(id, type, provider = '', seedMedia = null) {
    try {
        const sourceMedia = seedMedia || await fetchDetails(id, type, provider);
        const sourceType = inferMediaType(sourceMedia, type);
        const sourceYear = getNumericYear(sourceMedia) || 0;
        const cacheKey = `${String(sourceType || 'movie').toLowerCase()}::${String(id || '')}::${genreSetKey(sourceMedia)}::${sourceYear}`;
        const cached = similarMemoryCache.get(cacheKey);
        if (cached && Date.now() - cached.ts < SIMILAR_CACHE_TTL_MS && Array.isArray(cached.items)) {
            return cached.items;
        }

        const currentGenreIds = getGenreIds(sourceMedia);
        const currentGenreTokens = getGenreTokenSet(sourceMedia);
        const currentSemanticTokens = getMediaSemanticTokenSet(sourceMedia);

        if (!currentGenreIds.length && !currentGenreTokens.size && !currentSemanticTokens.size) return [];

        const otherType = sourceType === 'movie' ? 'tv' : 'movie';
        const candidateRequests = [
            `/trending?type=${sourceType}&timePeriod=day&page=1`,
            `/trending?type=${sourceType}&timePeriod=day&page=2`,
            `/trending?type=${sourceType}&timePeriod=week&page=1`,
            `/trending?type=${otherType}&timePeriod=day&page=1`,
        ];

        const candidateResponses = await Promise.all(
            candidateRequests.map((url) => fetchJsonWithFallback(url, 7000).catch(() => ({ results: [] })))
        );

        const pickResults = (payload) => {
            if (Array.isArray(payload?.results)) return payload.results;
            if (Array.isArray(payload?.data?.results)) return payload.data.results;
            if (Array.isArray(payload?.data)) return payload.data;
            return [];
        };

        const mixedCandidates = dedupeByMediaIdentity(candidateResponses.flatMap((payload) => pickResults(payload))).filter((item) => {
            const itemType = inferMediaType(item, type);
            return !(String(item?.id || '') === String(id) && itemType === sourceType);
        });

        const hydrateLimit = 22;
        const detailedCandidates = await Promise.all(
            mixedCandidates.slice(0, hydrateLimit).map(async (candidate) => {
                const itemType = inferMediaType(candidate, sourceType);
                const cId = candidate?.id;
                if (!cId) return candidate;

                const fresh = readFreshDetailCache(cId, itemType, '');
                if (fresh) {
                    const tmdbId =
                        fresh?.mappings?.tmdb ||
                        fresh?.mapping?.tmdb ||
                        fresh?.tmdbId ||
                        fresh?.tmdb ||
                        candidate?.mappings?.tmdb ||
                        candidate?.id;
                    return { ...fresh, ...candidate, id: String(tmdbId), media_type: itemType };
                }

                const stale = readStaleDetailCache(cId, itemType, '');
                if (stale) {
                    const tmdbId =
                        stale?.mappings?.tmdb ||
                        stale?.mapping?.tmdb ||
                        stale?.tmdbId ||
                        stale?.tmdb ||
                        candidate?.mappings?.tmdb ||
                        candidate?.id;
                    return { ...stale, ...candidate, id: String(tmdbId), media_type: itemType };
                }

                const fetched = await withTimeout(fetchDetails(cId, itemType, ''), 2200);
                if (!fetched) return candidate;
                const tmdbId =
                    fetched?.mappings?.tmdb ||
                    fetched?.mapping?.tmdb ||
                    fetched?.tmdbId ||
                    fetched?.tmdb ||
                    candidate?.mappings?.tmdb ||
                    candidate?.id;
                return { ...fetched, ...candidate, id: String(tmdbId), media_type: itemType };
            })
        );

        const enrichedCandidates = dedupeByMediaIdentity([
            ...detailedCandidates,
            ...mixedCandidates,
        ]);

        const ranked = enrichedCandidates
            .map((item) => {
                const itemType = inferMediaType(item, sourceType);
                const sameTypeBoost = itemType === sourceType ? 1 : 0;

                const genreScore = scoreGenreOverlap(currentGenreIds, currentGenreTokens, item);
                const semanticTokens = getMediaSemanticTokenSet(item);
                const semanticOverlap = scoreTokenOverlap(currentSemanticTokens, semanticTokens);

                const seedYear = getNumericYear(sourceMedia);
                const candidateYear = getNumericYear(item);
                const yearCloseness = scoreYearCloseness(seedYear, candidateYear);

                const rating = Number(item?.vote_average || item?.rating || 0);
                const popularity = Number(item?.popularity || 0);
                const qualityScore = Math.max(0, rating) * 2.2 + Math.min(12, Math.log10(Math.max(1, popularity) + 1) * 5);

                const totalScore =
                    (genreScore.score * 3.4) +
                    (semanticOverlap * 320) +
                    (yearCloseness * 45) +
                    (sameTypeBoost * 22) +
                    qualityScore;

                const hasStrongMatch = genreScore.overlap > 0 || semanticOverlap >= 0.05;
                return { item, totalScore, hasStrongMatch };
            })
            .sort((a, b) => b.totalScore - a.totalScore)
            .map((entry) => entry);

        const strongMatches = ranked.filter((entry) => entry.hasStrongMatch).map((entry) => entry.item);
        const backupMatches = ranked.filter((entry) => !entry.hasStrongMatch).map((entry) => entry.item);

        let finalItems = diversifyResults([...strongMatches, ...backupMatches], 24);
        if (!finalItems.length) {
            finalItems = mixedCandidates.slice(0, 24);
        }

        const filteredFinalItems = finalItems.filter(hasPositiveRating);
        similarMemoryCache.set(cacheKey, { ts: Date.now(), items: filteredFinalItems });
        return filteredFinalItems;
    } catch (fallbackErr) {
        console.error('Similar movies fetch failed:', fallbackErr);
        return [];
    }
}

// Simple Levenshtein distance for fuzzy matching
function levenshteinDistance(a, b) {
    if (a.length === 0) return b.length;
    if (b.length === 0) return a.length;

    const matrix = [];
    for (let i = 0; i <= b.length; i++) {
        matrix[i] = [i];
    }
    for (let j = 0; j <= a.length; j++) {
        matrix[0][j] = j;
    }

    for (let i = 1; i <= b.length; i++) {
        for (let j = 1; j <= a.length; j++) {
            if (b.charAt(i - 1) === a.charAt(j - 1)) {
                matrix[i][j] = matrix[i - 1][j - 1];
            } else {
                matrix[i][j] = Math.min(
                    matrix[i - 1][j - 1] + 1, // substitution
                    matrix[i][j - 1] + 1,     // insertion
                    matrix[i - 1][j] + 1      // deletion
                );
            }
        }
    }

    return matrix[b.length][a.length];
}

function escapeModalHtml(value) {
    return String(value ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function getModalEpisodeNumber(ep, fallback = 1) {
    const value = Number(ep?.episode || ep?.number || ep?.episodeNum || ep?.episode_number || fallback);
    return Number.isFinite(value) && value > 0 ? value : fallback;
}

function getModalSeasonNumber(season, fallback = 1) {
    const seasonName = String(season?.name || season?.title || '').trim();
    if (/^specials?$/i.test(seasonName)) return 0;
    const hasExplicitNumber =
        season?.seasonNo != null ||
        season?.season_number != null ||
        season?.season != null ||
        season?.number != null;
    if (!hasExplicitNumber) {
        const titleSeasonNo = Number((seasonName.match(/\bseason\s+(\d+)\b/i) || [])[1] || 0);
        if (Number.isFinite(titleSeasonNo) && titleSeasonNo > 0) return titleSeasonNo;
    }
    const raw = season?.seasonNo ?? season?.season_number ?? season?.season ?? season?.number ?? fallback;
    const value = Number(raw);
    return Number.isFinite(value) ? value : fallback;
}

function getModalEpisodeTitle(ep, episodeNo = 0) {
    let raw = String(ep?.title || ep?.name || ep?.episodeName || ep?.episode_name || '').trim();
    // Some Play4u metadata prefixes the title with the episode number
    // (for example "103BBHin Day 102..."). The UI already renders E103.
    if (episodeNo > 0) {
        raw = raw.replace(new RegExp(`^${episodeNo}\\s*`, 'i'), '').trim();
    }
    if (!raw || /^episode\s*\d*$/i.test(raw)) return `Episode ${episodeNo || ''}`.trim();
    return raw;
}

function getModalEpisodeImage(ep, fallbackImage = '') {
    const candidates = [
        ep?.still_path,
        ep?.stillPath,
        ep?.image,
        ep?.thumbnail,
        ep?.img,
        ep?.thumb,
        ep?.poster,
        ep?.posterUrl,
        ep?.still,
        ep?.still_path,
        ep?.stillPath,
        ep?.thumbnailUrl,
        ep?.thumbnail_url,
        ep?.poster_path,
        ep?.posterPath,
        ep?.backdrop,
        ep?.backdrop_path,
        ep?.backdropPath,
        fallbackImage,
    ];

    for (const candidate of candidates) {
        const raw = String(candidate || '').trim();
        if (!raw) continue;
        if (/^https?:\/\//i.test(raw) || raw.startsWith('//')) {
            return (raw.startsWith('//') ? `https:${raw}` : raw.replace(/^http:/i, 'https:'))
                .replace('media.themoviedb.org/t/p/', 'image.tmdb.org/t/p/');
        }
        const resolved = imgUrl(raw, 'w342');
        if (!resolved.includes('placehold.co')) return resolved;
    }

    return '';
}

const modalSeasonEpisodeDetailCache = new Map();
const modalSeasonEpisodeDetailPromises = new Map();

function getModalSeasonCacheKey(id, seasonNo) {
    return `${normalizeTmdbId(id)}:s${Number(seasonNo)}`;
}

function extractModalSeasonEpisodes(payload, seasonNo = 0) {
    const source = payload?.data || payload || {};
    return Array.isArray(source?.episodes)
        ? source.episodes
        : (Array.isArray(source?.season?.episodes)
            ? source.season.episodes
            : (Array.isArray(source?.seasons)
                ? (source.seasons.find((entry) =>
                    Number(entry?.season ?? entry?.seasonNo ?? entry?.season_number) === Number(seasonNo)
                )?.episodes || [])
                : []));
}

function renderEpisodeRatingBadge(episode) {
    const average = episode?.vote_average;
    const count = episode?.vote_count;
    if (typeof average !== 'number' || !Number.isFinite(average) || average < 0 || average > 10 ||
        !Number.isSafeInteger(count) || count <= 0) return '';
    const progress = Math.round(average * 10);
    const score = (progress / 10).toFixed(1);
    return `<span class="episode-rating" style="--rating-progress:${progress}" role="img" aria-label="TMDB episode rating: ${score}/10 from ${count} votes" title="TMDB episode rating: ${score}/10 from ${count} votes"><span class="episode-rating-value" aria-hidden="true"><i class="fa-solid fa-star"></i> ${score}</span></span>`;
}

function normalizeModalDetailedEpisode(ep, idx = 0) {
    const episodeNo = getModalEpisodeNumber({
        episode: ep?.episode,
        number: ep?.episodeNumber ?? ep?.episode_number ?? ep?.number,
        episodeNum: ep?.episodeNum,
    }, idx + 1);
    const title = getModalEpisodeTitle({
        title: ep?.displayTitle || ep?.name || ep?.title || ep?.episodeName || ep?.episode_name,
    }, episodeNo);
    const description = String(ep?.overview || ep?.description || ep?.summary || ep?.synopsis || ep?.plot || '').trim();
    const still = ep?.still_path || ep?.stillPath || ep?.image || ep?.thumbnail || ep?.still || '';
    return {
        ...ep,
        episode: episodeNo,
        number: episodeNo,
        episodeNo,
        title,
        name: title,
        description,
        overview: description,
        still_path: still,
        image: still,
    };
}

function mergeModalSeasonEpisodeDetails(season, payload) {
    const detailed = extractModalSeasonEpisodes(payload, season?.seasonNo).map(normalizeModalDetailedEpisode);
    if (!season || !detailed.length) return false;
    season.episodes = season.episodes.map((ep, idx) => {
        const episodeNo = getModalEpisodeNumber(ep, idx + 1);
        const rich = detailed.find((row) => Number(row.episodeNo || row.episode || row.number) === episodeNo);
        if (!rich) return ep;
        const providerTitle = getModalEpisodeTitle(ep, episodeNo);
        const richTitle = getModalEpisodeTitle(rich, episodeNo);
         // Play4u can supply a placeholder label such as
         // "S20 - Season 20 Marking its mile..." for a newly released
         // episode. Prefer the hydrated TMDB title in that case.
        // This merge is only used for TMDB episode hydration. Always prefer
        // the hydrated title so Play4u labels cannot overwrite it.
        const title = richTitle;
        const verified = String(payload?.tmdb_id || '') === String(season._tmdbId || '') &&
            String(rich.show_id) === String(season._tmdbId) &&
            rich.season_number === Number(season.seasonNo) &&
            rich.episode_number === episodeNo &&
            (String(ep.id) === `${season._tmdbId}-s${season.seasonNo}e${episodeNo}` ||
                (ep.id === rich.id && ep.season_number === rich.season_number && ep.episode_number === rich.episode_number));
        return { ...ep, ...rich, id: ep.id, title, name: title, _tmdbRating: verified ? rich : null };
    });
    season._modalHydrated = true;
    return true;
}

function parseModalTmdbPublicSeasonHtml(html, seasonNo) {
    const text = String(html || '');
    if (!text.trim()) return null;
    const doc = new DOMParser().parseFromString(text, 'text/html');
    const cards = [...doc.querySelectorAll('.episode_list .card, .episode.card, [data-url*="/season/"][data-url*="/episode/"]')];
    const episodes = [];
    cards.forEach((card, idx) => {
        const link = card.querySelector('a[data-episode-number], a[href*="/episode/"]');
        const epNo = Number(link?.getAttribute('data-episode-number') || card.querySelector('[data-episode-number]')?.getAttribute('data-episode-number') || idx + 1);
        if (!Number.isFinite(epNo) || epNo <= 0) return;
        const title = getModalEpisodeTitle({
            title:
                card.querySelector('.episode_title h3 a')?.textContent ||
                card.querySelector('.episode_title h3')?.textContent ||
                card.querySelector('h3 a[title]')?.getAttribute('title') ||
                card.querySelector('h3 a[title]')?.textContent ||
                card.querySelector('h3')?.textContent ||
                link?.getAttribute('title') ||
                link?.textContent ||
                card.querySelector('img[alt]')?.getAttribute('alt'),
        }, epNo);
        const descNode = [...card.querySelectorAll('.episode_title p, p')].find((node) => String(node.textContent || '').trim());
        const description = String(descNode?.textContent || '').replace(/\s*Read More\s*$/i, '').replace(/\s+/g, ' ').trim();
        const img = card.querySelector('img.backdrop, img[src*="media.themoviedb.org/t/p"], img[src*="image.tmdb.org/t/p"]');
        let src = String(img?.getAttribute('data-src') || img?.getAttribute('src') || '').trim();
        if (!src) src = String(img?.getAttribute('srcset') || '').trim();
        if (src.includes(',')) {
            src = src.split(',').map((part) => part.trim().split(/\s+/)[0]).filter(Boolean)[0] || src;
        } else if (src.includes(' ')) {
            src = src.split(/\s+/)[0] || src;
        }
        src = src.replace('media.themoviedb.org/t/p/', 'image.tmdb.org/t/p/');
        episodes.push({
            episode: epNo,
            number: epNo,
            episodeNo: epNo,
            title,
            name: title,
            description,
            overview: description,
            still_path: src,
            image: src,
            season: Number(seasonNo),
        });
    });
    return episodes.length ? { season: Number(seasonNo), episodes } : null;
}

async function fetchModalTextWithTimeout(url, timeoutMs = 12000) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
        const res = await fetch(url, { signal: controller.signal });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return await res.text();
    } finally {
        clearTimeout(timer);
    }
}

async function hydrateModalSeasonEpisodeDetails(id, season) {
    const seasonNo = Number(season?.seasonNo || 0);
    const tmdbId = normalizeTmdbId(id);
    if (!tmdbId || !Number.isFinite(seasonNo) || seasonNo <= 0) return false;
    const key = getModalSeasonCacheKey(tmdbId, seasonNo);
    season._tmdbId = tmdbId;
    if (modalSeasonEpisodeDetailCache.has(key)) {
        return mergeModalSeasonEpisodeDetails(season, modalSeasonEpisodeDetailCache.get(key));
    }
    if (modalSeasonEpisodeDetailPromises.has(key)) {
        const payload = await modalSeasonEpisodeDetailPromises.get(key);
        return mergeModalSeasonEpisodeDetails(season, payload);
    }

    const promise = (async () => {
        const urls = [
            `${BASE_URL}/info/${encodeURIComponent(tmdbId)}?type=tv&season=${encodeURIComponent(seasonNo)}&details=true`,
            `${BASE_URL}/info?id=${encodeURIComponent(tmdbId)}&type=tv&season=${encodeURIComponent(seasonNo)}&details=true`,
        ];
        for (const url of urls) {
            try {
                const parsed = await fetchJsonWithFallback(url, 9000);
                if (extractModalSeasonEpisodes(parsed, seasonNo).length) {
                    modalSeasonEpisodeDetailCache.set(key, parsed);
                    return parsed;
                }
            } catch (_) { }
        }

        // Do not scrape themoviedb.org as a fallback. TMDB commonly blocks
        // that HTML request and produces noisy 502 errors; the API payload
        // above is the canonical source for episode metadata.
        const empty = { season: seasonNo, episodes: [] };
        modalSeasonEpisodeDetailCache.set(key, empty);
        return empty;
    })().finally(() => {
        modalSeasonEpisodeDetailPromises.delete(key);
    });

    modalSeasonEpisodeDetailPromises.set(key, promise);
    const payload = await promise;
    return mergeModalSeasonEpisodeDetails(season, payload);
}

function normalizeModalTvSeasons(movie, options = {}) {
    const preferProviderEpisodes = options?.preferProviderEpisodes === true;
    const groupedParts = Array.isArray(movie?.episodeGroups)
        ? movie.episodeGroups.filter((group) =>
            Array.isArray(group?.episodes) &&
            group.episodes.length &&
            /^(?:part|volume|netflix|special)/i.test(String(group?.name || '').trim())
        )
        : [];
    const sourceSeasons = groupedParts.length > 0
        ? groupedParts.map((group, index) => ({
            ...group,
            season: index + 1,
            name: group.name || `Part ${index + 1}`,
        }))
        : (Array.isArray(movie?.seasons) ? movie.seasons : []);
    const normalized = sourceSeasons
        .map((season, seasonIdx) => {
            const seasonNo = getModalSeasonNumber(season, seasonIdx + 1);
            if (seasonNo <= 0) return null;

            let episodes = Array.isArray(season?.episodes) ? season.episodes : [];
            const episodeCount = Number(season?.episode_count || season?.episodeCount || season?.episodesCount || 0);
            const hasProviderFlattenedEpisodes = !preferProviderEpisodes && episodeCount > 0 && episodes.length > episodeCount;
            if (hasProviderFlattenedEpisodes) {
                episodes = [];
            }
            if (!episodes.length && Number.isFinite(episodeCount) && episodeCount > 0) {
                episodes = Array.from({ length: episodeCount }, (_, idx) => ({
                    episode: idx + 1,
                    title: `Episode ${idx + 1}`,
                }));
            }
            const seasonImage = getModalEpisodeImage(season);

            return {
                seasonNo,
                _uid: `n:${seasonNo}`,
                seasonTitle: groupedParts.length > 1
                    ? String(season?.name || season?.title || `Part ${seasonNo}`).trim()
                    : (seasonNo > 0 ? `Season ${seasonNo}` : String(season?.name || season?.title || 'Specials').trim()),
                seasonKey: String(season?.providerAnimeId || season?.id || '').trim(),
                _isEpisodeGroup: groupedParts.length > 1,
                seasonImage,
                episodes: episodes.map((ep, epIdx) => ({
                    ...ep,
                    episodeNo: getModalEpisodeNumber(ep, epIdx + 1),
                    _sourceSeason: Number(ep?._sourceSeason || 0),
                    _sourceEpisode: Number(ep?._sourceEpisode || 0),
                    title: String(movie?.id || movie?.tmdb_id || movie?.tmdbId || '') === '262838' && seasonNo === 2 && getModalEpisodeNumber(ep, epIdx + 1) === 8
                        ? 'Episode 8 :  ft. MC Stan, Tanmay Bhat, Madhur Virli, Arpit Bala'
                        : ep?.title,
                    name: String(movie?.id || movie?.tmdb_id || movie?.tmdbId || '') === '262838' && seasonNo === 2 && getModalEpisodeNumber(ep, epIdx + 1) === 8
                        ? 'Episode 8 :  ft. MC Stan, Tanmay Bhat, Madhur Virli, Arpit Bala'
                        : ep?.name,
                    image: String(movie?.id || movie?.tmdb_id || movie?.tmdbId || '') === '262838' && seasonNo === 2 && getModalEpisodeNumber(ep, epIdx + 1) === 8
                        ? 'https://media.themoviedb.org/t/p/w160_and_h90_face/rkMv0bfDXPZ8DXCxj33SxitlCuN.jpg'
                        : getModalEpisodeImage(ep, seasonImage) || ep?.image,
                    _tmdbGroupImage: groupedParts.length > 0
                        ? (getModalEpisodeImage(ep, seasonImage) || ep?.image || '')
                        : '',
                })),
            };
        })
        .filter((season) => season && season.episodes.length);

    const isBiggBoss = String(movie?.id || movie?.tmdb_id || movie?.tmdbId || '') === '11436' ||
        /\bbigg\s*boss\b/i.test(String(movie?.title || movie?.name || ''));
    const limited = isBiggBoss
        ? normalized.filter((season) => season.seasonNo === 20)
        : normalized;
    if (limited.length) return limited.sort((a, b) => a.seasonNo - b.seasonNo);

    const flatEpisodes = Array.isArray(movie?.episodes) ? movie.episodes : [];
    if (flatEpisodes.length) {
        return [{
            seasonNo: 1,
            _uid: 'n:1',
            seasonTitle: 'Season 1',
            seasonKey: '',
            seasonImage: getModalEpisodeImage(movie),
            episodes: flatEpisodes.map((ep, idx) => ({
                ...ep,
                episodeNo: getModalEpisodeNumber(ep, idx + 1),
                image: getModalEpisodeImage(ep, getModalEpisodeImage(movie)) || ep?.image,
            })),
        }];
    }

    return [];
}

function normalizeModalTitleForMatch(v) {
    return String(v || '')
        .normalize('NFKD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .replace(/\(([^)]*)\)/g, ' ')
        .replace(/\[[^\]]*\]/g, ' ')
        .replace(/[^\w\s]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
}

async function fetchModalHdstreamBonusSeason(movie, id) {
    const title = String(movie?.title || movie?.name || '').trim();
    const tmdbId = normalizeTmdbId(id);
    if (!tmdbId) return [];
    const isLatent = tmdbId === '262838';
    // Bonus/special episodes are opt-in only. Keep the manually curated
    // India’s Got Latent entries below, but never infer Bonus content for
    // unrelated TV shows from a provider search.
    if (!isLatent) return [];
    if (!title && !isLatent) return [];
    const modalFallbackImage = getModalEpisodeImage(movie);
    const latentBonusFallback = {
        seasonNo: 0,
        _uid: 'bonus:bonus',
        seasonTitle: 'Bonus',
        seasonKey: '',
        seasonImage: modalFallbackImage,
        episodes: [
            {
                episodeNo: 1,
                id: 'https://ia601909.us.archive.org/33/items/i.-g.-l-2-be-2/I.G.L-2BE1.mkv',
                url: 'https://ia601909.us.archive.org/33/items/i.-g.-l-2-be-2/I.G.L-2BE1.mkv',
                title: 'Bonus EP1 ft. Raghav Juyal, Munawar, Niharika NM & Rohan Joshi',
                name: 'Bonus EP1 ft. Raghav Juyal, Munawar, Niharika NM & Rohan Joshi',
                image: 'https://media.themoviedb.org/t/p/w160_and_h90_face/wC7frShPQxJoZ8QwuhpXC1kRkgg.jpg',
            },
            {
                episodeNo: 2,
                id: 'https://archive.org/download/i.-g.-l-2-be-2/I.G.L-2BE2.mkv',
                url: 'https://archive.org/download/i.-g.-l-2-be-2/I.G.L-2BE2.mkv',
                title: 'Bonus EP2 ft. Badshah, Sourav Joshi, Harssh Limbachiyaa, Rajat Sood',
                name: 'Bonus EP2 ft. Badshah, Sourav Joshi, Harssh Limbachiyaa, Rajat Sood',
                image: 'https://i.ytimg.com/vi/otawyZaOxvs/maxresdefault.jpg',
            },
            {
                episodeNo: 3,
                id: 'https://archive.org/download/IGL-262838/I.G.L-2BE3.mkv',
                url: 'https://archive.org/download/IGL-262838/I.G.L-2BE3.mkv',
                title: 'Bonus EP3 ft. Deepak Kalal, Ravi Gupta, Agu Stanley',
                name: 'Bonus EP3 ft. Deepak Kalal, Ravi Gupta, Agu Stanley',
                image: 'https://i.ytimg.com/vi/fzyL44FH2fI/hq720.jpg?sqp=-oaymwErCNAFEJQDSFryq4qpAx0IARUAAIhCGAHYAQHiAQoIGBACGAY4AUABuALzGA==&rs=AOn4CLCpei64gNPdqewL4RIYymkLkUYSmQ',
            },
            {
                episodeNo: 4,
                id: 'https://archive.org/download/IGL-262838/I.G.L-2BE4.mkv',
                url: 'https://archive.org/download/IGL-262838/I.G.L-2BE4.mkv',
                title: 'Bonus EP4 ft. Ayushmann Khurrana, Suhani Shah, Kullu, Rajat Sood',
                name: 'Bonus EP4 ft. Ayushmann Khurrana, Suhani Shah, Kullu, Rajat Sood',
                image: 'https://i.ytimg.com/vi/NQ6gWHMvna8/sddefault.jpg',
            },
        ],
    };
    if (isLatent && !title) return [latentBonusFallback];
    const providerBase = String(BASE_URL || '').replace('/meta/tmdb', '/movies/hdstream4u');
    let providerEpisodes = [];
    let providerSeasonKey = '';
    try {
        const searchResponse = await fetch(`${providerBase}/search?query=${encodeURIComponent(title)}&page=1`);
        if (!searchResponse.ok) return isLatent ? [latentBonusFallback] : [];
        const searchPayload = await searchResponse.json().catch(() => ({}));
        const results = Array.isArray(searchPayload?.results) ? searchPayload.results : [];
        const queryTitle = normalizeModalTitleForMatch(title);
        const queryTokens = new Set(queryTitle.split(/\s+/).filter((token) => token.length > 2));
        const scoredResults = results
            .filter((entry) => String(entry?.type || '').toLowerCase() === 'tv' || !entry?.type)
            .map((entry) => {
                const resultTitle = normalizeModalTitleForMatch(
                    entry?.title || entry?.name || entry?.showName || entry?.seriesName || ''
                );
                const resultTokens = new Set(resultTitle.split(/\s+/).filter((token) => token.length > 2));
                const overlap = [...queryTokens].filter((token) => resultTokens.has(token)).length;
                const containsMatch = resultTitle.includes(queryTitle) || queryTitle.includes(resultTitle);
                return { entry, resultTitle, score: (containsMatch ? 100 : 0) + overlap * 10 };
            })
            .sort((a, b) => b.score - a.score);
        const bestMatch = scoredResults[0];
        const match = bestMatch && bestMatch.score > 0 ? bestMatch.entry : null;
        if (!match?.url && !match?.id) return isLatent ? [latentBonusFallback] : [];
        const infoResponse = await fetch(`${providerBase}/info?id=${encodeURIComponent(String(match.url || match.id))}&type=tv`);
        if (!infoResponse.ok) return isLatent ? [latentBonusFallback] : [];
        const payload = await infoResponse.json().catch(() => ({}));
        const episodes = Array.isArray(payload?.episodes) ? payload.episodes : [];
        const seen = new Set();
        providerEpisodes = episodes.filter((episode) => {
            const category = String(episode?.category || '').toLowerCase();
            const isBonus = ['bonus', 'netflix-special', 'youtube-exclusive'].includes(category) ||
                Number(episode?.seasonNumber || 0) === 0 ||
                String(episode?.seasonName || '').toLowerCase() === 'bonus' ||
                /bonus|netflix special|special/i.test(String(episode?.title || episode?.name || episode?.episodeName || ''));
            if (!isBonus) return false;
            const titleKey = normalizeModalTitleForMatch(String(episode?.title || episode?.name || episode?.episodeName || ''));
            const idKey = String(episode?.episodeId || episode?.url || episode?.id || '').trim().toLowerCase();
            const key = titleKey || idKey;
            if (!key || seen.has(key)) return false;
            seen.add(key);
            return true;
        });
        providerSeasonKey = String(match.url || match.id || '').trim();
    } catch (_) {
        return isLatent ? [latentBonusFallback] : [];
    }
    if (!providerEpisodes.length) return isLatent ? [latentBonusFallback] : [];

    const isNetflixSpecialEpisode = (episode) => {
        const category = String(episode?.category || '').toLowerCase();
        const seasonName = String(episode?.seasonName || '').toLowerCase();
        const epTitle = String(episode?.title || episode?.name || episode?.episodeName || '');
        return category === 'youtube-exclusive' || /netflix[\s\-]*special/.test(category) || /netflix[\s\-]*special/.test(seasonName) || /netflix[\s\-]*special/i.test(epTitle);
    };
    const bonusThumbnails = {
        1: 'https://media.themoviedb.org/t/p/w160_and_h90_face/wC7frShPQxJoZ8QwuhpXC1kRkgg.jpg',
        2: 'https://i.ytimg.com/vi/otawyZaOxvs/maxresdefault.jpg',
        ...(isLatent ? { 3: 'https://i.ytimg.com/vi/fzyL44FH2fI/hq720.jpg?sqp=-oaymwErCNAFEJQDSFryq4qpAx0IARUAAIhCGAHYAQHiAQoIGBACGAY4AUABuALzGA==&rs=AOn4CLCpei64gNPdqewL4RIYymkLkUYSmQ' } : {}),
        ...(isLatent ? { 4: 'https://i.ytimg.com/vi/NQ6gWHMvna8/sddefault.jpg' } : {}),
    };
    const customBonusTitles = tmdbId === '262838'
        ? {
            1: 'Bonus EP1 ft. Raghav Juyal, Munawar, Niharika NM & Rohan Joshi',
            2: 'Bonus EP2 ft. Badshah, Sourav Joshi, Harssh Limbachiyaa, Rajat Sood',
            3: 'Bonus EP 3 ft. Deepak Kalal, Ravi Gupta, Agu Stanley',
            4: 'Bonus EP 4 ft. Ayushmann Khurrana, Suhani Shah, Kullu, Rajat Sood',
        }
        : {};
    const mapEpisodes = (episodes, useCustomTitles, imageOverrides = {}, seasonName = '') => episodes.map((episode, index) => {
        const epNo = index + 1;
        const isSwappedYoutubeVideo = String(episode?.category || '').toLowerCase() === 'youtube-exclusive';
        const isSwappedNetflixVideo = String(episode?.category || '').toLowerCase() === 'netflix-special';
        const swappedTitle = seasonName === 'Netflix Special' && isLatent
            ? (index === 0 ? 'Netflix Special EP 1 ft. Varun Dhawan, Medha Shankr, Nishant Tanwar, Sharon Verma' : 'Netflix Special Ep 2 ft. Huma Qureshi, Krushna Abhishek, Aashish Solanki, Balraj Ghai')
            : isSwappedYoutubeVideo
                ? 'Netflix Special EP 1 ft. Varun Dhawan, Medha Shankr, Nishant Tanwar, Sharon Verma'
                : isSwappedNetflixVideo ? 'Netflix Special Ep 2 ft. Huma Qureshi, Krushna Abhishek, Aashish Solanki, Balraj Ghai' : null;
        return {
            ...episode,
            episodeNo: epNo,
            id: seasonName === 'Netflix Special' && isLatent && index === 0
                ? 'https://archive.org/download/IGL-262838/I.G.L-NF2E1.mkv'
                : seasonName === 'Netflix Special' && isLatent && index === 1
                    ? 'https://archive.org/download/IGL-262838/I.G.L-NF2E2.mkv'
                    : String(episode?.episodeId || episode?.url || episode?.id || '').trim(),
            url: seasonName === 'Netflix Special' && isLatent && index === 0
                ? 'https://archive.org/download/IGL-262838/I.G.L-NF2E1.mkv'
                : seasonName === 'Netflix Special' && isLatent && index === 1
                    ? 'https://archive.org/download/IGL-262838/I.G.L-NF2E2.mkv'
                    : String(episode?.url || episode?.episodeId || '').trim(),
            subtitles: seasonName === 'Netflix Special' && isLatent
                ? [{ label: 'English (Archive)', srclang: 'en', src: index === 0
                    ? 'https://archive.org/download/IGL-262838/I.G.L-NF2E1.srt'
                    : 'https://archive.org/download/IGL-262838/I.G.L-NF2E2.srt', provider: 'archive.org' }]
                : (Array.isArray(episode?.subtitles) ? episode.subtitles : undefined),
            title: swappedTitle || (useCustomTitles ? customBonusTitles[epNo] : null) || String(episode?.title || episode?.name || `Bonus EP ${epNo}`).trim(),
            name: swappedTitle || (useCustomTitles ? customBonusTitles[epNo] : null) || String(episode?.title || episode?.name || `Bonus EP ${epNo}`).trim(),
            image: imageOverrides[epNo] || bonusThumbnails[epNo] || getModalEpisodeImage(episode, modalFallbackImage),
        };
    });
    const buildSeason = (name, episodes) => ({
        seasonNo: 0,
        _uid: `bonus:${name.replace(/[^a-z0-9]+/gi, '-').toLowerCase()}`,
        seasonTitle: name,
        seasonKey: providerSeasonKey,
        seasonImage: modalFallbackImage,
        episodes: mapEpisodes(episodes, name === 'Bonus' && isLatent, {}, name),
    });

    if (!isLatent) {
        return [buildSeason('Bonus', providerEpisodes)];
    }

    const netflixSpecials = providerEpisodes.filter(isNetflixSpecialEpisode);
    // India’s Got Latent has four curated Bonus episodes. Some provider
    // responses duplicate the fourth entry as a fifth episode (for example,
    // "E5Bonus EP 4"), so keep only the intended four custom entries.
    const plainBonus = providerEpisodes
        .filter((episode) => !isNetflixSpecialEpisode(episode))
        .slice(0, 4);
    const seasons = [];
    if (plainBonus.length) seasons.push(buildSeason('Bonus', plainBonus));
    if (netflixSpecials.length) {
        const varunThumb = 'https://ia601909.us.archive.org/33/items/i.-g.-l-2-be-2/L-nfspvarun.jpg';
        seasons.push({
            ...buildSeason('Netflix Special', netflixSpecials),
            episodes: mapEpisodes(netflixSpecials, false, {
                1: varunThumb,
                2: 'https://i.ytimg.com/vi/3MxFgVg9bWU/sddefault.jpg',
            }, 'Netflix Special'),
        });
    }
    return seasons.length ? seasons : [latentBonusFallback];
}

function isModalAnimeLike(movie = {}) {
    const text = [
        movie.type,
        movie.category,
        movie.source,
        movie.provider,
        ...(Array.isArray(movie.genres) ? movie.genres : String(movie.genres || '').split(',')),
    ].join(' ').toLowerCase();
    return /\banime\b|animesalt|satoru|justanime|animekai|anikoto/.test(text);
}

function getModalEpisodeProviderOptions(movie = {}, provider = '') {
    const options = [{ id: 'tmdb', label: 'TMDB' }];
    const seen = new Set(['tmdb']);
    const addProvider = (value, label = '') => {
        const id = String(value || '').trim().toLowerCase();
        if (!id || seen.has(id)) return;
        seen.add(id);
        options.push({
            id,
            label: String(label || id).replace(/(^|\s)\w/g, (m) => m.toUpperCase()),
        });
    };

    addProvider(provider);
    [
        movie.provider,
        movie.source,
        movie.sourceProvider,
        ...(Array.isArray(movie.providers) ? movie.providers : []),
    ].forEach((value) => addProvider(value));

    if (isModalAnimeLike(movie)) {
        addProvider('anikoto', 'AniKoto');
    }

    return options;
}

function getModalEpisodeAbsoluteNo(seasons, targetSeasonNo, episodeNo) {
    let offset = 0;
    for (const season of seasons) {
        if (Number(season.seasonNo) === Number(targetSeasonNo)) break;
        offset += Array.isArray(season.episodes) ? season.episodes.length : 0;
    }
    return offset + Number(episodeNo || 0);
}

function getModalEpisodeKeys({ provider = '', seasonKey = '', episodeId = '', seasonNo = 0, episodeNo = 0, absoluteEpisodeNo = 0, seasonTitle = '' }) {
    const keys = [];
    const safeProvider = String(provider || '').trim().toLowerCase();
    const safeSeasonKey = String(seasonKey || '').trim().toLowerCase();
    const safeEpisodeId = String(episodeId || '').trim().toLowerCase();
    const safeSeasonNo = Number(seasonNo || 0);
    const safeEpisodeNo = Number(episodeNo || 0);
    const safeAbsoluteNo = Number(absoluteEpisodeNo || 0);
    if (safeProvider && safeEpisodeId) keys.push(`provider:${safeProvider}:id:${safeEpisodeId}`);
    if (safeProvider && safeSeasonKey && safeAbsoluteNo > 0) keys.push(`provider:${safeProvider}:series:${safeSeasonKey}:abs:${safeAbsoluteNo}`);
    if (safeProvider && safeSeasonKey && safeSeasonNo > 0 && safeEpisodeNo > 0) keys.push(`provider:${safeProvider}:series:${safeSeasonKey}:s${safeSeasonNo}:e${safeEpisodeNo}`);
    if (safeSeasonNo > 0 && safeEpisodeNo > 0) keys.push(`local:s${safeSeasonNo}:e${safeEpisodeNo}`);
    if (safeSeasonNo <= 0 && safeEpisodeNo > 0) {
        keys.push(`local:s0:e${safeEpisodeNo}`);
        if (/^bonus$/i.test(String(seasonTitle || '').trim())) {
            // Compatibility with the old Bonus progress namespace only.
            keys.push(`local:s1:e${safeEpisodeNo}`);
        }
    }
    return [...new Set(keys)];
}

function readModalEpisodeState(id, type) {
    const watchedKey = `sv_watched_episodes:${type}:${id}`;
    const progressKey = `sv_episode_progress:${type}:${id}`;
    let watched = new Set();
    let progress = new Map();
    try {
        const raw = localStorage.getItem(watchedKey);
        const parsed = raw ? JSON.parse(raw) : [];
        if (Array.isArray(parsed)) watched = new Set(parsed.map((v) => String(v || '')).filter(Boolean));
    } catch (_) { }
    try {
        const raw = localStorage.getItem(progressKey);
        const parsed = raw ? JSON.parse(raw) : {};
        if (parsed && typeof parsed === 'object') progress = new Map(Object.entries(parsed));
    } catch (_) { }
    return { watched, progress };
}

function readModalContinueWatchingEntry(id, type) {
    try {
        const raw = localStorage.getItem('sv_continue_watching');
        const items = raw ? JSON.parse(raw) : [];
        if (!Array.isArray(items)) return null;
        return items.find((row) =>
            window.StreamVerseStorage.sameWork(row, { id, type, namespace: 'tmdb' })
        ) || null;
    } catch (_) {
        return null;
    }
}

function getBestModalEpisodeProgress(progressMap, keys = []) {
    let best = null;
    keys.forEach((key) => {
        const row = progressMap.get(key);
        if (!row) return;
        const percent = Number(row.percent || 0);
        if (!best || percent > Number(best.percent || 0)) best = row;
    });
    return best || { time: 0, duration: 0, percent: 0 };
}

function getModalResumeTime(progressInfo) {
    const time = Number(progressInfo?.time || 0);
    const duration = Number(progressInfo?.duration || 0);
    const percent = Number(progressInfo?.percent || 0);
    if (!Number.isFinite(time) || time < 5 || percent >= 99.5) return 0;
    if (Number.isFinite(duration) && duration > 0 && time >= Math.max(0, duration - 2)) return 0;
    return Math.max(0, Math.floor(time));
}

function isModalCurrentlyWatchingEpisode(continueEntry, seasonNo, episodeNo, progressInfo, seasonTitle = '') {
    if (!continueEntry) return false;
    const entrySeasonNo = continueEntry.seasonNo != null
        ? Number(continueEntry.seasonNo)
        : (Number(continueEntry.seasonIndex) >= 0 ? Number(continueEntry.seasonIndex) + 1 : 0);
    const entryEpisodeNo = continueEntry.episodeNo != null
        ? Number(continueEntry.episodeNo)
        : (Number(continueEntry.episodeIndex) >= 0 ? Number(continueEntry.episodeIndex) + 1 : 0);
    let normalizedEntrySeasonNo = entrySeasonNo;
    let normalizedEntryEpisodeNo = entryEpisodeNo;
    if (String(continueEntry.id || '') === '71446' && /^part\s+\d+$/i.test(String(seasonTitle || ''))) {
        const providerEpisodeMatch = String(continueEntry.episodeId || '').match(/s(\d+)e(\d+)/i);
        const providerSeasonNo = providerEpisodeMatch ? Number(providerEpisodeMatch[1]) : 0;
        const providerEpisodeNo = providerEpisodeMatch ? Number(providerEpisodeMatch[2]) : 0;
        if (providerSeasonNo === 3) {
            normalizedEntrySeasonNo = 5;
            normalizedEntryEpisodeNo = providerEpisodeNo;
        } else if (providerSeasonNo === 2) {
            normalizedEntrySeasonNo = providerEpisodeNo > 8 ? 4 : 3;
            normalizedEntryEpisodeNo = providerEpisodeNo > 8 ? providerEpisodeNo - 8 : providerEpisodeNo;
        } else if (providerSeasonNo === 1) {
            normalizedEntrySeasonNo = providerEpisodeNo > 13 ? 2 : 1;
            normalizedEntryEpisodeNo = providerEpisodeNo > 13 ? providerEpisodeNo - 13 : providerEpisodeNo;
        }
    }
    if (normalizedEntrySeasonNo !== Number(seasonNo || 0) || normalizedEntryEpisodeNo !== Number(episodeNo || 0)) return false;
    const savedSeasonTitle = String(continueEntry.seasonTitle || continueEntry.seasonName || '').trim();
    if (Number(seasonNo) <= 0 && savedSeasonTitle && seasonTitle && String(continueEntry.id || '') !== '71446' &&
        normalizeModalTitleForMatch(savedSeasonTitle) !== normalizeModalTitleForMatch(seasonTitle)) return false;

    const progressPercent = Number(progressInfo?.percent || 0);
    const entryPercent = Number(continueEntry.percent || continueEntry.progress || 0);
    const currentTime = Number(continueEntry.currentTime || progressInfo?.time || 0);
    const duration = Number(continueEntry.duration || progressInfo?.duration || 0);
    const computedPercent = Number.isFinite(duration) && duration > 0 ? (currentTime / duration) * 100 : 0;
    const bestPercent = Math.max(progressPercent, entryPercent, computedPercent);

    // Extras use season 0 and can legitimately be saved before five seconds
    // have elapsed. Still identify the saved Bonus/Netflix Special episode as
    // the current one in the modal.
    const isExtrasEntry = Number(seasonNo || 0) <= 0 ||
        /bonus|netflix[\s\-]*special/i.test(String(continueEntry.seasonTitle || continueEntry.seasonName || ''));
    const episodeWasExplicitlySelected = Number(continueEntry.selectedAt || 0) > 0;
    return (episodeWasExplicitlySelected || (isExtrasEntry ? currentTime >= 0 : currentTime >= 5)) &&
        bestPercent < 99.5;
}

function buildModalTvEpisodesSection(movie, id, type, provider = '') {
    if (String(type).toLowerCase() !== 'tv') return '';
    const hideIndiaGotLatentSeasonOne = normalizeTmdbId(id) === '262838';
    const seasons = normalizeModalTvSeasons(movie, { preferProviderEpisodes: false })
        .filter((season) => !hideIndiaGotLatentSeasonOne || Number(season.seasonNo) !== 1);
    if (!seasons.length) return '';
    const selectedSeason = (String(movie?.id || movie?.tmdb_id || movie?.tmdbId || '') === '11436' || /\bbigg\s*boss\b/i.test(String(movie?.title || movie?.name || ''))
        ? seasons.find((season) => Number(season.seasonNo) === 20)
        : null) || seasons.find((season) => Number(season.seasonNo) === 1) || seasons[0];
    const providerOptions = getModalEpisodeProviderOptions(movie, provider);
    const showProviderDropdown = providerOptions.length > 1 && isModalAnimeLike(movie);

    return `
        <div class="modal-episodes-section" id="modal-tv-episodes"
             data-id="${escapeModalHtml(id)}"
             data-type="${escapeModalHtml(type)}"
             data-provider="${escapeModalHtml(provider)}">
            <div class="modal-episodes-head">
                <h3 class="modal-episodes-title">Episodes</h3>
                <div class="modal-episodes-controls">
                    ${showProviderDropdown ? `
                    <div class="modal-season-dropdown modal-provider-dropdown" id="modal-provider-dropdown">
                        <button type="button"
                                id="modal-provider-select"
                                class="modal-season-select"
                                aria-haspopup="listbox"
                                aria-expanded="false">
                            <span class="modal-season-kicker">Source</span>
                            <span class="modal-season-current">${escapeModalHtml(providerOptions[0].label)}</span>
                            <i class="fa-solid fa-chevron-down" aria-hidden="true"></i>
                        </button>
                        <div class="modal-season-menu" id="modal-provider-menu" role="listbox">
                            ${providerOptions.map((option, idx) => `
                                <button type="button"
                                        class="modal-provider-option ${idx === 0 ? 'selected' : ''}"
                                        data-provider="${escapeModalHtml(option.id)}"
                                        role="option"
                                        aria-selected="${idx === 0 ? 'true' : 'false'}">
                                    ${escapeModalHtml(option.label)}
                                </button>
                            `).join('')}
                        </div>
                    </div>
                    ` : ''}
                    <div class="modal-season-dropdown" id="modal-season-dropdown">
                        <button type="button"
                                id="modal-season-select"
                                class="modal-season-select"
                                aria-haspopup="listbox"
                                aria-expanded="false">
                            <span class="modal-season-kicker">Season</span>
                            <span class="modal-season-current">
                                ${escapeModalHtml(selectedSeason.seasonTitle || `Season ${selectedSeason.seasonNo}`)}
                            </span>
                            <i class="fa-solid fa-chevron-down" aria-hidden="true"></i>
                        </button>
                        <div class="modal-season-menu" id="modal-season-menu" role="listbox">
                            ${seasons.map((season) => `
                                <button type="button"
                                        class="modal-season-option ${String(season._uid || '') === String(selectedSeason._uid || '') ? 'selected' : ''}"
                                        data-season="${season.seasonNo}"
                                        data-season-uid="${escapeModalHtml(season._uid || '')}"
                                        role="option"
                                        aria-selected="${String(season._uid || '') === String(selectedSeason._uid || '') ? 'true' : 'false'}">
                                    ${escapeModalHtml(season.seasonTitle || `Season ${season.seasonNo}`)}
                                </button>
                            `).join('')}
                        </div>
                    </div>
                </div>
            </div>
            <div id="modal-episodes-list" class="modal-episodes-list"></div>
        </div>
    `;
}

function initModalTvEpisodes(movie, id, type, provider = '') {
    const root = document.getElementById('modal-tv-episodes');
    const dropdown = document.getElementById('modal-season-dropdown');
    const select = document.getElementById('modal-season-select');
    const currentLabel = select?.querySelector('.modal-season-current');
    const menu = document.getElementById('modal-season-menu');
    const providerDropdown = document.getElementById('modal-provider-dropdown');
    const providerSelect = document.getElementById('modal-provider-select');
    const providerCurrentLabel = providerSelect?.querySelector('.modal-season-current');
    const providerMenu = document.getElementById('modal-provider-menu');
    const list = document.getElementById('modal-episodes-list');
    if (!root || !dropdown || !select || !menu || !list) return;

    let selectedProvider = 'tmdb';
    const hideIndiaGotLatentSeasonOne = normalizeTmdbId(id) === '262838';
    let seasons = normalizeModalTvSeasons(movie, { preferProviderEpisodes: false })
        .filter((season) => !hideIndiaGotLatentSeasonOne || Number(season.seasonNo) !== 1);
    if (!seasons.length) return;
    const apiSource = getCurrentApiSource();
    const state = readModalEpisodeState(id, type);
    const continueEntry = readModalContinueWatchingEntry(id, type);
    const modalFallbackImage = getCover(movie) || getPoster(movie) || getModalEpisodeImage(movie);
    const defaultSeason = (String(movie?.id || movie?.tmdb_id || movie?.tmdbId || '') === '11436' || /\bbigg\s*boss\b/i.test(String(movie?.title || movie?.name || ''))
        ? seasons.find((season) => Number(season.seasonNo) === 20)
        : null) || seasons.find((season) => Number(season.seasonNo) === 1) || seasons[0];
    const resumeSeasonNo = Number(continueEntry?.seasonNo || continueEntry?.season || 0);
    const resumeSeasonTitle = String(continueEntry?.seasonTitle || continueEntry?.seasonName || '').trim();
    const resumeEpisodeNo = Number(continueEntry?.episodeNo || continueEntry?.episode || 0) ||
        (Number(continueEntry?.episodeIndex) >= 0 ? Number(continueEntry.episodeIndex) + 1 : 0);
    const resumeSeason = resumeSeasonNo > 0
        ? seasons.find((season) => Number(season.seasonNo) === resumeSeasonNo)
        : (resumeSeasonTitle
            ? seasons.find((season) => normalizeModalTitleForMatch(season.seasonTitle) === normalizeModalTitleForMatch(resumeSeasonTitle))
            : null);
    let selectedSeasonNo = Number(resumeSeason?.seasonNo ?? defaultSeason?.seasonNo ?? 1);
    if (normalizeTmdbId(id) === '71446' && seasons.some((season) => /^part\s+\d+$/i.test(String(season.seasonTitle || '')))) {
        const providerEpisodeMatch = String(continueEntry?.episodeId || '').match(/s(\d+)e(\d+)/i);
        const providerSeasonNo = providerEpisodeMatch ? Number(providerEpisodeMatch[1]) : 0;
        const providerEpisodeNo = providerEpisodeMatch ? Number(providerEpisodeMatch[2]) : 0;
        const partNo = providerSeasonNo === 3
            ? 5
            : (providerSeasonNo === 2
                ? (providerEpisodeNo > 8 ? 4 : 3)
                : (providerSeasonNo === 1
                    ? (providerEpisodeNo > 13 ? 2 : 1)
                    : resumeSeasonNo));
        if (seasons.some((season) => Number(season.seasonNo) === partNo)) selectedSeasonNo = partNo;
    }
    let selectedSeasonUid = String(resumeSeason?._uid || defaultSeason?._uid || '');

    const findModalSeason = (uid, seasonNo) => {
        const uidKey = String(uid || '');
        if (uidKey && seasons.some((season) => String(season._uid || '') === uidKey)) {
            return seasons.find((season) => String(season._uid || '') === uidKey) || null;
        }
        const number = Number(seasonNo);
        const matches = seasons.filter((season) => Number(season.seasonNo) === number);
        if (matches.length === 1) return matches[0];
        if (matches.length > 1) {
            return matches.find((season) => !String(season._uid || '').startsWith('bonus:')) || matches[0];
        }
        return seasons[0] || null;
    };

    const setDropdownOpen = (isOpen) => {
        dropdown.classList.toggle('open', isOpen);
        select.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
    };

    const resolveSelectedSeason = (season) => {
        if (!season) return null;
        selectedSeasonUid = String(season._uid || '');
        selectedSeasonNo = Number(season.seasonNo);
        return season;
    };

    const syncDropdownSelection = (season) => {
        if (!season) season = findModalSeason(selectedSeasonUid, selectedSeasonNo);
        if (!season) return;
        resolveSelectedSeason(season);
        saveModalUi();
        if (currentLabel) currentLabel.textContent = season?.seasonTitle || `Season ${selectedSeasonNo}`;
        menu.querySelectorAll('.modal-season-option').forEach((option) => {
            const optionUid = String(option.dataset.seasonUid || '');
            const isSelected = (optionUid && optionUid === selectedSeasonUid) ||
                (!optionUid && Number(option.dataset.season || 0) === selectedSeasonNo);
            option.classList.toggle('selected', isSelected);
            option.setAttribute('aria-selected', isSelected ? 'true' : 'false');
        });
    };

    const rebuildSeasonMenu = () => {
        const selectedSeason = findModalSeason(selectedSeasonUid, selectedSeasonNo) || seasons[0];
        resolveSelectedSeason(selectedSeason);
        if (currentLabel) currentLabel.textContent = selectedSeason?.seasonTitle || `Season ${selectedSeasonNo}`;
        menu.innerHTML = seasons.map((season) => `
            <button type="button"
                    class="modal-season-option ${String(season._uid || '') === selectedSeasonUid ? 'selected' : ''}"
                    data-season="${escapeModalHtml(season.seasonNo)}"
                    data-season-uid="${escapeModalHtml(season._uid || '')}"
                    role="option"
                    aria-selected="${String(season._uid || '') === selectedSeasonUid ? 'true' : 'false'}">
                ${escapeModalHtml(season.seasonTitle || `Season ${season.seasonNo}`)}
            </button>
        `).join('');
        menu.querySelectorAll('.modal-season-option').forEach((option) => {
            option.addEventListener('click', (event) => {
                event.stopPropagation();
                renderSeason(option.dataset.season ?? '1', option.dataset.seasonUid || '');
                setDropdownOpen(false);
            });
        });
    };

    const syncProviderSelection = () => {
        if (!providerMenu) return;
        providerMenu.querySelectorAll('.modal-provider-option').forEach((option) => {
            const isSelected = String(option.dataset.provider || '') === selectedProvider;
            option.classList.toggle('selected', isSelected);
            option.setAttribute('aria-selected', isSelected ? 'true' : 'false');
            if (isSelected && providerCurrentLabel) providerCurrentLabel.textContent = option.textContent.trim();
        });
    };

    const setProviderDropdownOpen = (isOpen) => {
        if (!providerDropdown || !providerSelect) return;
        providerDropdown.classList.toggle('open', isOpen);
        providerSelect.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
    };

    const episodeRanges = new Map();
    let descendingEpisodes = false;
    let shouldCenterCurrentEpisode = true;
    const modalUiKey = `sv_modal_episode_ui:${String(type || 'tv').toLowerCase()}:${String(id || '')}`;
    let savedModalUi = {};
    try {
        savedModalUi = JSON.parse(localStorage.getItem(modalUiKey) || '{}') || {};
        if (!resumeSeason && savedModalUi.seasonNo) {
            const savedSeason = findModalSeason(savedModalUi.seasonUid, savedModalUi.seasonNo);
            if (savedSeason) {
                selectedSeasonNo = Number(savedSeason.seasonNo);
                selectedSeasonUid = String(savedSeason._uid || '');
            }
        }
        descendingEpisodes = savedModalUi.descending === true;
    } catch (_) {}
    // A prior modal selection can contain the old standard-season index.
    // For grouped Money Heist episodes, the provider episode id is canonical.
    if (normalizeTmdbId(id) === '71446' &&
        seasons.some((season) => /^part\s+\d+$/i.test(String(season.seasonTitle || '')))) {
        const providerEpisodeMatch = String(continueEntry?.episodeId || '').match(/s(\d+)e(\d+)/i);
        if (providerEpisodeMatch) {
            const providerSeasonNo = Number(providerEpisodeMatch[1]);
            const providerEpisodeNo = Number(providerEpisodeMatch[2]);
            const canonicalPart = providerSeasonNo === 3
                ? 5
                : (providerSeasonNo === 2
                    ? (providerEpisodeNo > 8 ? 4 : 3)
                    : (providerSeasonNo === 1 && providerEpisodeNo > 13 ? 2 : 1));
            const canonicalSeason = seasons.find((season) => Number(season.seasonNo) === canonicalPart);
            if (canonicalSeason) {
                selectedSeasonNo = canonicalPart;
                selectedSeasonUid = String(canonicalSeason._uid || '');
            }
        }
    }
    const saveModalUi = (extra = {}) => {
        try {
            localStorage.setItem(modalUiKey, JSON.stringify({
                seasonNo: selectedSeasonNo,
                seasonUid: selectedSeasonUid,
                descending: descendingEpisodes,
                ...extra,
            }));
        } catch (_) {}
    };
    const showModalUnreleasedEpisode = (seasonNo, episodeNo, latestEpisode, posterUrl = '') => {
        let dialog = document.getElementById('modal-unreleased-episode-dialog');
        if (!dialog) {
            dialog = document.createElement('dialog');
            dialog.id = 'modal-unreleased-episode-dialog';
            dialog.innerHTML = `
                <div class="release-ticket-top"><span>STREAM<span style="color:#e50914">VERSE</span> / EPISODES</span><form method="dialog"><button class="release-close" aria-label="Close">×</button></form></div>
                <div class="release-ticket-art" hidden><img data-release-art alt=""><span>ON STREAMVERSE</span></div>
                <div class="release-ticket-body">
                    <div class="release-ticket-number"><span data-release-season></span><strong data-release-number></strong><span>EPISODE</span></div>
                    <div class="release-ticket-copy"><p data-release-show></p><h2>Not out yet.</h2><p data-release-message></p></div>
                </div>
                <div class="release-status"><span class="release-status-dot"></span> AWAITING RELEASE <span>PLAY4U</span></div>
                <footer class="release-ticket-actions"><button data-release-home>Home <span>↗</span></button><button data-release-latest><span>▶</span> Watch Episode ${latestEpisode}</button></footer>`;
            document.body.appendChild(dialog);
            const style = document.createElement('style');
            style.textContent = `
                #modal-unreleased-episode-dialog{margin:auto;width:min(510px,calc(100vw - 32px));padding:0;border:1px solid #383838;border-radius:8px;background:#171717;color:#f1eee7;box-shadow:0 24px 80px #0009;font-family:inherit}
                #modal-unreleased-episode-dialog::backdrop{background:#000a;backdrop-filter:blur(4px)}
                #modal-unreleased-episode-dialog button{font:inherit;cursor:pointer}
                #modal-unreleased-episode-dialog .release-ticket-top{display:flex;align-items:center;justify-content:space-between;padding:12px 20px;border-bottom:1px solid #333;font:700 10px monospace;letter-spacing:1px}
                #modal-unreleased-episode-dialog .release-close{border:0;background:none;color:#aaa;font-size:25px;width:32px;height:32px}
                #modal-unreleased-episode-dialog .release-ticket-art{height:150px;position:relative;overflow:hidden;border-bottom:1px solid #333}
                #modal-unreleased-episode-dialog .release-ticket-art[hidden]{display:none}
                #modal-unreleased-episode-dialog .release-ticket-art img{width:100%;height:100%;object-fit:cover}
                #modal-unreleased-episode-dialog .release-ticket-art:after{content:'';position:absolute;inset:0;background:linear-gradient(0deg,#171717,transparent 85%)}
                #modal-unreleased-episode-dialog .release-ticket-art span{position:absolute;bottom:14px;left:24px;z-index:1;font:10px monospace;letter-spacing:2px}
                #modal-unreleased-episode-dialog .release-ticket-body{display:flex;gap:24px;padding:30px 24px}
                #modal-unreleased-episode-dialog .release-ticket-number{flex:0 0 100px;border-right:1px dashed #494949;padding-right:20px;display:flex;flex-direction:column;justify-content:center;gap:6px;font:11px monospace;color:#a19d94}
                #modal-unreleased-episode-dialog .release-ticket-number strong{font:800 58px/1 'Outfit',sans-serif;color:#f1eee7}
                #modal-unreleased-episode-dialog .release-ticket-copy h2{font-size:30px;line-height:1.1;margin:0 0 12px}
                #modal-unreleased-episode-dialog .release-ticket-copy p{font-size:13px;color:#aaa;line-height:1.5;margin:0 0 10px}
                #modal-unreleased-episode-dialog .release-status{display:flex;gap:9px;padding:12px 22px;background:#24221b;border-block:1px solid #393427;color:#d9c17c;font:11px monospace;letter-spacing:1px}
                #modal-unreleased-episode-dialog .release-status span:last-child{margin-left:auto;color:#8d8570}
                #modal-unreleased-episode-dialog .release-status-dot{width:6px;height:6px;margin-top:3px;background:#d9c17c;border-radius:50%}
                #modal-unreleased-episode-dialog .release-ticket-actions{display:flex;gap:12px;padding:16px 20px}
                #modal-unreleased-episode-dialog .release-ticket-actions button{padding:13px 16px;border-radius:4px;font-size:13px;font-weight:700}
                #modal-unreleased-episode-dialog [data-release-home]{background:transparent;border:1px solid #444;color:#ccc}
                #modal-unreleased-episode-dialog [data-release-latest]{flex:1;background:#eeeae1;border:1px solid #eeeae1;color:#171717}
                @media(max-width:600px){#modal-unreleased-episode-dialog{width:min(680px,calc(100vw - 24px))}.release-ticket-art{display:none!important}.release-ticket-body{padding:18px}.release-ticket-copy h2{font-size:24px!important}}
            `;
            document.head.appendChild(style);
            dialog.querySelector('[data-release-home]').onclick = () => { dialog.close(); window.location.href = '/'; };
        }
        dialog.querySelector('[data-release-season]').textContent = `SEASON ${seasonNo}`;
        dialog.querySelector('[data-release-number]').textContent = String(episodeNo).padStart(2, '0');
        dialog.querySelector('[data-release-show]').textContent = String(movie?.title || movie?.name || 'This show');
        dialog.querySelector('[data-release-message]').textContent = `This episode isn't available on Play4u yet. The latest available is Episode ${latestEpisode}.`;
        const art = dialog.querySelector('[data-release-art]');
        const artPanel = art.parentElement;
        artPanel.hidden = !posterUrl;
        if (posterUrl) {
            art.src = posterUrl;
            art.onerror = () => { artPanel.hidden = true; };
        }
        dialog.querySelector('[data-release-latest]').onclick = () => {
            const latest = seasons.find((season) => Number(season.seasonNo) === Number(seasonNo));
            const latestEp = latest?.episodes?.find((ep) => Number(ep.episodeNo) === Number(latestEpisode));
            const url = latestEp?.id || latestEp?.url;
            if (url) {
                const requestedProvider = String(provider || selectedProvider || '').trim().toLowerCase();
                const playbackProvider = ['tmdb', 'local', ''].includes(requestedProvider)
                    ? 'play4u'
                    : requestedProvider;
                const target = new URL(`/player?id=${encodeURIComponent(id)}&type=tv&season=${seasonNo}&episode=${latestEpisode}&provider=${encodeURIComponent(playbackProvider)}`, window.location.origin);
                target.searchParams.set('resume', '0');
                // Preserve the provider's real episode identity. Without it,
                // the player may search the provider catalog again and
                // reinterpret the requested latest episode as Episode 1/2.
                target.searchParams.set('episodeId', String(url));
                target.searchParams.set('seasonTitle', `Season ${seasonNo}`);
                dialog.close();
                window.location.assign(target.toString());
            }
        };
        if (!dialog.open) dialog.showModal();
    };
const renderSeason = (seasonNoValue, uid) => {
        const seasonNo = Number(seasonNoValue ?? 1);
        const season = findModalSeason(uid, seasonNo);
        if (!season) return;
        syncDropdownSelection(season);

        const modalAnimeLike = isModalAnimeLike(movie);
        const rangeKey = String(season._uid || season.seasonNo);
        const rangeCount = Math.ceil(season.episodes.length / 50);
        let rangeIndexValue;
        // Use the continue-watching episode only for the initial range. Once
        // the user picks a range, preserve that explicit selection instead of
        // snapping back to the range containing the resumed episode.
        if (!episodeRanges.has(rangeKey) && Number(season.seasonNo) === resumeSeasonNo && resumeEpisodeNo > 0) {
            rangeIndexValue = Math.floor((resumeEpisodeNo - 1) / 50);
        }
        if (!Number.isFinite(rangeIndexValue)) {
            rangeIndexValue = episodeRanges.get(rangeKey);
        }
        if (!Number.isFinite(rangeIndexValue) && savedModalUi.rangeKey === rangeKey) {
            rangeIndexValue = Number(savedModalUi.rangeIndex);
        }
        const rangeIndex = Math.min(Number.isFinite(rangeIndexValue) ? rangeIndexValue : 0, Math.max(0, rangeCount - 1));
        const rangeStart = rangeIndex * 50;
        let rangeControl = root.querySelector('.modal-episode-ranges');
        if (!rangeControl) {
            rangeControl = document.createElement('div');
            rangeControl.className = 'modal-episode-ranges';
            rangeControl.setAttribute('role', 'group');
            rangeControl.setAttribute('aria-label', 'Episode range');
            list.before(rangeControl);
        }
        rangeControl.hidden = rangeCount <= 1;
        rangeControl.innerHTML = Array.from({ length: rangeCount }, (_, i) => {
            const first = season.episodes[i * 50];
            const lastIndex = Math.min((i + 1) * 50, season.episodes.length) - 1;
            const last = season.episodes[lastIndex];
            return `<button type="button" class="modal-episode-range" data-range="${i}" aria-pressed="${i === rangeIndex}">${Number(first.episodeNo || i * 50 + 1)}–${Number(last.episodeNo || lastIndex + 1)}</button>`;
        }).join('');
        rangeControl.querySelectorAll('button').forEach(button => button.onclick = () => {
            episodeRanges.set(rangeKey, Number(button.dataset.range));
            saveModalUi({ rangeKey, rangeIndex: Number(button.dataset.range) });
            renderSeason(season.seasonNo, season._uid || '');
            list.scrollTop = 0;
            rangeControl.querySelector(`[data-range="${button.dataset.range}"]`)?.focus({ preventScroll: true });
        });
        let orderButton = root.querySelector('.modal-episode-order');
        if (!orderButton) {
            orderButton = document.createElement('button');
            orderButton.type = 'button';
            orderButton.className = 'modal-episode-range modal-episode-order';
            list.before(orderButton);
        }
        orderButton.textContent = descendingEpisodes ? '↓ Descending' : '↑ Ascending';
        orderButton.setAttribute('aria-label', 'Descending episode order');
        orderButton.setAttribute('aria-pressed', String(descendingEpisodes));
        orderButton.onclick = () => {
            descendingEpisodes = !descendingEpisodes;
            saveModalUi();
            renderSeason(season.seasonNo, season._uid || '');
            list.scrollTop = 0;
        };
        const episodesToRender = season.episodes.slice(rangeStart, rangeStart + 50);
        if (descendingEpisodes) episodesToRender.reverse();
        const availableEpisodeNumbers = season.episodes
            .filter((ep) => ep._providerAvailable !== false)
            .map((ep) => Number(ep.episodeNo))
            .filter((ep) => ep > 0);
        const latestAvailableEpisode = Math.max(0, ...availableEpisodeNumbers);
        const isGroupedEpisodeSet = season._isEpisodeGroup === true;
        const latestGroupedSource = isGroupedEpisodeSet
            ? seasons
                .flatMap((part) => part.episodes || [])
                .filter((ep) => ep._providerAvailable !== false)
                .map((ep) => ({
                    season: Number(ep._sourceSeason || 0),
                    episode: Number(ep._sourceEpisode || 0),
                }))
                .filter((value) => value.season > 0 && value.episode > 0)
                .sort((a, b) => b.season - a.season || b.episode - a.episode)[0]
            : null;
        // For normal shows, calculate the latest released episode across the
        // entire series, not just the currently selected season. Otherwise
        // every season's final episode receives a New badge.
        const latestSeriesSource = !isGroupedEpisodeSet
            ? seasons
                .flatMap((entry) => (entry.episodes || [])
                    .filter((ep) => ep._providerAvailable !== false)
                    .map((ep) => ({
                        season: Number(entry.seasonNo || 0),
                        episode: Number(ep.episodeNo || 0),
                    })))
                .filter((value) => value.season > 0 && value.episode > 0)
                .sort((a, b) => b.season - a.season || b.episode - a.episode)[0]
            : null;
        list.__episodeContext = { season, latestAvailableEpisode };
        list.innerHTML = episodesToRender.map((ep, idx) => {
            const episodeNo = Number(ep.episodeNo || rangeStart + idx + 1);
            const modalPlaybackProvider = String(
                selectedProvider !== 'tmdb' ? selectedProvider : (provider || 'play4u'),
            ).trim().toLowerCase();
            // Play4u's own catalog is authoritative here. TMDB air dates can
            // lag or be incorrect for newly indexed episodes, so they must
            // never independently mark an episode as unreleased.
            const isProviderUnavailable = modalPlaybackProvider === 'play4u' &&
                ep._providerAvailable === false;
            const isLatestReleasedEpisode = modalPlaybackProvider === 'play4u' &&
                season._providerAvailabilityResolved === true &&
                ep._providerAvailable !== false &&
                (isGroupedEpisodeSet
                    ? Number(ep._sourceSeason || 0) === latestGroupedSource?.season &&
                        Number(ep._sourceEpisode || 0) === latestGroupedSource?.episode
                    : Number(season.seasonNo || 0) === latestSeriesSource?.season &&
                        episodeNo === latestSeriesSource?.episode);
            const episodeId = String(ep.id || ep.episodeId || '').trim();
            const absoluteEpisodeNo = getModalEpisodeAbsoluteNo(seasons, season.seasonNo, episodeNo);
            const activeProviderRaw = selectedProvider === 'tmdb' ? provider : selectedProvider;
            const activeProvider = modalAnimeLike && String(activeProviderRaw || '').trim().toLowerCase() !== 'animesalt'
                ? ''
                : activeProviderRaw;
            const keys = getModalEpisodeKeys({
                provider: activeProvider,
                seasonKey: season.seasonKey,
                episodeId,
                seasonNo: season.seasonNo,
                episodeNo,
                absoluteEpisodeNo,
                seasonTitle: season.seasonTitle,
            });
            const progressInfo = getBestModalEpisodeProgress(state.progress, keys);
            const percent = Math.max(0, Math.min(100, Number(progressInfo.percent || 0)));
            const isWatched = keys.some((key) => state.watched.has(key)) || percent >= 99.5;
            const isCurrentlyWatching = !isWatched && isModalCurrentlyWatchingEpisode(
                continueEntry, season.seasonNo, episodeNo, progressInfo, season.seasonTitle
            );
            const cachedSeasonDetails = modalSeasonEpisodeDetailCache.get(
                getModalSeasonCacheKey(id, season.seasonNo)
            );
            const hydratedEpisode = extractModalSeasonEpisodes(cachedSeasonDetails, season.seasonNo)
                .find((entry) => getModalEpisodeNumber(entry, 0) === episodeNo);
            const title = hydratedEpisode
                ? getModalEpisodeTitle({ title: hydratedEpisode.name || hydratedEpisode.title }, episodeNo)
                : getModalEpisodeTitle(ep, episodeNo);
            const desc = String(ep.description || ep.overview || ep.summary || '').trim();
            const thumb = getModalEpisodeImage(ep, season.seasonImage || modalFallbackImage);
            const resumeTime = getModalResumeTime(progressInfo);
            const safeSeasonTitle = Number(season.seasonNo) > 0
                ? (season._isEpisodeGroup
                    ? (String(season.seasonTitle || '').trim() || `Part ${season.seasonNo}`)
                    : `Season ${season.seasonNo}`)
                : (String(season.seasonTitle || '').trim() || 'Specials');

            const params = new URLSearchParams();
            const providerRouteId = String(ep.providerEpisodeId || ep.providerUrl || '');
            const providerRouteMatch = providerRouteId.match(/\/s-0*(\d+)\/ep-0*(\d+)/i);
            const routeSeasonNo = season._isEpisodeGroup
                ? Number(season.seasonNo)
                : providerRouteMatch
                ? Number(providerRouteMatch[1])
                : (ep._sourceSeason > 0 ? ep._sourceSeason : season.seasonNo);
            const routeEpisodeNo = season._isEpisodeGroup
                ? episodeNo
                : providerRouteMatch
                ? Number(providerRouteMatch[2])
                : (ep._sourceEpisode > 0 ? ep._sourceEpisode : episodeNo);
            params.set('id', String(id || ''));
            params.set('type', 'tv');
            params.set('apiSource', String(apiSource || ''));
            params.set('season', String(routeSeasonNo));
            params.set('episode', String(routeEpisodeNo));
            params.set('resume', '0');
            params.set('t', String(resumeTime));
            if (activeProvider && selectedProvider !== 'tmdb') {
                params.set('provider', String(activeProvider));
            } else if (provider) {
                const fallbackProvider = String(provider || '').trim().toLowerCase();
                if (!modalAnimeLike || fallbackProvider === 'animesalt') {
                    params.set('provider', String(provider));
                }
            }
            params.set('seasonTitle', safeSeasonTitle);
            if (season.seasonKey) params.set('seasonKey', season.seasonKey);
            // Play4u requires its provider episode URL/ID to resolve the
            // correct stream. Falling back to the TMDB-style id
            // (e.g. 66732-s1e4) can silently resolve to episode 1.
            const playbackEpisodeId = String(
                ep.providerEpisodeId ||
                ep.providerUrl ||
                (season._isEpisodeGroup ? '' : episodeId) ||
                ''
            ).trim();
            if (playbackEpisodeId) params.set('episodeId', playbackEpisodeId);
            // Grouped TV Parts already have provider-local season/episode
            // coordinates. Passing the cumulative absolute number makes the
            // player resolve the click against the saved episode instead.
            if (absoluteEpisodeNo > 0 && !season._isEpisodeGroup) {
                params.set('absoluteEpisode', String(absoluteEpisodeNo));
            }

            return `
                <button type="button"
                        class="modal-episode-item ${isWatched ? 'watched' : ''} ${isCurrentlyWatching ? 'currently-watching' : ''} ${isProviderUnavailable ? 'modal-episode-unreleased' : ''}"
                        data-unreleased="${isProviderUnavailable ? 'true' : 'false'}"
                        data-watch-url="/player?${escapeModalHtml(params.toString())}">
                    <div class="modal-episode-thumb ${thumb ? '' : 'no-thumb'}">
                        ${thumb ? `<img src="${escapeModalHtml(thumb)}" alt="" loading="lazy"
                             onerror="this.parentElement.classList.add('no-thumb'); this.remove(); this.parentElement.insertAdjacentHTML('beforeend', '<span>${episodeNo}</span>');">` : `<span>${episodeNo}</span>`}
                        ${isLatestReleasedEpisode ? '<span class="modal-episode-new-badge">New</span>' : ''}
                    </div>
                    <div class="modal-episode-copy">
                        <div class="modal-episode-row">
                            <span class="modal-episode-number">E${episodeNo}</span>
                            <strong>${escapeModalHtml(title)}</strong>
                            ${isProviderUnavailable ? '<span class="modal-episode-unreleased-label">Not released yet</span>' : ''}
                            ${selectedProvider === 'tmdb' ? renderEpisodeRatingBadge(ep._tmdbRating) : ''}
                            ${isCurrentlyWatching ? '<span class="modal-episode-current">Currently watching</span>' : ''}
                            ${isWatched ? '<span class="modal-episode-seen">Seen</span>' : ''}
                        </div>
                        ${desc ? `<p>${escapeModalHtml(desc)}</p>` : ''}
                        <div class="modal-episode-progress" aria-label="${Math.round(percent)}% watched">
                            <span style="width:${percent}%"></span>
                        </div>
                    </div>
                    <i class="fa-solid fa-play modal-episode-play" aria-hidden="true"></i>
                </button>
            `;
        }).join('');

        if (shouldCenterCurrentEpisode) {
            shouldCenterCurrentEpisode = false;
            requestAnimationFrame(() => {
                list.querySelector('.currently-watching')?.scrollIntoView({
                    block: 'center',
                    behavior: 'auto',
                });
            });
        }

        // Delegate the navigation from the list so it remains reliable when
        // season/range rendering replaces the episode buttons asynchronously.
        // Using closest() also makes clicks on the thumbnail, title, and play
        // icon behave identically.
        if (!list.__episodeNavigationBound) {
            list.addEventListener('click', (event) => {
                const btn = event.target?.closest?.('.modal-episode-item');
                if (!btn || !list.contains(btn)) return;
                const url = btn.getAttribute('data-watch-url');
                if (!url) return;
                event.preventDefault();
                event.stopPropagation();
                if (btn.dataset.unreleased === 'true') {
                    const episodeNo = Number(btn.querySelector('.modal-episode-number')?.textContent?.replace(/\D/g, '') || 0);
                    const context = list.__episodeContext || {};
                    const currentSeason = context.season || season;
                    const ep = currentSeason.episodes.find((entry) => Number(entry.episodeNo) === episodeNo);
                    showModalUnreleasedEpisode(currentSeason.seasonNo, episodeNo, context.latestAvailableEpisode || latestAvailableEpisode, getModalEpisodeImage(ep, currentSeason.seasonImage || modalFallbackImage));
                    return;
                }
                try {
                    sessionStorage.setItem('streamverse_playback_return', JSON.stringify({
                        url: window.location.href,
                        savedAt: Date.now(),
                    }));
                } catch (_) {}
                window.location.assign(url);
            });
            list.__episodeNavigationBound = true;
        }

        const namespace = window.StreamVerseStorage.namespace(movie);
        const hasTmdbIdentity = namespace === 'tmdb' || (namespace === 'legacy' &&
            season.episodes.some(ep => String(ep.id || '') === `${id}-s${season.seasonNo}e${ep.episodeNo}`));
        const shouldHydrateTmdbEpisodes =
            selectedProvider === 'tmdb' ||
            String(selectedProvider || '').toLowerCase() === 'play4u';
        const numericTmdbId = /^\d+$/.test(String(id || '').trim());
        if (shouldHydrateTmdbEpisodes && (hasTmdbIdentity || numericTmdbId) &&
            !season._modalHydrated && !season._modalHydrating) {
            season._modalHydrating = true;
            hydrateModalSeasonEpisodeDetails(id, season).then((changed) => {
                season._modalHydrating = false;
                if (changed && Number(selectedSeasonNo) === Number(season.seasonNo)) {
                    if (selectedSeasonUid && String(selectedSeasonUid) === String(season._uid || '')) {
                        renderSeason(season.seasonNo, season._uid || '');
                    } else if (Number(selectedSeasonNo) === Number(season.seasonNo)) {
                        renderSeason(season.seasonNo);
                    }
                }
            }).catch(() => {
                season._modalHydrating = false;
            });
        }
    };

rebuildSeasonMenu();
    fetchModalHdstreamBonusSeason(movie, id).then((bonusSeasons) => {
        const list = Array.isArray(bonusSeasons) ? bonusSeasons : (bonusSeasons ? [bonusSeasons] : []);
        if (!list.length) return;
        const existingNames = new Set(seasons.map((season) => String(season.seasonTitle || '').trim().toLowerCase()));
        let added = false;
        list.forEach((bonusSeason) => {
            const name = String(bonusSeason?.seasonTitle || '').trim().toLowerCase();
            if (existingNames.has(name)) return;
            seasons.push(bonusSeason);
            existingNames.add(name);
            added = true;
        });
        if (added) {
            seasons.sort((a, b) => Number(a.seasonNo) - Number(b.seasonNo));
            rebuildSeasonMenu();
            if (resumeSeasonTitle && normalizeTmdbId(id) !== '71446') {
                const resumed = seasons.find((season) =>
                    normalizeModalTitleForMatch(season.seasonTitle) === normalizeModalTitleForMatch(resumeSeasonTitle)
                );
                if (resumed) renderSeason(resumed.seasonNo, resumed._uid);
            }
        }
    }).catch(() => {});

    select.addEventListener('click', (event) => {
        event.stopPropagation();
        setDropdownOpen(!dropdown.classList.contains('open'));
    });

    rebuildSeasonMenu();

    providerSelect?.addEventListener('click', (event) => {
        event.stopPropagation();
        setProviderDropdownOpen(!providerDropdown?.classList.contains('open'));
        setDropdownOpen(false);
    });

    providerMenu?.querySelectorAll('.modal-provider-option').forEach((option) => {
        option.addEventListener('click', async (event) => {
            event.stopPropagation();
            selectedProvider = String(option.dataset.provider || 'tmdb').trim().toLowerCase() || 'tmdb';
            syncProviderSelection();
            let providerMovie = movie;
            if (selectedProvider !== 'tmdb') {
                list.innerHTML = '<div class="similar-loading">Loading provider episodes...</div>';
                try {
                    providerMovie = await fetchDetails(id, type, selectedProvider);
                } catch (_) {
                    providerMovie = movie;
                }
            }
            seasons = normalizeModalTvSeasons(providerMovie, { preferProviderEpisodes: selectedProvider !== 'tmdb' });
            if (!seasons.length) {
                seasons = normalizeModalTvSeasons(movie, { preferProviderEpisodes: false });
            }
if (!seasons.length) {
                setProviderDropdownOpen(false);
                return;
            }
            selectedSeasonNo = Number(seasons.find((season) => Number(season.seasonNo) === 1)?.seasonNo ?? seasons[0]?.seasonNo ?? 1);
            selectedSeasonUid = String(seasons.find((season) => Number(season.seasonNo) === 1)?._uid || seasons[0]?._uid || '');
            rebuildSeasonMenu();
            renderSeason(selectedSeasonNo, selectedSeasonUid);
            setProviderDropdownOpen(false);
        });
    });

    document.addEventListener('click', (event) => {
        if (!dropdown.contains(event.target)) setDropdownOpen(false);
        if (providerDropdown && !providerDropdown.contains(event.target)) setProviderDropdownOpen(false);
    });

    dropdown.addEventListener('keydown', (event) => {
        if (event.key === 'Escape') {
            setDropdownOpen(false);
            select.focus();
        }
    });

    providerDropdown?.addEventListener('keydown', (event) => {
        if (event.key === 'Escape') {
            setProviderDropdownOpen(false);
            providerSelect?.focus();
        }
    });

    syncProviderSelection();
    if (normalizeTmdbId(id) === '71446' && continueEntry?.episodeId) {
        const match = String(continueEntry.episodeId).match(/s(\d+)e(\d+)/i);
        if (match) {
            const ps = Number(match[1]);
            const pe = Number(match[2]);
            const part = ps === 3 ? 5 : (ps === 2 ? (pe > 8 ? 4 : 3) : (ps === 1 && pe > 13 ? 2 : 1));
            const canonical = seasons.find((s) => Number(s.seasonNo) === part);
            if (canonical) {
                selectedSeasonNo = part;
                selectedSeasonUid = String(canonical._uid || '');
            }
        }
    }
    renderSeason(selectedSeasonNo);

    // The details payload can contain only TMDB's episode metadata.  When the
    // card was opened from a resolved provider (for example Play4u), hydrate
    // the modal with that provider's episode IDs as well; otherwise only the
    // currently selected episode may resolve in the player.
    const initialProvider = (['', 'local', 'tmdb'].includes(String(provider || '').trim().toLowerCase())
        ? (!isModalAnimeLike(movie) && String(type).toLowerCase() === 'tv' ? 'play4u' : '')
        : String(provider || '').trim().toLowerCase()) ||
        (!isModalAnimeLike(movie) && String(type).toLowerCase() === 'tv' ? 'play4u' : '');
    if (initialProvider && initialProvider !== 'tmdb') {
        const tmdbSeasons = seasons;
        {
            list.innerHTML = '<div class="similar-loading">Loading provider episodes...</div>';
            fetchDetails(id, type, initialProvider).then((providerMovie) => {
                const providerSeasons = normalizeModalTvSeasons(providerMovie, { preferProviderEpisodes: true });
                if (!providerSeasons.length) return;
                // Keep TMDB's fresh titles, images, dates, and descriptions,
                // while borrowing provider episode IDs/URLs needed for
                // playback. Provider feeds often label newly added episodes
                // only as "Episode 102".
                // Keep every TMDB episode visible, but attach Play4u's
                // playback identity only where that episode is published.
                // This lets the card modal show future episodes instead of
                // silently shrinking the list to the provider catalog.
                const providerBySeason = new Map(providerSeasons.map((season) => [
                    Number(season.seasonNo),
                    season,
                ]));
                // Some provider responses are flattened and label every row
                // as Season 1 even though the Play4u URL contains the real
                // season number. Re-bucket those rows from the URL first.
                providerSeasons.flatMap((season) => season.episodes || []).forEach((episode) => {
                    const rawId = String(episode?.id || episode?.url || episode?.episodeId || '');
                    const urlMatch = rawId.match(/\/s-0*(\d+)\/ep-0*(\d+)/i);
                    if (!urlMatch) return;
                    const seasonNo = Number(urlMatch[1]);
                    if (!providerBySeason.has(seasonNo)) {
                        providerBySeason.set(seasonNo, { seasonNo, episodes: [] });
                    }
                    providerBySeason.get(seasonNo).episodes.push(episode);
                });
                seasons = tmdbSeasons.map((tmdbSeason) => {
                    const providerSeason = providerBySeason.get(Number(tmdbSeason.seasonNo));
                    const providerByEpisode = new Map(
                        (providerSeason?.episodes || []).map((episode) => {
                            const rawId = String(episode?.id || episode?.url || episode?.episodeId || '');
                            const urlMatch = rawId.match(/\/s-0*(\d+)\/ep-0*(\d+)/i);
                            const episodeNo = urlMatch
                                ? Number(urlMatch[2])
                                : Number(episode.episodeNo);
                            return [episodeNo, episode];
                        }),
                    );
                    return {
                        ...tmdbSeason,
                        _providerAvailabilityResolved: true,
                        seasonKey: providerSeason?.seasonKey || tmdbSeason.seasonKey,
                        episodes: (tmdbSeason.episodes || []).map((tmdbEpisode) => {
                            const episodeNo = Number(tmdbEpisode.episodeNo);
                            const providerEpisode = providerByEpisode.get(episodeNo);
                            if (!providerEpisode) {
                                return { ...tmdbEpisode, _providerAvailable: false };
                            }
                            const providerTitle = String(providerEpisode.title || providerEpisode.name || '').trim();
                            const genericProviderTitle = /^(?:episode|ep\.?)\s*\d+$/i.test(providerTitle);
                            const isGroupedPart = tmdbSeason._isEpisodeGroup === true;
                            return {
                                ...tmdbEpisode,
                                ...(isGroupedPart ? {
                                    providerEpisodeId: providerEpisode.id || providerEpisode.episodeId || providerEpisode.url,
                                    providerUrl: providerEpisode.url || providerEpisode.id,
                                } : providerEpisode),
                                _providerAvailable: true,
                                ...(!isGroupedPart && genericProviderTitle ? {
                                    title: tmdbEpisode.title || tmdbEpisode.name,
                                    name: tmdbEpisode.name || tmdbEpisode.title,
                                } : {}),
                                image: tmdbEpisode._tmdbGroupImage ||
                                    tmdbEpisode.image ||
                                    tmdbEpisode.still_path ||
                                    providerEpisode.image,
                                overview: tmdbEpisode.overview || tmdbEpisode.description || providerEpisode.overview,
                            };
                        }),
                    };
                });
                selectedSeasonNo = Number(seasons.find((s) => Number(s.seasonNo) === Number(selectedSeasonNo))?.seasonNo || seasons[0].seasonNo);
                selectedSeasonUid = String(seasons.find((s) => Number(s.seasonNo) === selectedSeasonNo)?._uid || '');
                rebuildSeasonMenu();
                renderSeason(selectedSeasonNo, selectedSeasonUid);
            }).catch(() => renderSeason(selectedSeasonNo, selectedSeasonUid));
        }
    }
}

function getMovieReleaseDate(movie = {}) {
    const raw = movie.releaseDate || movie.release_date || movie.first_air_date || '';
    if (!raw) return null;
    const value = String(raw).trim();
    // TMDB date-only values represent a calendar day, not a UTC timestamp.
    const date = /^\d{4}-\d{2}-\d{2}$/.test(value)
        ? new Date(`${value}T00:00:00`)
        : new Date(value);
    return Number.isNaN(date.getTime()) ? null : date;
}

function getReleaseCountdownMarkup(movie = {}, type = 'movie') {
    if (String(type).toLowerCase() !== 'movie') return '';
    const releaseDate = getMovieReleaseDate(movie);
    if (!releaseDate || releaseDate.getTime() <= Date.now()) return '';
    return `
        <div class="release-countdown" data-release-countdown="${releaseDate.getTime()}" role="status">
            <i class="fa-solid fa-clock"></i>
            <span>Releases in <strong class="release-countdown-value">${formatReleaseCountdown(releaseDate.getTime())}</strong></span>
        </div>`;
}

function formatReleaseCountdown(timestamp) {
    const remaining = Math.max(0, Number(timestamp) - Date.now());
    const totalSeconds = Math.floor(remaining / 1000);
    const days = Math.floor(totalSeconds / 86400);
    const hours = Math.floor((totalSeconds % 86400) / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;
    const clock = `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
    return days > 0 ? `${days}d ${clock}` : clock;
}

function updateReleaseCountdowns() {
    document.querySelectorAll('[data-release-countdown]').forEach((element) => {
        const timestamp = Number(element.getAttribute('data-release-countdown'));
        if (!Number.isFinite(timestamp) || timestamp <= Date.now()) {
            element.remove();
            return;
        }
        const value = element.querySelector('.release-countdown-value');
        if (value) value.textContent = formatReleaseCountdown(timestamp);
    });
}

if (!window.__streamVerseReleaseCountdownTimer) {
    window.__streamVerseReleaseCountdownTimer = window.setInterval(updateReleaseCountdowns, 1000);
}

function renderDetailsModal(movie, id, type, provider = '') {
    currentModalMovie = movie;
    const resolvedProvider = getDefaultPlaybackProvider(type, provider || getItemProvider(movie), isModalAnimeLike(movie));
    const isAdded = isInWatchlist(id);
    const title = getTitle(movie);
    const cover = getCover(movie);
    const poster = getPoster(movie);
    const year = getYear(movie);
    const rating = getRating(movie);

    const parseRuntimeMinutes = (value) => {
        if (value == null) return 0;
        if (typeof value === 'number' && Number.isFinite(value)) return Math.max(0, Math.round(value));

        const str = String(value).trim();
        if (!str) return 0;

        // ISO-8601 duration like PT2H10M
        const iso = str.match(/^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/i);
        if (iso) {
            const h = Number(iso[1] || 0);
            const m = Number(iso[2] || 0);
            const s = Number(iso[3] || 0);
            return Math.max(0, (h * 60) + m + (s >= 30 ? 1 : 0));
        }

        // Formats like "2h 10m"
        const hMatch = str.match(/(\d+)\s*h/i);
        const mMatch = str.match(/(\d+)\s*m/i);
        if (hMatch || mMatch) {
            const h = Number(hMatch?.[1] || 0);
            const m = Number(mMatch?.[1] || 0);
            return Math.max(0, (h * 60) + m);
        }

        // Plain number-like strings or "130 min"
        const num = Number((str.match(/\d+/) || [0])[0]);
        return Number.isFinite(num) ? Math.max(0, num) : 0;
    };

    const runtimeVal = parseRuntimeMinutes(
        movie.duration ??
        movie.runtime ??
        movie.runTime ??
        movie.length ??
        movie.tmdbRuntime
    );
    let runtime = 'N/A';
    if (type === 'movie' && runtimeVal > 0) {
        const h = Math.floor(runtimeVal / 60);
        const m = runtimeVal % 60;
        runtime = h > 0 ? `${h}h ${m}m` : `${m}m`;
    } else if (type === 'tv') {
        runtime = `${(movie.totalEpisodes || movie.episodes?.length || 0) || 'N/A'} Episodes`;
    }

    const genresList = Array.isArray(movie.genres) ? movie.genres : (movie.genres || 'N/A').split(',').map(g => g.trim());
    const desc = movie.description || movie.overview || 'No overview available.';

    // Helper function to check if trailer type is official
    function isOfficialTrailer(trailerObj) {
        if (!trailerObj) return false;
        
        const type = (trailerObj.type || '').toLowerCase().trim();
        const name = (trailerObj.name || '').toLowerCase().trim();
        
        // Check type - exclude known non-official types
        const excludedTypes = ['teaser', 'clip', 'behind the scenes', 'featurette', 'opening credits'];
        if (excludedTypes.some(excluded => type.includes(excluded))) {
            return false;
        }
        
        // Check name for forbidden keywords
        const forbiddenKeywords = ['teaser', 'clip', 'behind', 'scene', 'featurette', 'short', 'sneak', 'peek', 'interview', 'making of'];
        if (forbiddenKeywords.some(keyword => name.includes(keyword))) {
            return false;
        }
        
        // Official trailer should have 'trailer' in type or name OR be a generic name
        if (!type && !name) return true; // If no type/name, give it a chance
        if (type.includes('trailer') || name.includes('official')) return true;
        
        return false;
    }

    // Simplified trailer detection with filtration
    let trailerUrl = null;

    function normalizeTrailerUrl(candidate) {
        if (!candidate) return null;

        if (typeof candidate === 'string') {
            const s = candidate.trim();
            if (!s) return null;
            if (s.includes('youtube.com') || s.includes('youtu.be')) {
                return s.includes('/shorts/') ? null : s;
            }
            // Raw YouTube video id fallback
            if (/^[a-zA-Z0-9_-]{6,}$/.test(s)) {
                return `https://www.youtube.com/watch?v=${s}`;
            }
            return null;
        }

        if (typeof candidate === 'object') {
            const url = candidate.url || candidate.link;
            if (typeof url === 'string' && (url.includes('youtube.com') || url.includes('youtu.be')) && !url.includes('/shorts/')) {
                return url;
            }

            const idOrKey = candidate.id || candidate.key || candidate.youtubeId || candidate.videoId;
            if (typeof idOrKey === 'string' && idOrKey.length >= 6) {
                return `https://www.youtube.com/watch?v=${idOrKey}`;
            }
        }

        return null;
    }

    // Priority 1: direct trailer field
    if (movie.trailer) {
        if (typeof movie.trailer === 'string') {
            trailerUrl = normalizeTrailerUrl(movie.trailer);
        } else if (typeof movie.trailer === 'object' && !Array.isArray(movie.trailer)) {
            if (isOfficialTrailer(movie.trailer) || !movie.trailer.type) {
                trailerUrl = normalizeTrailerUrl(movie.trailer);
            }
        } else if (Array.isArray(movie.trailer) && movie.trailer.length > 0) {
            for (const t of movie.trailer) {
                if (t && typeof t === 'object' && (isOfficialTrailer(t) || !t.type)) {
                    trailerUrl = normalizeTrailerUrl(t);
                    if (trailerUrl) break;
                }
            }
        }
    }

    // Priority 2: TMDB-style videos payload fallback
    if (!trailerUrl && Array.isArray(movie.videos?.results)) {
        for (const v of movie.videos.results) {
            if (!v || typeof v !== 'object') continue;
            if (!isOfficialTrailer(v) && (v.type || '').toLowerCase() !== 'trailer') continue;
            trailerUrl = normalizeTrailerUrl(v);
            if (trailerUrl) break;
        }
    }

    // Priority 2b: if the API only returned teasers/clips but they still point to
    // YouTube, keep the trailer affordance available instead of hiding it entirely.
    if (!trailerUrl && Array.isArray(movie.videos?.results)) {
        const videoCandidates = movie.videos.results
            .filter(v => v && typeof v === 'object')
            .filter(v => String(v.site || '').toLowerCase() === 'youtube' || v.key || v.youtubeId || v.videoId || v.url)
            .sort((a, b) => {
                const score = (v) => {
                    const type = String(v.type || '').toLowerCase();
                    const name = String(v.name || '').toLowerCase();
                    return (
                        (type.includes('trailer') ? 40 : 0) +
                        (name.includes('trailer') ? 30 : 0) +
                        (name.includes('official') ? 20 : 0) -
                        (type.includes('clip') || name.includes('clip') ? 25 : 0)
                    );
                };
                return score(b) - score(a);
            });

        for (const v of videoCandidates) {
            trailerUrl = normalizeTrailerUrl(v);
            if (trailerUrl) break;
        }
    }

    // Priority 3: common alternate fields
    if (!trailerUrl) {
        trailerUrl = normalizeTrailerUrl(movie.trailer_url || movie.trailerUrl || movie.youtube_trailer || movie.youtubeTrailer);
    }

    // Priority 4: search fallback only when a YouTube API key is configured.
    // YouTube search embed URLs are unreliable, so do not render a trailer CTA
    // unless playTrailer() can resolve the search to a real video ID first.
    if (!trailerUrl && YOUTUBE_API_KEY) {
        const searchTitle = `${title} ${year !== 'N/A' ? year : ''} official trailer`.replace(/\s+/g, ' ').trim();
        if (searchTitle) {
            trailerUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(searchTitle)}`;
        }
    }
    
    const hasTrailer = Boolean(trailerUrl);
    const safeTrailerUrl = hasTrailer ? encodeURIComponent(trailerUrl) : '';
    const safeCover = encodeURIComponent(cover || '');

    modalBody.innerHTML = `
        <div class="modal-header-container">
            <div class="modal-header-bg ${hasTrailer ? 'trailer-clickable' : ''}" style="--modal-backdrop:url('${cover}');--modal-poster:url('${poster}');background-image:var(--modal-backdrop)" ${hasTrailer ? `id="modal-hero-bg" data-trailer-url="${safeTrailerUrl}" data-cover="${safeCover}"` : ''}>
                <div class="modal-header-overlay-vignette"></div>
                ${hasTrailer ? '<div class="trailer-play-icon"><i class="fa-solid fa-play"></i></div>' : ''}
            </div>
            <div class="modal-trailer-container" id="modal-trailer-container" style="display: none;">
                <iframe id="modal-trailer-iframe" 
                    src="" 
                    frameborder="0" 
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" 
                    allowfullscreen>
                </iframe>
            </div>
            <div class="modal-poster-wrapper">
                <img class="modal-poster" src="${poster}" alt="${title}"
                     onerror="this.src='https://placehold.co/200x300/1a1a2e/e50914?text=No+Poster'">
            </div>
        </div>
        
        <div class="modal-content-details">
            <div class="modal-main-info">
                <h2 class="modal-title">${title}</h2>
                
                <div class="modal-meta-pills">
                    <span class="meta-pill rating-pill"><i class="fa-solid fa-star"></i> ${rating}</span>
                    <span class="meta-pill runtime-meta-pill ${type === 'movie' ? '' : 'episode-count-meta-pill'}">
                        <i class="fa-solid fa-${type === 'movie' ? 'clock' : 'tv'}"></i><span class="episode-count-label">${runtime}</span>
                    </span>
                    <span class="meta-pill year-meta-pill">
                        <i class="fa-solid fa-calendar-days"></i> ${year}
                    </span>
                </div>

                <div class="modal-genres">
                    ${genresList.map(g => {
                        const info = getGenreInfo(g);
                        return `<span class="genre-pill" style="border-color:${info.color}33; background:rgba(255,255,255,0.03)">
                                    <i class="fa-solid ${info.icon}" style="color:${info.color}"></i> ${g}
                                </span>`;
                    }).join('')}
                </div>
                
                <div class="modal-action-buttons">
                    ${getReleaseCountdownMarkup(movie, type) || `
                    <button class="btn btn-watch-now" onclick="watchNow('${id}','${type}', '${resolvedProvider}', ${isModalAnimeLike(movie) ? 'true' : 'false'})">
                        <i class="fa-solid fa-play"></i> Watch Now
                    </button>`}
                    <button id="modal-watchlist-btn" class="btn btn-list ${isAdded ? 'btn-in-list' : 'btn-add-list'}" 
                            onclick="handleWatchlistToggle('${id}', '${type}', '${resolvedProvider}')">
                        <i class="fa-solid fa-${isAdded ? 'check' : 'plus'}"></i> ${isAdded ? 'In Your List' : 'Add to List'}
                    </button>
                    <button id="modal-share-btn" class="btn btn-list btn-share" type="button" aria-label="Share" title="Share" onclick="copyMovieShareUrl()">
                        <i class="fa-solid fa-share-nodes"></i>
                    </button>
                </div>

                <div class="modal-description-section">
                    <div class="modal-desc-container">
                        <p id="modal-desc-text" class="modal-desc ${desc.length > 200 ? 'truncated' : ''}">${desc}</p>
                        ${desc.length > 200 ? `
                        <div id="desc-toggle-btn" class="description-more" onclick="toggleDescription()">
                           Read More <i class="fa-solid fa-chevron-down"></i>
                        </div>` : ''}
                    </div>
                </div>

                ${buildModalTvEpisodesSection(movie, id, type, resolvedProvider)}

                <div class="modal-similar-section">
                    <h3 class="similar-title">Similar Finds</h3>
                    <div id="similar-movies-grid" class="movie-grid">
                        <div class="similar-loading">Loading similar movies...</div>
                    </div>
                </div>
            </div>
        </div>
    `;

    if (hasTrailer) {
        const trailerTrigger = document.getElementById('modal-hero-bg');
        if (trailerTrigger) {
            trailerTrigger.addEventListener('click', () => {
                const encodedTrailer = trailerTrigger.getAttribute('data-trailer-url') || '';
                const encodedCover = trailerTrigger.getAttribute('data-cover') || '';
                const decodedTrailer = decodeURIComponent(encodedTrailer);
                const decodedCover = decodeURIComponent(encodedCover);
                playTrailer(decodedTrailer, decodedCover);
            });
            // Respect the user's saved preference and open the trailer when
            // the details modal appears, instead of requiring a second click.
            try {
                const preferences = JSON.parse(localStorage.getItem('streamverse:customization') || '{}');
                if (preferences.autoplay === true) {
                    const decodedTrailer = decodeURIComponent(trailerTrigger.getAttribute('data-trailer-url') || '');
                    const decodedCover = decodeURIComponent(trailerTrigger.getAttribute('data-cover') || '');
                    setTimeout(() => playTrailer(decodedTrailer, decodedCover), 350);
                }
            } catch (_) { /* keep normal click-to-play behavior */ }
        }
    }

    // Check if description actually needs a "More" button
    setTimeout(() => {
        const descEl = document.getElementById('modal-desc-text');
        const toggleBtn = document.getElementById('desc-toggle-btn');
        if (descEl && toggleBtn) {
            // If the actual height is less than or equal to the visible height (clamped),
            // it means no truncation is occurring.
            if (descEl.scrollHeight <= descEl.offsetHeight + 2) {
                toggleBtn.style.display = 'none';
                descEl.classList.remove('truncated');
            }
        }
    }, 100);

    initModalTvEpisodes(movie, id, type, resolvedProvider);

    // Load similar movies by shared genre with the clicked item.
    fetchSimilar(id, type, provider, movie).then(similarMovies => {
        const grid = document.getElementById('similar-movies-grid');
        if (!grid) return;

        const visibleSimilarMovies = (similarMovies || []).filter(hasPositiveRating);

        if (visibleSimilarMovies.length === 0) {
            grid.innerHTML = '<div class="no-similar">No similar movies found</div>';
            return;
        }

        // Initially show 6, then reveal 6 more per click.
        let showCount = 6;
        const totalCount = visibleSimilarMovies.length;

        function renderSimilarGrid(count) {
            const moviesToShow = visibleSimilarMovies.slice(0, count);
            // Similar Finds should use the same card renderer as every other
            // homepage section so badges, ratings, metadata, and card sizing
            // stay consistent.
            grid.innerHTML = '';
            displayGrid(moviesToShow, grid);
            if (count < totalCount) {
                grid.insertAdjacentHTML('beforeend', `<button id="similar-more-btn" class="similar-more-btn" onclick="showMoreSimilar(${count}, ${totalCount})">More...</button>`);
            }
            return;

            grid.innerHTML = moviesToShow.map(movie => {
                const title = getTitle(movie);
                const poster = getPoster(movie);
                const year = getYear(movie);
                const rating = getRating(movie);
                const ratingNum = Math.max(0, Math.min(10, Number(rating) || 0));
                const ratingProgress = Math.round(ratingNum * 10);
                const movieId = getCanonicalTmdbId(movie, movie.id);
                const movieType = inferMediaType(movie, type);
                const movieProvider = getItemProvider(movie);
                
                // Check for continue watching data to show season/episode info
                let seasonEpisodeBadge = '';
                if (movieType === 'tv') {
                    const continueWatchingRaw = localStorage.getItem('sv_continue_watching');
                    if (continueWatchingRaw) {
                        try {
                            const continueWatchingItems = JSON.parse(continueWatchingRaw);
                            const watchedItem = continueWatchingItems.find(cw => 
                                window.StreamVerseStorage.sameWork(cw, { id: movieId, type: 'tv', namespace: 'tmdb' })
                            );
                            if (watchedItem) {
                                const seasonInfo = resolveContinueSeasonInfo(watchedItem);
                                const seasonNo = seasonInfo.seasonNo;
                                const episodeNo = Number(watchedItem.episodeNo || watchedItem.episode || 1);
                                seasonEpisodeBadge = seasonInfo.isSpecial
                                    ? `<span class="similar-type-badge tv-meta-pill">Special EP${episodeNo}</span>`
                                    : `<span class="similar-type-badge tv-meta-pill">S${seasonNo}E${episodeNo}</span>`;
                            } else {
                                seasonEpisodeBadge = `<span class="similar-type-badge tv-meta-pill">TV</span>`;
                            }
                        } catch (e) {
                            seasonEpisodeBadge = `<span class="similar-type-badge tv-meta-pill">TV</span>`;
                        }
                    } else {
                        seasonEpisodeBadge = `<span class="similar-type-badge tv-meta-pill">TV</span>`;
                    }
                } else {
                    seasonEpisodeBadge = `<span class="similar-type-badge movie-meta-pill">MOVIE</span>`;
                }

                return `
                        <div class="movie-card" onclick="openDetails('${movieId}', '${movieType}', '${movieProvider}', null, true)">
                        <img src="${poster}" alt="${title}" onerror="this.src='https://placehold.co/200x300/1a1a2e/e50914?text=No+Poster'">
                        <span class="quality-badge">HD</span>
                        <div class="similar-rating-ring" style="--rating-progress:${ratingProgress}">
                            <span><i class="fa-solid fa-star rating"></i> ${rating}</span>
                        </div>
                        ${seasonEpisodeBadge}
                        <div class="similar-badge-meta">
                            <span class="similar-year-badge">${year}</span>
                        </div>
                        <div class="movie-card-info">
                            <h3 class="movie-card-title">${title}</h3>
                            <div class="movie-card-meta">
                                <span>${year}</span>
                                <span><i class="fa-solid fa-star rating"></i> ${rating}</span>
                            </div>
                        </div>
                    </div>
                `;
            }).join('');

            // Add "More..." button if there are more movies
            if (count < totalCount) {
                grid.innerHTML += `<button id="similar-more-btn" class="similar-more-btn" onclick="showMoreSimilar(${count}, ${totalCount})">More...</button>`;
            }
        }

        // Initially show 6
        renderSimilarGrid(showCount);

        // Make showMoreSimilar available globally
        window.showMoreSimilar = function(currentCount, total) {
            const nextCount = Math.min(total, Number(currentCount || 0) + 6);
            showCount = nextCount;
            renderSimilarGrid(showCount);
        };
    }).catch(() => {
        const grid = document.getElementById('similar-movies-grid');
        if (grid) grid.innerHTML = '<div class="no-similar">Failed to load similar movies</div>';
    });
}

// ------------------ FETCH TRENDING -----------------------------------------
async function hydrateHeroArtwork(items) {
    const candidates = Array.isArray(items) ? items.slice(0, 5) : [];
    const hydrated = await Promise.all(candidates.map(async (item) => {
        const id = getCanonicalTmdbId(item, item?.id);
        if (!id) return item;
        try {
            const type = getType(item);
            const details = await fetchJsonWithFallback(`/info/${encodeURIComponent(id)}?type=${type}`);
            const backdrop = details?.backdrop_path || details?.backdropPath ||
                details?.backdrop || details?.cover ||
                details?.backdropUrl;
            // The local metadata route has returned `image` for both poster
            // and backdrop in older responses. Prefer the explicit TMDB
            // poster fields so portrait hero mode never accidentally uses a
            // landscape image.
            const poster = details?.poster_path || details?.posterPath ||
                details?.poster || details?.posterUrl ||
                details?.tmdbPoster || details?.image;
            return {
                ...item,
                ...(backdrop ? { tmdbBackdrop: backdrop, cover: backdrop } : {}),
                ...(poster ? { tmdbPoster: poster, image: poster } : {}),
            };
        } catch (_) {
            return item;
        }
    }));
    return hydrated;
}

async function fetchTrending() {
    const cacheKey = 'trending:all:day';
    try {
        const cached = readCache(cacheKey);
        if (cached?.results?.length) {
            const cachedItems = (cached.results || [])
                .filter(item => hasUsableMediaId(item) && hasPositiveRating(item))
                .slice(0, 12);
            heroItems = cachedItems;
            if (heroItems.length && typeof displayHero === 'function') {
                displayHero(heroItems[0]);
                startHeroRotation();
            }
            displayGrid(cachedItems, trendingGrid);
            hydrateHeroArtwork(cachedItems).then((hydrated) => {
                if (hydrated?.length) {
                    heroItems = hydrated;
                    displayHero(hydrated[0]);
                    startHeroRotation();
                }
            }).catch(() => { });
        }

        // Explicitly using the full path to ensure we hit the meta/tmdb trending
        const data = await fetchJsonWithFallback('/trending');
        writeCache(cacheKey, data);
        const items = (data.results || [])
            .filter(item => hasUsableMediaId(item) && hasPositiveRating(item))
            .slice(0, 12);
        if (!items.length) return true;

        heroItems = items;
        if (heroItems.length) {
            displayHero(heroItems[0]);
            startHeroRotation();
        }
        displayGrid(items, trendingGrid);
        hydrateHeroArtwork(items).then((hydrated) => {
            if (hydrated?.length) {
                heroItems = hydrated;
                displayHero(hydrated[0]);
                startHeroRotation();
            }
        }).catch(() => { });
        return true;
    } catch (err) {
        console.error('Trending error:', err?.message || err);
        return false;
    }
}

// ------------------ FETCH SECTION ------------------------------------------
async function fetchSection(type, grid, mediaType, timePeriod = 'day') {
    if (!grid) return true;
    const cacheKey = `trending:${type}:${timePeriod}`;
    // Explicitly using the full trending path for categories
    const url = `/trending?type=${type}&timePeriod=${timePeriod}`;
    try {
        const cached = readCache(cacheKey);
        if (cached?.results?.length) {
            displayGrid((cached.results || []).slice(0, 12), grid, mediaType);
        }

        const data = await fetchJsonWithFallback(url);
        writeCache(cacheKey, data);
        displayGrid((data.results || []).slice(0, 12), grid, mediaType);
        return true;
    } catch (err) {
        console.error(`Error fetching ${type}:`, err?.message || err);
        return false;
    }
}

// ------------------ ALL MOVIES / TV ---------------------------------------
const allMediaState = {
    items: [],
    page: 0,
    loading: false,
    hasMore: true,
    visibleCount: 24,
};

function makeMediaDedupeKey(item) {
    const type = getType(item) || item?.media_type || item?.type || 'movie';
    return `${type}:${String(item?.id || item?.tmdbId || item?.imdbId || item?.title || item?.name || '').trim()}`;
}

function mergeAllMediaItems(nextItems) {
    const seen = new Set(allMediaState.items.map(makeMediaDedupeKey));
    (Array.isArray(nextItems) ? nextItems : [])
        .filter((item) => hasUsableMediaId(item) && hasPositiveRating(item))
        .forEach((item) => {
            const key = makeMediaDedupeKey(item);
            if (!key || seen.has(key) || homepageFeaturedMediaKeys.has(key)) return;
            seen.add(key);
            allMediaState.items.push(item);
        });
}

function renderAllMediaSection() {
    if (!allMediaGrid) return;
    const visibleItems = allMediaState.items.slice(0, allMediaState.visibleCount);
    if (!visibleItems.length && allMediaState.loading) return;
    displayGrid(visibleItems, allMediaGrid, null);
    if (allMediaMoreBtn) {
        const canReveal = allMediaState.visibleCount < allMediaState.items.length;
        allMediaMoreBtn.style.display = (canReveal || allMediaState.hasMore) ? 'inline-flex' : 'none';
        allMediaMoreBtn.disabled = allMediaState.loading;
        allMediaMoreBtn.innerHTML = allMediaState.loading
            ? '<i class="fa-solid fa-spinner fa-spin"></i> Loading…'
            : '<i class="fa-solid fa-plus"></i> Load More';
    }
}

async function fetchAllMediaPage() {
    if (allMediaState.loading || !allMediaState.hasMore) return true;
    allMediaState.loading = true;
    renderAllMediaSection();
    const nextPage = allMediaState.page + 1;
    try {
        const requestSpecs = [
            { key: `all-media:movie:day:${nextPage}`, path: `/trending?type=movie&timePeriod=day&page=${encodeURIComponent(nextPage)}` },
            { key: `all-media:tv:day:${nextPage}`, path: `/trending?type=tv&timePeriod=day&page=${encodeURIComponent(nextPage)}` },
        ];
        const payloads = await Promise.all(requestSpecs.map(async (spec) => {
            const cached = readCache(spec.key);
            if (cached?.results?.length) return cached;
            const fresh = await fetchJsonWithFallback(spec.path);
            writeCache(spec.key, fresh);
            return fresh;
        }));
        const results = payloads.flatMap((data) => Array.isArray(data?.results) ? data.results : []);
        mergeAllMediaItems(results);
        allMediaState.page = nextPage;
        allMediaState.hasMore = results.length > 0 && nextPage < 10;
        return true;
    } catch (err) {
        console.error('All Movies / TV error:', err?.message || err);
        allMediaState.hasMore = false;
        return false;
    } finally {
        allMediaState.loading = false;
        renderAllMediaSection();
    }
}

async function fetchAllMediaSection() {
    if (!allMediaGrid) return true;
    if (allMediaMoreBtn && !allMediaMoreBtn.dataset.bound) {
        allMediaMoreBtn.dataset.bound = 'true';
        allMediaMoreBtn.addEventListener('click', async () => {
            if (allMediaState.loading) return;
            if (allMediaState.visibleCount < allMediaState.items.length) {
                allMediaState.visibleCount += 24;
                renderAllMediaSection();
                if (allMediaState.hasMore && allMediaState.items.length - allMediaState.visibleCount <= 24) {
                    fetchAllMediaPage().catch((err) => console.error('All Movies / TV preload failed:', err?.message || err));
                }
                return;
            }
            allMediaState.visibleCount += 24;
            renderAllMediaSection();
            await new Promise(resolve => requestAnimationFrame(resolve));
            await fetchAllMediaPage();
        });
    }
    await fetchAllMediaPage();
    if (allMediaState.items.length < allMediaState.visibleCount && allMediaState.hasMore) {
        await fetchAllMediaPage();
    }
    renderAllMediaSection();
    return allMediaState.items.length > 0;
}

// ------------------ FETCH DRAMAS -------------------------------------------
async function fetchDramas() {
    if (!dramasGrid) return true;
    const cacheKey = 'dramacool:popular';
    try {
        const dcBase = BASE_URL.replace('/meta/tmdb', '/movies/dramacool');
        const url = `${dcBase}/popular`;

        const cached = readCache(cacheKey);
        if (cached) {
            const results = cached.results || (Array.isArray(cached) ? cached : []);
            const cachedItems = results.slice(0, 12).map(item => ({
                ...item,
                title: item.title || item.name || 'Untitled Drama',
                image: item.image || item.poster || item.img || item.thumbnail || item.poster_path || '',
                media_type: 'tv',
                provider: 'dramacool'
            }));
            if (cachedItems.length) {
                displayGrid(cachedItems, dramasGrid);
                // Trigger hydration for cached items too
                setTimeout(() => {
                    const cards = dramasGrid.querySelectorAll('.movie-card');
                    cachedItems.forEach((item, idx) => {
                        if (cards[idx]) hydrateGridCard(item, cards[idx]);
                    });
                }, 100);
            }
        }

        const data = await fetchJsonWithFallback(url);
        writeCache(cacheKey, data);

        const results = data.results || (Array.isArray(data) ? data : []);
        const items = results.slice(0, 12).map(item => ({
            ...item,
            title: item.title || item.name || 'Untitled Drama',
            image: item.image || item.poster || item.img || item.thumbnail || item.poster_path || '',
            media_type: 'tv',
            provider: 'dramacool'
        }));
        displayGrid(items, dramasGrid);

        // Hydrate items background
        setTimeout(() => {
            const cards = dramasGrid.querySelectorAll('.movie-card');
            items.forEach((item, idx) => {
                if (cards[idx]) hydrateGridCard(item, cards[idx]);
            });
        }, 200);

        return true;
    } catch (err) {
        console.error('Error fetching dramas:', err?.message || err);
        return false;
    }
}

async function hydrateGridCard(item, card) {
    if (cardHydrationsInFlight.has(card)) return;
    cardHydrationsInFlight.add(card);
    try {
        const img = card.querySelector('img');
        const isBad = (s) => !s || s.includes('placehold.co') || s.includes('No+Image') || s.includes('dramaool.png');
        const normalizeIdentity = (value) => String(value || '')
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, ' ')
            .replace(/\s+/g, ' ')
            .trim();
        const toYearNum = (value) => {
            const n = Number(String(value || '').match(/\d{4}/)?.[0] || 0);
            return Number.isFinite(n) && n > 1800 ? n : 0;
        };
        const isLikelySameTitle = (seed, candidate) => {
            const seedTitle = normalizeIdentity(getTitle(seed));
            const candTitle = normalizeIdentity(getTitle(candidate));
            if (!seedTitle || !candTitle) return false;
            if (seedTitle === candTitle) return true;
            if (seedTitle.includes(candTitle) || candTitle.includes(seedTitle)) return true;
            return false;
        };

        const itemType = getType(item) || item.media_type || 'movie';
        const itemProvider = item.provider || '';
        const seedYear = toYearNum(getYear(item));

        // Fetch provider details and the TMDB fallback together when the card
        // has no usable poster, instead of making the fallback wait in line.
        const needsTmdbDetails = isBad(getPoster(item)) ||
            !getTitle(item) || getTitle(item) === 'Unknown' ||
            !getYear(item) || getYear(item) === 'N/A' ||
            !getRating(item) || getRating(item) === '0.0';
        const detailsPromise = needsTmdbDetails ? fetchDetails(item.id, itemType, itemProvider) : null;
        const tmdbPromise = isBad(getPoster(item))
            ? fetchJsonWithFallback(`/${encodeURIComponent(getTitle(item))}`, 5000).catch(() => null)
            : Promise.resolve(null);
        const [details, tmdbResults] = await Promise.all([detailsPromise, tmdbPromise]);
        const detailsYear = details ? toYearNum(getYear(details)) : 0;
        const detailsIdentityMatches = !!details && isLikelySameTitle(item, details) && (!seedYear || !detailsYear || Math.abs(seedYear - detailsYear) <= 2);
        let poster = details ? getPoster(details) : '';

        if (isBad(poster) && tmdbResults?.results?.length) {
            const bestMatch = tmdbResults.results
                .map((candidate) => {
                    const sameTitle = isLikelySameTitle(item, candidate);
                    const candidateYear = toYearNum(getYear(candidate));
                    const yearDelta = (seedYear && candidateYear) ? Math.abs(seedYear - candidateYear) : 0;
                    const yearScore = (!seedYear || !candidateYear)
                        ? 10
                        : Math.max(0, 40 - (yearDelta * 12));
                    const score = (sameTitle ? 140 : 0) + yearScore + Number(getRating(candidate) || 0);
                    return { candidate, score, sameTitle };
                })
                .sort((a, b) => b.score - a.score)[0];

            if (bestMatch?.sameTitle && bestMatch.score >= 120) {
                const tmdbPoster = getPoster(bestMatch.candidate);
                if (!isBad(tmdbPoster)) poster = tmdbPoster;
            }
        }

        if (img && poster && !isBad(poster)) {
            img.src = poster;
            img.style.opacity = '1';
        }

        if (details && detailsIdentityMatches) {
            const ratingVal = getRating(details);
            if (ratingVal !== '0.0') {
                const ratingMetaLabel = card.querySelector('.movie-card-meta .rating');
                if (ratingMetaLabel && ratingMetaLabel.nextSibling) {
                    ratingMetaLabel.nextSibling.textContent = ' ' + ratingVal;
                }
                const ringValue = card.querySelector('.card-rating-ring-value');
                if (ringValue) {
                    ringValue.innerHTML = `<i class="fa-solid fa-star"></i> ${ratingVal}`;
                }
                const ringEl = card.querySelector('.card-rating-ring');
                if (ringEl) {
                    const p = Math.round(Math.max(0, Math.min(10, Number(ratingVal) || 0)) * 10);
                    ringEl.style.setProperty('--rating-progress', String(p));
                }
            }
            const yearVal = getYear(details);
            if (yearVal !== 'N/A') {
                const metaSpan = card.querySelector('.movie-card-meta span:first-child');
                if (metaSpan) metaSpan.textContent = yearVal;
            }

            // Also rescue the title if it was "Unknown" in the initial search results
            const titleEl = card.querySelector('.movie-card-title');
            const currentTitle = titleEl ? titleEl.textContent.trim() : '';
            if (titleEl && (currentTitle === 'Unknown' || !currentTitle) && details.title && details.title !== 'Unknown') {
                titleEl.textContent = details.title;
            }
        }
    } catch (e) { }
    finally { cardHydrationsInFlight.delete(card); }
}

// ------------------ HERO ---------------------------------------------------
function displayHero(item) {
    if (!item) return;
    if (!heroSection || !heroContainer) return;
    const title = getTitle(item);
    const year = getYear(item);
    const rating = getRating(item);
    const isPortraitHero = typeof window.matchMedia === 'function' &&
        window.matchMedia('(orientation: portrait)').matches;
    const bg = isPortraitHero ? (getPoster(item) || getCover(item)) : getCover(item);
    const type = getType(item);
    const id = getCanonicalTmdbId(item, item.id);
    const provider = getDefaultPlaybackProvider(type, getItemProvider(item), isModalAnimeLike(item));
    const heroQualityKeys = qualityKeys(item, type);
    const heroQuality = item.quality || heroQualityKeys.map(key => play4uQuality[key]).find(Boolean) || '';

    // Match the production hero: switch the background directly with no
    // preload, crossfade, or extra layer delaying the new artwork.
    heroSection.style.backgroundImage = `url('${bg}')`;
    heroSection.classList.add('is-switching');
    setTimeout(() => heroSection.classList.remove('is-switching'), 260);

    heroContainer.innerHTML = `
        <div class="hero-info">
            <div class="hero-content-main">
                <span class="hero-tagline">Now Streaming</span>
                <h1 class="hero-title">${title}</h1>
                <div class="hero-meta">
                    <span class="meta-pill rating-pill"><i class="fa-solid fa-star"></i> ${rating}</span>
                    <span class="meta-pill year-meta-pill">
                        <i class="fa-solid fa-calendar-days"></i> ${year}
                    </span>
                    <span class="meta-pill type-meta-pill ${type === 'tv' ? 'tv-meta-pill' : 'movie-meta-pill'}">
                        <i class="fa-solid fa-${type === 'tv' ? 'tv' : 'film'}"></i> ${type === 'tv' ? 'TV' : 'Movie'}
                    </span>
                    ${heroQualityKeys.length ? `<span class="meta-pill quality-meta-pill ${heroQuality ? (heroQuality === 'CAM' ? 'quality-cam' : 'quality-hd') : 'quality-pending'}" data-quality-keys="${heroQualityKeys.join(' ')}">${heroQuality || '...'}</span>` : ''}
                </div>
                <p class="hero-description">${item.description || item.overview || ''}</p>
                <div class="hero-btns">
                    ${getPreReleaseLabel(item, type) || `<button class="btn btn-watch-now" onclick="watchNow('${id}','${type}','${provider}', ${isModalAnimeLike(item) ? 'true' : 'false'})">
                        <i class="fa-solid fa-play"></i> Watch Now
                    </button>`}
                    <button class="btn btn-more-info" onclick="openDetails('${id}','${type}')">
                        <i class="fa-solid fa-circle-info"></i> More Info
                    </button>
                </div>
            </div>
        </div>
    `;
    // Animate the newly-rendered slide. The previous code tried to animate
    // the old node before replacing heroContainer's contents, so the first
    // frame appeared to snap instead of easing in.
    const heroInfo = heroContainer.querySelector('.hero-info');
    if (heroInfo) {
        requestAnimationFrame(() => heroInfo.classList.add('animate-in'));
    }
    const heroInfoBtn = heroContainer.querySelector('.btn-more-info');
    if (heroInfoBtn) {
        heroInfoBtn.addEventListener('mouseenter', () => prefetchDetails(id, type), { once: true });
        heroInfoBtn.addEventListener('touchstart', () => prefetchDetails(id, type), { once: true, passive: true });
    }
    enrichHdhubQualities([item]).catch(() => {});
    syncHeroControls();
    startHeroProgress();
}

function startHeroRotation() {
    clearInterval(heroInterval);
    if (!Array.isArray(heroItems) || heroItems.length <= 1) return;
    heroInterval = setInterval(() => {
        setHeroSlide(heroIndex + 1, false);
    }, HERO_ROTATION_MS); // 8s for better readability
}

function setHeroSlide(nextIndex, isManual = false) {
    if (!Array.isArray(heroItems) || heroItems.length === 0) return;
    const total = heroItems.length;
    heroIndex = ((Number(nextIndex || 0) % total) + total) % total;
    resetHeroProgress();
    displayHero(heroItems[heroIndex]);
    if (isManual) startHeroRotation();
}

function buildHeroDots() {
    if (!heroDotsEl) return;
    heroDotsEl.innerHTML = '';
    const total = Array.isArray(heroItems) ? heroItems.length : 0;
    for (let i = 0; i < total; i += 1) {
        const dot = document.createElement('button');
        dot.type = 'button';
        dot.className = 'hero-dot' + (i === heroIndex ? ' active' : '');
        dot.setAttribute('aria-label', `Go to slide ${i + 1}`);
        dot.dataset.index = String(i);
        dot.addEventListener('click', () => setHeroSlide(i, true));
        heroDotsEl.appendChild(dot);
    }
}

function syncHeroControls() {
    if (!heroControls) return;
    const total = Array.isArray(heroItems) ? heroItems.length : 0;
    const show = total > 1;
    heroControls.style.display = show ? 'flex' : 'none';
    if (!show) return;

    buildHeroDots();
}

function initHeroManualControls() {
    if (heroControls) {
        heroControls.style.setProperty('--hero-rotation-ms', `${HERO_ROTATION_MS}ms`);
    }
    if (heroPrevBtn) {
        heroPrevBtn.addEventListener('click', () => setHeroSlide(heroIndex - 1, true));
    }
    if (heroNextBtn) {
        heroNextBtn.addEventListener('click', () => setHeroSlide(heroIndex + 1, true));
    }
    if (heroSection) {
        heroSection.addEventListener('mouseenter', pauseHeroProgress);
        heroSection.addEventListener('mouseleave', resumeHeroProgress);
    }
}

function easeOutCubic(t) {
    return 1 - Math.pow(1 - t, 3);
}

function updateHeroProgress() {
    if (!heroDotsEl || !Array.isArray(heroItems) || heroItems.length <= 1) return;
    const activeDot = heroDotsEl.querySelector('.hero-dot.active');
    if (!activeDot) return;

    const elapsed = heroProgressElapsedBeforePause + (heroProgressPausedAt ? 0 : (performance.now() - heroProgressStartedAt));
    const raw = Math.min(1, Math.max(0, elapsed / HERO_ROTATION_MS));
    // Keep the red loader moving at a constant rate. Easing the progress
    // itself makes it visibly slow down and look frozen near the end.
    activeDot.style.setProperty('--hero-progress', raw.toFixed(4));

    if (raw >= 1) {
        activeDot.style.setProperty('--hero-progress', '1');
        return;
    }

    heroProgressRaf = requestAnimationFrame(updateHeroProgress);
}

function startHeroProgress() {
    cancelHeroProgress();
    if (!Array.isArray(heroItems) || heroItems.length <= 1) return;
    heroProgressStartedAt = performance.now();
    heroProgressPausedAt = 0;
    heroProgressElapsedBeforePause = 0;
    const activeDot = heroDotsEl?.querySelector('.hero-dot.active');
    if (activeDot) activeDot.style.setProperty('--hero-progress', '0');
    heroProgressRaf = requestAnimationFrame(updateHeroProgress);
}

function pauseHeroProgress() {
    if (heroProgressPausedAt || !heroProgressStartedAt) return;
    heroProgressPausedAt = performance.now();
    heroProgressElapsedBeforePause += heroProgressPausedAt - heroProgressStartedAt;
    cancelAnimationFrame(heroProgressRaf);
    heroProgressRaf = null;
}

function resumeHeroProgress() {
    if (!heroProgressPausedAt || !Array.isArray(heroItems) || heroItems.length <= 1) return;
    heroProgressStartedAt = performance.now();
    heroProgressPausedAt = 0;
    heroProgressRaf = requestAnimationFrame(updateHeroProgress);
}

function cancelHeroProgress() {
    if (heroProgressRaf) cancelAnimationFrame(heroProgressRaf);
    heroProgressRaf = null;
    heroProgressStartedAt = 0;
    heroProgressPausedAt = 0;
    heroProgressElapsedBeforePause = 0;
}

function resetHeroProgress() {
    cancelHeroProgress();
    const activeDot = heroDotsEl?.querySelector('.hero-dot.active');
    if (activeDot) activeDot.style.setProperty('--hero-progress', '0');
}

// ------------------ GRID ---------------------------------------------------
const cardHydrationQueue = [];
let activeCardHydrations = 0;
function queueCardHydration(item, card) {
    cardHydrationQueue.push({ item, card });
    drainCardHydrationQueue();
}
function drainCardHydrationQueue() {
    while (activeCardHydrations < 3 && cardHydrationQueue.length) {
        const { item, card } = cardHydrationQueue.shift();
        if (!card.isConnected) continue;
        activeCardHydrations += 1;
        Promise.resolve().then(() => hydrateGridCard(item, card)).catch(console.warn).finally(() => {
            activeCardHydrations -= 1;
            setTimeout(drainCardHydrationQueue, 0);
        });
    }
}
function displayGrid(items, container, forcedType = null, options = {}) {
    if (!container) return;
    if (!container.__svCardClickBound) {
        container.addEventListener('click', (event) => {
            const card = event.target.closest?.('.movie-card');
            if (!card || !container.contains(card)) return;
            // Use delegation as a fallback for cards whose poster/badge layer
            // captures the pointer before the per-card handler can run.
            if (event.defaultPrevented) return;
            try {
                const item = JSON.parse(card.dataset.item || '{}');
                const type = card.dataset.type || 'movie';
                const provider = card.dataset.provider || '';
                const modalMetadataId = item.tmdbId || item.tmdb_id || item.imdbId || item.imdb_id;
                const id = item.isPlay4uLatest && modalMetadataId
                    ? modalMetadataId
                    : getCanonicalTmdbId(item, item.id);
                // Latest Releases is not itself an industry feed. Preserve the
                // category carried by each card so the player can choose Hindi or
                // English correctly even when the card was opened from "Latest".
                const detectedIndustry = String(
                    item.industry || item.industryName || item.category || item.tag || item.country || ''
                ).trim().toLowerCase();
                if (container === latestGrid && detectedIndustry) {
                    window.__svPendingIndustry = detectedIndustry;
                    try { localStorage.setItem('sv_latest_category', `industry=${detectedIndustry}`); } catch (_) {}
                }
                openDetails(id, type, item.isPlay4uLatest && modalMetadataId ? '' : provider, item);
            } catch (_) {}
        });
        container.__svCardClickBound = true;
    }
    container.querySelectorAll('.movie-card').forEach(card => hydrationObserver?.unobserve(card));
    container.innerHTML = '';
    const includeUnrated = !!options.includeUnrated;
    const shouldRememberFeaturedKey = [
        trendingGrid,
        popularTvGrid,
        topRatedGrid,
    ].includes(container);
    const renderItems = Array.isArray(items)
        ? (includeUnrated ? items.filter(Boolean) : items.filter(hasPositiveRating))
        : [];

    // Setup lazy hydration
    if (!hydrationObserver) {
        hydrationObserver = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    const card = entry.target;
                    const itemData = JSON.parse(card.dataset.item || '{}');
                    const itemType = card.dataset.type;
                    const itemProv = card.dataset.provider;

                    if (card.dataset.hydrated !== 'true') {
                        card.dataset.hydrated = 'true';
                        queueCardHydration(itemData, card);
                    }
                    hydrationObserver.unobserve(card);
                }
            });
        }, { rootMargin: '80px' });
    }

    renderItems.forEach((item, itemIndex) => {
        const normalizedItem = item && typeof item === 'object' ? { ...item } : item;
        const detectedIndustry = normalizedItem && typeof normalizedItem === 'object'
            ? String(
                normalizedItem.industry ||
                normalizedItem.industryName ||
                normalizedItem.category ||
                normalizedItem.tag ||
                normalizedItem.country ||
                ''
            ).trim().toLowerCase()
            : '';
        const provider = getItemProvider(normalizedItem);
        if (normalizedItem && typeof normalizedItem === 'object') {
            normalizedItem.provider = provider;
        }

        const poster = getPoster(normalizedItem);
        const title = getTitle(normalizedItem);
        const year = getYear(normalizedItem);
        const rating = getRating(normalizedItem);
        const ratingNum = Math.max(0, Math.min(10, Number(rating) || 0));
        const ratingProgress = Math.round(ratingNum * 10);
        const detectedType = getType(normalizedItem);
        const type = detectedType || forcedType || 'movie';
        const keys = qualityKeys(normalizedItem, type);
        const cardTmdbId = String(getCanonicalTmdbId(normalizedItem, normalizedItem.id) || '').trim();
        const qualityLabel = cardTmdbId === '452447' || isInternetArchiveItem(normalizedItem, provider)
            ? 'HD'
            : (keys.map(key => play4uQuality[key]).find(Boolean) || '—');
        const qualityClass = qualityLabel === 'CAM'
            ? 'latest-cam'
            : (qualityLabel === 'HD' ? 'latest-hd' : 'quality-unknown');
        const cardLanguages = Array.isArray(normalizedItem.languages)
            ? normalizedItem.languages
            : (Array.isArray(normalizedItem.audioLanguages) ? normalizedItem.audioLanguages : []);
        const languageBadge = cardLanguages.length
            ? `<span class="card-language-list" aria-label="Audio languages">${cardLanguages.map((lang) => {
                const safeLang = String(lang).replace(/[&<>"']/g, (char) => ({
                    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
                }[char]));
                return `<span class="card-language-badge"><i class="fa-solid fa-language" aria-hidden="true"></i>${safeLang}</span>`;
            }).join('')}</span>`
            : '';
        const industryLabel = container === latestGrid && detectedIndustry
            ? `<span class="card-industry-badge">${detectedIndustry.replace(/\b\w/g, (char) => char.toUpperCase())}</span>`
            : '';
        const id = getCanonicalTmdbId(normalizedItem, normalizedItem.id);
        if (shouldRememberFeaturedKey) {
            homepageFeaturedMediaKeys.add(makeMediaDedupeKey({ ...normalizedItem, media_type: type, type }));
        }
        
        // Check for continue watching data to show season/episode info
        let seasonEpisodeBadge = '';
        if (type === 'tv') {
            const continueWatchingRaw = localStorage.getItem('sv_continue_watching');
            if (continueWatchingRaw) {
                try {
                    const continueWatchingItems = JSON.parse(continueWatchingRaw);
                    const watchedItem = continueWatchingItems.find(cw => 
                        window.StreamVerseStorage.sameWork(cw, { id, type: 'tv', namespace: 'tmdb' })
                    );
if (watchedItem) {
                                const seasonInfo = resolveContinueSeasonInfo(watchedItem);
                                const seasonNo = seasonInfo.seasonNo;
                                const episodeNo = Number(watchedItem.episodeNo || watchedItem.episode || 1);
                                seasonEpisodeBadge = seasonInfo.isSpecial
                                    ? `<span class="season-episode-badge"><i class="fa-solid fa-list-ol"></i><span>Special EP${episodeNo}</span></span>`
                                    : `<span class="season-episode-badge"><i class="fa-solid fa-list-ol"></i><span>S${seasonNo}E${episodeNo}</span></span>`;
                            } else {
                                seasonEpisodeBadge = `<span class="season-episode-badge type-label-badge"><i class="fa-solid fa-tv"></i><span>TV</span></span>`;
                            }
                } catch (e) {
                    seasonEpisodeBadge = `<span class="season-episode-badge type-label-badge"><i class="fa-solid fa-tv"></i><span>TV</span></span>`;
                }
            } else {
                seasonEpisodeBadge = `<span class="season-episode-badge type-label-badge"><i class="fa-solid fa-tv"></i><span>TV</span></span>`;
            }
        } else {
            seasonEpisodeBadge = `<span class="season-episode-badge type-label-badge"><i class="fa-solid fa-film"></i><span>Movie</span></span>`;
        }

        const card = document.createElement('div');
        card.className = 'movie-card';
        card.dataset.item = JSON.stringify(normalizedItem);
        card.dataset.type = type;
        card.dataset.provider = provider;
        setCardGenreIds(card, getGenreIds(normalizedItem));

        card.innerHTML = `
            <img src="${poster}" alt="${title}" loading="${container === latestGrid && itemIndex < 24 ? 'eager' : 'lazy'}"
                 onerror="this.src='https://placehold.co/300x450/1a1a2e/e50914?text=No+Image'">
            <span class="quality-badge ${qualityClass}" data-quality-badge data-quality-keys="${keys.join(' ')}">${qualityLabel}</span>
            ${languageBadge}
            ${industryLabel}
            ${normalizedItem.isNew ? `<span class="new-card-badge">${
                normalizedItem.latestLabel
                    ? String(normalizedItem.latestLabel).replace(/[&<>"']/g, (char) => ({
                        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
                    }[char]))
                    : 'New'
            }</span>` : ''}
            <div class="card-rating-ring" style="--rating-progress:${ratingProgress}">
                <span class="card-rating-ring-value"><i class="fa-solid fa-star"></i> ${rating}</span>
            </div>
            ${seasonEpisodeBadge}
            <div class="movie-card-info">
                <h3 class="movie-card-title">${title}</h3>
                <div class="movie-card-meta">
                    <span class="movie-card-year"><i class="fa-solid fa-calendar-days" aria-hidden="true"></i><span class="movie-card-year-text">${year}</span></span>
                </div>
            </div>
        `;
        // Latest Play4u items use TMDB for the modal metadata, while retaining
        // Play4u as the preferred playback provider.
        const modalMetadataId = normalizedItem.tmdbId || normalizedItem.tmdb_id || normalizedItem.imdbId || normalizedItem.imdb_id;
        const hasModalMetadataId = Boolean(modalMetadataId);
        const modalProvider = normalizedItem.isPlay4uLatest && hasModalMetadataId ? '' : provider;
        // Play4u latest cards use TMDB metadata, but their `id` is the
        // provider URL. Never send that URL to /meta/tmdb/info/: use the
        // enriched TMDB id when available.
        const modalId = normalizedItem.isPlay4uLatest && hasModalMetadataId
            ? modalMetadataId
            : id;
        // Play4u cards already contain the release metadata needed to render
        // the card and open the player. Do not prefetch every card's /info
        // endpoint on hover/touch; that creates a burst of 429s and slows the
        // homepage. Other providers retain the lightweight prefetch behavior.
        if (String(provider || '').toLowerCase() !== 'play4u') {
            card.addEventListener('mouseenter', () => prefetchDetails(id, type, provider), { once: true });
            card.addEventListener('touchstart', () => prefetchDetails(id, type, provider), { once: true, passive: true });
            card.addEventListener('pointerdown', () => prefetchDetails(id, type, provider), { once: true, passive: true });
        }

        container.appendChild(card);
        if (container !== trendingGrid && container !== popularTvGrid && container !== latestGrid) {
            hydrationObserver.observe(card);
        }
    });

    if (container.closest && container.closest('#content-rows') && container.id !== 'genre-results-grid') {
        applyGenreFilter().catch(() => { });
    }
    // Apply archive quality badges to every rail, including Top Rated and
    // Trending, not just the latest/search views.
    enrichHdhubQualities(items).catch(() => {});
}

// ------------------ DISPLAY ------------------------------------------------
// Alias for backward compatibility
function displayMovies(items, container, type) { displayGrid(items, container, type); }

// ------------------ SEARCH -------------------------------------------------
let searchTimeout;

async function triggerSearch(immediate = false) {
    if (!immediate) {
        clearTimeout(searchTimeout);
        searchTimeout = setTimeout(() => triggerSearch(true), 500);
        return;
    }

    clearTimeout(searchTimeout);
    const q = searchInput.value.trim();
    const searchUrl = new URL(window.location.href);
    if (q.length < 2) {
        searchUrl.searchParams.delete('search');
        history.replaceState(null, '', searchUrl.toString());
        searchPage.style.display = 'none';
        heroSection.style.display = '';
        contentRows.style.display = '';
        return;
    }

    searchUrl.searchParams.set('search', q);
    history.replaceState(null, '', searchUrl.toString());

    const version = ++searchVersion;

    // UI state
    heroSection.style.display = 'none';
    contentRows.style.display = 'none';
    searchPage.style.display = 'block';
    
    // Auto-scroll to top to prevent being thrown down the page
    if (window.scrollY > 0) window.scrollTo({ top: 0, behavior: 'instant' });

    searchTitle.textContent = `Searching for "${q}"...`;
    searchPageGrid.innerHTML = `
        <div style="grid-column: 1/-1; display:flex; flex-direction:column; align-items:center; justify-content:center; padding: 4rem 0;">
            <div style="width:40px;height:40px;border:3px solid rgba(255,255,255,.1);border-top-color:var(--primary);border-radius:50%;animation:spin 1s linear infinite;"></div>
            <p style="margin-top:1rem;color:var(--text-muted)">Looking for titles...</p>
        </div>
        <style>@keyframes spin{to{transform:rotate(360deg)}}</style>`;

    try {
        const tmdbId = /^\d+$/.test(q) ? q : '';
        if (tmdbId) {
            // Numeric input can be either a TMDB id or a title such as
            // "1917", "300", or "418". Resolve the id and run normal title
            // search in parallel instead of returning early from the id path.
            const [details, titlePages] = await Promise.all([
                Promise.allSettled([
                    fetchJsonWithFallback(`/info/${encodeURIComponent(tmdbId)}?type=movie`, 9000),
                    fetchJsonWithFallback(`/info/${encodeURIComponent(tmdbId)}?type=tv`, 9000)
                ]),
                Promise.allSettled(
                    Array.from({ length: 5 }, (_, index) =>
                        fetchJsonWithFallback(`/${encodeURIComponent(q)}?page=${index + 1}`, 9000)
                    )
                ),
            ]);
            if (version !== searchVersion) return;
            const directResults = details
                .filter((entry) => entry.status === 'fulfilled' && entry.value?.id)
                .map((entry) => entry.value);
            const titleResults = titlePages.flatMap((entry) =>
                entry.status === 'fulfilled' ? (entry.value?.results || []) : []
            );
            const numericTitlePattern = new RegExp(`(^|[^0-9])${tmdbId.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}([^0-9]|$)`, 'i');
            const relevantTitleResults = titleResults.filter((result) =>
                numericTitlePattern.test(String(result?.title || result?.name || ''))
            );
            const mergedResults = dedupeSearchResults([
                ...directResults,
                ...relevantTitleResults,
            ]).filter((result) =>
                (result.type || result.media_type || '').toLowerCase() !== 'person'
            );
            displaySearchResults(sortSearchResultsByQuery(mergedResults, q), q);
            return;
        }

        // TMDB paginates search results at 20 items per page. Fetch several pages
        // so older titles are not hidden behind the first page.
        const pages = await Promise.allSettled(
            Array.from({ length: 5 }, (_, index) =>
                fetchJsonWithFallback(`/${encodeURIComponent(q)}?page=${index + 1}`, 9000)
            )
        );

        if (version !== searchVersion) return; // Ignore stale results

        const mergedResults = pages.flatMap((entry) =>
            entry.status === 'fulfilled' ? (entry.value?.results || []) : []
        );
        if (shouldRescueSearchResults(mergedResults, q)) {
            const alternatives = buildAlternativeSearchQueries(q);
            for (const altQuery of alternatives) {
                try {
                    const altData = await fetchJsonWithFallback(`/${encodeURIComponent(altQuery)}`, 9000);
                    if (version !== searchVersion) return;
                    mergedResults.push(...(altData?.results || []));
                } catch (_) {
                    // Best-effort rescue query, keep primary results if fallback fails.
                }
            }
        }

        const hits = sortSearchResultsByQuery(
            dedupeSearchResults(mergedResults)
                .filter(r => (r.type || r.media_type || '').toLowerCase() !== 'person'),
            q
        );
        displaySearchResults(hits, q);
    } catch (err) {
        console.error('Search error:', err);
        searchPageGrid.innerHTML = `<p style="grid-column: 1/-1; color:var(--text-muted); text-align:center">Search service unavailable. Please check your connection or try again.</p>`;
    }
}

// Attach listeners with improved robustness for paste/enter
searchInput.addEventListener('input', () => triggerSearch(false));
searchInput.addEventListener('keydown', e => {
    if (e.key === 'Enter') {
        e.preventDefault();
        triggerSearch(true);
    }
});
searchInput.addEventListener('paste', () => {
    // Small timeout to allow input value to update before triggering
    setTimeout(() => triggerSearch(true), 20);
});
const searchBtn = document.getElementById('search-btn');
const searchCloseBtn = document.getElementById('search-close-btn');

function isMobileSearchViewport() {
    return window.matchMedia('(max-width: 768px)').matches;
}

async function fetchPlay4uLatest(page = 1, append = false, signal = null, retry = 0) {
    if (!latestGrid || !latestSection) return false;
    try {
        const base = BASE_URL.replace('/meta/tmdb', '/movies/play4u');
        const categoryPath = latestCategory === 'latest' ? '/latest' : `/category?${latestCategory}`;
        const cacheBust = retry > 0 ? `&retry=${retry}` : '';
        // The public fallback host does not expose the Play4u movie feed
        // consistently (it can return its runtime source instead of JSON).
        // Keep this catalog request on the configured StreamVerse API and
        // allow the production route a little longer to wake up.
        const separator = categoryPath.includes('?') ? '&' : '?';
        const data = await fetchJson(`${base}${categoryPath}${separator}page=${page}${cacheBust}`, Math.max(API_TIMEOUT_MS, 15000), signal);
        const items = Array.isArray(data?.results)
            ? data.results
            : (Array.isArray(data?.data?.results) ? data.data.results : []);
        rememberPlay4uPage(items);
        if (!items.length && retry < 1) {
            // Play4u occasionally returns an empty page while its latest feed
            // is rebuilding. Retry once so refreshes do not leave an empty
            // Latest Releases rail with only the View More button.
            return fetchPlay4uLatest(page, append, signal, retry + 1);
        }
        if (!items.length) {
            if (!append) {
                latestGrid.innerHTML = '';
                latestSection.style.display = 'none';
                if (latestMoreBtn) latestMoreBtn.style.display = 'none';
            }
            return false;
        }
        const totalPages = Number(data?.totalPages || page);
        let allItems = items;
        const newItems = append
            ? items.filter((item) => !latestItems.some((existing) => String(existing.id) === String(item.id)))
            : allItems;
        // Some Play4u cache nodes occasionally return the previous page
        // again. Skip that duplicate page automatically so View More still
        // produces visible results instead of appearing unresponsive.
        if (append && !newItems.length && page < totalPages) {
            return fetchPlay4uLatest(page + 1, true, signal);
        }
        latestSection.style.display = '';
        latestGrid.style.display = 'grid';
        latestGrid.style.visibility = 'visible';
        latestGrid.style.opacity = '1';
        latestPage = page;
        latestItems = append
            ? [...latestItems, ...newItems]
            : allItems;
        displayGrid(latestItems, latestGrid, null, { includeUnrated: true });
        // Also enrich the latest rail; archive lookup covers older cards when
        // they appear through search or pagination.
        enrichHdhubQualities(latestItems).catch(() => {});
        if (latestMoreBtn) {
            latestMoreBtn.style.display = page < totalPages ? 'inline-flex' : 'none';
            latestMoreBtn.disabled = false;
            latestMoreBtn.innerHTML = '<i class="fa-solid fa-plus"></i> View More';
        }
        return true;
    } catch (error) {
        console.warn('Play4u latest feed unavailable:', error?.message || error);
        if (!append && retry < 2 && !(error?.name === 'AbortError')) {
            const retryDelay = retry === 0 ? 700 : 1800;
            await new Promise((resolve) => setTimeout(resolve, retryDelay));
            return fetchPlay4uLatest(page, append, signal, retry + 1);
        }
        // Never remove already-loaded releases when a later page times out.
        // Keep the section visible so a temporary feed failure does not make
        // the user refresh the entire homepage.
        if (!append && !latestItems.length) {
            latestSection.style.display = '';
            latestGrid.style.display = 'grid';
            latestGrid.innerHTML = `
                <div class="latest-feed-status" role="status">
                    <i class="fa-solid fa-rotate"></i>
                    <span>Latest releases are taking a moment to load…</span>
                </div>
            `;
        }
        if (latestMoreBtn && append) {
            latestMoreBtn.disabled = false;
            latestMoreBtn.innerHTML = '<i class="fa-solid fa-plus"></i> View More';
        }
        return false;
    }
}

latestMoreBtn?.addEventListener('click', async () => {
    if (latestLoadInFlight) return;
    const requestedPage = latestPage + 1;
    const beforeCount = latestItems.length;
    console.log('[latest:view-more] click', {
        requestedPage,
        beforeCount,
        visibleCards: latestGrid?.querySelectorAll('.movie-card')?.length || 0,
    });
    latestLoadInFlight = true;
    const controller = new AbortController();
    latestLoadController = controller;
    latestMoreBtn.disabled = true;
    latestMoreBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Loading…';
    const timeoutId = setTimeout(() => controller.abort(), 12000);
    try {
        const loadNextPage = () => fetchPlay4uLatest(latestPage + 1, true, controller.signal);
        let loaded = await loadNextPage();
        // Play4u's latest endpoint can briefly return an empty/transient
        // response even though the page exists. Retry once instead of making
        // the button flash and silently do nothing.
        console.log('[latest:view-more] result', {
            requestedPage,
            loaded,
            page: latestPage,
            beforeCount,
            afterCount: latestItems.length,
            addedCards: latestItems.length - beforeCount,
            visibleCards: latestGrid?.querySelectorAll('.movie-card')?.length || 0,
            buttonVisible: latestMoreBtn ? getComputedStyle(latestMoreBtn).display !== 'none' : false,
        });
        if (!loaded && latestMoreBtn) {
            latestMoreBtn.disabled = false;
            latestMoreBtn.innerHTML = '<i class="fa-solid fa-plus"></i> View More';
        }
    } finally {
        clearTimeout(timeoutId);
        if (latestLoadController === controller) latestLoadController = null;
        latestLoadInFlight = false;
        if (latestMoreBtn?.disabled) {
            latestMoreBtn.disabled = false;
            latestMoreBtn.innerHTML = '<i class="fa-solid fa-plus"></i> View More';
        }
        console.log('[latest:view-more] settled', {
            page: latestPage,
            cardCount: latestItems.length,
            visibleCards: latestGrid?.querySelectorAll('.movie-card')?.length || 0,
            inFlight: latestLoadInFlight,
        });
    }
});

// Keep the Play4u latest rail fresh without requiring a full homepage reload.
// The first page is checked every two minutes; already loaded pages remain visible.
setInterval(async () => {
    if (document.hidden || !latestSection || latestSection.style.display === 'none') return;
    try {
        const base = BASE_URL.replace('/meta/tmdb', '/movies/play4u');
        const categoryPath = latestCategory === 'latest' ? '/latest' : `/category?${latestCategory}`;
        const separator = categoryPath.includes('?') ? '&' : '?';
        const data = await fetchJsonWithFallback(`${base}${categoryPath}${separator}page=1`);
        const freshItems = Array.isArray(data?.results) ? data.results : [];
        if (!freshItems.length) return;
        rememberPlay4uPage(freshItems);
        const existingIds = new Set(latestItems.map((item) => String(item.id)));
        const newItems = freshItems.filter((item) => !existingIds.has(String(item.id)));
        if (!newItems.length) return;
        latestItems = [...newItems, ...latestItems];
        displayGrid(latestItems, latestGrid, null, { includeUnrated: true });
    } catch (error) {
        console.warn('Play4u latest refresh failed:', error?.message || error);
    }
}, 120000);

function setSearchExpanded(expanded) {
    if (!searchContainer) return;
    const shouldExpand = !!expanded;
    searchContainer.classList.toggle('search-expanded', shouldExpand);
    searchContainer.classList.toggle('mobile-search-expanded', shouldExpand);
    searchBtn?.setAttribute('aria-expanded', shouldExpand ? 'true' : 'false');
    if (header) {
        header.classList.toggle('mobile-search-open', shouldExpand && isMobileSearchViewport());
    }
}

function syncSearchUi() {
    if (!searchContainer || !searchInput) return;
    const hasQuery = String(searchInput.value || '').trim().length > 0;
    const isActive = document.activeElement === searchInput || searchContainer.matches(':focus-within');
    setSearchExpanded(hasQuery || isActive);
}

if (searchBtn) {
    searchBtn.addEventListener('click', (e) => {
        if (searchContainer && !searchContainer.classList.contains('search-expanded')) {
            e.preventDefault();
            e.stopPropagation();
            setSearchExpanded(true);
            searchInput?.focus();
            return;
        }
        triggerSearch(true);
    });
}

if (searchCloseBtn) {
    searchCloseBtn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (searchInput) {
            searchInput.value = '';
        }
        triggerSearch(true);
        setSearchExpanded(false);
        searchInput?.blur();
    });
}

searchInput?.addEventListener('focus', () => {
    setSearchExpanded(true);
});

searchInput?.addEventListener('blur', () => {
    // Delay to allow click handlers inside the search bar to run first.
    setTimeout(() => {
        if (!searchContainer || !searchInput) return;
        const hasQuery = String(searchInput.value || '').trim().length > 0;
        if (!searchContainer.matches(':focus-within') && !hasQuery) {
            setSearchExpanded(false);
        }
    }, 120);
});

searchContainer?.addEventListener('click', (e) => {
    if (!searchContainer.classList.contains('search-expanded')) {
        e.preventDefault();
        setSearchExpanded(true);
        searchInput?.focus();
    }
});

document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || !searchContainer?.classList.contains('search-expanded')) return;
    const hasQuery = String(searchInput?.value || '').trim().length > 0;
    if (!hasQuery) {
        setSearchExpanded(false);
    }
    searchInput?.blur();
});

window.addEventListener('resize', syncSearchUi);
window.addEventListener('orientationchange', syncSearchUi);
syncSearchUi();

const initialSearchQuery = new URLSearchParams(window.location.search).get('search')?.trim() || '';
if (initialSearchQuery.length >= 2 && searchInput) {
    searchInput.value = initialSearchQuery;
    setSearchExpanded(true);
    heroSection.style.display = 'none';
    contentRows.style.display = 'none';
    searchPage.style.display = 'block';
    setTimeout(() => triggerSearch(true), 0);
}

function displaySearchResults(results, query) {
    heroSection.style.display = 'none';
    contentRows.style.display = 'none';
    searchPage.style.display = 'block';

    searchTitle.textContent = `Search Results for "${query}"`;

    const dedupedResults = dedupeSearchResults(results);

    if (!dedupedResults.length) {
        searchPageGrid.innerHTML = '<p style="color:var(--text-muted);font-size:1.1rem">No results found.</p>';
        return;
    }
    // For search we keep unrated/upcoming titles visible so users can discover complete TMDB matches.
    displayGrid(dedupedResults, searchPageGrid, null, { includeUnrated: true });
    // Enrich badges asynchronously so archive lookup never blocks search rendering.
    enrichHdhubQualities(dedupedResults).catch(() => {});
}

function setLatestCategoryMenuOpen(open) {
    if (!latestCategoryControl || !latestCategoryTrigger || !latestCategoryMenu) return;
    latestCategoryControl.classList.toggle('is-open', open);
    latestCategoryTrigger.setAttribute('aria-expanded', open ? 'true' : 'false');
    latestCategoryMenu.hidden = !open;
}

latestCategoryTrigger?.addEventListener('click', () => {
    setLatestCategoryMenuOpen(latestCategoryMenu?.hidden !== false);
});

latestCategoryMenu?.addEventListener('click', async (event) => {
    const option = event.target.closest('[data-category]');
    if (!option) return;
    latestCategory = option.dataset.category || 'latest';
    try {
        localStorage.setItem('sv_latest_category', latestCategory);
    } catch (_) {}
    if (latestCategoryLabel) latestCategoryLabel.textContent = option.textContent.trim();
    latestCategoryMenu.querySelectorAll('[data-category]').forEach((item) => {
        item.classList.toggle('is-selected', item === option);
    });
    setLatestCategoryMenuOpen(false);
    latestPage = 1;
    latestItems = [];
    latestGrid.innerHTML = '<div class="latest-feed-status" role="status"><i class="fa-solid fa-spinner fa-spin"></i><span>Loading category…</span></div>';
    await fetchPlay4uLatest(1, false);
});

document.addEventListener('click', (event) => {
    if (latestCategoryControl && !latestCategoryControl.contains(event.target)) {
        setLatestCategoryMenuOpen(false);
    }
});

async function restorePlaybackReturnState() {
    let state = null;
    try {
        const raw = sessionStorage.getItem('streamverse_playback_return');
        if (!raw) return;
        sessionStorage.removeItem('streamverse_playback_return');
        state = JSON.parse(raw);
    } catch (_) {
        return;
    }

    const scrollY = Math.max(0, Number(state?.scrollY || 0));
    const query = String(state?.searchQuery || '').trim();
    if (query.length >= 2 && searchInput) {
        searchInput.value = query;
        setSearchExpanded(true);
        await triggerSearch(true);
    }

    const restoreScroll = () => window.scrollTo(0, scrollY);
    requestAnimationFrame(() => {
        restoreScroll();
        setTimeout(restoreScroll, 150);
        setTimeout(restoreScroll, 600);
    });
}

window.addEventListener('pageshow', () => {
    loadContinueWatching();
    restorePlaybackReturnState().catch(() => { });
});
window.addEventListener('streamverse-playback-reset', () => loadContinueWatching());
window.addEventListener('streamverse-history-changed', () => loadContinueWatching());
window.addEventListener('storage', (event) => {
    if (event.key === 'sv_continue_watching') loadContinueWatching();
});

// ------------------ DETAILS MODAL HANDLERS --------------------------------
function closeDetailsModal() {
    movieModal.classList.remove('active');

    if (window.detailsReturnUrl) {
        history.replaceState(null, '', window.detailsReturnUrl);
        delete window.detailsReturnUrl;
    } else {
        const modalUrl = new URL(window.location.href);
        if (modalUrl.searchParams.has('movie')) {
            modalUrl.searchParams.delete('movie');
            modalUrl.searchParams.delete('type');
            history.replaceState(null, '', modalUrl.toString());
        }
    }
    
    // Get the stored scroll position
    const storedScrollY = window.storedScrollPosition || 0;
    
    // Remove modal-open class which removes overflow: hidden
    document.body.classList.remove('modal-open');
    
    // Immediately scroll to stored position before browser can reset it
    window.scroll(0, storedScrollY);
    
    // Clean up stored position
    setTimeout(() => {
        delete window.storedScrollPosition;
    }, 0);
}

function isTrailerPlaying() {
    const trailerContainer = document.getElementById('modal-trailer-container');
    const trailerIframe = document.getElementById('modal-trailer-iframe');
    return Boolean(
        trailerContainer &&
        trailerIframe &&
        trailerContainer.style.display !== 'none' &&
        trailerIframe.src
    );
}

closeModal.onclick = () => {
    if (isTrailerPlaying()) {
        closeTrailer();
        return;
    }

    closeDetailsModal();
};
window.onclick = e => {
    if (e.target === movieModal) {
        closeDetailsModal();
    }
};

// ------------------ PLAYER ------------------------------------------------
function showResumeChoiceDialog({ title, prettyTime, tvHint }) {
    return new Promise((resolve) => {
        const overlay = document.createElement('div');
        overlay.className = 'resume-choice-overlay';
        overlay.innerHTML = `
            <div class="resume-choice-dialog" role="dialog" aria-modal="true" aria-labelledby="resume-choice-title">
                <button class="resume-choice-close" type="button" aria-label="Close resume dialog">
                    <i class="fa-solid fa-xmark"></i>
                </button>
                <div class="resume-choice-icon"><i class="fa-solid fa-clock-rotate-left"></i></div>
                <h3 id="resume-choice-title" class="resume-choice-title"></h3>
                <p class="resume-choice-text">
                    Continue from <strong>${prettyTime}${tvHint}</strong>?
                </p>
                <div class="resume-choice-actions">
                    <button type="button" class="resume-choice-btn resume-choice-btn-secondary" data-action="restart">Start Over</button>
                    <button type="button" class="resume-choice-btn resume-choice-btn-primary" data-action="continue">Continue</button>
                </div>
            </div>
        `;

        const titleEl = overlay.querySelector('.resume-choice-title');
        if (titleEl) titleEl.textContent = String(title || 'Resume playback');

        const finalize = (choice) => {
            document.removeEventListener('keydown', onKeyDown);
            overlay.remove();
            resolve(choice);
        };

        const onKeyDown = (e) => {
            if (e.key === 'Escape') finalize(null);
        };

        overlay.addEventListener('click', (e) => {
            const action = e.target.closest('[data-action]')?.getAttribute('data-action');
            if (action === 'continue') return finalize('continue');
            if (action === 'restart') return finalize('restart');
            if (e.target.classList.contains('resume-choice-overlay') || e.target.closest('.resume-choice-close')) {
                return finalize(null);
            }
        });

        document.addEventListener('keydown', onKeyDown);
        document.body.appendChild(overlay);
        overlay.querySelector('[data-action="continue"]')?.focus();
    });
}

async function resolveYouTubeVideoIdFromSearchUrl(trailerUrl) {
    if (!trailerUrl || !YOUTUBE_API_KEY) return null;
    try {
        const url = new URL(trailerUrl);
        const isYouTubeSearch =
            url.hostname.includes('youtube.com') &&
            (url.pathname === '/results' || url.pathname === '/results/');
        if (!isYouTubeSearch) return null;

        const query = url.searchParams.get('search_query') || url.searchParams.get('q') || '';
        if (!query) return null;

        const apiUrl = `https://www.googleapis.com/youtube/v3/search?part=snippet&type=video&videoEmbeddable=true&maxResults=1&q=${encodeURIComponent(query)}&key=${encodeURIComponent(YOUTUBE_API_KEY)}`;
        const result = await fetchJson(apiUrl, 9000);
        const videoId = result?.items?.[0]?.id?.videoId;
        return (typeof videoId === 'string' && videoId.length >= 6) ? videoId : null;
    } catch (_) {
        return null;
    }
}

function getYouTubeSearchQuery(trailerUrl) {
    try {
        const url = new URL(trailerUrl);
        const isYouTubeSearch =
            url.hostname.includes('youtube.com') &&
            (url.pathname === '/results' || url.pathname === '/results/');
        if (!isYouTubeSearch) return '';
        return url.searchParams.get('search_query') || url.searchParams.get('q') || '';
    } catch (_) {
        return '';
    }
}

function showTrailerEmbed(embedSrc) {
    const heroBg = document.getElementById('modal-hero-bg');
    const trailerContainer = document.getElementById('modal-trailer-container');
    const trailerIframe = document.getElementById('modal-trailer-iframe');
    const posterWrapper = document.querySelector('.modal-poster-wrapper');
    const modalCloseBtn = document.querySelector('.close-modal');

    if (heroBg && trailerContainer && trailerIframe) {
        heroBg.classList.add('trailer-starting');

        setTimeout(() => {
            trailerIframe.src = embedSrc;
            heroBg.style.display = 'none';
            trailerContainer.style.display = 'block';
            requestAnimationFrame(() => trailerContainer.classList.add('trailer-visible'));

            if (posterWrapper) {
                posterWrapper.classList.add('poster-top-cut');
            }

            if (modalCloseBtn) {
                modalCloseBtn.classList.remove('hidden');
                modalCloseBtn.classList.add('trailer-active-close');
            }
        }, 260);
    }
}

async function playTrailer(trailerUrl, coverImage) {
    if (!trailerUrl) {
        console.warn('No trailer URL provided');
        return;
    }

    // Extract video ID from YouTube URL - supports multiple formats
    let videoId = null;
    
    // Create URL object for safe parsing
    try {
        const url = new URL(trailerUrl);
        
        // Try youtube.com v= parameter
        if (url.hostname.includes('youtube.com')) {
            videoId = url.searchParams.get('v');
            if (!videoId && url.pathname.startsWith('/embed/')) {
                videoId = url.pathname.split('/')[2] || null;
            }
        }
        // Try youtu.be short format
        else if (url.hostname.includes('youtu.be')) {
            videoId = url.pathname.split('/')[1];
        }
    } catch (e) {
        // If URL object fails, try manual extraction
        console.warn('URL parsing failed, trying manual extraction');
        
        // Try v= parameter
        if (trailerUrl.includes('v=')) {
            const match = trailerUrl.match(/v=([a-zA-Z0-9_-]+)/);
            if (match) videoId = match[1];
        }
        // Try youtu.be format
        else if (trailerUrl.includes('youtu.be')) {
            const match = trailerUrl.match(/youtu\.be\/([a-zA-Z0-9_-]+)/);
            if (match) videoId = match[1];
        }
    }
    
    if (!videoId) {
        // If trailer is a YouTube search URL, resolve to a concrete video via YouTube API key.
        videoId = await resolveYouTubeVideoIdFromSearchUrl(trailerUrl);
    }

    if (!videoId) {
        const searchQuery = getYouTubeSearchQuery(trailerUrl);
        console.warn('Could not resolve playable trailer video ID:', searchQuery || trailerUrl);
        return;
    }

    let autoplay = false;
    try {
        autoplay = JSON.parse(localStorage.getItem('streamverse:customization') || '{}').autoplay === true;
    } catch (_) { /* keep autoplay disabled */ }
    showTrailerEmbed(`https://www.youtube-nocookie.com/embed/${videoId}?autoplay=${autoplay ? 1 : 0}&rel=0&controls=1&fs=1&modestbranding=1&playsinline=1&iv_load_policy=3&disablekb=0`);
}

function closeTrailer() {
    const heroBg = document.getElementById('modal-hero-bg');
    const trailerContainer = document.getElementById('modal-trailer-container');
    const trailerIframe = document.getElementById('modal-trailer-iframe');
    const posterWrapper = document.querySelector('.modal-poster-wrapper');
    const modalCloseBtn = document.querySelector('.close-modal');

    if (heroBg && trailerContainer && trailerIframe) {
        // Stop the video by clearing src
        trailerIframe.src = '';
        
        // Show hero and hide trailer
        trailerContainer.classList.remove('trailer-visible');
        heroBg.style.display = 'block';
        heroBg.classList.remove('trailer-starting');
        trailerContainer.style.display = 'none';
        
        // Reset poster (remove top cut animation)
        if (posterWrapper) {
            posterWrapper.classList.remove('poster-top-cut');
        }
        
        // Show modal close button again
        if (modalCloseBtn) {
            modalCloseBtn.classList.remove('hidden');
            modalCloseBtn.classList.remove('trailer-active-close');
        }

    }
}

async function watchNow(id, type, provider = '', animeLike = false) {
    const apiSource = getCurrentApiSource();
    const params = new URLSearchParams({ db: 'tmdb' });
    const canonicalId = normalizeTmdbId(id);
    params.set('id', String(canonicalId || ''));
    const safeType = (String(type || '').trim().toLowerCase() === 'tv') ? 'tv' : 'movie';
    const resolvedProvider = getDefaultPlaybackProvider(safeType, provider, animeLike);
    params.set('type', safeType);
    params.set('apiSource', String(apiSource || ''));
    // Preserve the homepage industry so the player can choose the matching
    // default audio track without changing explicit user selections.
    const titleItem = latestItems.find(item =>
        String(getCanonicalTmdbId(item, item.id)) === String(canonicalId) &&
        getType(item) === safeType);
    const cardIndustry = String(titleItem?.industry || '').trim().toLowerCase();
    const playbackCategory = /^(hollywood|bollywood|south|korean)$/.test(cardIndustry)
        ? `industry=${cardIndustry}` : '';
    if (playbackCategory) {
        params.set('category', playbackCategory);
        const categoryValue = playbackCategory.toLowerCase();
        if (!params.has('audio')) {
            if (categoryValue.includes('hollywood')) params.set('audio', 'english');
            else if (categoryValue.includes('bollywood') || categoryValue.includes('south') || categoryValue.includes('korean')) {
                params.set('audio', 'hindi');
            }
        }
    }

    const savePlaybackReturnState = () => {
        try {
            const savedScrollY = Number(window.storedScrollPosition);
            sessionStorage.setItem('streamverse_playback_return', JSON.stringify({
                url: window.location.href,
                searchQuery: String(searchInput?.value || '').trim(),
                scrollY: Math.max(0, Math.round(Number.isFinite(savedScrollY) ? savedScrollY : (window.scrollY || 0))),
            }));
        } catch (_) { }
    };

    const continueEntry = (() => {
        try {
            const raw = localStorage.getItem('sv_continue_watching');
            if (!raw) return null;
            const rows = JSON.parse(raw);
            if (!Array.isArray(rows)) return null;
            return rows.find((row) =>
                window.StreamVerseStorage.sameWork(row, { id: canonicalId, type, namespace: 'tmdb' })
            ) || null;
        } catch (_) {
            return null;
        }
    })();

    const hasResumePoint = continueEntry && Number(continueEntry.currentTime || 0) > 5;
    if (hasResumePoint) {
        const seconds = Math.floor(Number(continueEntry.currentTime || 0));
        const mm = Math.floor((seconds % 3600) / 60).toString().padStart(2, '0');
        const ss = Math.floor(seconds % 60).toString().padStart(2, '0');
        const hh = Math.floor(seconds / 3600);
        const prettyTime = hh > 0 ? `${hh}:${mm}:${ss}` : `${Math.floor(seconds / 60)}:${ss}`;
        const seasonNo = Number(continueEntry.seasonNo || 0);
        const episodeNo = Number(continueEntry.episodeNo || 0);
        const tvHint = String(type).toLowerCase() === 'tv' && seasonNo > 0 && episodeNo > 0
            ? ` (S${seasonNo}E${episodeNo})`
            : '';

        const resumeChoice = await showResumeChoiceDialog({
            title: 'Resume Watching',
            prettyTime,
            tvHint,
        });
        if (resumeChoice === null) {
            return;
        }

        if (resumeChoice === 'continue') {
            const chosenProvider = getDefaultPlaybackProvider(safeType, provider || String(continueEntry.provider || '').trim(), animeLike);
            if (chosenProvider) params.set('provider', chosenProvider);
            params.set('t', String(Math.floor(Number(continueEntry.currentTime || 0))));
            if (String(type).toLowerCase() === 'tv') {
                if (seasonNo > 0) params.set('season', String(seasonNo));
                if (episodeNo > 0) params.set('episode', String(episodeNo));
            }
            if (continueEntry.audio) params.set('audio', String(continueEntry.audio));
            savePlaybackReturnState();
            const replay = new URL(window.StreamVerseStorage.replayUrl(continueEntry, getCurrentApiSource()), location.origin);
            if (playbackCategory) {
                replay.searchParams.set('category', playbackCategory);
                replay.searchParams.set('audio', cardIndustry === 'hollywood' ? 'english' : 'hindi');
            }
            window.location.href = replay.href;
            return;
        }

        // User explicitly chose Start Over.
        removeContinueWatchingEntry(canonicalId, type);
        params.set('resume', '0');
        params.set('t', '0');
    }

    if (resolvedProvider) params.set('provider', String(resolvedProvider));
    // Do not block homepage navigation on TMDB plus provider inventory
    // requests. The player already performs the authoritative resolution and
    // can show its loading state immediately. Keeping this redirect
    // synchronous makes Watch Now feel instant instead of waiting on two
    // sequential network calls.
    if (safeType === 'tv') {
        params.set('season', canonicalId === '11436' ? '20' : '1');
        params.set('episode', '1');
        params.set('seasonTitle', canonicalId === '11436' ? 'Season 20' : 'Season 1');
        if (canonicalId === '11436') {
            params.set('episodeId', '11436-s20e1');
        }
        params.set('resume', '0');
        savePlaybackReturnState();
        window.location.href = `/player?${params.toString()}`;
        return;
    }
    if (safeType === 'tv') {
        try {
            const response = await fetch(`${BASE_URL}/info/${encodeURIComponent(canonicalId)}?type=tv`, { signal: AbortSignal.timeout(12000) });
            const details = response.ok ? await response.json() : null;
            const seasons = Array.isArray(details?.seasons) ? details.seasons : [];
            const season = (String(canonicalId) === '11436'
                ? seasons.find((row) => Number(row?.season ?? row?.season_number ?? row?.seasonNo) === 20)
                : null) || seasons.find((row) => Number(row?.season ?? row?.season_number ?? row?.seasonNo) === 1) || seasons[0];
            const episodes = Array.isArray(season?.episodes) ? season.episodes : [];
            if (season) {
                params.set('season', String(season.season ?? season.season_number ?? seasons.length));
                params.set('episode', '1');
                params.set('seasonTitle', String(season.name || `Season ${season.season}`));
                const episodeNumber = (episode) => Number(
                    episode?.episode ??
                    episode?.number ??
                    episode?.episodeNumber ??
                    episode?.episodeNo ??
                    String(episode?.id || '').match(/(?:s\d+e|episode[-_ ]?)(\d+)/i)?.[1] ??
                    0
                );
                const firstEpisode = episodes.find((episode) => episodeNumber(episode) === 1) || episodes[0];
                const episodeId = firstEpisode?.id || firstEpisode?.episodeId;
                if (episodeId) params.set('episodeId', String(episodeId));

                // HDStream4u publishes India's Got Latent starting at provider Season 2.
                if (canonicalId === '262838' && (!resolvedProvider || resolvedProvider === 'hdstream4u')) {
                    params.set('season', '2');
                    params.set('episode', '1');
                    params.set('seasonTitle', 'Season 2');
                    params.set('episodeId', '262838-s2e1');
                }
            }
                // The player performs the authoritative provider/episode
                // availability check. Avoid blocking Watch Now on a duplicate
                // provider inventory request when a provider was already
                // selected by the card.
                // Run the availability check even when the card already chose
                // Play4u. Previously this block was skipped for an explicitly
                // selected provider, so TV pages whose first TMDB season was
                // missing on Play4u opened S1E1 and showed "episode
                // unavailable" instead of redirecting to the provider's first
                // available season.
                if (!animeLike) {
                const providers = resolvedProvider ? [resolvedProvider] : ['play4u', 'hdstream4u'];
                const inventories = await Promise.all(providers.map(async source => {
                    try {
                        const base = BASE_URL.replace('/meta/tmdb', `/movies/${source}`);
                        const res = await fetch(`${base}/info?id=${encodeURIComponent(canonicalId)}&type=tv`, { signal: AbortSignal.timeout(15000) });
                        if (!res.ok) return [];
                        const data = await res.json();
                        return (Array.isArray(data.episodes) ? data.episodes : []).map(ep => ({
                            source,
                            season: Number(ep.seasonNumber ?? ep.season ?? ep.seasonNo ?? 1),
                            episode: Number(ep.episodeNumber ?? ep.episode ?? ep.number ?? ep.episodeNo ?? 0),
                            id: String(ep.episodeId || ep.id || ep.url || ''),
                            category: String(ep.category || ''),
                            title: String(ep.title || ep.name || ''),
                        })).filter(ep =>
                            ep.season > 0 &&
                            ep.episode > 0 &&
                            ep.id &&
                            !/bonus|special/.test(ep.category)
                        );
                    } catch (_) { return []; }
                }));
                const available = inventories.flat().sort((a, b) => a.season - b.season || a.episode - b.episode);
                const requestedSeason = Number(params.get('season') || 1);
                const requestedEpisode = Number(params.get('episode') || 1);
                // Latent has separate provider/TMDB numbering; retain its resolver.
                if (canonicalId !== '262838' && available.length && !available.some(ep => ep.season === requestedSeason && ep.episode === requestedEpisode)) {
                    const next = available.find(ep => ep.season === requestedSeason && ep.episode > requestedEpisode)
                        || available.find(ep => ep.season > requestedSeason) || available[0];
                    params.set('unavailableSeason', String(requestedSeason));
                    if (available.some(ep => ep.season === requestedSeason)) {
                        params.set('unavailableEpisode', String(requestedEpisode));
                    }
                    params.set('season', String(next.season));
                    params.set('episode', String(next.episode));
                    params.set('seasonTitle', `Season ${next.season}`);
                    params.set('episodeId', next.id);
                    params.set('provider', next.source);
                    params.set('t', '0');
                    params.set('resume', '0');
                }
            }
        } catch (_) {
            // The player can still resolve the default episode if metadata is unavailable.
        }
    }
    savePlaybackReturnState();
    window.location.href = `/player?${params.toString()}`;
}

function prefetchDetails(id, type, provider = '') {
    if (!id) return;
    if (readDetailCache(id, type, provider)) return;
    fetchDetails(id, type, provider).catch(() => { });
}
// ------------------ MOBILE DROPDOWN ---------------------------------------
const mobileDropdown = document.getElementById('mobile-dropdown-menu');

function toggleMobileMenu() {
    if (!mobileDropdown) return;
    mobileDropdown.classList.toggle('active');

    const icon = mobileMenuToggle?.querySelector('i');
    if (icon) {
        if (mobileDropdown.classList.contains('active')) {
            icon.classList.replace('fa-bars', 'fa-xmark');
        } else {
            icon.classList.replace('fa-xmark', 'fa-bars');
        }
    }
}

if (mobileMenuToggle) {
    mobileMenuToggle.addEventListener('click', (e) => {
        e.stopPropagation();
        toggleMobileMenu();
    });
}

document.addEventListener('click', (e) => {
    if (mobileDropdown && mobileDropdown.classList.contains('active')) {
        if (!mobileDropdown.contains(e.target) && !mobileMenuToggle?.contains(e.target)) {
            mobileDropdown.classList.remove('active');
            const icon = mobileMenuToggle?.querySelector('i');
            if (icon) icon.classList.replace('fa-xmark', 'fa-bars');
        }
    }

    if (isMobileSearchViewport() && searchContainer && searchContainer.classList.contains('mobile-search-expanded')) {
        if (!searchContainer.contains(e.target)) {
            const hasQuery = String(searchInput?.value || '').trim().length > 0;
            if (!hasQuery) setSearchExpanded(false);
        }
    }
});

document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && mobileDropdown && mobileDropdown.classList.contains('active')) {
        mobileDropdown.classList.remove('active');
        const icon = mobileMenuToggle?.querySelector('i');
        if (icon) icon.classList.replace('fa-xmark', 'fa-bars');
    }

    if (e.key === 'Escape' && isMobileSearchViewport() && searchContainer && searchContainer.classList.contains('mobile-search-expanded')) {
        const hasQuery = String(searchInput?.value || '').trim().length > 0;
        if (!hasQuery) setSearchExpanded(false);
    }
});
// ------------------ FILTER & NAVIGATION -----------------------------------
function filterType(type) {
    if (searchInput.value.length >= 2) {
        searchInput.value = '';
        searchInput.dispatchEvent(new Event('input'));
    }
    document.querySelectorAll('.desktop-nav a, .mobile-tabs-nav a, .mobile-dropdown a').forEach(a => a.classList.remove('active'));
    document.querySelectorAll(`.desktop-nav a[onclick*="${type}"], .mobile-tabs-nav a[onclick*="${type}"], .mobile-dropdown a[onclick*="${type}"]`).forEach(el => el.classList.add('active'));

    // Close mobile dropdown if open
    const dropdown = document.getElementById('mobile-dropdown-menu');
    if (dropdown && dropdown.classList.contains('active')) {
        toggleMobileMenu();
    }

    let sectionId = '';
    if (type === 'movie') sectionId = 'latest-section';
    else if (type === 'tv') sectionId = 'popular-tv-section';
    else if (type === 'dramas') {
        sectionId = 'dramas-section';
        fetchDramas();
    }
    else if (type === 'trending') sectionId = 'trending-section';

    const section = document.getElementById(sectionId);
    if (section) {
        setTimeout(() => {
            const offset = 80;
            const elementPosition = section.getBoundingClientRect().top;
            const offsetPosition = elementPosition + window.pageYOffset - offset;

            window.scrollTo({
                top: offsetPosition,
                behavior: 'smooth'
            });
        }, 100);
    }
}

function updateSwitcherState() {
    const src = getCurrentApiSource();
    BASE_URL = src === 'local' ? LOCAL_API : PROD_API;
    const switcher = document.querySelector('.api-switcher');
    const localBtn = document.getElementById('api-local');
    const prodBtn = document.getElementById('api-prod');
    if (switcher) switcher.classList.toggle('dev-visible', isDevHost());
    if (!localBtn || !prodBtn) return;
    localBtn.classList.toggle('active', src === 'local');
    prodBtn.classList.toggle('active', src === 'prod');
}

// Fast modal override: render immediately from seed/cache, then hydrate full details.
async function openDetails(id, type, provider = '', seedItem = null, focusSimilar = false) {
    const canonicalId = provider ? String(id || '') : getCanonicalTmdbId(seedItem, id);

    const modalUrl = new URL(window.location.href);
    const alreadyDeepLinked = modalUrl.searchParams.get('movie') === String(canonicalId);
    if (!alreadyDeepLinked) {
        window.detailsReturnUrl = window.location.href;
        modalUrl.searchParams.set('movie', String(canonicalId));
        modalUrl.searchParams.set('type', String(type || 'movie').toLowerCase() === 'tv' ? 'tv' : 'movie');
        history.pushState({ streamverseModal: true }, '', modalUrl.toString());
    }

    // Store scroll position before opening modal
    window.storedScrollPosition = window.scrollY;
    
    movieModal.classList.add('active');
    document.body.classList.add('modal-open');
    // Every newly opened title starts at the top of its own details. Do not
    // inherit the previous modal's scroll position (especially from Similar
    // Finds or an episode list).
    const modalScrollBody = document.getElementById('modal-body');
    if (modalScrollBody) modalScrollBody.scrollTop = 0;
    const requestId = ++activeModalRequestId;
    const centerSimilarFinds = () => {
        let attempts = 0;
        const centerWhenReady = () => {
            const content = movieModal.querySelector('.modal-content');
            const body = document.getElementById('modal-body');
            const similar = document.getElementById('similar-movies-grid')?.closest('.modal-similar-section');
            if ((!content || !body || !similar) && attempts++ < 120) {
                requestAnimationFrame(centerWhenReady);
                return;
            }
            if (!content || !body || !similar) return;
            // TV shows with saved progress should reopen at the currently
            // watching episode. Movies and TV shows without one always start
            // at the top.
            const currentEpisode = String(type || '').toLowerCase() === 'tv'
                ? body.querySelector('.modal-episode-item.currently-watching')
                : null;
            if (currentEpisode) {
                currentEpisode.scrollIntoView({ block: 'center', behavior: 'instant' });
            } else {
                body.scrollTo({ top: 0, behavior: 'instant' });
            }
        };
        requestAnimationFrame(centerWhenReady);
    };

    const cached = readDetailCache(canonicalId, type, provider);
    const initial = cached || (seedItem && typeof seedItem === 'object' ? { ...seedItem, id: getCanonicalTmdbId(seedItem, canonicalId) } : null);

    if (initial) {
        renderDetailsModal(initial, canonicalId, type, provider);
        centerSimilarFinds();
    } else {
        modalBody.innerHTML = `
            <div style="display:flex;align-items:center;justify-content:center;min-height:400px;">
                <div style="width:50px;height:50px;border:3px solid rgba(255,255,255,.1);border-top-color:#e50914;border-radius:50%;animation:spin 1s linear infinite;"></div>
            </div>
            <style>@keyframes spin{to{transform:rotate(360deg)}}</style>`;
    }

    try {
        let movie = null;
        try {
            // Always revalidate against backend so newly-available trailer URLs are picked up.
            // Revalidate modal metadata so release dates do not remain stuck
            // on an older cached TMDB date after the backend receives updates.
            movie = await fetchDetails(canonicalId, type, provider, true);
        } catch (err) {
            // If network fails, gracefully fall back to cached/stale payload.
            movie = cached || readStaleDetailCache(canonicalId, type, provider);
            // Latest-feed cards already contain usable poster/title metadata.
            // Render that seed instead of showing an empty details panel when
            // TMDB/Play4u metadata is temporarily unavailable.
            if (!movie && seedItem && typeof seedItem === 'object') {
                movie = normalizeDetailPayload({ ...seedItem }, canonicalId);
            }
            if (!movie) throw err;
        }

        if (requestId !== activeModalRequestId) return;

        // Merge with initial data (from search results) to ensure we don't lose title/poster
        // if the info hydration is partial or returns "Unknown" due to TMDB proxy lag
        if (initial) {
            if (!movie.title || movie.title === 'Unknown') movie.title = initial.title || initial.name || movie.title;
            if (movie.title) movie.title = getTitle(movie);
            if (!movie.image) movie.image = initial.image || initial.poster_path;
            if (!movie.cover) movie.cover = initial.cover || initial.backdrop_path;
            if (!movie.releaseDate || /^n\/?a$/i.test(String(movie.releaseDate).trim())) {
                movie.releaseDate = initial.releaseDate || initial.release_date || initial.first_air_date;
            }
            if (!movie.provider && initial.provider) movie.provider = initial.provider;
        }

        renderDetailsModal(movie, canonicalId, type, provider);
        centerSimilarFinds();

        // --- BACKGROUND ENRICHMENT ---
        // Improve images/info in the background if they look bad.
        const isBad = (s) => !s || s.includes('placehold.co') || s.includes('No Image') || s.includes('No+Image') || s.includes('originalnull');
        if (isBad(getPoster(movie)) || !String(movie.description || movie.overview || '').trim() ||
            !(movie.runtime || movie.duration || movie.runTime || movie.totalEpisodes || movie.episodes?.length) ||
            (provider === 'dramacool' && movie.description?.includes('Dramacool lovers'))) {
            const cleanTitle = getTitle(movie);
            fetchJsonWithFallback(`/${encodeURIComponent(cleanTitle)}`, 4000).then(tmdbResults => {
                if (tmdbResults?.results?.length && requestId === activeModalRequestId) {
                    const match = tmdbResults.results[0];
                    // Search results intentionally stay lightweight. Fetch the
                    // canonical TMDB detail record so runtime, overview,
                    // genres and release metadata are available.
                    return fetchJsonWithFallback(
                        `/info/${encodeURIComponent(String(match.id))}?type=${encodeURIComponent(type === 'tv' ? 'tv' : 'movie')}`,
                        8000,
                    ).then((full) => ({ tmdb: full || match, match }));
                }
                return null;
            }).then((enriched) => {
                if (enriched && requestId === activeModalRequestId) {
                    const tmdb = enriched.tmdb;
                    let changed = false;
                    if (isBad(movie.image)) { movie.image = tmdb.image || tmdb.poster_path; changed = true; }
                    if (isBad(movie.cover)) { movie.cover = tmdb.cover || tmdb.backdrop_path; changed = true; }
                    if (!movie.rating || movie.rating == 0) { movie.rating = tmdb.rating || tmdb.vote_average; changed = true; }
                    if (!movie.description || movie.description.includes('Dramacool lovers')) {
                        movie.description = tmdb.description || tmdb.overview;
                        changed = true;
                    }
                    if (!movie.overview && tmdb.overview) {
                        movie.overview = tmdb.overview;
                        changed = true;
                    }
                    if (!movie.runtime && !movie.duration && tmdb.runtime) {
                        movie.runtime = tmdb.runtime;
                        movie.duration = tmdb.runtime;
                        changed = true;
                    }
                    if (!movie.totalEpisodes && tmdb.number_of_episodes) {
                        movie.totalEpisodes = tmdb.number_of_episodes;
                        changed = true;
                    }
                    if ((!movie.genres || !movie.genres.length) && tmdb.genres) {
                        movie.genres = tmdb.genres;
                        changed = true;
                    }
                    const existingRelease = String(movie.releaseDate || movie.release_date || movie.first_air_date || '').trim();
                    const tmdbRelease = tmdb.releaseDate || tmdb.release_date || tmdb.first_air_date;
                    if ((!existingRelease || /^n\/?a$/i.test(existingRelease)) && tmdbRelease) {
                        movie.releaseDate = tmdbRelease;
                        movie.release_date = tmdbRelease;
                        changed = true;
                    }
                    if (changed) renderDetailsModal(movie, canonicalId, type, provider);
                }
            }).catch(() => { });
        }
    } catch (err) {
        if (requestId !== activeModalRequestId) return;
        console.error('Details error:', err);
        const userMessage =
            String(err?.message || '').toLowerCase().includes('timed out')
                ? 'Request timed out. Try again in a moment.'
                : (err?.message || 'Failed to fetch details');
        modalBody.innerHTML = `
            <div style="padding:4rem;text-align:center;">
                <i class="fa-solid fa-circle-exclamation" style="font-size:3rem;color:#e50914;margin-bottom:1rem;display:block"></i>
                <h3>Couldn't load details</h3>
                <p style="color:var(--text-muted);margin-top:.5rem">${userMessage}</p>
            </div>`;
    }
}

// === Homepage Watch Together ===
(function() {
    if (document.getElementById('homeWatchPartyBtn')) {
        initHomeWatchParty();
    }
})();

function initHomeWatchParty() {
    const btn = document.getElementById('homeWatchPartyBtn');
    const panel = document.getElementById('homeWatchPartyPanel');
    const closeBtn = document.getElementById('homeWatchPartyClose');
    const backdrop = panel?.querySelector('.watch-party-home-backdrop');
    const stage = document.getElementById('homeWatchPartyStage');
    let ws = null;
    let name = '';
    let roomCode = '';
    let role = '';
    let visibility = 'public';
    let step = 'name';
    let publicRooms = [];
    let members = [];
    let userId = '';
    let intentionallyLeft = false;
    let reconnectAttempts = 0;
    let homeWpCopied = false;
    let homeWpCopyTimer = null;
    let chatMessages = [];
    let homeWpAudioCtx = null;
    let homeWpChatCooldownUntil = 0;
const RECONNECT_DELAYS = [1000, 2000, 4000, 8000];
    let reconnectTimer = null;
    let homePendingMessages = [];

    // Parse wpRoom/wpUser from URL for guest navigation from player.html
    (function() {
        try {
            const params = new URLSearchParams(location.search);
            const urlRoom = String(params.get('wpRoom') || '').trim();
            const urlUser = String(params.get('wpUser') || params.get('wpUserId') || '').trim();
            if (urlRoom) {
                try { sessionStorage.setItem('wpRoomCode', urlRoom); } catch (_) {}
                if (urlUser) try { sessionStorage.setItem('wpUserId', urlUser); } catch (_) {}
            }
        } catch (_) {}
    })();

    function closeWs() {
        if (ws) { try { ws.close(); } catch (_) {} ws = null; }
    }

    function wsUrl() {
        const apiRoot = String((getCurrentApiSource() === 'local' ? LOCAL_API : PROD_API) || '').replace(/\/meta\/tmdb\/?$/i, '');
        try {
            const parsed = new URL(apiRoot || location.origin, location.href);
            parsed.protocol = parsed.protocol === 'https:' ? 'wss:' : 'ws:';
            parsed.pathname = '/watch-party/ws';
            parsed.search = '';
            parsed.hash = '';
            return parsed.toString();
        } catch (_) {
            const protocol = location.protocol === 'https:' ? 'wss:' : 'ws:';
            return `${protocol}//${location.host}/watch-party/ws`;
        }
    }

    let homePollMode = false;
    let homePollClientId = '';
    let homePollTimer = null;
    let homeWsFailed = false;

    function getHomeApiRoot() {
        const root = String((getCurrentApiSource() === 'local' ? LOCAL_API : PROD_API) || '').replace(/\/meta\/tmdb\/?$/i, '');
        return root || location.origin;
    }

    function getHomePollClientId() {
        if (homePollClientId) return homePollClientId;
        homePollClientId = (() => { try { return String(sessionStorage.getItem('wpPollId') || ''); } catch (_) { return ''; } })();
        if (!homePollClientId) {
            homePollClientId = 'c' + Math.random().toString(36).slice(2, 12);
            try { sessionStorage.setItem('wpPollId', homePollClientId); } catch (_) {}
        }
        return homePollClientId;
    }

    function startHomeHttpPolling() {
        if (homePollMode) return;
        homePollMode = true;
        console.log('[watch-party-home] WebSocket blocked; using HTTP polling fallback');
        if (ws) { try { ws.close(); } catch (_) {} ws = null; }
        const pending = homePendingMessages.splice(0);
        pending.forEach((message) => {
            try {
                const parsed = JSON.parse(message);
                if (parsed && parsed.type) {
                    const { type, ...payload } = parsed;
                    send({ type, ...payload });
                }
            } catch (_) {}
        });
        const poll = () => {
            const base = getHomeApiRoot();
            fetch(`${base}/watch-party/poll?clientId=${encodeURIComponent(getHomePollClientId())}`, { cache: 'no-store' })
                .then((res) => res.json())
                .then((data) => {
                    if (data && Array.isArray(data.events)) {
                        data.events.forEach((msg) => {
                            if (msg && msg.type) handleMsg(msg);
                        });
                    }
                })
                .catch(() => {});
        };
        poll();
        if (homePollTimer) clearInterval(homePollTimer);
        homePollTimer = setInterval(poll, 1800);
    }

    function ensureSocket() {
        if (homePollMode) return null;
        if (ws && (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING)) return ws;
        if (ws) { try { ws.close(); } catch (_) {} }
        ws = new WebSocket(wsUrl());
        let settled = false;
        const fallback = () => {
            if (settled) return;
            settled = true;
            startHomeHttpPolling();
        };
        ws.addEventListener('open', () => {
            settled = true;
            homeWsFailed = false;
            reconnectAttempts = 0;
            if (roomCode) {
                send({ type: 'room:join', code: roomCode, name: name || getName(), previousUserId: userId });
            }
        });
        ws.addEventListener('close', () => {
            if (homePollMode) return;
            if (!intentionallyLeft && roomCode && reconnectAttempts < RECONNECT_DELAYS.length) {
                const delay = RECONNECT_DELAYS[reconnectAttempts];
                reconnectAttempts++;
                reconnectTimer = setTimeout(() => { ensureSocket(); }, delay);
            }
        });
        ws.addEventListener('error', () => {
            homeWsFailed = true;
            setTimeout(fallback, 500);
        });
        setTimeout(() => { if (!homePollMode && !settled) fallback(); }, 4000);
        ws.addEventListener('message', (e) => {
            try {
                const msg = JSON.parse(e.data);
                handleMsg(msg);
            } catch (_) {}
        });
        return ws;
    }

    function send(data) {
        if (homePollMode) {
            const base = getHomeApiRoot();
            fetch(`${base}/watch-party/action`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ clientId: getHomePollClientId(), ...data }),
            }).catch(() => {});
            return;
        }
        if (ws && ws.readyState === WebSocket.OPEN) {
            ws.send(JSON.stringify(data));
        } else if (ws && ws.readyState === WebSocket.CONNECTING) {
            homePendingMessages.push(JSON.stringify(data));
        }
    }

    function syncHostHomeState() {
        if (roomCode && role === 'host') {
            send({ type: 'host:navigating-home', code: roomCode });
            send({ type: 'rooms:list' });
        }
    }

    function syncHomeWatchPartyUrlState() {
        try {
            const nextUrl = new URL(location.href);
            if (roomCode) {
                nextUrl.searchParams.set('wpRoom', String(roomCode));
                if (userId) nextUrl.searchParams.set('wpUser', String(userId));
            } else {
                nextUrl.searchParams.delete('wpRoom');
                nextUrl.searchParams.delete('wpUser');
                nextUrl.searchParams.delete('wpUserId');
            }
            history.replaceState(null, '', nextUrl.toString());
        } catch (_) {}
    }

    function getName() {
        try { return String(localStorage.getItem('streamverse_watch_party_name') || '').trim(); } catch (_) { return ''; }
    }

    function saveName(val) {
        const n = String(val || '').trim();
        if (n) {
            name = n;
            try { localStorage.setItem('streamverse_watch_party_name', n); } catch (_) {}
        }
    }

    function toast(msg) {
        let el = document.getElementById('homeWpToast');
        if (!el) {
            el = document.createElement('div');
            el.id = 'homeWpToast';
            el.className = 'watch-party-home-toast';
            document.body.appendChild(el);
        }
        el.textContent = msg;
        el.classList.add('show');
        clearTimeout(el._t);
        el._t = setTimeout(() => el.classList.remove('show'), 3000);
    }

    function playHomeChatTick() {
        try {
            const Ctx = window.AudioContext || window.webkitAudioContext;
            if (!Ctx) return;
            if (!homeWpAudioCtx) homeWpAudioCtx = new Ctx();
            if (homeWpAudioCtx.state === 'suspended') {
                homeWpAudioCtx.resume().catch(() => {});
            }
            const now = homeWpAudioCtx.currentTime;
            const oscillator = homeWpAudioCtx.createOscillator();
            const gain = homeWpAudioCtx.createGain();
            oscillator.type = 'sine';
            oscillator.frequency.setValueAtTime(1320, now);
            oscillator.frequency.exponentialRampToValueAtTime(980, now + 0.045);
            gain.gain.setValueAtTime(0.0001, now);
            gain.gain.exponentialRampToValueAtTime(0.018, now + 0.008);
            gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);
            oscillator.connect(gain);
            gain.connect(homeWpAudioCtx.destination);
            oscillator.start(now);
            oscillator.stop(now + 0.095);
        } catch (_) {}
    }

    function handleMsg(msg) {
        if (msg.type === 'room:created') {
            roomCode = msg.code;
            role = 'host';
            userId = msg.userId || '';
            step = 'room';
            chatMessages = [];
            syncHomeWatchPartyUrlState();
            try { sessionStorage.setItem('wpRoomCode', String(msg.code || '')); } catch (_) {}
            try { sessionStorage.setItem('wpUserId', String(msg.userId || '')); } catch (_) {}
            render();
            syncHostHomeState();
        }
        if (msg.type === 'room:joined') {
            roomCode = msg.code;
            role = msg.role || 'guest';
            userId = msg.userId || '';
            members = msg.members || [];
            step = 'room';
            chatMessages = [];
            syncHomeWatchPartyUrlState();
            try { sessionStorage.setItem('wpRoomCode', String(msg.code || '')); } catch (_) {}
            try { sessionStorage.setItem('wpUserId', String(msg.userId || '')); } catch (_) {}
            render();
            if (role === 'host') syncHostHomeState();
            // If host is already playing content (has route), navigate guest to player
            if (msg.state && msg.state.route && msg.state.route.id && role === 'guest') {
                navigateToPlayer(msg.state.route, msg.state.currentTime);
            }
        }
        if (msg.type === 'rooms:public') {
            publicRooms = Array.isArray(msg.rooms) ? msg.rooms : [];
            render();
        }
        if (msg.type === 'room:update') {
            members = Array.isArray(msg.members) ? msg.members : (members || []);
            render();
        }
        if (msg.type === 'room:members') {
            members = Array.isArray(msg.members) ? msg.members : (members || []);
            const selfMember = members.find(m => String(m?.id || '') === String(userId || ''));
            const inferredRole = String(selfMember?.role || '').toLowerCase();
            if (inferredRole === 'host' || inferredRole === 'guest') {
                role = inferredRole;
            }
            render();
        }
        if (msg.type === 'room:left') {
            roomCode = '';
            role = '';
            userId = '';
            members = [];
            chatMessages = [];
            step = 'mode';
            intentionallyLeft = false;
            syncHomeWatchPartyUrlState();
            try { sessionStorage.removeItem('wpRoomCode'); } catch (_) {}
            try { sessionStorage.removeItem('wpUserId'); } catch (_) {}
            render();
        }
        if (msg.type === 'media_changed') {
            const params = msg.params || {};
            if (role === 'guest' && roomCode && params.id) {
                navigateToPlayer(params, msg.currentTime);
            }
        }
        if (msg.type === 'player:sync' && msg.action === 'route') {
            const route = msg.route || {};
            if (role === 'guest' && roomCode && route.id) {
                navigateToPlayer(route, msg.currentTime);
            }
        }
        if (msg.type === 'room:error') {
            toast(msg.message || 'Error');
            roomCode = '';
            role = '';
            userId = '';
            members = [];
            chatMessages = [];
            step = 'mode';
            syncHomeWatchPartyUrlState();
            try { sessionStorage.removeItem('wpRoomCode'); } catch (_) {}
            try { sessionStorage.removeItem('wpUserId'); } catch (_) {}
            render();
        }
        if (msg.type === 'host:away') {
            if (role === 'guest') {
                const existing = stage?.querySelector('.watch-party-home-waiting');
                if (!existing) {
                    const waitingEl = document.createElement('div');
                    waitingEl.className = 'watch-party-home-waiting';
                    waitingEl.innerHTML = '<i class="fa-solid fa-clock"></i><strong>Host disconnected</strong><span>Attempting to transfer host...</span>';
                    const badge = stage?.querySelector('.watch-party-home-room-badge');
                    if (badge) badge.after(waitingEl);
                }
            }
        }
        if (msg.type === 'host:transferred') {
            members = (Array.isArray(members) ? members : []).map((m) => ({
                ...m,
                role: String(m?.id || '') === String(msg.newHostId || '') ? 'host' : 'guest'
            }));
            const newHostMember = members.find(m => m.id === msg.newHostId);
            const newHostName = msg.newHostName || newHostMember?.name || 'Unknown';
            if (msg.newHostId && msg.newHostId === userId) {
                role = 'host';
                if (stage) {
                    stage.querySelector('.watch-party-home-waiting')?.remove();
                    const status = stage?.querySelector('.watch-party-home-status');
                    if (status) status.textContent = 'You are now the host!';
                }
            } else {
                if (stage) {
                    stage.querySelector('.watch-party-home-waiting')?.remove();
                    const status = stage?.querySelector('.watch-party-home-status');
                    if (status) status.textContent = `New host: ${newHostName}`;
                }
            }
            render();
        }
        if (msg.type === 'host:reconnected') {
            if (role === 'guest') {
                stage?.querySelector('.watch-party-home-waiting')?.remove();
                const status = stage?.querySelector('.watch-party-home-status');
                if (status) status.textContent = 'Host is back!';
            }
        }
        if (msg.type === 'chat:message') {
            const isSelf = String(msg.userId || '') === String(userId || '');
            chatMessages.push({
                id: msg.id || `${Date.now()}`,
                userId: msg.userId || '',
                name: msg.name || 'Viewer',
                text: msg.text || '',
                timestamp: Number(msg.timestamp || Date.now())
            });
            if (chatMessages.length > 80) chatMessages = chatMessages.slice(-80);
            if (!isSelf) playHomeChatTick();
            if (step === 'room') {
                render();
                const list = document.getElementById('homeWpChatMessages');
                if (list) list.scrollTop = list.scrollHeight;
            }
        }
    }

    function navigateToPlayer(params, currentTime) {
        const nextUrl = new URL('/player', location.href);
        nextUrl.searchParams.set('wpRoom', roomCode);
        nextUrl.searchParams.set('wpGuest', userId || '1');
        for (const [k, v] of Object.entries(params || {})) {
            if (v) nextUrl.searchParams.set(k, String(v));
        }
        if (currentTime > 0) nextUrl.searchParams.set('t', String(Math.floor(Number(currentTime))));
        closePanel();
        closeWs();
        try { sessionStorage.removeItem('wpBackNav'); } catch (_) {}
        try { sessionStorage.removeItem('wpCancel'); } catch (_) {}
        localStorage.setItem('streamverse_watch_party_pending_media', roomCode + ':' + (params?.id || ''));
        window.location.href = nextUrl.toString();
    }

    function render() {
        if (!stage) return;
        if (step === 'settings') {
            stage.innerHTML = getHomeSettingsMarkup();
        } else if (step === 'name') {
            stage.innerHTML = getHomeNameMarkup();
            const inp = document.getElementById('homeWpName');
            if (inp) inp.value = name || getName();
        } else if (step === 'mode') {
            stage.innerHTML = getHomeModeMarkup();
            renderHomePublicList();
        } else if (step === 'room') {
            stage.innerHTML = getHomeRoomMarkup();
            if (role === 'guest') {
                const existing = stage.querySelector('.watch-party-home-waiting');
                if (!existing) {
                    const waitingEl = document.createElement('div');
                    waitingEl.className = 'watch-party-home-waiting';
                    waitingEl.innerHTML = '<i class="fa-solid fa-clock"></i><strong>Host is looking for a movie...</strong><span>Waiting for the host to pick something to watch</span>';
                    const badge = stage.querySelector('.watch-party-home-room-badge');
                    if (badge) badge.after(waitingEl);
                }
            }
        }
    }

    function getHomeNameMarkup() {
        const stored = getName();
        return `
            <div class="watch-party-home-label">Username:</div>
            <input id="homeWpName" maxlength="32" placeholder="Display name" value="${escHtml(stored)}" />
            <button class="primary" data-wp-action="save-name">Create User</button>
        `;
    }

    function getHomeSettingsMarkup() {
        const currentName = escHtml(name || getName());
        return `
            <div class="watch-party-home-settings-card">
                <div class="watch-party-home-settings-back">
                    <button type="button" class="watch-party-home-settings-back-btn" data-wp-action="back-from-settings"><i class="fa-solid fa-arrow-left"></i> Back</button>
                </div>
                <div class="watch-party-home-label"><i class="fa-solid fa-gear"></i> Settings</div>
                <div class="watch-party-home-settings-field">
                    <label class="watch-party-home-settings-label">Display Name</label>
                    <input id="homeWpSettingsName" maxlength="32" placeholder="Display name" value="${currentName}" />
                </div>
                <button class="primary" data-wp-action="save-settings-name">Save</button>
            </div>
        `;
    }

    function getHomeModeMarkup() {
        const n = escHtml(name || getName());
        return `
            <div class="watch-party-home-label">${n} - Public or Private room?</div>
            <div class="watch-party-home-segmented">
                <button type="button" class="${visibility === 'public' ? 'active' : ''}" data-wp-action="set-public">Public</button>
                <button type="button" class="${visibility === 'private' ? 'active' : ''}" data-wp-action="set-private">Private</button>
            </div>
            ${visibility === 'private' ? `
                <button class="primary" data-wp-action="create-room">Create Room</button>
                <div class="watch-party-home-helper">Or Join</div>
                <div class="watch-party-home-join-row">
                    <input id="homeWpCode" maxlength="6" placeholder="Room Code" autocomplete="off" autocapitalize="characters" />
                    <button type="button" data-wp-action="paste-code" aria-label="Paste room code"><i class="fa-solid fa-paste"></i></button>
                    <button class="primary" data-wp-action="join-room" style="background:rgba(255,74,93,.14);border-color:rgba(255,31,62,.72);color:#ff727e">Join</button>
                </div>
            ` : `
                <div class="watch-party-home-label">Public Server List:</div>
                <div class="watch-party-home-public-list" id="homeWpPublicList"></div>
                <button class="primary" data-wp-action="create-room">Create Public Room</button>
                <button type="button" data-wp-action="refresh-public" style="padding:10px;border-radius:12px;border:1px solid rgba(255,255,255,.12);background:rgba(255,255,255,.06);color:#fff;cursor:pointer;font-weight:600;font-size:13px;">Refresh</button>
            `}
        `;
    }

    function getHomeRoomMarkup() {
        const selfMember = (Array.isArray(members) ? members : []).find((m) => String(m?.id || '') === String(userId || ''));
        const effectiveRole = String(selfMember?.role || role || 'guest').toLowerCase() === 'host' ? 'host' : 'guest';
        const chatHtml = chatMessages.length
            ? chatMessages.map((msg) => {
                const isSelf = String(msg.userId || '') === String(userId || '');
                return `
                    <div class="watch-party-home-chat-msg${isSelf ? ' is-self' : ''}">
                        <div class="watch-party-home-chat-user">${escHtml(msg.name || 'Viewer')}</div>
                        <div class="watch-party-home-chat-bubble">${escHtml(msg.text || '')}</div>
                    </div>
                `;
            }).join('')
            : '<div class="watch-party-home-chat-empty">No messages yet. Say hi.</div>';
        return `
            <div class="watch-party-home-room-badge">
                <div class="watch-party-home-room-line">
                    <span class="watch-party-home-room-code">${escHtml(roomCode)}</span>
                    <button type="button" class="watch-party-home-copy-btn ${homeWpCopied ? 'copied' : ''}" data-wp-action="copy-code" aria-label="Copy room code"><i class="fa-solid ${homeWpCopied ? 'fa-check' : 'fa-copy'}"></i></button>
                </div>
                <div class="watch-party-home-room-role"><i class="fa-solid fa-${effectiveRole === 'host' ? 'crown' : 'user'}"></i> You are the ${effectiveRole === 'host' ? 'Host' : 'Guest'}</div>
            </div>
            <div class="watch-party-home-members" id="homeWpMembers">
                ${members.map(m => `
                    <span class="watch-party-home-member ${m.role === 'host' ? 'watch-party-home-member-host' : ''}">${m.role === 'host' ? '<i class="fa-solid fa-crown"></i>' : '<i class="fa-solid fa-user"></i>'} ${escHtml(m.name || 'Unknown')}</span>
                `).join('')}
            </div>
            ${effectiveRole === 'guest' ? '' : '<div class="watch-party-home-status"><i class="fa-solid fa-info-circle"></i> Browse movies below and click Watch Now to start watching together</div>'}
            <div class="watch-party-home-chatbox">
                <div class="watch-party-home-chat-head"><i class="fa-solid fa-comment"></i> Room Chat</div>
                <div class="watch-party-home-chat-messages" id="homeWpChatMessages">${chatHtml}</div>
                <form class="watch-party-home-chat-form" id="homeWpChatForm">
                    <input id="homeWpChatInput" maxlength="500" placeholder="Message the room..." autocomplete="off" />
                    <button type="submit">Send</button>
                </form>
            </div>
            <button class="watch-party-home-leave" data-wp-action="leave-room">Leave Room</button>
        `;
    }

    function sendHomeChat(event) {
        event?.preventDefault?.();
        const input = document.getElementById('homeWpChatInput');
        const text = String(input?.value || '').trim();
        if (!text || !roomCode) return;
        const now = Date.now();
        const remainingMs = homeWpChatCooldownUntil - now;
        if (remainingMs > 0) {
            toast(`Wait ${Math.ceil(remainingMs / 1000)}s before sending again`);
            return;
        }
        send({ type: 'chat:send', text });
        homeWpChatCooldownUntil = now + 2000;
        if (input) input.value = '';
    }

    function renderHomePublicList() {
        const root = document.getElementById('homeWpPublicList');
        if (!root) return;
        root.innerHTML = '';
        const list = publicRooms.slice(0, 8);
        if (!list.length) {
            root.innerHTML = '<div style="color:rgba(255,255,255,.35);font-size:13px;text-align:center;padding:16px;">No servers are on right now come back later!</div>';
            return;
        }
        list.forEach(room => {
            const row = document.createElement('div');
            row.className = 'watch-party-home-public-room';
            const title = String(room.title || '').trim() || `Room ${escHtml(room.code || '')}`;
            const count = Number(room.count) || 1;
            const image = String(room.image || '').trim();
            const hostName = String(room.hostName || '').trim() || 'Host';
            const posterHtml = image
                ? `<img class="watch-party-home-public-poster" src="${escHtml(image)}" alt="" loading="lazy" onerror="this.style.display='none';this.nextElementSibling.style.display='flex'" /><div class="watch-party-home-public-poster-fallback" style="display:none"><i class="fa-solid fa-film"></i></div>`
                : `<div class="watch-party-home-public-poster-fallback"><i class="fa-solid fa-film"></i></div>`;
            row.innerHTML = `
                ${posterHtml}
                <div class="watch-party-home-public-body">
                    <div class="watch-party-home-public-title" title="${escHtml(title)}">${escHtml(title)}</div>
                    <div class="watch-party-home-public-meta"><i class="fa-solid fa-crown" style="color:gold;font-size:10px"></i> ${escHtml(hostName)} &middot; ${escHtml(room.code || '')} &middot; ${count} ${count === 1 ? 'viewer' : 'viewers'}</div>
                </div>
                <button type="button" class="watch-party-home-public-join" data-wp-action="join-room" data-room-code="${escHtml(room.code || '')}">Join</button>
            `;
            root.appendChild(row);
        });
    }

    function clickHandler(e) {
        const el = e.target?.closest?.('[data-wp-action]');
        if (!el) return;
        const action = String(el.getAttribute('data-wp-action') || '').trim();
        if (!action) return;

        if (action === 'save-name') {
            const inp = document.getElementById('homeWpName');
            if (inp) {
                const val = String(inp.value || '').trim();
                if (val) {
                    saveName(val);
                    step = 'mode';
                    render();
                }
            }
        }
        if (action === 'set-public') { visibility = 'public'; render(); }
        if (action === 'set-private') { visibility = 'private'; render(); }
        if (action === 'create-room') {
            ensureSocket();
            send({
                type: 'room:create',
                isPublic: visibility === 'public',
                name: name || getName(),
                title: 'Watch Party',
                image: '',
                currentTime: 0,
                paused: true,
                route: null,
            });
        }
        if (action === 'join-room') {
            const code = el.getAttribute('data-room-code') || document.getElementById('homeWpCode')?.value || '';
            const c = String(code || '').trim().toUpperCase();
            if (!c) return toast('Enter a room code');
            ensureSocket();
            send({ type: 'room:join', code: c, name: name || getName(), previousUserId: userId });
        }
        if (action === 'paste-code') {
            navigator.clipboard.readText().then(text => {
                const inp = document.getElementById('homeWpCode');
                if (inp) inp.value = String(text || '').trim().toUpperCase().slice(0, 6);
            }).catch(() => toast('Could not paste'));
        }
        if (action === 'refresh-public') {
            ensureSocket();
            send({ type: 'rooms:list' });
        }
        if (action === 'leave-room') {
            intentionallyLeft = true;
            send({ type: 'room:leave' });
            roomCode = '';
            role = '';
            userId = '';
            members = [];
            chatMessages = [];
            step = 'mode';
            syncHomeWatchPartyUrlState();
            render();
        }
        if (action === 'copy-code') {
            const code = String(roomCode || '').trim();
            if (!code) return;
            try {
                if (navigator.clipboard?.writeText) navigator.clipboard.writeText(code);
                else {
                    const inp = document.createElement('input');
                    inp.value = code;
                    document.body.appendChild(inp);
                    inp.select();
                    document.execCommand('copy');
                    inp.remove();
                }
                homeWpCopied = true;
                render();
                if (homeWpCopyTimer) clearTimeout(homeWpCopyTimer);
                homeWpCopyTimer = setTimeout(() => { homeWpCopied = false; render(); }, 1800);
            } catch (_) {
                toast('Failed to copy');
            }
        }
        if (action === 'open-settings') {
            step = 'settings';
            render();
        }
        if (action === 'back-from-settings') {
            if (roomCode) step = 'room';
            else step = 'mode';
            render();
        }
        if (action === 'save-settings-name') {
            const inp = document.getElementById('homeWpSettingsName');
            if (inp) {
                const val = String(inp.value || '').trim();
                if (val) {
                    saveName(val);
                    if (roomCode) step = 'room';
                    else step = 'mode';
                    render();
                }
            }
        }
    }

    function keydownHandler(e) {
        if (e.key === 'Enter') {
            if (e.target?.id === 'homeWpName') {
                const inp = document.getElementById('homeWpName');
                if (inp) {
                    const val = String(inp.value || '').trim();
                    if (val) {
                        saveName(val);
                        step = 'mode';
                        render();
                    }
                }
            }
            if (e.target?.id === 'homeWpSettingsName') {
                const inp = document.getElementById('homeWpSettingsName');
                if (inp) {
                    const val = String(inp.value || '').trim();
                    if (val) {
                        saveName(val);
                        if (roomCode) step = 'room';
                        else step = 'mode';
                        render();
                    }
                }
            }
        }
    }

    function escHtml(s) {
        if (typeof s !== 'string') return String(s || '');
        return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    }

    function openPanel() {
        if (panel) panel.style.display = 'flex';
        document.body.style.overflow = 'hidden';
        document.body.classList.add('watch-party-home-open');
        if (roomCode) {
            render();
            return;
        }
        // Restore stale room from sessionStorage (e.g. after navigating back from player.html)
        const storedCode = (() => { try { return String(sessionStorage.getItem('wpRoomCode') || '').trim(); } catch (_) { return ''; } })();
        const storedUserId = (() => { try { return String(sessionStorage.getItem('wpUserId') || '').trim(); } catch (_) { return ''; } })();
        if (storedCode && !roomCode) {
            roomCode = storedCode;
            userId = storedUserId;
            name = getName();
            step = 'room';
            ensureSocket();
            render();
            return;
        }
        name = getName();
        if (name) {
            step = 'mode';
            ensureSocket();
            send({ type: 'rooms:list' });
        } else {
            step = 'name';
        }
        render();
    }

    function closePanel() {
        if (panel) panel.style.display = 'none';
        document.body.style.overflow = '';
        document.body.classList.remove('watch-party-home-open');
    }

    btn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (panel?.style.display === 'flex') {
            closePanel();
        } else {
            openPanel();
        }
    });

    // Minimize = hide panel only, keep WS + room intact
    const collapseBtn = document.getElementById('homeWatchPartyCollapse');
    if (collapseBtn) collapseBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        closePanel();
    });

    const settingsBtn = document.getElementById('homeWatchPartySettings');
    if (settingsBtn) settingsBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        step = 'settings';
        render();
    });

    // Close = same as minimize — just hide panel, don't destroy room
    if (closeBtn) closeBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        closePanel();
    });

    if (backdrop) backdrop.addEventListener('click', closePanel);

    // Cleanup WS on page unload
    window.addEventListener('beforeunload', () => {
        if (ws) { try { ws.close(); } catch (_) {} }
        if (reconnectTimer) clearTimeout(reconnectTimer);
    });
    if (panel) {
        panel.addEventListener('click', clickHandler);
        panel.addEventListener('keydown', keydownHandler);
        panel.addEventListener('submit', (e) => {
            if (e.target?.id === 'homeWpChatForm') sendHomeChat(e);
        });
    }

    // Intercept Watch Now to append room code when host is in a room
    const origWatchNow = window.watchNow;
    window.watchNow = function(id, type, provider, animeLike) {
        if (roomCode && role === 'host') {
            intentionallyLeft = true;
            closeWs();
            try { sessionStorage.removeItem('wpBackNav'); } catch (_) {}
            try { sessionStorage.removeItem('wpCancel'); } catch (_) {}
            if (window._wpAutoOpenTimer) { clearTimeout(window._wpAutoOpenTimer); window._wpAutoOpenTimer = null; }
            const apiSource = getCurrentApiSource();
            const params = new URLSearchParams();
            const canonicalId = normalizeTmdbId(id);
            params.set('id', String(canonicalId || ''));
            const safeType = (String(type || '').trim().toLowerCase() === 'tv') ? 'tv' : 'movie';
            const resolvedProvider = getDefaultPlaybackProvider(safeType, provider, animeLike);
            params.set('type', safeType);
            params.set('apiSource', String(apiSource || ''));
            if (resolvedProvider) params.set('provider', String(resolvedProvider));
            params.set('wpRoom', roomCode);
            closePanel();
            window.location.href = `/player?${params.toString()}`;
        } else {
            origWatchNow.call(window, id, type, provider, animeLike);
        }
    };

    // Auto-open panel if session has a room code (guest navigated from player or host returned)
    const storedCode = (() => { try { return String(sessionStorage.getItem('wpRoomCode') || '').trim(); } catch (_) { return ''; } })();
    if (storedCode) {
        window._wpAutoOpenTimer = setTimeout(() => {
            window._wpAutoOpenTimer = null;
            openPanel();
        }, 150);
    }
}

