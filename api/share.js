const fs = require('fs');
const path = require('path');

function escapeHtml(value) {
    return String(value || '').replace(/[&<>"']/g, (char) => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
    }[char]));
}

module.exports = (req, res) => {
    const pathname = String(req.url || '').split('?')[0];
    const readable = pathname.match(/^\/watch\/id=([^/]+)\/([^/]+)\/s(\d+)\/e(\d+)$/i);
    if (readable) {
        const id = decodeURIComponent(readable[1]);
        const slug = decodeURIComponent(readable[2]).replace(/-/g, ' ');
        const season = Number(readable[3]);
        const episode = Number(readable[4]);
        const target = `/player?id=${encodeURIComponent(id)}&type=tv&apiSource=prod&season=${season}&episode=${episode}&seasonTitle=Season%20${season}&episodeId=${encodeURIComponent(`${id}-s${season}e${episode}`)}&seasonIndex=${Math.max(0, season - 1)}&seasonPart=0`;
        res.writeHead(302, { Location: target, 'Cache-Control': 'no-store' });
        res.end();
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
