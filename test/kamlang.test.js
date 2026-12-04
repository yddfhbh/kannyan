import test from 'node:test';
import assert from 'node:assert/strict';
import { prepareKamSource, sandboxInvocation, classifyKamExit, MAX_CODE } from '../src/kamlang-runner.js';
import { formatKamResult } from '../src/kamlang-command.js';

test('wraps a snippet and normalizes line endings', () => {
  assert.equal(prepareKamSource('쮸글사용료("안녕")\r\n'), '캄양이 캄\n쮸글사용료("안녕")\n\n울었어ㅠㅠㅠ\n');
});
test('preserves a complete program including declarations before main', () => {
  const source = '캄수 f() 캄\n울었어\n캄양이 캄\n울었어ㅠㅠㅠ';
  assert.equal(prepareKamSource(source), source);
});
test('rejects empty, oversized and NUL input', () => {
  for (const code of ['', ' ', 'a'.repeat(MAX_CODE + 1), 'a\0b']) assert.throws(() => prepareKamSource(code));
});
test('sandbox invocation is shell-free and exposes only the interpreter', () => {
  const source = '$(echo unsafe)';
  const { executable, args } = sandboxInvocation('/opt/kamlang_c', source);
  assert.equal(executable, '/usr/bin/prlimit');
  assert.ok(args.includes('--unshare-all'));
  assert.ok(args.includes('--clearenv'));
  assert.ok(args.includes('--die-with-parent'));
  assert.equal(args.filter(a => a === '--ro-bind').length, 1);
  assert.equal(args.at(-1), source);
  assert.throws(() => sandboxInvocation('relative', source));
});
test('long output and code fences are attachments; mentions disabled', () => {
  for (const stdout of ['x'.repeat(2000), '\x60\x60\x60']) {
    const response = formatKamResult({ status: 'success', elapsed: 1, stdout, stderr: '' });
    assert.equal(response.files[0].name, 'kamlang-result.txt');
    assert.deepEqual(response.allowedMentions.parse, []);
  }
});
test('sandbox errors do not expose host paths', () => {
  const response = formatKamResult({ status: 'unavailable', elapsed: 1, stderr: 'bwrap: /secret' });
  assert.ok(!response.content.includes('/secret'));
});

test('resource exhaustion, CPU timeout and native crashes are distinct', () => {
  assert.equal(classifyKamExit(null, 75, null, '[KamLang] execution step limit exceeded'), 'resource-limit');
  assert.equal(classifyKamExit(null, 75, null, '[KamLang] memory limit exceeded'), 'resource-limit');
  assert.equal(classifyKamExit(null, 139, null, ''), 'crash');
  assert.equal(classifyKamExit(null, 152, null, ''), 'timeout');
  assert.equal(classifyKamExit(null, 75, null, ''), 'error');
  assert.equal(classifyKamExit('output-limit', 137, null, ''), 'output-limit');
});
