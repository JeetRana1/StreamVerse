const fs = require('fs');
const path = require('path');

function escapeHtml(value) {
    return String(value || '').replace(/[&<>"']/g, (char) => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
    }[char]));
}

module.exports = (req, res) => {
    const title = String(req.query?.title || 'StreamVerse').trim().slice(0, 200);
    const image = String(req.query?.image || '').trim();
    const pageTitle = title === 'StreamVerse' ? title : `${title} | StreamVerse`;
    const candidates = [
        path.join(process.cwd(), 'public', 'index.html'),
        path.join(process.cwd(), 'index.html'),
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
    html = html.replace('</head>', `${tags.join('')}\n</head>`);
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=60, s-maxage=300');
    res.status(200).send(html);
};
