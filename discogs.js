/*
 * Builds the tag cloud from a public Discogs collection.
 * Counts styles (and optionally genres) over every release in the
 * collection, keeps the most frequent ones and sizes each tag by its count.
 *
 * Username: ?user=<name> in the URL, otherwise DISCOGS_USER below.
 * The collection must be public on Discogs (Settings → Privacy).
 */
(function (global) {
    'use strict';

    var DISCOGS_USER = 'souldatov';   // <- your Discogs username
    var MAX_TAGS = 40;                // how many tags to show
    var INCLUDE_GENRES = false;       // true = also count broad genres (Electronic, Jazz…)
    var CACHE_HOURS = 24;             // localStorage cache, avoids hitting the API on every visit
    var MIN_FONT = 0.8, MAX_FONT = 2.2; // em, smallest / largest tag

    function username() {
        var q = new URLSearchParams(location.search).get('user');
        return (q || DISCOGS_USER).trim();
    }

    function cacheKey(user) { return 'discogs-tags:' + user; }

    function readCache(user) {
        try {
            var raw = localStorage.getItem(cacheKey(user));
            if (!raw) return null;
            var c = JSON.parse(raw);
            if (Date.now() - c.time > CACHE_HOURS * 3600e3) return null;
            return c.counts;
        } catch (e) { return null; }
    }

    function writeCache(user, counts) {
        try { localStorage.setItem(cacheKey(user), JSON.stringify({ time: Date.now(), counts: counts })); }
        catch (e) { /* storage unavailable — fine */ }
    }

    function fetchPage(user, page) {
        var url = 'https://api.discogs.com/users/' + encodeURIComponent(user) +
            '/collection/folders/0/releases?per_page=100&page=' + page;
        return fetch(url).then(function (r) {
            if (!r.ok) throw new Error('Discogs ' + r.status);
            return r.json();
        });
    }

    function countTags(user, onProgress) {
        var counts = {};
        function add(list) {
            (list || []).forEach(function (t) { counts[t] = (counts[t] || 0) + 1; });
        }
        function consume(data) {
            data.releases.forEach(function (rel) {
                var info = rel.basic_information || {};
                add(info.styles);
                if (INCLUDE_GENRES) add(info.genres);
            });
        }
        return fetchPage(user, 1).then(function (first) {
            consume(first);
            var pages = first.pagination.pages, chain = Promise.resolve();
            if (onProgress) onProgress(1, pages);
            for (var p = 2; p <= pages; p++) {
                (function (p) {
                    chain = chain.then(function () {
                        return fetchPage(user, p).then(function (d) {
                            consume(d);
                            if (onProgress) onProgress(p, pages);
                        });
                    });
                })(p);
            }
            return chain.then(function () { return counts; });
        });
    }

    /* counts {tag: n} -> [{tag, n, size}] for the top MAX_TAGS, alphabetical */
    function toTags(counts) {
        var top = Object.keys(counts)
            .map(function (t) { return { tag: t, n: counts[t] }; })
            .sort(function (a, b) { return b.n - a.n; })
            .slice(0, MAX_TAGS);
        if (!top.length) return [];
        var lo = Math.log(top[top.length - 1].n), hi = Math.log(top[0].n);
        top.forEach(function (t) {
            var k = hi === lo ? 0.5 : (Math.log(t.n) - lo) / (hi - lo);
            t.size = MIN_FONT + k * (MAX_FONT - MIN_FONT);
        });
        return top.sort(function (a, b) { return a.tag.localeCompare(b.tag); });
    }

    function load(onProgress) {
        var user = username();
        var cached = readCache(user);
        if (cached) return Promise.resolve({ user: user, tags: toTags(cached) });
        return countTags(user, onProgress).then(function (counts) {
            writeCache(user, counts);
            return { user: user, tags: toTags(counts) };
        });
    }

    global.DiscogsTags = { load: load, username: username };
})(window);
