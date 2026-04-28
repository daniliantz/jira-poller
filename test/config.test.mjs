import assert from 'node:assert/strict';
import path from 'node:path';
import test from 'node:test';
import { loadConfig } from '../dist/config.js';

const env = {
  JIRA_BASE_URL: 'https://example.atlassian.net/',
  JIRA_EMAIL: 'bot@example.com',
  JIRA_API_TOKEN: 'jira-token',
  PROJECT_DIR: '../todo-app',
  GITHUB_TOKEN: 'github-token',
  GITHUB_REPO: 'owner/repo.git'
};

test('loadConfig trims URLs and normalizes GitHub repo', () => {
  const config = loadConfig(env);

  assert.equal(config.jiraBaseUrl, 'https://example.atlassian.net');
  assert.equal(config.githubRepo, 'owner/repo');
  assert.equal(config.projectDir, path.resolve(process.cwd(), '../todo-app'));
  assert.equal(config.codexSandbox, 'workspace-write');
});

test('loadConfig requires owner/repo GitHub format', () => {
  assert.throws(
    () => loadConfig({ ...env, GITHUB_REPO: 'repo-only' }),
    /GITHUB_REPO must use owner\/repo format/
  );
});

test('loadConfig reports missing required env vars', () => {
  const { JIRA_BASE_URL: _missing, ...withoutJiraBaseUrl } = env;

  assert.throws(
    () => loadConfig(withoutJiraBaseUrl),
    /Missing required environment variable: JIRA_BASE_URL/
  );
});
