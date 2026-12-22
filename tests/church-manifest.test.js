const assert = require('assert'), fs = require('fs');
const R = require('../churches.js')(undefined, {});
// 교회(LA 제외)마다 전용 매니페스트·아이콘이 있고 시작 주소가 그 교회로 열린다
Object.keys(R.CHURCHES).filter(s => s !== R.DEFAULT && R.CHURCHES[s].status === 'active').forEach(s => {
  (R.CHURCHES[s].LANGS || ['ko', 'en']).forEach(l => {
    const m = JSON.parse(fs.readFileSync(`manifest.${s}.${l}.webmanifest`, 'utf8'));
    assert.ok(m.start_url.includes('church=' + s), s + l);
    assert.ok(!/LA /.test(m.name + m.short_name), 'LA 이름이 섞임 ' + s + l);
    m.icons.forEach(i => assert.ok(fs.existsSync(i.src) && i.src.includes('-' + s + '-'), i.src));
    assert.notStrictEqual(m.id, JSON.parse(fs.readFileSync('manifest.webmanifest', 'utf8')).id);
  });
  assert.ok(fs.existsSync(`apple-touch-icon-${s}.png`) && fs.existsSync(`${s}/index.html`));
});
console.log('church-manifest ok');
