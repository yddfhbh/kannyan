import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import {
  getPermanentMemoryContributorIds,
  parsePermanentMemoryManagementCommand,
  PermanentMemoryStore,
  permanentMemoryAdminUserId,
} from '../src/gemini-permanent-memory.js';

test('영구기억 관리 명령은 새 % prefix만 인식하고 일반 % 대화와 충돌하지 않는다', () => {
  assert.deepEqual(parsePermanentMemoryManagementCommand('%영구기억'), { type: 'list' });
  assert.deepEqual(parsePermanentMemoryManagementCommand('%영구기억삭제 2'), {
    type: 'delete',
    numberText: '2',
  });
  assert.equal(parsePermanentMemoryManagementCommand('!영구기억'), null);
  assert.equal(parsePermanentMemoryManagementCommand('!영구기억삭제 2'), null);
  assert.equal(parsePermanentMemoryManagementCommand('%영구기억에 대해 알려줘'), null);
  assert.equal(parsePermanentMemoryManagementCommand('%질문 영구기억'), null);
});

async function createStore() {
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'kannyang-permanent-memory-'));
  const filePath = path.join(directory, 'memory.json');
  return { directory, filePath, store: new PermanentMemoryStore(filePath) };
}

test('관리용 목록 조회와 삭제는 실제 관리자 Discord ID를 요구한다', async () => {
  const { store } = await createStore();
  await store.add({ scopeId: 'guild:one', text: '첫 번째 기억', authorId: 'user-1', authorName: '작성자' });

  await assert.rejects(() => store.listAll('wrong-user'), /not authorized/);
  const entries = await store.listAll(permanentMemoryAdminUserId);
  assert.equal(entries.length, 1);
  assert.equal(entries[0].text, '첫 번째 기억');
  await assert.rejects(() => store.deleteById({ id: entries[0].id, actorId: 'wrong-user' }), /not authorized/);
});

test('UUID 기준 삭제는 번호 재정렬과 동시 요청에도 정확한 기억만 삭제한다', async () => {
  const { filePath, directory, store } = await createStore();
  await store.add({ scopeId: 'guild:one', text: '첫 번째 기억', authorId: 'user-1' });
  await store.add({ scopeId: 'guild:two', text: '두 번째 기억', authorId: 'user-2' });
  await store.add({ scopeId: 'guild:three', text: '세 번째 기억', authorId: 'user-3' });
  const entries = await store.listAll(permanentMemoryAdminUserId);

  const [first, second] = await Promise.all([
    store.deleteById({ id: entries[0].id, actorId: permanentMemoryAdminUserId }),
    store.deleteById({ id: entries[1].id, actorId: permanentMemoryAdminUserId }),
  ]);
  assert.equal(first.text, '첫 번째 기억');
  assert.equal(second.text, '두 번째 기억');
  const remaining = await store.listAll(permanentMemoryAdminUserId);
  assert.deepEqual(remaining.map((entry) => entry.text), ['세 번째 기억']);

  const saved = JSON.parse(await fs.readFile(filePath, 'utf8'));
  assert.deepEqual(saved.entries.map((entry) => entry.text), ['세 번째 기억']);
  assert.ok((await fs.stat(`${filePath}.backup`)).isFile());
  await fs.rm(directory, { recursive: true, force: true });
});

test('존재하지 않는 UUID 삭제는 데이터를 변경하지 않는다', async () => {
  const { store } = await createStore();
  await store.add({ scopeId: 'guild:one', text: '보존할 기억', authorId: 'user-1' });
  assert.equal(await store.deleteById({ id: 'missing-id', actorId: permanentMemoryAdminUserId }), null);
  assert.equal((await store.listAll(permanentMemoryAdminUserId))[0].text, '보존할 기억');
});

test('정상 JSON과 빈 JSON을 안전하게 로드한다', async () => {
  const { filePath, directory } = await createStore();
  await fs.writeFile(filePath, JSON.stringify({ version: 1, entries: [] }), 'utf8');
  const store = new PermanentMemoryStore(filePath);

  assert.deepEqual(await store.listAll(permanentMemoryAdminUserId), []);
  await fs.rm(directory, { recursive: true, force: true });
});

test('손상된 JSON은 원본을 보존하고 모든 변경을 차단한다', async () => {
  const { filePath, directory } = await createStore();
  const corrupted = '{"version":1,"entries":[{"id":"keep-me"}';
  await fs.writeFile(filePath, corrupted, 'utf8');
  const store = new PermanentMemoryStore(filePath);

  await assert.rejects(
    () => store.add({ scopeId: 'guild:one', text: '덮어쓰면 안 됨', authorId: 'user-1' }),
    (error) => error.code === 'PERMANENT_MEMORY_CORRUPTED',
  );
  await assert.rejects(
    () => store.clearAll(),
    (error) => error.code === 'PERMANENT_MEMORY_CORRUPTED',
  );
  await assert.rejects(
    () => store.listAll(permanentMemoryAdminUserId),
    (error) => error.code === 'PERMANENT_MEMORY_CORRUPTED',
  );
  assert.equal(await fs.readFile(filePath, 'utf8'), corrupted);
  await fs.rm(directory, { recursive: true, force: true });
});

test('잘못된 timestamp는 현재 시각으로 바꾸지 않고 원본을 보존한다', async () => {
  const { filePath, directory } = await createStore();
  await fs.writeFile(filePath, JSON.stringify({
    version: 1,
    entries: [{
      id: 'entry-with-bad-date',
      scopeId: 'guild:one',
      text: '날짜 보존 테스트',
      contributors: [{ userId: 'user-1', displayName: '작성자', addedAt: 'not-a-date' }],
      createdAt: 'also-not-a-date',
      updatedAt: '2026-01-02T03:04:05.000Z',
    }],
  }), 'utf8');

  const [entry] = await new PermanentMemoryStore(filePath).listAll(permanentMemoryAdminUserId);
  assert.equal(entry.createdAt, 'also-not-a-date');
  assert.equal(entry.updatedAt, '2026-01-02T03:04:05.000Z');
  assert.equal(entry.contributors[0].addedAt, 'not-a-date');
  await fs.rm(directory, { recursive: true, force: true });
});

test('정상 timestamp, 조회 결과, 출처 contributor를 보존한다', async () => {
  const { store, directory } = await createStore();
  const result = await store.add({
    scopeId: 'guild:one',
    text: '고양이는 참치를 좋아한다',
    authorId: 'user-1',
    authorName: '작성자',
  });

  assert.match(result.entry.createdAt, /^\d{4}-\d{2}-\d{2}T/);
  const found = await store.search('guild:one', '참치');
  assert.equal(found.length, 1);
  assert.equal(found[0].id, result.entry.id);
  assert.deepEqual(getPermanentMemoryContributorIds(found, [result.entry.id]), ['user-1']);
  await fs.rm(directory, { recursive: true, force: true });
});
