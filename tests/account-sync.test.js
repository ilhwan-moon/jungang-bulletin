const { test } = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const source = fs.readFileSync(require.resolve('../account.js'), 'utf8');

function setup() {
  const window = {}, localStorage = { getItem: () => '1', setItem() {}, removeItem() {} };
  vm.runInNewContext(source, { window, localStorage });
  const account = window.ChurchAccount;
  const pulls = [], applied = [], writes = [];
  let notify;
  account._loader = async () => [
    { initializeApp() {} },
    { getAuth() {}, onAuthStateChanged(_, cb) { notify = cb; } },
    {
      getFirestore() {}, doc(_, __, uid) { return uid; },
      getDoc() { return new Promise(resolve => pulls.push(data => resolve({ exists: () => true, data: () => data }))); },
      async setDoc(uid, patch) { writes.push([uid, { ...patch }]); }
    }
  ];
  account.mount({ querySelector() { return null; } }, {
    app: 'bulletin', inline: true, apply(settings) { applied.push({ ...settings }); }
  });
  return { account, pulls, applied, writes, login: uid => notify(uid && { uid }) };
}
const tick = () => new Promise(resolve => setImmediate(resolve));

test('로그인 조회 중 직접 고른 항목이 늦게 도착한 서버 값보다 우선한다', async () => {
  const { account, pulls, applied, writes, login } = setup();
  await tick();
  login('fixture');
  const local = { size: 3, lang: 'en', theme: 'dark', defaultChurch: 'sf' };
  for (const [key, value] of Object.entries(local)) await account.save({ [key]: value });
  pulls[0]({ size: 1, lang: 'es', theme: 'light', defaultChurch: 'lacc' });
  await tick();
  assert.deepEqual(applied, [local]);
  assert.equal(writes.length, 4);
});

test('같은 계정으로 다시 로그인해도 이전 응답은 무시하고 손대지 않은 항목은 동기화한다', async () => {
  const { account, pulls, applied, login } = setup();
  await tick();
  login('fixture');
  await account.save({ size: 3 });
  login(null);
  login('fixture');
  await account.save({ theme: 'dark' });
  pulls[0]({ size: 1 });
  pulls[1]({ size: 2, theme: 'light' });
  await tick();
  assert.deepEqual(applied, [{ size: 2, theme: 'dark' }]);
});
