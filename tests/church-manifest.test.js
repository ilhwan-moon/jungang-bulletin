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
// 홈 화면 바로가기 이름은 모든 교회·모든 언어에서 영어 하나이고, 아이폰용 이름(APP_NAME)과 안드로이드용(short_name)이 같다
Object.keys(R.CHURCHES).forEach(s => assert.ok(/^[\x20-\x7e]+$/.test(R.CHURCHES[s].APP_NAME), 'APP_NAME ' + s));
fs.readdirSync('.').filter(f => /^manifest\..*webmanifest$|^manifest\.webmanifest$/.test(f)).forEach(f => {
  const m = JSON.parse(fs.readFileSync(f, 'utf8')), k = f.split('.')[1], s = R.CHURCHES[k] ? k : R.DEFAULT;
  assert.strictEqual(m.short_name, R.CHURCHES[s].APP_NAME, f);
  assert.ok(/^[\x20-\x7e]+$/.test(m.name), f);
});
assert.strictEqual(R.CHURCHES.lacc.APP_NAME, 'LA Central');
assert.ok(fs.readFileSync('index.html', 'utf8').includes('app-title" content="LA Central"'));
console.log('church-manifest ok');
