import assert from 'node:assert/strict';
import test from 'node:test';
import { branchNameForIssue } from '../dist/git.js';

test('branchNameForIssue creates feature branches for regular tasks', () => {
  assert.equal(
    branchNameForIssue({ key: 'scrum-5', fields: { issuetype: { name: 'Task' } } }),
    'feat/SCRUM-5'
  );
});

test('branchNameForIssue creates fix branches for bug-like issue types', () => {
  assert.equal(
    branchNameForIssue({ key: 'SCRUM-42', fields: { issuetype: { name: 'Bug' } } }),
    'fix/SCRUM-42'
  );
});

test('branchNameForIssue sanitizes ticket keys', () => {
  assert.equal(
    branchNameForIssue({ key: ' scrum 5 ', fields: {} }),
    'feat/SCRUM-5'
  );
});
