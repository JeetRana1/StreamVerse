// Apply the saved site appearance before rendering anime content.
document.documentElement.dataset.interfaceStyle =
    localStorage.getItem('streamverse:interface-style-v2') === 'ticket' ? 'ticket' : 'normal';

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
    const url = window.location.href;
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
const API_TIMEOUT_MS = 7000;
const CACHE_TTL_MS = 5 * 60 * 1000;
const CACHE_PREFIX = 'sv_cache_v1:';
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
    const saved = String(localStorage.getItem('api_source') || '').toLowerCase();
    const source = saved === 'local' || saved === 'prod' ? saved : getDefaultApiSource();
    if (source === 'local') return 'prod';
    return source;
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

async function fetchJson(url, timeoutMs = API_TIMEOUT_MS) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
        const res = await fetch(url, { signal: controller.signal });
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
async function fetchJsonWithFallback(urlOrPath, timeoutMs = API_TIMEOUT_MS) {
    let fullUrl = urlOrPath.startsWith('http') ? urlOrPath : `${BASE_URL}${urlOrPath}`;
    try {
        return await fetchJson(fullUrl, timeoutMs);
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
                return await fetchJson(fallbackUrl, timeoutMs + 3000);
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
const popularMoviesGrid = document.getElementById('popular-movies-grid');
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
const similarMemoryCache = new Map();
const SIMILAR_CACHE_TTL_MS = 10 * 60 * 1000;
let activeModalRequestId = 0;
let searchVersion = 0;
let hydrationObserver = null;
let continueSelectionMode = false;
let continueSelectedKeys = new Set();
let continueRenderSignature = '';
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
    startAnimeActiveUsersCounter();
    cacheClearBtn?.addEventListener('click', clearOldAppCache);
    if (location.pathname.endsWith('/anime.html')) {
        initContinueWatchingControls();
        applyContinueGridLayout();
        loadContinueWatching();
        return;
    }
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

    const sharedMovieId = new URLSearchParams(window.location.search).get('movie');
    const sharedMovieType = new URLSearchParams(window.location.search).get('type') === 'tv' ? 'tv' : 'movie';
    if (sharedMovieId) {
        setTimeout(() => openDetails(sharedMovieId, sharedMovieType), 0);
    }

    const promises = [
        fetchTrending(),
        fetchSection('movie', popularMoviesGrid, 'movie'),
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

window.addEventListener('resize', () => {
    applyContinueGridLayout();
});

function startAnimeActiveUsersCounter() {
    const badge = document.getElementById('active-users-counter');
    if (!badge || !window.crypto?.randomUUID) return;
    const id = sessionStorage.getItem('sv_presence_id') || crypto.randomUUID();
    sessionStorage.setItem('sv_presence_id', id);
    const beat = async () => {
        try {
            const response = await fetch(`${new URL(BASE_URL).origin}/presence/heartbeat`, {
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
        setInterval(beat, 2000);
    window.addEventListener('pagehide', () => {
        try {
            navigator.sendBeacon(endpoint.replace('/heartbeat', '/leave'),
                new Blob([JSON.stringify({ id })], { type: 'application/json' }));
        } catch (_) { }
    }, { once: true });
}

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
    if (explicit) return explicit;

    const source = String(item?.url || item?.link || item?.sourceUrl || item?.href || item?.id || '').trim().toLowerCase();
    if (!source) return '';

    if (source.includes('dramacool')) return 'dramacool';
    if (source.includes('flixhq')) return 'flixhq';
    if (source.includes('animesalt')) return 'animesalt';
    if (source.includes('justanime')) return 'animesalt';
    if (source.includes('satoru')) return 'animesalt';
    if (source.includes('hdstream4u') || source.includes('hubstream')) return 'hdstream4u';

    return '';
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
function loadContinueWatching() {
    if (!continueWatchingGrid || !continueWatchingSection) return;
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
            ? items.filter((item) => item && String(item.id || '').trim() && String(item.type || '').trim() && (
                item.anime === true || String(item.db || '').toLowerCase() === 'anilist' ||
                /^anikoto$/i.test(String(item.provider || item.sourceProvider || ''))
            ))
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

function removeContinueWatchingEntry(id, type) {
    try {
        const items = getContinueWatchingItems();
        const removed = items.filter((row) => (
            window.StreamVerseStorage.sameWork(row, { id, type, namespace: 'tmdb' })
        ));
        window.StreamVerseStorage.removeTitles(removed);
    } catch (_) {
        // Ignore storage failures.
    }
}

function initContinueWatchingControls() {
    if (!continueClearToggleBtn || !continueClearConfirmBtn || !continueClearCancelBtn) return;

    const enterSelectionMode = () => {
        continueSelectionMode = true;
        continueSelectedKeys = new Set();
        loadContinueWatching();
    };
    const cancelSelectionMode = () => {
        continueSelectionMode = false;
        continueSelectedKeys = new Set();
        loadContinueWatching();
    };
    const clearSelected = () => {
        if (!continueSelectedKeys.size) return;
        const items = getContinueWatchingItems();
        window.StreamVerseStorage.removeTitles(items.filter((item) => continueSelectedKeys.has(getContinueItemKey(item))));
        continueSelectionMode = false;
        continueSelectedKeys = new Set();
        loadContinueWatching();
    };
    const clearAll = () => {
        const items = getContinueWatchingItems();
        if (!items.length) return;
        window.StreamVerseStorage.removeTitles(items);
        continueSelectionMode = false;
        continueSelectedKeys = new Set();
        loadContinueWatching();
    };

    continueClearToggleBtn.onclick = enterSelectionMode;
    continueClearCancelBtn.onclick = cancelSelectionMode;
    continueClearConfirmBtn.onclick = clearSelected;
    if (continueClearAllBtn) continueClearAllBtn.onclick = clearAll;
}

function updateContinueWatchingControls(totalCount = 0) {
    if (!continueClearToggleBtn || !continueClearConfirmBtn || !continueClearCancelBtn) return;

    continueWatchingSection?.classList.toggle('continue-selection-active', continueSelectionMode);
    const hasItems = Number(totalCount) > 0;
    continueClearToggleBtn.style.display = hasItems && !continueSelectionMode ? 'inline-flex' : 'none';
    continueClearConfirmBtn.style.display = hasItems && continueSelectionMode ? 'inline-flex' : 'none';
    if (continueClearAllBtn) {
        continueClearAllBtn.style.display = hasItems && continueSelectionMode ? 'inline-flex' : 'none';
    }
    continueClearCancelBtn.style.display = hasItems && continueSelectionMode ? 'inline-flex' : 'none';

    const selectedCount = continueSelectedKeys.size;
    continueClearConfirmBtn.textContent = selectedCount > 0 ? `Clear Selected (${selectedCount})` : 'Clear Selected';
    continueClearConfirmBtn.disabled = selectedCount === 0;
    continueClearConfirmBtn.style.opacity = selectedCount === 0 ? '0.55' : '1';
    continueClearConfirmBtn.style.cursor = selectedCount === 0 ? 'not-allowed' : 'pointer';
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
        continueWatchingSection.dataset.hasContent = 'false';
        updateContinueWatchingControls(0);
        return;
    }

    continueWatchingGrid.innerHTML = '';
    // Visibility is set after cards are rendered below.
    continueWatchingSection.dataset.hasContent = 'true';

    const maxInitialCards = 6;
    const initialItems = continueSelectionMode ? items.slice() : items.slice(0, maxInitialCards);
    const remainingItems = continueSelectionMode ? [] : items.slice(maxInitialCards);

    // Render initial cards
    initialItems.forEach(item => {
        const card = createContinueWatchingCard(item);
        continueWatchingGrid.appendChild(card);
    });

    // Add "more..." button if there are more items
    if (remainingItems.length > 0) {
        const moreButton = document.createElement('div');
        moreButton.className = 'continue-more-button';
        moreButton.innerHTML = `
            <div class="more-button-content">
                <i class="fa-solid fa-plus"></i>
                <span>Show ${remainingItems.length} more</span>
            </div>
        `;

        moreButton.onclick = () => {
            // Remove the button
            moreButton.remove();

            // Add remaining cards
            remainingItems.forEach(item => {
                const card = createContinueWatchingCard(item);
                continueWatchingGrid.appendChild(card);
            });
        };

        continueWatchingGrid.appendChild(moreButton);
    }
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

    const isBonusContinueItem = /bonus/i.test(String(item?.seasonTitle || item?.seasonName || item?.category || ''));
    const seasonNoRaw = Number(item?.seasonNo);
    const seasonNo = isBonusContinueItem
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
    const tvLabel = item.type === 'tv' ? ` - S${seasonNo}E${episodeNo}` : '';
    const seasonEpisodeBadge = item.type === 'tv' ? `<span class="season-episode-badge">S${seasonNo}E${episodeNo}</span>` : '';
    const typeBadge = item.type === 'tv'
        ? '<span class="meta-pill-left"><i class="fa-solid fa-tv"></i><span>TV</span></span>'
        : '<span class="meta-pill-left"><i class="fa-solid fa-film"></i><span>Movie</span></span>';

    card.innerHTML = `
        <img class="continue-card-poster" src="${imgUrl(item.poster)}" alt="${item.title}" loading="lazy"
             onerror="this.src='https://placehold.co/300x450/1a1a2e/e50914?text=No+Image'">
        ${continueSelectionMode ? `<button type="button" class="continue-select-toggle ${isSelected ? 'selected' : ''}" aria-label="Select item for clearing"><i class="fa-solid fa-check"></i></button>` : ''}
        ${seasonEpisodeBadge}
        <div class="movie-card-meta-left">
            ${typeBadge}
        </div>
        <div class="audio-badge">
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

async function fetchDetails(id, type, provider = '') {
    const key = getDetailKey(id, type, provider);
    const cached = readDetailCache(id, type, provider);
    if (cached) return cached;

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
        let overlap = 0;
        for (const token of tokens) {
            if (haystack.includes(token)) overlap += 1;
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
    if (titleNorm.startsWith(queryNorm)) return 3;
    if (titleNorm.includes(queryNorm)) return 2;

    const tokens = buildSearchTokens(queryNorm);
    return tokens.length && tokens.every((token) => titleNorm.includes(token)) ? 1 : 0;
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
    const raw = String(ep?.title || ep?.name || ep?.episodeName || ep?.episode_name || '').trim();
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

function extractModalSeasonEpisodes(payload) {
    const source = payload?.data || payload || {};
    return Array.isArray(source?.episodes)
        ? source.episodes
        : (Array.isArray(source?.season?.episodes) ? source.season.episodes : []);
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
    const detailed = extractModalSeasonEpisodes(payload).map(normalizeModalDetailedEpisode);
    if (!season || !detailed.length) return false;
    season.episodes = season.episodes.map((ep, idx) => {
        const episodeNo = getModalEpisodeNumber(ep, idx + 1);
        const rich = detailed.find((row) => Number(row.episodeNo || row.episode || row.number) === episodeNo);
        if (!rich) return ep;
        const providerTitle = getModalEpisodeTitle(ep, episodeNo);
        const richTitle = getModalEpisodeTitle(rich, episodeNo);
        const title = /^episode\s*\d*$/i.test(providerTitle) ? richTitle : providerTitle;
        return { ...ep, ...rich, title, name: title };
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
                if (extractModalSeasonEpisodes(parsed).length) {
                    modalSeasonEpisodeDetailCache.set(key, parsed);
                    return parsed;
                }
            } catch (_) { }
        }

        try {
            const apiOrigin = String(BASE_URL || '').split('/meta/tmdb')[0];
            const tmdbSeasonUrl = `https://www.themoviedb.org/tv/${encodeURIComponent(tmdbId)}/season/${encodeURIComponent(seasonNo)}`;
            const html = await fetchModalTextWithTimeout(`${apiOrigin}/utils/proxy?url=${encodeURIComponent(tmdbSeasonUrl)}`, 12000);
            const parsed = parseModalTmdbPublicSeasonHtml(html, seasonNo);
            if (parsed) {
                modalSeasonEpisodeDetailCache.set(key, parsed);
                return parsed;
            }
        } catch (_) { }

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
    const sourceSeasons = Array.isArray(movie?.seasons) ? movie.seasons : [];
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
            const seasonImage = isModalAnimeLike(movie) ? '' : getModalEpisodeImage(season);

            return {
                seasonNo,
                seasonTitle: String(season?.name || season?.title || `Season ${seasonNo}`).trim(),
                seasonKey: String(season?.providerAnimeId || season?.id || '').trim(),
                seasonImage,
                episodes: episodes.map((ep, epIdx) => ({
                    ...ep,
                    episodeNo: getModalEpisodeNumber(ep, epIdx + 1),
                    image: getModalEpisodeImage(ep, seasonImage) || ep?.image,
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

function getModalEpisodeKeys({ provider = '', seasonKey = '', episodeId = '', seasonNo = 0, episodeNo = 0, absoluteEpisodeNo = 0 }) {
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
            window.StreamVerseStorage.sameWork(row, { id, type, namespace: 'tmdb' }) ||
            (String(row?.id) === String(id) && (
                String(row?.db || row?.namespace || '').toLowerCase() === 'anilist' ||
                row?.anime === true
            ))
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

function isModalCurrentlyWatchingEpisode(continueEntry, seasonNo, episodeNo, progressInfo) {
    if (!continueEntry) return false;
    const entrySeasonNo = Number(continueEntry.seasonNo || 0) ||
        (Number(continueEntry.seasonIndex) >= 0 ? Number(continueEntry.seasonIndex) + 1 : 0);
    const entryEpisodeNo = Number(continueEntry.episodeNo || 0) ||
        (Number(continueEntry.episodeIndex) >= 0 ? Number(continueEntry.episodeIndex) + 1 : 0);
    if (entrySeasonNo !== Number(seasonNo || 0) || entryEpisodeNo !== Number(episodeNo || 0)) return false;

    const progressPercent = Number(progressInfo?.percent || 0);
    const entryPercent = Number(continueEntry.percent || continueEntry.progress || 0);
    const currentTime = Number(continueEntry.currentTime || progressInfo?.time || 0);
    const duration = Number(continueEntry.duration || progressInfo?.duration || 0);
    const computedPercent = Number.isFinite(duration) && duration > 0 ? (currentTime / duration) * 100 : 0;
    const bestPercent = Math.max(progressPercent, entryPercent, computedPercent);

    return currentTime >= 5 && bestPercent < 99.5;
}

function buildModalTvEpisodesSection(movie, id, type, provider = '') {
    if (String(type).toLowerCase() !== 'tv') return '';
    const seasons = normalizeModalTvSeasons(movie, { preferProviderEpisodes: false });
    if (!seasons.length) return '';
    const title = getTitle(movie);
    const titleSeasonMatch = title.match(/\b(?:season|series)\s*(\d+)\b|\b(\d+)(?:st|nd|rd|th)\s+season\b/i);
    const titleSeason = Number(movie.preferredSeasonNo || titleSeasonMatch?.[1] || titleSeasonMatch?.[2] || 0);
    const selectedSeason = seasons.find((season) => Number(season.seasonNo) === titleSeason)
        || seasons.find((season) => Number(season.seasonNo) === 1)
        || seasons[0];
    const providerOptions = isModalAnimeLike(movie) ? [] : getModalEpisodeProviderOptions(movie, provider);
    const showProviderDropdown = providerOptions.length > 1;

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
                                        class="modal-season-option ${season.seasonNo === selectedSeason.seasonNo ? 'selected' : ''}"
                                        data-season="${season.seasonNo}"
                                        role="option"
                                        aria-selected="${season.seasonNo === selectedSeason.seasonNo ? 'true' : 'false'}">
                                    ${escapeModalHtml(season.seasonTitle || `Season ${season.seasonNo}`)}
                                </button>
                            `).join('')}
                        </div>
                    </div>
                </div>
            </div>
            <div id="modal-episode-ranges" class="modal-episode-ranges" hidden></div>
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
    const ranges = document.getElementById('modal-episode-ranges');
    if (!root || !dropdown || !select || !menu || !list) return;

    let selectedProvider = isModalAnimeLike(movie) ? String(provider || 'anikoto').toLowerCase() : 'tmdb';
    let seasons = normalizeModalTvSeasons(movie, { preferProviderEpisodes: false });
    if (!seasons.length) return;
    const apiSource = getCurrentApiSource();
    const state = readModalEpisodeState(id, type);
    const continueEntry = readModalContinueWatchingEntry(id, type);
    const resumeEpisodeNo = Number(continueEntry?.episodeNo || continueEntry?.episode || 0);
    const modalFallbackImage = isModalAnimeLike(movie)
        ? (movie.image || '')
        : (getCover(movie) || getPoster(movie) || getModalEpisodeImage(movie));
    const preferredSeasonNo = Number(movie.preferredSeasonNo || 0);
    let selectedSeasonNo = Number(
        seasons.find((season) => Number(season.seasonNo) === preferredSeasonNo)?.seasonNo
        || seasons.find((season) => Number(season.seasonNo) === 1)?.seasonNo
        || seasons[0]?.seasonNo
        || 1
    );
    let selectedRangeStart = 0;
    if (resumeEpisodeNo > 0) selectedRangeStart = Math.floor((resumeEpisodeNo - 1) / 50) * 50;
    let episodeAscending = resumeEpisodeNo <= 0 || resumeEpisodeNo - selectedRangeStart <= 25;

    const renderEpisodeRanges = (season) => {
        if (!ranges) return;
        const sortButton = `<button type="button" class="modal-episode-sort" data-episode-sort title="Toggle episode order" aria-pressed="${episodeAscending ? 'true' : 'false'}"><i class="fa-solid ${episodeAscending ? 'fa-arrow-up-wide-short' : 'fa-arrow-down-wide-short'}" data-episode-sort-icon></i><span data-episode-sort-label>${episodeAscending ? 'Oldest first' : 'Newest first'}</span></button>`;
        const count = Array.isArray(season?.episodes) ? season.episodes.length : 0;
        if (count <= 100) {
            ranges.hidden = false;
            ranges.innerHTML = sortButton;
            ranges.querySelector('[data-episode-sort]')?.addEventListener('click', () => {
                episodeAscending = !episodeAscending;
                renderEpisodeRanges(season);
                renderSeason(selectedSeasonNo);
            });
            selectedRangeStart = 0;
            return;
        }
        const chunkSize = 50;
        const starts = Array.from({ length: Math.ceil(count / chunkSize) }, (_, index) => index * chunkSize);
        if (!starts.includes(selectedRangeStart)) selectedRangeStart = starts[0];
        ranges.hidden = false;
        ranges.innerHTML = sortButton + starts.map((start) => {
            const end = Math.min(count, start + chunkSize);
            return `<button type="button" class="modal-episode-range${start === selectedRangeStart ? ' selected' : ''}" data-episode-range="${start}">${start + 1}-${end}</button>`;
        }).join('');
        ranges.querySelector('[data-episode-sort]')?.addEventListener('click', () => {
            episodeAscending = !episodeAscending;
            renderEpisodeRanges(season);
            renderSeason(selectedSeasonNo);
        });
        ranges.querySelectorAll('[data-episode-range]').forEach((button) => {
            button.addEventListener('click', () => {
                selectedRangeStart = Number(button.dataset.episodeRange || 0);
                renderEpisodeRanges(season);
                renderSeason(selectedSeasonNo);
            });
        });
    };

    const setDropdownOpen = (isOpen) => {
        dropdown.classList.toggle('open', isOpen);
        select.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
    };

    const syncDropdownSelection = (season) => {
        selectedSeasonNo = Number(season?.seasonNo || selectedSeasonNo || 1);
        if (currentLabel) currentLabel.textContent = season?.seasonTitle || `Season ${selectedSeasonNo}`;
        menu.querySelectorAll('.modal-season-option').forEach((option) => {
            const isSelected = Number(option.dataset.season || 0) === selectedSeasonNo;
            option.classList.toggle('selected', isSelected);
            option.setAttribute('aria-selected', isSelected ? 'true' : 'false');
        });
    };

    const rebuildSeasonMenu = () => {
        const selectedSeason = seasons.find((season) => Number(season.seasonNo) === selectedSeasonNo) || seasons[0];
        selectedSeasonNo = Number(selectedSeason?.seasonNo || 1);
        menu.innerHTML = seasons.map((season) => `
            <button type="button"
                    class="modal-season-option ${Number(season.seasonNo) === selectedSeasonNo ? 'selected' : ''}"
                    data-season="${escapeModalHtml(season.seasonNo)}"
                    role="option"
                    aria-selected="${Number(season.seasonNo) === selectedSeasonNo ? 'true' : 'false'}">
                ${escapeModalHtml(season.seasonTitle || `Season ${season.seasonNo}`)}
            </button>
        `).join('');
        menu.querySelectorAll('.modal-season-option').forEach((option) => {
            option.addEventListener('click', (event) => {
                event.stopPropagation();
                renderSeason(option.dataset.season || '1');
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

    const renderSeason = (seasonNoValue) => {
        const seasonNo = Number(seasonNoValue || 1);
        const season = seasons.find((row) => Number(row.seasonNo) === seasonNo) || seasons[0];
        if (!season) return;
        syncDropdownSelection(season);
        renderEpisodeRanges(season);

        const modalAnimeLike = isModalAnimeLike(movie);
        const visibleEpisodes = season.episodes
            .slice(selectedRangeStart, selectedRangeStart + 50)
            .sort((a, b) => (episodeAscending ? 1 : -1) * (Number(a.episodeNo || a.number || 0) - Number(b.episodeNo || b.number || 0)));
        list.innerHTML = visibleEpisodes.map((ep, idx) => {
            const episodeNo = Number(ep.episodeNo || selectedRangeStart + idx + 1);
            const episodeId = String(ep.id || ep.episodeId || '').trim();
            const absoluteEpisodeNo = getModalEpisodeAbsoluteNo(seasons, season.seasonNo, episodeNo);
            const activeProviderRaw = selectedProvider === 'tmdb' ? provider : selectedProvider;
            const activeProviderName = String(activeProviderRaw || '').trim().toLowerCase();
            const activeProvider = modalAnimeLike &&
                !['animesalt', 'anikoto'].includes(activeProviderName)
                ? ''
                : activeProviderRaw;
            const keys = getModalEpisodeKeys({
                provider: activeProvider,
                seasonKey: season.seasonKey,
                episodeId,
                seasonNo: season.seasonNo,
                episodeNo,
                absoluteEpisodeNo,
            });
            const progressInfo = getBestModalEpisodeProgress(state.progress, keys);
            const percent = Math.max(0, Math.min(100, Number(progressInfo.percent || 0)));
            const isWatched = keys.some((key) => state.watched.has(key)) || percent >= 99.5;
            const isCurrentlyWatching = !isWatched && isModalCurrentlyWatchingEpisode(continueEntry, season.seasonNo, episodeNo, progressInfo);
            const title = getModalEpisodeTitle(ep, episodeNo);
            const desc = String(ep.description || ep.overview || ep.summary || '').trim();
            const thumb = getModalEpisodeImage(ep, season.seasonImage || modalFallbackImage);
            const resumeTime = getModalResumeTime(progressInfo);
            const safeSeasonTitle = `Season ${season.seasonNo}`;

            const params = new URLSearchParams();
            params.set('db', 'anilist');
            params.set('anime', '1');
            params.set('id', String(id || ''));
            params.set('type', 'tv');
            params.set('apiSource', String(apiSource || ''));
            params.set('season', String(season.seasonNo));
            params.set('episode', String(episodeNo));
            params.set('resume', '0');
            params.set('t', String(resumeTime));
            if (activeProvider && selectedProvider !== 'tmdb') {
                params.set('provider', String(activeProvider));
            } else if (provider) {
                const fallbackProvider = String(provider || '').trim().toLowerCase();
                if (!modalAnimeLike || ['animesalt', 'anikoto'].includes(fallbackProvider)) {
                    params.set('provider', String(provider));
                }
            }
            params.set('seasonTitle', safeSeasonTitle);
            if (season.seasonKey) params.set('seasonKey', season.seasonKey);
            if (episodeId) params.set('episodeId', episodeId);
            if (absoluteEpisodeNo > 0) params.set('absoluteEpisode', String(absoluteEpisodeNo));

            return `
                <button type="button"
                        class="modal-episode-item ${isWatched ? 'watched' : ''} ${isCurrentlyWatching ? 'currently-watching' : ''}"
                        data-watch-url="/player?${escapeModalHtml(params.toString())}">
                    <div class="modal-episode-thumb ${thumb ? '' : 'no-thumb'}">
                        ${thumb ? `<img src="${escapeModalHtml(thumb)}" alt="" loading="lazy"
                             onerror="this.parentElement.classList.add('no-thumb'); this.remove(); this.parentElement.insertAdjacentHTML('beforeend', '<span>${episodeNo}</span>');">` : `<span>${episodeNo}</span>`}
                    </div>
                    <div class="modal-episode-copy">
                        <div class="modal-episode-row">
                            <span class="modal-episode-number">E${episodeNo}</span>
                            <strong>${escapeModalHtml(title)}</strong>
                            ${isCurrentlyWatching ? '<span class="modal-episode-current">Currently watching</span>' : ''}
                            ${isWatched ? '<span class="modal-episode-seen">Seen</span>' : ''}
                        </div>
                        ${desc ? `<p>${escapeModalHtml(desc)}</p>` : ''}
                        <div class="modal-episode-progress" aria-label="${Math.round(percent)}% watched">
                            <span style="width:${percent}%"></span>
                        </div>
                    </div>
                    <i class="fa-solid fa-play modal-episode-play"></i>
                </button>
            `;
        }).join('');

        list.querySelectorAll('.modal-episode-item').forEach((btn) => {
            btn.addEventListener('click', () => {
                const url = btn.getAttribute('data-watch-url');
                if (url) window.location.href = url;
            });
        });

        // AniKoto is authoritative for anime episodes. Never hydrate these
        // rows through the shared TMDB episode-details fallback.
        if (!isModalAnimeLike(movie) && !season._modalHydrated && !season._modalHydrating) {
            season._modalHydrating = true;
            hydrateModalSeasonEpisodeDetails(id, season).then((changed) => {
                season._modalHydrating = false;
                if (changed && Number(selectedSeasonNo) === Number(season.seasonNo)) {
                    renderSeason(season.seasonNo);
                }
            }).catch(() => {
                season._modalHydrating = false;
            });
        }
    };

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
        selectedSeasonNo = Number(seasons.find((season) => Number(season.seasonNo) === 1)?.seasonNo || seasons[0]?.seasonNo || 1);
            rebuildSeasonMenu();
            renderSeason(selectedSeasonNo);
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
    renderSeason(selectedSeasonNo);
}

function renderDetailsModal(movie, id, type, provider = '', catalogOptions = null) {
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
            <div class="modal-header-bg ${hasTrailer ? 'trailer-clickable' : ''}" style="background-image:url('${cover}')" ${hasTrailer ? `id="modal-hero-bg" data-trailer-url="${safeTrailerUrl}" data-cover="${safeCover}"` : ''}>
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
                    <button class="btn btn-watch-now" onclick="watchNow('${id}','${type}', '${resolvedProvider}', ${isModalAnimeLike(movie) ? 'true' : 'false'})">
                        <i class="fa-solid fa-play"></i> Watch Now
                    </button>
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

                ${catalogOptions ? catalogOptions.episodesHtml : buildModalTvEpisodesSection(movie, id, type, resolvedProvider)}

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

    if (catalogOptions) {
        catalogOptions.onRender();
        return;
    }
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
                                const seasonNo = watchedItem.seasonNo || watchedItem.season || 1;
                                const episodeNo = watchedItem.episodeNo || watchedItem.episode || 1;
                                seasonEpisodeBadge = `<span class="similar-type-badge tv-meta-pill">S${seasonNo}E${episodeNo}</span>`;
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
                    <div class="movie-card" onclick="openDetails('${movieId}', '${movieType}', '${movieProvider}')">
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
async function fetchTrending() {
    const cacheKey = 'trending:all:day';
    try {
        const cached = readCache(cacheKey);
        if (cached?.results?.length) {
            const cachedItems = (cached.results || [])
                .filter(item => hasUsableMediaId(item) && hasPositiveRating(item))
                .slice(0, 12);
            heroItems = cachedItems.slice(0, 5);
            if (heroItems.length && typeof displayHero === 'function') {
                displayHero(heroItems[0]);
                startHeroRotation();
            }
            displayGrid(cachedItems, trendingGrid);
        }

        // Explicitly using the full path to ensure we hit the meta/tmdb trending
        const data = await fetchJsonWithFallback('/trending');
        writeCache(cacheKey, data);
        const items = (data.results || [])
            .filter(item => hasUsableMediaId(item) && hasPositiveRating(item))
            .slice(0, 12);
        if (!items.length) return true;

        heroItems = items.slice(0, 5);
        if (heroItems.length) {
            displayHero(heroItems[0]);
            startHeroRotation();
        }
        displayGrid(items, trendingGrid);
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
        allMediaMoreBtn.textContent = allMediaState.loading ? 'Loading...' : 'Load More';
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
        const detailsPromise = fetchDetails(item.id, itemType, itemProvider);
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

        // Hydrate other metadata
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
}

// ------------------ HERO ---------------------------------------------------
function displayHero(item) {
    if (!item) return;
    if (!heroSection || !heroContainer) return;
    const title = getTitle(item);
    const year = getYear(item);
    const rating = getRating(item);
    const bg = getCover(item);
    const type = getType(item);
    const id = getCanonicalTmdbId(item, item.id);
    const provider = getDefaultPlaybackProvider(type, getItemProvider(item), isModalAnimeLike(item));

    heroSection.style.backgroundImage = `url('${bg}')`;
    heroSection.classList.add('is-switching');
    setTimeout(() => heroSection.classList.remove('is-switching'), 260);

    // Add Animation Class
    const heroInfo = heroContainer.querySelector('.hero-info');
    if (heroInfo) {
        heroInfo.classList.remove('animate-in');
        void heroInfo.offsetWidth; // Trigger reflow
        heroInfo.classList.add('animate-in');
    }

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
                </div>
                <p class="hero-description">${item.description || item.overview || ''}</p>
                <div class="hero-btns">
                    <button class="btn btn-watch-now" onclick="watchNow('${id}','${type}','${provider}', ${isModalAnimeLike(item) ? 'true' : 'false'})">
                        <i class="fa-solid fa-play"></i> Watch Now
                    </button>
                    <button class="btn btn-more-info" onclick="openDetails('${id}','${type}')">
                        <i class="fa-solid fa-circle-info"></i> More Info
                    </button>
                </div>
            </div>
        </div>
    `;
    const heroInfoBtn = heroContainer.querySelector('.btn-more-info');
    if (heroInfoBtn) {
        heroInfoBtn.addEventListener('mouseenter', () => prefetchDetails(id, type), { once: true });
        heroInfoBtn.addEventListener('touchstart', () => prefetchDetails(id, type), { once: true, passive: true });
    }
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
    const eased = easeOutCubic(raw);
    activeDot.style.setProperty('--hero-progress', eased.toFixed(4));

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
function displayGrid(items, container, forcedType = null, options = {}) {
    if (!container) return;
    container.innerHTML = '';
    const includeUnrated = !!options.includeUnrated;
    const shouldRememberFeaturedKey = [
        trendingGrid,
        popularMoviesGrid,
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
                        hydrateGridCard(itemData, card);
                    }
                    hydrationObserver.unobserve(card);
                }
            });
        }, { rootMargin: '80px' });
    }

    renderItems.forEach(item => {
        const normalizedItem = item && typeof item === 'object' ? { ...item } : item;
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
                        const seasonNo = watchedItem.seasonNo || watchedItem.season || 1;
                        const episodeNo = watchedItem.episodeNo || watchedItem.episode || 1;
                        seasonEpisodeBadge = `<span class="season-episode-badge">S${seasonNo}E${episodeNo}</span>`;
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
            <img src="${poster}" alt="${title}" loading="lazy"
                 onerror="this.src='https://placehold.co/300x450/1a1a2e/e50914?text=No+Image'">
            <span class="quality-badge">HD</span>
            <div class="card-rating-ring" style="--rating-progress:${ratingProgress}">
                <span class="card-rating-ring-value"><i class="fa-solid fa-star"></i> ${rating}</span>
            </div>
            ${seasonEpisodeBadge}
            <div class="movie-card-info">
                <h3 class="movie-card-title">${title}</h3>
                <div class="movie-card-meta">
                    <span>${year}</span>
                    <span><i class="fa-solid fa-star rating"></i> ${rating}</span>
                </div>
            </div>
        `;
        card.onclick = () => openDetails(id, type, provider, normalizedItem);
        card.addEventListener('mouseenter', () => prefetchDetails(id, type, provider), { once: true });
        card.addEventListener('touchstart', () => prefetchDetails(id, type, provider), { once: true, passive: true });
        card.addEventListener('pointerdown', () => prefetchDetails(id, type, provider), { once: true, passive: true });

        container.appendChild(card);
        if (container !== trendingGrid && container !== popularTvGrid) {
            hydrationObserver.observe(card);
        }
    });

    if (container.closest && container.closest('#content-rows') && container.id !== 'genre-results-grid') {
        applyGenreFilter().catch(() => { });
    }
}

// ------------------ DISPLAY ------------------------------------------------
// Alias for backward compatibility
function displayMovies(items, container, type) { displayGrid(items, container, type); }

// ------------------ SEARCH -------------------------------------------------
let searchTimeout;

async function triggerSearch(immediate = false) {
    if (location.pathname.endsWith('/anime.html')) return;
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
        let data;
        // Use the centralized fetchJsonWithFallback which already handles prod/local routing
        data = await fetchJsonWithFallback(`/${encodeURIComponent(q)}`, 9000);

        if (version !== searchVersion) return; // Ignore stale results

        const mergedResults = [...(data?.results || [])];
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
if (initialSearchQuery.length >= 2 && searchInput && heroSection && contentRows && searchPage) {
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
}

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
window.addEventListener('streamverse-auth-ready', () => loadContinueWatching());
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

    showTrailerEmbed(`https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1&rel=0&controls=1&fs=1&modestbranding=1&playsinline=1&iv_load_policy=3&disablekb=0`);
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

    const savePlaybackReturnState = () => {
        try {
            const savedScrollY = Number(window.storedScrollPosition);
            const returnUrl = new URL(window.location.href);
            if (returnUrl.pathname.endsWith('/anime.html')) {
                returnUrl.searchParams.delete('animeDetail');
            }
            sessionStorage.setItem('streamverse_playback_return', JSON.stringify({
                url: returnUrl.toString(),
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
            window.location.href = window.StreamVerseStorage.replayUrl(continueEntry, getCurrentApiSource());
            return;
        }

        // User explicitly chose Start Over.
        removeContinueWatchingEntry(canonicalId, type);
        params.set('resume', '0');
        params.set('t', '0');
    }

    if (resolvedProvider) params.set('provider', String(resolvedProvider));
    if (safeType === 'tv') {
        try {
            const response = await fetch(`${BASE_URL}/info/${encodeURIComponent(canonicalId)}?type=tv`);
            const details = response.ok ? await response.json() : null;
            const seasons = Array.isArray(details?.seasons) ? details.seasons : [];
            const season = seasons.find((row) => Number(row?.season ?? row?.season_number ?? row?.seasonNo) === 1) || seasons[0];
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
    if (type === 'movie') sectionId = 'popular-movies-section';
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
async function openDetails(id, type, provider = '', seedItem = null) {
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
    const requestId = ++activeModalRequestId;

    const cached = readDetailCache(canonicalId, type, provider);
    const initial = cached || (seedItem && typeof seedItem === 'object' ? { ...seedItem, id: getCanonicalTmdbId(seedItem, canonicalId) } : null);

    if (initial) {
        renderDetailsModal(initial, canonicalId, type, provider);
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
            movie = await fetchDetails(canonicalId, type, provider);
        } catch (err) {
            // If network fails, gracefully fall back to cached/stale payload.
            movie = cached || readStaleDetailCache(canonicalId, type, provider);
            if (!movie) throw err;
        }

        if (requestId !== activeModalRequestId) return;

        // Merge with initial data (from search results) to ensure we don't lose title/poster
        // if the info hydration is partial or returns "Unknown" due to TMDB proxy lag
        if (initial) {
            if (!movie.title || movie.title === 'Unknown') movie.title = initial.title || initial.name || movie.title;
            if (!movie.image) movie.image = initial.image || initial.poster_path;
            if (!movie.cover) movie.cover = initial.cover || initial.backdrop_path;
            if (!movie.releaseDate) movie.releaseDate = initial.releaseDate || initial.release_date || initial.first_air_date;
        }

        renderDetailsModal(movie, canonicalId, type, provider);

        // --- BACKGROUND ENRICHMENT ---
        // Improve images/info in the background if they look bad.
        const isBad = (s) => !s || s.includes('placehold.co') || s.includes('No Image') || s.includes('No+Image') || s.includes('originalnull');
        if (isBad(getPoster(movie)) || (provider === 'dramacool' && movie.description?.includes('Dramacool lovers'))) {
            const cleanTitle = getTitle(movie);
            fetchJsonWithFallback(`/${encodeURIComponent(cleanTitle)}`, 4000).then(tmdbResults => {
                if (tmdbResults?.results?.length && requestId === activeModalRequestId) {
                    const tmdb = tmdbResults.results[0];
                    let changed = false;
                    if (isBad(movie.image)) { movie.image = tmdb.image || tmdb.poster_path; changed = true; }
                    if (isBad(movie.cover)) { movie.cover = tmdb.cover || tmdb.backdrop_path; changed = true; }
                    if (!movie.rating || movie.rating == 0) { movie.rating = tmdb.rating || tmdb.vote_average; changed = true; }
                    if (!movie.description || movie.description.includes('Dramacool lovers')) {
                        movie.description = tmdb.description || tmdb.overview;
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

let animeHomePollMode = false;
    let animeHomePollClientId = '';
    let animeHomePollTimer = null;

    function getAnimeHomeApiRoot() {
        const root = String((getCurrentApiSource() === 'local' ? LOCAL_API : PROD_API) || '').replace(/\/meta\/tmdb\/?$/i, '');
        return root || location.origin;
    }

    function getAnimeHomePollClientId() {
        if (animeHomePollClientId) return animeHomePollClientId;
        animeHomePollClientId = (() => { try { return String(sessionStorage.getItem('wpPollId') || ''); } catch (_) { return ''; } })();
        if (!animeHomePollClientId) {
            animeHomePollClientId = 'c' + Math.random().toString(36).slice(2, 12);
            try { sessionStorage.setItem('wpPollId', animeHomePollClientId); } catch (_) {}
        }
        return animeHomePollClientId;
    }

    function startAnimeHomeHttpPolling() {
        if (animeHomePollMode) return;
        animeHomePollMode = true;
        console.log('[watch-party-anime] WebSocket blocked; using HTTP polling fallback');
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
            const base = getAnimeHomeApiRoot();
            fetch(`${base}/watch-party/poll?clientId=${encodeURIComponent(getAnimeHomePollClientId())}`, { cache: 'no-store' })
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
        if (animeHomePollTimer) clearInterval(animeHomePollTimer);
        animeHomePollTimer = setInterval(poll, 1800);
    }

    function ensureSocket() {
        if (animeHomePollMode) return null;
        if (ws && (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING)) return ws;
        if (ws) { try { ws.close(); } catch (_) {} }
        ws = new WebSocket(wsUrl());
        let settled = false;
        const fallback = () => {
            if (settled) return;
            settled = true;
            startAnimeHomeHttpPolling();
        };
        ws.addEventListener('open', () => {
            settled = true;
            reconnectAttempts = 0;
            if (roomCode) {
                send({ type: 'room:join', code: roomCode, name: name || getName(), previousUserId: userId });
            }
        });
        ws.addEventListener('close', () => {
            if (animeHomePollMode) return;
            if (!intentionallyLeft && roomCode && reconnectAttempts < RECONNECT_DELAYS.length) {
                const delay = RECONNECT_DELAYS[reconnectAttempts];
                reconnectAttempts++;
                reconnectTimer = setTimeout(() => { ensureSocket(); }, delay);
            }
        });
        ws.addEventListener('error', () => {
            setTimeout(fallback, 500);
        });
        setTimeout(() => { if (!animeHomePollMode && !settled) fallback(); }, 4000);
        ws.addEventListener('message', (e) => {
            try {
                const msg = JSON.parse(e.data);
                handleMsg(msg);
            } catch (_) {}
        });
        return ws;
    }

    function send(data) {
        if (animeHomePollMode) {
            const base = getAnimeHomeApiRoot();
            fetch(`${base}/watch-party/action`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ clientId: getAnimeHomePollClientId(), ...data }),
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

// Anime page mode.
if (location.pathname.endsWith('/anime.html')) {
    window.addEventListener('DOMContentLoaded', () => {
        const apiBase = String(BASE_URL || '').replace(/\/meta\/tmdb\/?$/i, '');
        const grid = document.getElementById('trending-grid');
        const loadMoreButton = document.getElementById('anime-load-more');
        const categoryList = document.getElementById('anime-categories');
        const searchInput = document.getElementById('search-input');
        const searchButton = document.getElementById('search-btn');
        const searchCloseButton = document.getElementById('search-close-btn');
        const heroSearchButton = document.getElementById('anime-hero-search');
        const catalogTitle = document.getElementById('catalog-title');
        const catalogSubtitle = document.getElementById('catalog-subtitle');
        const resultCount = document.getElementById('anime-result-count');
        const upcomingSection = document.getElementById('anime-upcoming-section');
        const upcomingGrid = document.getElementById('anime-upcoming-grid');
        const upcomingCount = document.getElementById('anime-upcoming-count');
        const upcomingLoadMore = document.getElementById('anime-upcoming-load-more');
        if (!grid) return;
        document.querySelectorAll('.api-switcher, .genre-filter-btn').forEach((element) => element.style.setProperty('display', 'none', 'important'));

        const titleOf = (item) => typeof item.title === 'object'
            ? (item.title.english || item.title.romaji || item.title.userPreferred || item.title.native || 'Untitled')
            : (item.title || item.name || 'Untitled');
        const imageOf = (item) => item.coverImage?.extraLarge || item.coverImage?.large || item.image || item.cover || '';
        const modalImageOf = (item) => {
            const source = String(item.coverImage?.extraLarge || item.coverImage?.large || item.image || item.cover || '');
            // AniList exposes extraLarge through the GraphQL field, but its
            // CDN URL still commonly uses the /cover/large/ path. Do not
            // rewrite the CDN path because /cover/extra_large/ is not a
            // public AniList asset path.
            return source;
        };
        const fetchAniListArtwork = async (item) => {
            const id = Number(item?.id);
            if (!Number.isInteger(id) || id <= 0) return {};
            try {
                const response = await fetch('https://graphql.anilist.co', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
                    body: JSON.stringify({
                        query: 'query($id:Int){Media(id:$id,type:ANIME){coverImage{large extraLarge} bannerImage}}',
                        variables: { id },
                    }),
                    signal: AbortSignal.timeout(7000),
                });
                if (!response.ok) return {};
                const media = (await response.json())?.data?.Media;
                return media ? { coverImage: media.coverImage, bannerImage: media.bannerImage } : {};
            } catch (_) {
                return {};
            }
        };
        let animeTmdbMapPromise;
        const fetchMappedTmdbId = async (anilistId, type) => {
            if (!anilistId) return '';
            try {
                animeTmdbMapPromise ||= fetch('https://raw.githubusercontent.com/Fribb/anime-lists/master/anime-list-mini.json')
                    .then((response) => response.ok ? response.json() : [])
                    .catch(() => []);
                const rows = await animeTmdbMapPromise;
                const row = Array.isArray(rows) ? rows.find((entry) => String(entry?.anilist_id) === String(anilistId)) : null;
                const mapping = row?.themoviedb_id;
                const season = row?.season;
                return {
                    id: String(type) === 'movie' ? String(mapping?.movie || '') : String(mapping?.tv || ''),
                    season: String(type) === 'movie' ? 0 : Number(season?.tmdb || 0),
                };
            } catch (_) {
                return '';
            }
        };
        const fetchTmdbArtwork = async (item) => {
            const title = titleOf(item);
            if (!title) return {};
            const normalizeTitle = (value) => String(value || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
            try {
                const tmdbBase = String(BASE_URL || '').replace(/\/+$/, '');
                const mediaType = String(item.type || item.format || '').toLowerCase() === 'movie' ? 'movie' : 'tv';
                const mapped = await fetchMappedTmdbId(item.id, mediaType);
                if (mapped.id) {
                    const mappedId = mapped.id;
                    const details = await fetchJson(`${tmdbBase}/info/${encodeURIComponent(mappedId)}?type=${mediaType}`, undefined, 9000);
                    return {
                        tmdbBackdrop: details?.cover || details?.backdrop_path || '',
                        tmdbMapped: true,
                        tmdbSeason: mapped.season,
                    };
                }
                const seasonMatch = title.match(/\b(?:season|series)\s*(\d+)\b|\b(\d+)(?:st|nd|rd|th)\s+season\b/i);
                const searchTitles = [title];
                if (seasonMatch) {
                    const baseTitle = title.replace(/\s*(?:season|series)\s*\d+\b|\s*\b\d+(?:st|nd|rd|th)\s+season\b/i, '').trim();
                    if (baseTitle) searchTitles.push(baseTitle);
                }
                let match;
                for (const searchTitle of searchTitles) {
                    const search = await fetchJson(`${tmdbBase}/${encodeURIComponent(searchTitle)}`, undefined, 9000);
                    const wanted = normalizeTitle(searchTitle);
                    const searchRows = rowsOf(search);
                    match = searchRows.find((row) => normalizeTitle(row?.title || row?.name) === wanted) || searchRows[0];
                    if (match?.id) break;
                }
                if (!match?.id) return {};
                const details = await fetchJson(`${tmdbBase}/info/${encodeURIComponent(match.id)}?type=${mediaType}`, undefined, 9000);
                const backdrop = details?.cover || details?.backdrop_path || match.cover || match.backdrop || '';
                return backdrop ? { tmdbBackdrop: backdrop } : {};
            } catch (_) {
                return {};
            }
        };
        const fetchTmdbSeasons = async (item, tmdbId) => {
            if (!tmdbId || String(item.type || item.format || '').toLowerCase() === 'movie') return [];
            try {
                const details = await fetchJson(`${String(BASE_URL || '').replace(/\/+$/, '')}/info/${encodeURIComponent(tmdbId)}?type=tv`);
                const seasons = (Array.isArray(details?.seasons) ? details.seasons : [])
                    .filter((season) => Number(season?.season || season?.season_number) > 0)
                    .filter((season) => !item.tmdbMapped || !Number(item.tmdbSeason) ||
                        Number(season.season || season.season_number) === Number(item.tmdbSeason));
                return Promise.all(seasons.map(async (season) => {
                    const seasonNo = Number(season.season || season.season_number);
                    try {
                        const data = await fetchJson(`${String(BASE_URL || '').replace(/\/+$/, '')}/info/${encodeURIComponent(tmdbId)}?type=tv&season=${seasonNo}&details=true`, undefined, 12000);
                        return {
                            season: seasonNo,
                            name: season.name || `Season ${seasonNo}`,
                            episodes: (Array.isArray(data?.episodes) ? data.episodes : []).map((episode) => ({
                                number: episode.episode_number,
                                title: episode.name || `Episode ${episode.episode_number}`,
                                image: episode.still_path ? `https://image.tmdb.org/t/p/w300${episode.still_path}` : '',
                            })),
                        };
                    } catch (_) {
                        return { season: seasonNo, name: season.name || `Season ${seasonNo}`, episodes: [] };
                    }
                }));
            } catch (_) {
                return [];
            }
        };
        const fetchAnikotoSeasons = async (item) => {
            const title = titleOf(item);
            if (!title || String(item.type || item.format || '').toLowerCase() === 'movie') return [];
            try {
                const base = String(apiBase || '').replace(/\/+$/, '');
                const search = await fetchJson(`${base}/anime/anikoto/${encodeURIComponent(title)}`, undefined, 12000);
                const wanted = String(title).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
                const match = rowsOf(search).find((row) =>
                    String(row?.title || row?.name || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim() === wanted
                );
                if (!match?.id) return [];
                const info = await fetchJson(`${base}/anime/anikoto/info?id=${encodeURIComponent(match.id)}`, undefined, 15000);
                const titleMatch = title.match(/\b(?:season|series)\s*(\d+)\b|\b(\d+)(?:st|nd|rd|th)\s+season\b/i);
                const requestedSeason = Number(titleMatch?.[1] || titleMatch?.[2] || 1);
                const baseTitle = title.replace(/\s*(?:season|series)\s*\d+\b|\s*\b\d+(?:st|nd|rd|th)\s+season\b/i, '').trim();
                const normalizedBase = baseTitle.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
                const related = Array.isArray(info?.relatedAnime) ? info.relatedAnime : [];
                const candidates = [match, ...related].filter((row, index, rows) => {
                    const rowTitle = String(row?.title || row?.name || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
                    const rowType = String(row?.type || row?.format || '').toLowerCase();
                    return row?.id && rows.findIndex((entry) => String(entry.id) === String(row.id)) === index &&
                        !rowType.includes('movie') && !rowType.includes('special') &&
                        (rowTitle === normalizedBase || rowTitle.startsWith(`${normalizedBase} `) || normalizedBase.startsWith(`${rowTitle} `));
                }).slice(0, 12);
                const seasons = [];
                for (const candidate of candidates) {
                    let candidateInfo = candidate.id === match.id ? info : null;
                    if (!candidateInfo) {
                        try {
                            candidateInfo = await fetchJson(`${base}/anime/anikoto/info?id=${encodeURIComponent(candidate.id)}`, undefined, 15000);
                        } catch (_) { continue; }
                    }
                    const providerEpisodes = Array.isArray(candidateInfo?.episodes) ? candidateInfo.episodes : [];
                    if (!providerEpisodes.length) continue;
                    const candidateTitle = String(candidateInfo.title || candidate.title || '');
                    const candidateSeasonMatch = candidateTitle.match(/\b(?:season|series)\s*(\d+)\b|\b(\d+)(?:st|nd|rd|th)\s+season\b/i);
                    const seasonNo = Number(candidateSeasonMatch?.[1] || candidateSeasonMatch?.[2] || (candidate.id === match.id ? requestedSeason : seasons.length + 1));
                    seasons.push({
                        season: seasonNo,
                        name: `Season ${seasonNo}`,
                        episodes: providerEpisodes.map((episode) => ({
                            id: episode.id,
                            number: episode.number || episode.episode,
                            title: episode.title || `Episode ${episode.number || episode.episode}`,
                            image: '',
                        })),
                    });
                }
                return seasons.sort((a, b) => a.season - b.season);
            } catch (_) {
                return [];
            }
        };
        const escapeHtml = (value) => String(value || '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
        const playUrl = (item) => {
            const title = titleOf(item);
            const normalizedTitle = String(title).toLowerCase();
            const seasonNo = Number(
                normalizedTitle.match(/\bseason\s*(\d+)\b/)?.[1]
                || normalizedTitle.match(/\b(\d+)(?:st|nd|rd|th)\s+season\b/)?.[1]
                || 1,
            ) || 1;
            const partNo = Number(normalizedTitle.match(/\b(?:part|cour)\s*(\d+)\b/)?.[1] || 0);
            const seasonTitle = `Season ${seasonNo}${partNo ? ` (Part ${partNo})` : ''}`;
            const params = new URLSearchParams({
                db: 'anilist', anime: '1', type: String(item.type || item.format || '').toLowerCase() === 'movie' ? 'movie' : 'tv', provider: 'anikoto', title, image: imageOf(item),
                id: String(item.id || ''), apiSource: getCurrentApiSource(), season: String(seasonNo), episode: '1', seasonTitle,
            });
            try {
                const savedAudio = String(localStorage.getItem('streamverse_anime_audio_mode') || '').toLowerCase();
                if (savedAudio === 'subbed' || savedAudio === 'dubbed') params.set('audio', savedAudio);
            } catch (_) { }
            return `/player?${params.toString()}`;
        };
        const categories = ['Action', 'Adventure', 'Comedy', 'Drama', 'Fantasy', 'Horror', 'Mystery', 'Romance', 'Sci-Fi', 'Sports', 'Supernatural', 'Thriller'];
        if (categoryList) categoryList.innerHTML = categories.map((category) => `<button type="button" data-category="${category}">${category}</button>`).join('');

        const CACHE_PREFIX = 'sv_anime_catalog_v4:';
        const CACHE_TTL = 15 * 60 * 1000;
        const CACHE_STALE_TTL = 7 * 24 * 60 * 60 * 1000;
        const readAnimeCache = (key, allowStale = true) => {
            try {
                const value = JSON.parse(localStorage.getItem(`${CACHE_PREFIX}${key}`) || 'null');
                const maximumAge = allowStale ? CACHE_STALE_TTL : CACHE_TTL;
                return value && Date.now() - value.time < maximumAge && Array.isArray(value.rows) ? value.rows : null;
            } catch (_) { return null; }
        };
        const writeAnimeCache = (key, rows) => {
            try { localStorage.setItem(`${CACHE_PREFIX}${key}`, JSON.stringify({ time: Date.now(), rows })); } catch (_) { }
        };
        const rowsOf = (payload) => Array.isArray(payload) ? payload : (payload?.results || payload?.data || []);
        const uniqueRows = (rows) => {
            const seen = new Set();
            return rows.filter((item) => {
                const key = String(item?.id || `${titleOf(item)}:${item?.releaseDate || ''}`);
                if (seen.has(key)) return false;
                seen.add(key);
                return true;
            });
        };
        const fetchJson = async (url, signal, timeout = 12000) => {
            const controller = new AbortController();
            const timer = setTimeout(() => controller.abort(), timeout);
            const abort = () => controller.abort();
            signal?.addEventListener('abort', abort, { once: true });
            try {
                const response = await fetch(url, { signal: controller.signal });
                if (!response.ok) throw new Error(`Request failed (${response.status})`);
                return await response.json();
            } finally {
                clearTimeout(timer);
                signal?.removeEventListener('abort', abort);
            }
        };
        const skeletons = (count) => Array.from({ length: count }, () => '<div class="anime-skeleton" aria-hidden="true"></div>').join('');
        const animeItems = new Map();
        let animeModalRequest = 0;
        const openAnimeDetails = async (seed) => {
            const request = ++animeModalRequest;
            const id = String(seed.id);
            const modalUrl = new URL(location.href);
            if (!movieModal.classList.contains('active')) {
                const returnUrl = new URL(location.href);
                returnUrl.searchParams.delete('animeDetail');
                window.detailsReturnUrl = returnUrl.href;
            }
            modalUrl.searchParams.set('animeDetail', id);
            history.replaceState(null, '', modalUrl);
            window.storedScrollPosition = window.scrollY;
            movieModal.classList.add('active');
            document.body.classList.add('modal-open');
            const render = (item) => {
                if (request !== animeModalRequest || !movieModal.classList.contains('active')) return;
                const url = playUrl(item);
                const params = new URL(url, location.origin).searchParams;
                const type = params.get('type');
                const episodes = Array.isArray(item.episodes) ? item.episodes : [];
                const seasons = Array.isArray(item.seasons) ? item.seasons : [];
                const movie = { ...item, title: escapeHtml(titleOf(item)), image: modalImageOf(item),
                    provider: 'anikoto', anime: true,
                    // Never let catalog/TMDB episode seasons leak into the anime modal
                    // before AniKoto has supplied its authoritative episode list.
                    seasons: item.__anikotoSeasonsLoaded === true ? seasons : [],
                    cover: item.tmdbBackdrop || item.cover || item.bannerImage || modalImageOf(item),
                    description: escapeHtml(String(item.description || item.overview || 'No overview available.').replace(/<[^>]*>/g, '')),
                    genres: (Array.isArray(item.genres) ? item.genres : []).map(escapeHtml),
                    totalEpisodes: item.totalEpisodes || episodes.length,
                };
                const episodesHtml = type === 'tv' && seasons.length
                    ? buildModalTvEpisodesSection(movie, id, type, 'anikoto')
                    : '';
                renderDetailsModal(movie, id, type, 'anikoto', { episodesHtml, onRender() {
                    const saveAnimeReturnState = () => {
                        try {
                            const returnUrl = new URL(location.href);
                            returnUrl.searchParams.delete('animeDetail');
                            sessionStorage.setItem('streamverse_playback_return', JSON.stringify({
                                url: returnUrl.toString(),
                                searchQuery: String(searchInput?.value || '').trim(),
                                scrollY: Math.max(0, Math.round(Number(window.storedScrollPosition) || window.scrollY || 0)),
                            }));
                        } catch (_) { }
                    };
                    const watch = modalBody.querySelector('.btn-watch-now');
                    watch.removeAttribute('onclick');
                    watch.onclick = () => { saveAnimeReturnState(); location.href = url; };
                    modalBody.querySelectorAll('[data-anime-watch]').forEach(button => {
                        button.onclick = () => { saveAnimeReturnState(); location.href = button.dataset.animeWatch; };
                    });
                    const listButton = document.getElementById('modal-watchlist-btn');
                    listButton.removeAttribute('onclick');
                    const matches = row => String(row.id) === id && row.db === 'anilist';
                    const updateListButton = () => {
                        const added = getWatchlist().some(matches);
                        listButton.classList.toggle('btn-in-list', added);
                        listButton.classList.toggle('btn-add-list', !added);
                        listButton.innerHTML = `<i class="fa-solid fa-${added ? 'check' : 'plus'}"></i> ${added ? 'In Your List' : 'Add to List'}`;
                    };
                    updateListButton();
                    listButton.onclick = () => {
                        const list = getWatchlist();
                        const index = list.findIndex(matches);
                        if (index >= 0) {
                            const [removed] = list.splice(index, 1);
                            Promise.resolve(window.StreamVerseAuth?.deleteWatchlistItem?.(removed)).catch(console.warn);
                        } else {
                            const saved = { id, db: 'anilist', anime: true, type, provider: 'anikoto', title: titleOf(item),
                                poster: imageOf(item), image: imageOf(item), year: getYear(item), rating: getRating(item), addedAt: Date.now() };
                            list.unshift(saved);
                            Promise.resolve(window.StreamVerseAuth?.saveWatchlistItem?.(saved)).catch(console.warn);
                        }
                        saveWatchlist(list);
                        updateListButton();
                    };
                    const similar = document.getElementById('similar-movies-grid');
                    const recommendations = rowsOf(item.recommendations).filter(row => String(row.id) !== id);
                    const related = recommendations.length ? recommendations : [...animeItems.values()].filter(row => String(row.id) !== id && (row.genres || []).some(genre => (item.genres || []).includes(genre)));
                    similar.innerHTML = related.slice(0, 6).map(row => cardHtml(row)).join('') || '<div class="no-similar">No similar anime found</div>';
                    initModalTvEpisodes(movie, id, type, 'anikoto');
                 } });
            };
            render(seed);
            modalBody.scrollTop = 0;
            try {
                const details = await fetchJson(`${apiBase}/meta/anilist/info/${encodeURIComponent(id)}`);
                const merged = { ...seed, ...details, id };
                const [artwork, tmdbArtwork] = await Promise.all([
                    fetchAniListArtwork(merged),
                    fetchTmdbArtwork(merged),
                ]);
                const anikotoSeasons = await fetchAnikotoSeasons(merged);
                render({
                    ...merged,
                    ...artwork,
                    ...tmdbArtwork,
                    seasons: anikotoSeasons,
                    __anikotoSeasonsLoaded: true,
                    image: merged.image,
                });
            } catch (_) { /* The catalog-backed popup remains usable offline. */ }
        };
        document.addEventListener('click', event => {
            const link = event.target.closest('.anime-card-link[data-anime-id]');
            if (!link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button !== 0) return;
            const item = animeItems.get(link.dataset.animeId);
            if (!item) return;
            event.preventDefault();
            openAnimeDetails(item);
        });
        const cardHtml = (item, eager = false) => {
            animeItems.set(String(item.id), item);
            const title = titleOf(item);
            const year = item.releaseDate || item.year || '';
            const episodes = Number(item.totalEpisodes || item.episodes || 0);
            const rating = Number(item.rating || item.score || 0);
            const type = String(item.type || item.format || 'TV').toUpperCase();
            const status = String(item.status || '').toLowerCase();
            const statusLabel = status.includes('ongoing') || status.includes('releasing') ? 'Airing' : type;
            const isMovie = type === 'MOVIE' || type === 'SPECIAL';
            const typeBadge = `<span class="season-episode-badge type-label-badge"><i class="fa-solid fa-${isMovie ? 'film' : 'tv'}"></i><span>${isMovie ? 'Movie' : 'TV'}</span></span>`;
            const ratingProgress = Math.max(0, Math.min(100, rating * 10));
            return `<article class="anime-card">
                <a class="anime-card-link" data-anime-id="${escapeHtml(item.id)}" href="?animeDetail=${encodeURIComponent(item.id)}" aria-label="Details for ${escapeHtml(title)}">
                    <div class="anime-poster">
                        <img src="${escapeHtml(imageOf(item))}" alt="${escapeHtml(title)}" loading="${eager ? 'eager' : 'lazy'}" decoding="async"${eager ? ' fetchpriority="high"' : ''} onerror="this.style.display='none'">
                        <div class="anime-badge-row">${typeBadge}${statusLabel === 'Airing' ? '<span class="anime-badge">Airing</span>' : ''}</div>
                        ${rating ? `<div class="card-rating-ring" style="--rating-progress:${ratingProgress}"><span class="card-rating-ring-value"><i class="fa-solid fa-star"></i> ${Math.round(rating) / 10}</span></div>` : ''}
                        <div class="anime-play-cue"><span>More info</span><i class="fa-solid fa-circle-info"></i></div>
                    </div>
                    <div class="anime-card-info"><h3 class="anime-card-title">${escapeHtml(title)}</h3><div class="anime-card-meta">${year ? `<span>${escapeHtml(year)}</span>` : ''}${episodes ? `<span>${episodes} eps</span>` : `<span>${escapeHtml(type)}</span>`}</div></div>
                </a>
            </article>`;
        };
        const renderAnime = (rows, { append = false } = {}) => {
            const html = rows.map((item, index) => cardHtml(item, !append && index < 4)).join('');
            if (append) grid.insertAdjacentHTML('beforeend', html);
            else grid.innerHTML = html || '<div class="anime-status"><div class="anime-status-inner"><i class="fa-regular fa-face-meh"></i>No anime found. Try another title.</div></div>';
            if (resultCount) resultCount.textContent = `${grid.querySelectorAll('.anime-card').length} titles`;
};

        const getNextSeason = () => {
            const now = new Date();
            const month = now.getUTCMonth() + 1;
            const year = now.getUTCFullYear() + (month >= 10 ? 1 : 0);
            const season = month <= 3 ? 'WINTER' : month <= 6 ? 'SPRING' : month <= 9 ? 'SUMMER' : 'FALL';
            const next = season === 'WINTER' ? 'SPRING' : season === 'SPRING' ? 'SUMMER' : season === 'SUMMER' ? 'FALL' : 'WINTER';
            return { year: month >= 10 ? year : now.getUTCFullYear(), season: next };
        };
        let upcomingPage = 1;
        let upcomingHasNextPage = true;
        let upcomingLoading = false;
        const loadUpcomingAnime = async (append = false) => {
            if (!upcomingGrid) return;
            if (upcomingLoading || (append && !upcomingHasNextPage)) return;
            const next = getNextSeason();
            try {
                upcomingLoading = true;
                if (upcomingLoadMore) {
                    upcomingLoadMore.disabled = true;
                    upcomingLoadMore.textContent = 'Loading…';
                }
                const page = append ? upcomingPage + 1 : 1;
                const url = `${apiBase}/meta/anilist/advanced-search?status=NOT_YET_RELEASED&season=${next.season}&year=${next.year}&sort=POPULARITY_DESC&page=${page}&perPage=12`;
                const payload = await fetchJson(url, undefined, 15000);
                const rows = uniqueRows(rowsOf(payload)).filter((item) => item?.id && imageOf(item));
                if (!rows.length) {
                    if (!append) upcomingSection?.setAttribute('hidden', '');
                    upcomingHasNextPage = false;
                    return;
                }
                upcomingPage = page;
                upcomingHasNextPage = Boolean(payload?.hasNextPage ?? payload?.pageInfo?.hasNextPage ?? page < Number(payload?.totalPages || 1));
                upcomingSection?.removeAttribute('hidden');
                const seasonLabel = `${next.season[0]}${next.season.slice(1).toLowerCase()} ${next.year}`;
                const title = document.getElementById('anime-upcoming-title');
                if (title) title.innerHTML = `<i class="fa-solid fa-calendar-days section-heading-icon"></i>Coming ${seasonLabel}`;
                const cards = rows.map((item, index) => cardHtml(item, !append && index < 4)).join('');
                if (append) upcomingGrid.insertAdjacentHTML('beforeend', cards);
                else upcomingGrid.innerHTML = cards;
                if (upcomingCount) upcomingCount.textContent = `${upcomingGrid.querySelectorAll('.anime-card').length} titles`;
                if (upcomingLoadMore) upcomingLoadMore.style.display = upcomingHasNextPage ? '' : 'none';
            } catch (_) {
                if (!append) upcomingSection?.setAttribute('hidden', '');
            } finally {
                upcomingLoading = false;
                if (upcomingLoadMore) {
                    upcomingLoadMore.disabled = false;
                    upcomingLoadMore.textContent = 'Load more upcoming';
                }
            }
        };
        upcomingLoadMore?.addEventListener('click', () => loadUpcomingAnime(true));

        // Auto spotlight: featured banner built from the current #1 trending title.
        const spotlightSection = document.getElementById('anime-spotlight');
        const spotlightLayout = document.getElementById('anime-spotlight-layout');
        const spotlightDots = document.getElementById('anime-spotlight-dots');
        const SPOTLIGHT_ROTATE_MS = 8000;
        let spotlightItems = [];
        let spotlightIndex = 0;
        let spotlightTimer = null;
        const spotlightBlurb = (item) => String(item.description || item.overview || '')
            .replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
        const genreByPill = new Map(TMDB_GENRE_FILTERS.map((entry) => [String(entry.name).toLowerCase(), entry]));
        const spotlightGenrePill = (genre) => {
            const match = genreByPill.get(String(genre || '').toLowerCase());
            const pillColor = match?.color || '#38bdf8';
            const pillIcon = match?.icon || 'fa-tag';
            return `<span class="meta-pill" style="border-color:${pillColor}3d"><i class="fa-solid ${pillIcon}" style="color:${pillColor}"></i> ${escapeHtml(genre)}</span>`;
        };
        const renderSpotlightRow = (index) => {
            if (!spotlightSection || !spotlightLayout || !spotlightItems.length) return;
            spotlightIndex = ((Math.trunc(index) % spotlightItems.length) + spotlightItems.length) % spotlightItems.length;
            const item = spotlightItems[spotlightIndex];
            const backdrop = item.tmdbBackdrop || item.cover || item.bannerImage || item.coverImage?.extraLarge || item.image || '';
            const title = titleOf(item);
            const year = String(item.releaseDate || item.startDate?.year || '').slice(0, 4);
            const episodes = Number(item.totalEpisodes || item.episodes || 0);
            const rating = Number(item.rating || item.score || 0);
            const genres = Array.isArray(item.genres) ? item.genres.slice(0, 3) : [];
            const play = playUrl(item);
            const pills = [
                year ? `<span class="meta-pill year-meta-pill"><i class="fa-solid fa-calendar-days"></i> ${escapeHtml(year)}</span>` : '',
                rating ? `<span class="meta-pill rating-pill"><i class="fa-solid fa-star"></i> ${(rating / 10).toFixed(1)}</span>` : '',
                episodes ? `<span class="meta-pill" style="border-color:#4ade8033"><i class="fa-solid fa-list-ol" style="color:#4ade80"></i> ${episodes} eps</span>` : '',
                ...genres.map(spotlightGenrePill),
            ].filter(Boolean).join('');
            spotlightLayout.innerHTML = `
                <div class="anime-spotlight-copy">
                    <span class="anime-spotlight-kicker"><i class="fa-solid fa-fire"></i>Trending now</span>
                    <h2>${escapeHtml(title)}</h2>
                    <div class="hero-meta">${pills}</div>
                    <p>${escapeHtml(spotlightBlurb(item)).slice(0, 260) || 'A standout series everyone is watching right now.'}</p>
                    <div class="hero-btns">
                        <button type="button" class="btn btn-watch-now" data-spotlight-play><i class="fa-solid fa-play"></i> Watch Now</button>
                        <button type="button" class="btn btn-more-info" data-spotlight-more><i class="fa-solid fa-circle-info"></i> More Info</button>
                    </div>
                </div>
                <div class="anime-spotlight-poster"><img src="${escapeHtml(imageOf(item))}" alt="${escapeHtml(title)}" loading="lazy" onerror="this.style.display='none'"></div>`;
            const bg = spotlightSection.querySelector('.anime-spotlight-bg');
            if (bg) bg.style.backgroundImage = backdrop ? `url("${escapeHtml(backdrop)}")` : '';
            spotlightDots.innerHTML = spotlightItems.map((_, dotIndex) =>
                `<button type="button" class="anime-spotlight-dot${dotIndex === spotlightIndex ? ' active' : ''}" data-spotlight-dot="${dotIndex}" aria-label="Show featured slide ${dotIndex + 1}"></button>`
            ).join('');
            spotlightLayout.querySelector('[data-spotlight-play]')?.addEventListener('click', () => { window.location.href = play; });
            spotlightLayout.querySelector('[data-spotlight-more]')?.addEventListener('click', () => openAnimeDetails(item));
            spotlightDots.querySelectorAll('[data-spotlight-dot]').forEach((dot) => {
                dot.addEventListener('click', () => {
                    stopSpotlightRotation();
                    renderSpotlightRow(Number(dot.dataset.spotlightDot));
                    startSpotlightRotation();
                });
            });
        };
        const navigateSpotlight = (offset) => {
            stopSpotlightRotation();
            renderSpotlightRow(spotlightIndex + offset);
            startSpotlightRotation();
        };
        document.getElementById('anime-spotlight-prev')?.addEventListener('click', () => navigateSpotlight(-1));
        document.getElementById('anime-spotlight-next')?.addEventListener('click', () => navigateSpotlight(1));
        const startSpotlightRotation = () => {
            stopSpotlightRotation();
            spotlightTimer = setInterval(() => {
                if (document.hidden) return;
                renderSpotlightRow(spotlightIndex + 1);
            }, SPOTLIGHT_ROTATE_MS);
        };
        const stopSpotlightRotation = () => {
            if (spotlightTimer) clearInterval(spotlightTimer);
            spotlightTimer = null;
        };
        const loadSpotlight = async () => {
            if (!spotlightSection || !spotlightLayout) return;
            const cacheKey = 'spotlight:trending';
            let rows = readAnimeCache(cacheKey);
            try {
                const payload = await fetchJson(`${apiBase}/meta/anilist/trending?page=1&perPage=6`);
                rows = uniqueRows(rowsOf(payload));
                writeAnimeCache(cacheKey, rows);
            } catch (_) { /* The cached banner remains usable offline. */ }
            if (!rows || !rows.length) {
                spotlightSection.style.display = 'none';
                return;
            }
            let candidates = rows.filter((row) => String(row.cover || row.bannerImage || '').trim());
            if (!candidates.length) candidates = rows;
            spotlightItems = candidates.slice(0, 5);
            // The catalog endpoint often only includes a medium banner. Fetch
            // AniList's native artwork fields for the hero in the background.
            const artworkRows = await Promise.all(spotlightItems.map(async (item) => {
                const [aniListArtwork, tmdbArtwork] = await Promise.all([
                    fetchAniListArtwork(item),
                    fetchTmdbArtwork(item),
                ]);
                return { ...aniListArtwork, ...tmdbArtwork };
            }));
            spotlightItems = spotlightItems.map((item, index) => ({
                ...item,
                ...artworkRows[index],
                image: item.image,
                cover: artworkRows[index].tmdbBackdrop || item.cover,
            }));
            renderSpotlightRow(spotlightIndex);
            startSpotlightRotation();
        };

const categoryState = new Map();
        const updateCategoryCount = (categoryGrid, count) => {
            const genre = String(categoryGrid?.dataset?.categoryGrid || '');
            if (!genre) return;
            const countEl = document.querySelector(`[data-category-count="${CSS.escape(genre)}"]`);
            if (countEl) countEl.textContent = `${count} titles`;
        };
        const loadCategory = async (categoryGrid, { append = false } = {}) => {
            if (!categoryGrid) return;
            const genre = String(categoryGrid.dataset.categoryGrid || '');
            const moreButton = document.querySelector(`[data-category-load-more="${CSS.escape(genre)}"]`);
            const state = categoryState.get(genre) || { page: 0, rows: [], done: false, loading: false };
            categoryState.set(genre, state);
            if (!append && categoryGrid.dataset.loaded === '1') return;
            if (append && (state.done || state.loading)) return;
            if (!append) categoryGrid.dataset.loaded = '1';
            const cacheKey = `genre:${genre}`;
            const cached = readAnimeCache(cacheKey);
            if (!append) {
                if (cached && cached.length) {
                    state.rows = [...cached];
                    state.page = 1;
                    state.done = cached.length < 21;
                    categoryGrid.innerHTML = state.rows.map((item) => cardHtml(item)).join('');
                    updateCategoryCount(categoryGrid, state.rows.length);
                    if (moreButton) moreButton.hidden = state.done;
                } else {
                    categoryGrid.innerHTML = skeletons(21);
                }
            } else if (moreButton) {
                moreButton.disabled = true;
                moreButton.textContent = 'Loading more...';
            }
            const nextPage = append ? state.page + 1 : 1;
            state.loading = true;
            try {
                const payload = await fetchJson(`${apiBase}/meta/anilist/advanced-search?genres=${encodeURIComponent(JSON.stringify([genre]))}&page=${nextPage}&perPage=21`);
                const rows = uniqueRows(rowsOf(payload));
                const fresh = append
                    ? rows.filter((row) => !state.rows.some((existing) => String(existing.id) === String(row.id)))
                    : rows;
                if (append) {
                    state.rows.push(...fresh);
                } else {
                    state.rows = [...fresh];
                    writeAnimeCache(cacheKey, fresh);
                }
                state.page = nextPage;
                state.done = rows.length < 21 || fresh.length === 0;
                const html = fresh.map((item) => cardHtml(item)).join('');
                if (append) categoryGrid.insertAdjacentHTML('beforeend', html);
                else categoryGrid.innerHTML = html || '<div class="anime-status"><div class="anime-status-inner"><i class="fa-regular fa-face-meh"></i>No anime found in this category.</div></div>';
                updateCategoryCount(categoryGrid, state.rows.length);
                if (moreButton) moreButton.hidden = state.done;
            } catch (_) {
                if (!append && !cached && !categoryGrid.querySelector('.anime-card')) {
                    categoryGrid.innerHTML = '<div class="anime-status"><div class="anime-status-inner"><i class="fa-solid fa-cloud-arrow-down"></i>This shelf is unavailable right now.</div></div>';
                }
            } finally {
                state.loading = false;
                if (moreButton) {
                    moreButton.disabled = false;
                    moreButton.textContent = 'Load more';
                }
            }
        };
        const observeCategoryRows = () => {
            const rows = [...document.querySelectorAll('[data-category-grid]')];
            rows.forEach((row) => {
                if (!row.innerHTML) row.innerHTML = skeletons(21);
                const genre = String(row.dataset.categoryGrid || '');
                const moreButton = document.querySelector(`[data-category-load-more="${CSS.escape(genre)}"]`);
                if (moreButton) moreButton.addEventListener('click', () => loadCategory(row, { append: true }));
            });
            if (!('IntersectionObserver' in window)) {
                rows.forEach((row) => loadCategory(row));
                return;
            }
            const observer = new IntersectionObserver((entries) => {
                entries.forEach((entry) => {
                    if (!entry.isIntersecting) return;
                    observer.unobserve(entry.target);
                    loadCategory(entry.target);
                });
            }, { rootMargin: '350px 0px' });
            rows.forEach((row) => observer.observe(row));
        };

        let catalogPage = 0;
        let catalogRows = [];
        let animeLoadController = null;
        let activeQuery = '';
        const setCatalogMode = (query = '', genre = '') => {
            activeQuery = query || genre;
            document.body.classList.toggle('anime-search-mode', Boolean(activeQuery));
            if (continueWatchingSection) {
                continueWatchingSection.style.display = query
                    ? 'none'
                    : (continueWatchingSection.dataset.hasContent === 'true' ? 'block' : 'none');
            }
            if (catalogTitle) {
                const headingIcon = query ? 'fa-magnifying-glass' : (genre ? 'fa-layer-group' : 'fa-fire');
                catalogTitle.innerHTML = `<i class="fa-solid ${headingIcon} section-heading-icon"></i>${query ? `Results for “${escapeHtml(query)}”` : (genre ? `${escapeHtml(genre)} anime` : 'Trending now')}`;
            }
            if (catalogSubtitle) catalogSubtitle.textContent = query ? 'Titles matching your search.' : (genre ? `A focused collection of ${genre.toLowerCase()} series.` : 'Fresh picks from across the anime world.');
            if (loadMoreButton) loadMoreButton.hidden = Boolean(activeQuery);
        };
        const loadAnime = async ({ query = '', genre = '', append = false } = {}) => {
            animeLoadController?.abort();
            animeLoadController = new AbortController();
            const { signal } = animeLoadController;
            setCatalogMode(query, genre);
            if (!append) grid.innerHTML = skeletons(10);
            if (loadMoreButton) {
                loadMoreButton.disabled = true;
                loadMoreButton.textContent = append ? 'Loading more...' : 'Loading...';
            }
            try {
                if (query) {
                    const cacheKey = `search:${query.toLowerCase()}`;
                    const cached = readAnimeCache(cacheKey);
                    if (cached) renderAnime(cached);
                    const payload = await fetchJson(`${apiBase}/meta/anilist/${encodeURIComponent(query)}`, signal);
                    const rows = uniqueRows(rowsOf(payload));
                    writeAnimeCache(cacheKey, rows);
                    renderAnime(rows);
                    return;
                }
                if (genre) {
                    const cacheKey = `browse:${genre}`;
                    const cached = readAnimeCache(cacheKey);
                    if (cached) renderAnime(cached);
                    const payload = await fetchJson(`${apiBase}/meta/anilist/advanced-search?genres=${encodeURIComponent(JSON.stringify([genre]))}&page=1&perPage=30`, signal);
                    const rows = uniqueRows(rowsOf(payload));
                    writeAnimeCache(cacheKey, rows);
                    renderAnime(rows);
                    return;
                }
                const nextPage = append ? catalogPage + 1 : 1;
                const pageNumbers = [nextPage];
                const cacheKey = `trending:${pageNumbers.join('-')}`;
                const cached = readAnimeCache(cacheKey);
                if (cached && !append) renderAnime(cached);
                const pages = await Promise.all(pageNumbers.map((page) => fetchJson(`${apiBase}/meta/anilist/trending?page=${page}&perPage=21`, signal)));
                const rows = uniqueRows(pages.flatMap(rowsOf));
                writeAnimeCache(cacheKey, rows);
                catalogPage = nextPage;
                if (append) {
                    const existing = new Set(catalogRows.map((item) => String(item.id)));
                    const additions = rows.filter((item) => !existing.has(String(item.id)));
                    catalogRows.push(...additions);
                    renderAnime(additions, { append: true });
                } else {
                    catalogRows = rows;
                    renderAnime(rows);
                }
            } catch (error) {
                if (error.name === 'AbortError') return;
                if (!grid.querySelector('.anime-card')) grid.innerHTML = `<div class="anime-status"><div class="anime-status-inner"><i class="fa-solid fa-triangle-exclamation"></i>Unable to load anime. Please try again.</div></div>`;
            } finally {
                if (loadMoreButton) {
                    loadMoreButton.disabled = false;
                    loadMoreButton.textContent = 'Load more anime';
                }
            }
        };
        loadMoreButton?.addEventListener('click', () => loadAnime({ append: true }));
categoryList?.addEventListener('click', async (event) => {
            const button = event.target.closest('[data-category]');
            if (!button) return;
            const selected = button.classList.contains('active');
            categoryList.querySelectorAll('button').forEach((item) => item.classList.remove('active'));
            const searchUrl = new URL(window.location.href);
            if (selected) {
                searchUrl.searchParams.delete('genre');
                searchUrl.searchParams.delete('search');
                loadAnime();
            } else {
                button.classList.add('active');
                searchUrl.searchParams.set('genre', button.dataset.category);
                searchUrl.searchParams.delete('search');
                loadAnime({ genre: button.dataset.category });
            }
            history.replaceState(null, '', searchUrl.toString());
            document.getElementById('trending-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        });
        const runSearch = () => {
            const query = searchInput?.value?.trim() || '';
            categoryList?.querySelectorAll('button').forEach((item) => item.classList.remove('active'));
            const searchUrl = new URL(window.location.href);
            if (query) {
                searchUrl.searchParams.set('search', query);
                searchUrl.searchParams.delete('genre');
            } else {
                searchUrl.searchParams.delete('search');
                searchUrl.searchParams.delete('genre');
            }
            history.replaceState(null, '', searchUrl.toString());
            loadAnime(query ? { query } : {});
            if (query) document.getElementById('trending-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        };
        if (searchButton) searchButton.onclick = runSearch;
        if (searchInput) searchInput.onkeydown = (event) => { if (event.key === 'Enter') { event.preventDefault(); runSearch(); } };
        searchCloseButton?.addEventListener('click', () => setTimeout(runSearch, 0));
        heroSearchButton?.addEventListener('click', (event) => {
            event.stopPropagation();
            setSearchExpanded(true);
            searchInput?.focus();
        });

const initialUrlParams = new URLSearchParams(window.location.search);
        const initialSearchQuery = initialUrlParams.get('search')?.trim() || '';
        const initialGenre = initialUrlParams.get('genre')?.trim() || '';
        const initialDetail = initialUrlParams.get('animeDetail')?.trim();
        if (initialDetail && /^\d+$/.test(initialDetail)) {
            openAnimeDetails({ id: initialDetail, title: 'Loading anime…', type: 'TV' });
        }
        observeCategoryRows();
        loadSpotlight();
        loadUpcomingAnime();

        if (initialSearchQuery.length >= 2) {
            if (searchInput) searchInput.value = initialSearchQuery;
            setSearchExpanded(true);
            loadAnime({ query: initialSearchQuery });
            requestAnimationFrame(() => {
                document.getElementById('trending-section')?.scrollIntoView({ behavior: 'auto', block: 'start' });
            });
        } else if (initialGenre) {
            categoryList?.querySelectorAll('button').forEach((item) => {
                item.classList.toggle('active', item.dataset.category === initialGenre);
            });
            loadAnime({ genre: initialGenre });
            requestAnimationFrame(() => {
                document.getElementById('trending-section')?.scrollIntoView({ behavior: 'auto', block: 'start' });
            });
        } else {
            const firstPageCache = readAnimeCache('trending:1');
            if (firstPageCache) {
                catalogRows = firstPageCache;
                catalogPage = 1;
                renderAnime(firstPageCache);
            } else {
                grid.innerHTML = skeletons(10);
            }
            loadAnime();
        }
    });
}
