import assert from 'node:assert/strict';
import test from 'node:test';
import { buildCodexExecArgs, buildCodexPrompt } from '../dist/codexRunner.js';

test('buildCodexExecArgs uses supported non-interactive Codex flags', () => {
  const args = buildCodexExecArgs({
    projectDir: '/repo',
    codexSandbox: 'workspace-write'
  });

  assert.deepEqual(args, [
    'exec',
    '--cd',
    '/repo',
    '--sandbox',
    'workspace-write',
    '--full-auto',
    '-'
  ]);
  assert.equal(args.includes('--ask-for-approval'), false);
});

test('buildCodexPrompt includes issue context and guardrails', () => {
  const prompt = buildCodexPrompt(
    { key: 'SCRUM-5', fields: { summary: 'Translate app' } },
    'Use English copy.'
  );

  assert.match(prompt, /SCRUM-5 - Translate app/);
  assert.match(prompt, /Use English copy\./);
  assert.match(prompt, /Do not create a git commit/);
});
