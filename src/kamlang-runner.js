import { spawn } from 'node:child_process';
import { homedir } from 'node:os';
import path from 'node:path';

export const MAX_CODE = 4000;
export const MAX_INPUT = 4000;
export const MAX_OUTPUT = 16 * 1024;
export const TIMEOUT_MS = 3000;

export function prepareKamSource(code) {
  if (typeof code !== 'string' || !code.trim() || code.length > MAX_CODE || code.includes('\0')) {
    throw new Error('코드는 1~4000자여야 하며 NUL 문자를 포함할 수 없습니다.');
  }
  const source = code.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  if (/^[ \t]*캄양이[ \t]+캄(?:[ \t\r\n]|$)/m.test(source)) return source;
  return '캄양이 캄\n' + source + '\n울었어ㅠㅠㅠ\n';
}

export function sandboxInvocation(binary, source) {
  if (!path.isAbsolute(binary)) throw new Error('KamLang binary path must be absolute');
  return {
    executable: '/usr/bin/prlimit',
    args: [
      '--as=67108864', '--cpu=2', '--core=0', '--fsize=0', '--nofile=32', '--',
      '/usr/bin/bwrap', '--unshare-all', '--die-with-parent', '--new-session',
      '--clearenv', '--cap-drop', 'ALL',
      '--ro-bind', binary, '/kamlang', '--chdir', '/',
      '--', '/kamlang', '--eval', source,
    ],
  };
}

export function classifyKamExit(reason, exitCode, signal, stderr) {
  if (reason) return reason;
  if (/^(?:bwrap|prlimit):/m.test(stderr)) return 'unavailable';
  if (exitCode === 75 && /\[KamLang\] (?:execution step|memory) limit exceeded/.test(stderr)) return 'resource-limit';
  if (exitCode === 152 || signal === 'SIGXCPU') return 'timeout';
  if (signal || (exitCode >= 128 && exitCode <= 255)) return 'crash';
  return exitCode === 0 ? 'success' : 'error';
}

export async function runKamlang(code, input = '') {
  const source = prepareKamSource(code);
  if (typeof input !== 'string' || input.length > MAX_INPUT || input.includes('\0')) {
    throw new Error('표준 입력은 최대 4000자이며 NUL 문자를 포함할 수 없습니다.');
  }
  const binary = process.env.KAMLANG_BINARY || path.join(homedir(), '.local/lib/kamlang/kamlang_c');
  const { executable, args } = sandboxInvocation(binary, source);
  const started = Date.now();
  return new Promise((resolve) => {
    let child;
    try {
      child = spawn(executable, args, {
        shell: false, cwd: '/', env: { LANG: 'C.UTF-8' },
        stdio: ['pipe', 'pipe', 'pipe'], detached: true,
      });
    } catch {
      resolve({ status: 'unavailable', stdout: '', stderr: '', elapsed: Date.now() - started });
      return;
    }
    const out = [], err = [];
    let bytes = 0, reason = null;
    const stop = (why) => {
      if (reason) return;
      reason = why;
      if (child.pid) {
        try { process.kill(-child.pid, 'SIGKILL'); }
        catch { try { child.kill('SIGKILL'); } catch {} }
      }
    };
    const timer = setTimeout(() => stop('timeout'), TIMEOUT_MS);
    function collect(target, chunk) {
      if (reason) return;
      const remaining = MAX_OUTPUT - bytes;
      if (chunk.length > remaining) {
        if (remaining > 0) target.push(chunk.subarray(0, remaining));
        bytes = MAX_OUTPUT;
        stop('output-limit');
      } else {
        target.push(chunk);
        bytes += chunk.length;
      }
    }
    child.stdout.on('data', chunk => collect(out, chunk));
    child.stderr.on('data', chunk => collect(err, chunk));
    child.stdin.on('error', () => {});
    child.on('error', () => { reason ??= 'unavailable'; });
    child.once('close', (exitCode, signal) => {
      clearTimeout(timer);
      const stdout = Buffer.concat(out).toString('utf8');
      const stderr = Buffer.concat(err).toString('utf8');
      resolve({
        status: classifyKamExit(reason, exitCode, signal, stderr),
        stdout, stderr, exitCode, signal, elapsed: Date.now() - started,
      });
    });
    child.stdin.end(input.replace(/\r\n?/g, '\n'));
  });
}
