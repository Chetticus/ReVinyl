const assert = require('node:assert/strict');
const songs = require('../src/modules/archive/guide.json');
const exhibitions = require('../src/modules/archive/exhibitions.json');
const plan = require('../docs/admin-import-plan.json');
const keys = new Set(songs.map(s => s.slug));
assert.equal(keys.size, 100);
assert.equal(songs.length, 100);
assert.equal(songs.filter(s => s.collection === 'vn').length, 40);
assert.equal(songs.filter(s => s.collection === 'west').length, 60);
assert.equal(songs.filter(s => s.d && s.b).length, 28);
for (const item of plan.records) assert(keys.has(item.slug));
for (const field of ['en', 'vi', 'summaryEn', 'summaryVi']) {
  assert.equal(new Set(songs.map(s => s[field])).size, 100, field);
  for (const s of songs)
    assert(
      s[field]?.trim() && !/revinyl|draft|placeholder/i.test(s[field]),
      s.slug
    );
}
for (const s of songs) {
  assert.equal(Boolean(s.d), Boolean(s.b));
  if (s.collection === 'west') assert(s.art && s.link && s.isrc && s.a);
}
assert.equal(exhibitions.length, 6);
for (const x of exhibitions) {
  assert.equal(new Set(x.tracks).size, 6);
  assert(x.tracks.every(slug => keys.has(slug)));
  for (const lang of ['vi', 'en'])
    assert(x[lang].title && x[lang].intro && x[lang].question);
}
console.log(
  '100 bilingual entries, 35 legacy slugs, 28 audio pairs, 6 exhibitions'
);
async function smoke(base) {
  const read = async params => {
    const res = await fetch(
      base + '/api/recovery?' + new URLSearchParams(params),
      { redirect: 'error' }
    );
    assert(res.ok);
    return res.json();
  };
  for (const locale of ['vi', 'en']) {
    const list = async params => read({ resource: 'list', locale, ...params });
    const page = await list({ perPage: 100 });
    assert.equal(page.total, 100);
    const guide = await read({ resource: 'guide' });
    assert.equal(
      guide.filter(s => s.preview?.provider === 'Apple Music').length,
      5
    );
    assert.equal(
      guide.filter(s => s.preview?.provider === 'Deezer').length,
      67
    );
    for (const item of page.data) {
      assert.equal(Boolean(item.preview), !item.audio.length, item.slug);
      assert.deepEqual(
        item.preview,
        guide.find(s => s.slug === item.slug).preview
      );
      if (item.preview)
        assert(
          [
            'https://widget.deezer.com',
            'https://embed.music.apple.com',
          ].includes(new URL(item.preview.embed).origin)
        );
    }
    assert.equal((await list({ region: 'west' })).total, 60);
    assert.equal((await list({ playable: 1 })).total, 28);
    assert.equal((await list({ search: 'ao anh sut chi' })).total, 2);
    assert.equal((await list({ page: 9 })).data.length, 4);
    assert.equal(
      (await read({ resource: 'timeline', locale })).flatMap(e => e.recordings)
        .length,
      95
    );
    for (const item of page.data) {
      assert(
        item.coverImage &&
          item.references.length &&
          item.translation.locale === locale,
        item.slug
      );
      assert(
        !/ReVinyl|user-supplied|Bản nháp|1555738912/i.test(
          JSON.stringify(item)
        ),
        item.slug
      );
    }
    const detail = await read({
      resource: 'detail',
      slug: 'ru-doi-di-nhe-audio',
      locale,
    });
    assert(detail.translation.lyricsMeaning && detail.audio.length === 2);
    for (const suffix of [
      '/archive',
      '/exhibitions',
      '/exhibitions?show=home',
      '/recordings/' + detail.slug,
    ]) {
      const r = await fetch(base + '/' + locale + suffix, {
        redirect: 'error',
      });
      assert(r.ok);
      if (suffix.includes('show='))
        assert((await r.text()).includes(exhibitions[0][locale].title));
    }
  }
  console.log(
    'Public routes, locale, search, pagination, metadata and exhibits passed'
  );
}
if (process.argv[2])
  smoke(process.argv[2]).catch(err => {
    console.error(err);
    process.exitCode = 1;
  });
