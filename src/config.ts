import path from 'node:path';

export type Config = {
  jiraBaseUrl: string;
  jiraEmail: string;
  jiraApiToken: string;
  jiraJql: string;
  pollIntervalMs: number;
  projectDir: string;
  inProgressStatus: string;
  inReviewStatus: string;
  codexBin: string;
  codexSandbox: string;
  githubToken: string;
  githubRepo: string;
  githubApiBaseUrl: string;
  githubWebUrl: string;
};

const DEFAULT_JQL = 'status = "To Do" AND labels = "ai-agent" ORDER BY created ASC';
const TWO_MINUTES_MS = 120_000;
const IN_PROGRESS_STATUS = 'In Progress';
const IN_REVIEW_STATUS = 'In Review';
const CODEX_COMMAND = 'codex';
const SANDBOX_MODE = 'workspace-write';
const GITHUB_API_URL = 'https://api.github.com';
const GITHUB_URL = 'https://github.com';

export function loadConfig(env = process.env): Config {
  const jiraBaseUrl = requireEnv(env, 'JIRA_BASE_URL').replace(/\/+$/, '');
  const jiraEmail = requireEnv(env, 'JIRA_EMAIL');
  const jiraApiToken = requireEnv(env, 'JIRA_API_TOKEN');
  const githubToken = requireEnv(env, 'GITHUB_TOKEN');
  const githubRepo = readGithubRepo(requireEnv(env, 'GITHUB_REPO'));

  return {
    jiraBaseUrl,
    jiraEmail,
    jiraApiToken,
    jiraJql: DEFAULT_JQL,
    pollIntervalMs: TWO_MINUTES_MS,
    projectDir: path.resolve(process.cwd(), requireEnv(env, 'PROJECT_DIR')),
    inProgressStatus: IN_PROGRESS_STATUS,
    inReviewStatus: IN_REVIEW_STATUS,
    codexBin: CODEX_COMMAND,
    codexSandbox: SANDBOX_MODE,
    githubToken,
    githubRepo,
    githubApiBaseUrl: GITHUB_API_URL,
    githubWebUrl: GITHUB_URL
  };
}

function requireEnv(env: NodeJS.ProcessEnv, name: string): string {
  const value = env[name]?.trim();
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }

  return value;
}

function readGithubRepo(value: string): string {
  const repo = value.replace(/\.git$/, '');

  if (!/^[^/\s]+\/[^/\s]+$/.test(repo)) {
    throw new Error('GITHUB_REPO must use owner/repo format.');
  }

  return repo;
}
