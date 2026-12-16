const fs = require('fs');
const path = require('path');

function escapeHtml(value) {
    return String(value || '').replace(/[&<>"']/g, (char) => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
    }[char]));
}

module.exports = async (req, res) => {
    const pathname = String(req.url || '').split('?')[0];
    const userAgent = String(req.headers?.['user-agent'] || '');
    const isCrawler = /bot|crawler|spider|facebookexternalhit|discord|instagram|whatsapp|twitter|slack|telegram/i.test(userAgent);
    const media = pathname.match(/^\/type=(movie|tv)\/id=([^/]+)\/(.+)$/i);
    if (media) {
        const type = media[1].toLowerCase();
        const id = decodeURIComponent(media[2]);
        const slug = decodeURIComponent(media[3]).replace(/-/g, ' ');
        const target = `/?movie=${encodeURIComponent(id)}&type=${type}`;
        if (!isCrawler) {
            res.writeHead(302, { Location: target, 'Cache-Control': 'no-store', Vary: 'User-Agent' });
            res.end();
            return;
        }
        let image = '';
        try {
            const response = await fetch(`https://streamverse-api.duckdns.org/meta/tmdb/info/${encodeURIComponent(id)}?type=${type}`);
            const data = await response.json();
            const poster = data?.poster_path || data?.posterPath || data?.image;
            if (poster) image = /^https?:\/\//i.test(poster) ? poster : `https://image.tmdb.org/t/p/w780${poster}`;
        } catch (_) {}
        const indexPath = path.join(process.cwd(), 'public', 'index.html');
        let html = fs.readFileSync(fs.existsSync(indexPath) ? indexPath : path.join(process.cwd(), 'index.html'), 'utf8');
        const title = `StreamVerse | ${slug.replace(/\b\w/g, (char) => char.toUpperCase())}`;
        const tags = `<meta property="og:title" content="${escapeHtml(title)}"><meta property="og:description" content="Watch ${escapeHtml(slug)} on StreamVerse."><meta property="og:type" content="website"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${escapeHtml(title)}">${image ? `<meta property="og:image" content="${image}"><meta name="twitter:image" content="${image}">` : ''}`;
        html = html.replace(/^\s*<meta\s+(?:property="og:[^"]+"|name="twitter:[^"]+")\s+[^>]*>\s*$/gim, '');
        html = html.replace(/<title>[\s\S]*?<\/title>/i, `<title>${escapeHtml(title)}</title>`);
        html = html.replace('</head>', `<base href="/">\n${tags}\n</head>`);
        html = html.replace('</body>', `<script>location.replace(${JSON.stringify(target)});</script></body>`);
        res.setHeader('Content-Type', 'text/html; charset=utf-8');
        res.setHeader('Cache-Control', 'no-store');
        res.setHeader('Vary', 'User-Agent');
        res.status(200).send(html);
        return;
    }
    const movieReadable = pathname.match(/^\/watch\/id=([^/]+)\/type=movie\/([^/]+)$/i);
    if (movieReadable) {
        const id = decodeURIComponent(movieReadable[1]);
        const slug = decodeURIComponent(movieReadable[2]).replace(/-/g, ' ');
        const target = `/player?id=${encodeURIComponent(id)}&type=movie&apiSource=prod`;
        if (!isCrawler) {
            res.writeHead(302, { Location: target, 'Cache-Control': 'no-store', Vary: 'User-Agent' });
            res.end();
            return;
        }
        let image = '';
        try {
            const response = await fetch(`https://streamverse-api.duckdns.org/meta/tmdb/info/${encodeURIComponent(id)}?type=movie`);
            const data = await response.json();
            const poster = data?.poster_path || data?.posterPath || data?.image;
            if (poster) image = /^https?:\/\//i.test(poster) ? poster : `https://image.tmdb.org/t/p/w780${poster}`;
        } catch (_) {}
        const playerPath = path.join(process.cwd(), 'public', 'player.html');
        let html = fs.readFileSync(fs.existsSync(playerPath) ? playerPath : path.join(process.cwd(), 'player.html'), 'utf8');
        const title = `StreamVerse | ${slug.replace(/\b\w/g, (char) => char.toUpperCase())}`;
        const tags = `<meta property="og:title" content="${escapeHtml(title)}"><meta property="og:description" content="Watch ${escapeHtml(slug)} on StreamVerse."><meta property="og:type" content="video.movie"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${escapeHtml(title)}">${image ? `<meta property="og:image" content="${image}"><meta name="twitter:image" content="${image}">` : ''}`;
        html = html.replace(/^\s*<meta\s+(?:property="og:[^"]+"|name="twitter:[^"]+")\s+[^>]*>\s*$/gim, '');
        html = html.replace(/<title>[\s\S]*?<\/title>/i, `<title>${escapeHtml(title)}</title>`);
        html = html.replace('</head>', `<base href="/">\n${tags}\n</head>`);
        html = html.replace('</body>', `<script>location.replace(${JSON.stringify(target)});</script></body>`);
        res.setHeader('Content-Type', 'text/html; charset=utf-8');
        res.setHeader('Cache-Control', 'no-store');
        res.setHeader('Vary', 'User-Agent');
        res.status(200).send(html);
        return;
    }
    const readable = pathname.match(/^\/watch\/id=([^/]+)\/([^/]+)\/s(\d+)\/e(\d+)$/i);
    if (readable) {
        const id = decodeURIComponent(readable[1]);
        const slug = decodeURIComponent(readable[2]).replace(/-/g, ' ');
        const season = Number(readable[3]);
        const episode = Number(readable[4]);
        const target = `/player?id=${encodeURIComponent(id)}&type=tv&apiSource=prod&season=${season}&episode=${episode}&seasonTitle=Season%20${season}&episodeId=${encodeURIComponent(`${id}-s${season}e${episode}`)}&seasonIndex=${Math.max(0, season - 1)}&seasonPart=0`;
        if (!isCrawler) {
            res.writeHead(302, { Location: target, 'Cache-Control': 'no-store', Vary: 'User-Agent' });
            res.end();
            return;
        }
        let image = '';
        try {
            const response = await fetch(`https://streamverse-api.duckdns.org/meta/tmdb/info/${encodeURIComponent(id)}?type=tv&season=${season}&details=true`);
            const data = await response.json();
            const ep = Array.isArray(data?.episodes) ? data.episodes.find((item) => Number(item.episode_number) === episode) : null;
            if (ep?.still_path) image = `https://image.tmdb.org/t/p/w780${ep.still_path}`;
        } catch (_) {}
        const playerPath = path.join(process.cwd(), 'public', 'player.html');
        let html = fs.readFileSync(fs.existsSync(playerPath) ? playerPath : path.join(process.cwd(), 'player.html'), 'utf8');
        const title = `StreamVerse | ${slug.replace(/\b\w/g, (char) => char.toUpperCase())} — Season ${season} Episode ${episode}`;
        const tags = `<meta property="og:title" content="${escapeHtml(title)}"><meta property="og:description" content="Watch ${escapeHtml(slug)} Season ${season} Episode ${episode} on StreamVerse."><meta property="og:type" content="video.other"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${escapeHtml(title)}">${image ? `<meta property="og:image" content="${image}"><meta name="twitter:image" content="${image}">` : ''}`;
        html = html.replace(/^\s*<meta\s+(?:property="og:[^"]+"|name="twitter:[^"]+")\s+[^>]*>\s*$/gim, '');
        html = html.replace(/<title>[\s\S]*?<\/title>/i, `<title>${escapeHtml(title)}</title>`);
        html = html.replace('</head>', `<base href="/">\n${tags}\n</head>`);
        html = html.replace('</body>', `<script>location.replace(${JSON.stringify(target)});</script></body>`);
        res.setHeader('Content-Type', 'text/html; charset=utf-8');
        res.setHeader('Cache-Control', 'no-store');
        res.setHeader('Vary', 'User-Agent');
        res.status(200).send(html);
        return;
    }
    const title = String(req.query?.title || 'StreamVerse').trim().slice(0, 200);
    const image = String(req.query?.image || '').trim();
    const pageTitle = title === 'StreamVerse' ? title : `StreamVerse | ${title}`;
    const isPlayer = String(req.url || '').split('?')[0] === '/player';
    const page = isPlayer ? 'player.html' : 'index.html';
    const candidates = [
        path.join(process.cwd(), 'public', page),
        path.join(process.cwd(), page),
    ];
    const indexPath = candidates.find((candidate) => fs.existsSync(candidate));
    let html = fs.readFileSync(indexPath, 'utf8');
    const tags = [
        `<meta property="og:title" content="${escapeHtml(pageTitle)}">`,
        `<meta property="og:description" content="Watch ${escapeHtml(title)} on StreamVerse.">`,
        '<meta property="og:type" content="website">',
        '<meta name="twitter:card" content="summary_large_image">',
        `<meta name="twitter:title" content="${escapeHtml(pageTitle)}">`,
    ];
    if (/^https?:\/\//i.test(image)) {
        tags.push(`<meta property="og:image" content="${escapeHtml(image)}">`);
        tags.push(`<meta name="twitter:image" content="${escapeHtml(image)}">`);
    }
    html = html.replace(/<title>[\s\S]*?<\/title>/i, `<title>${escapeHtml(pageTitle)}</title>`);
    html = html.replace(/^\s*<meta\s+(?:property="og:(?:title|description|image|type)"|name="twitter:(?:card|title|description|image)")\s+[^>]*>\s*$/gim, '');
    html = html.replace('</head>', `${tags.join('')}\n</head>`);
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=60, s-maxage=300');
    res.status(200).send(html);
};
