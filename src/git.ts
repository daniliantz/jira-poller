import type { Config } from './config.js';
import type { JiraIssue } from './types.js';
import { runCommand } from './command.js';

const GIT_REMOTE = 'origin';
const FALLBACK_BASE_BRANCHES = ['main', 'master'];

export type WorkBranch = {
  name: string;
  base: string;
  reused: boolean;
};

export async function ensureCleanWorktree(config: Config): Promise<void> {
  const status = await git(config, ['status', '--porcelain'], false);
  if (status.stdout.trim()) {
    throw new Error(`Project worktree is dirty. Commit or stash existing changes before running jira-poller.\n${status.stdout}`);
  }
}

export async function hasChanges(config: Config): Promise<boolean> {
  const status = await git(config, ['status', '--porcelain'], false);
  return status.stdout.trim().length > 0;
}

export async function currentBranch(config: Config): Promise<string> {
  const branch = await git(config, ['branch', '--show-current'], false);
  const branchName = branch.stdout.trim();
  if (!branchName) {
    throw new Error('Cannot detect current git branch.');
  }

  return branchName;
}

export async function detectBaseBranch(config: Config): Promise<string> {
  const remoteHead = await tryGit(config, ['symbolic-ref', '--short', `refs/remotes/${GIT_REMOTE}/HEAD`], false);
  const remoteHeadBranch = remoteHead?.stdout.trim().replace(`${GIT_REMOTE}/`, '');
  if (remoteHeadBranch) {
    return remoteHeadBranch;
  }

  for (const branch of FALLBACK_BASE_BRANCHES) {
    if (await localBranchExists(config, branch)) {
      return branch;
    }
  }

  return await currentBranch(config);
}

export async function createWorkBranch(config: Config, issue: JiraIssue): Promise<WorkBranch> {
  const name = branchNameForIssue(issue);
  const base = await detectBaseBranch(config);

  if (await localBranchExists(config, name)) {
    await git(config, ['checkout', name]);
    return { name, base, reused: true };
  }

  await git(config, ['checkout', base]);
  await git(config, ['checkout', '-b', name]);

  return { name, base, reused: false };
}

export async function commitAndPush(config: Config, issueKey: string, summary: string, branch: string): Promise<void> {
  await git(config, ['add', '-A']);

  const message = `${issueKey}: ${summary || 'Automated Jira task'}`;
  await git(config, ['commit', '-m', message]);

  await git(config, ['push', pushTarget(config), `HEAD:${branch}`], true, githubGitEnv(config));
}

export function branchNameForIssue(issue: JiraIssue): string {
  const kind = resolveBranchKind(issue);
  const ticket = issue.key.trim().toUpperCase().replace(/[^A-Z0-9._-]+/g, '-').replace(/^-+|-+$/g, '');

  if (!ticket) {
    throw new Error(`Cannot create branch name from empty Jira issue key: ${issue.key}`);
  }

  return `${kind}/${ticket}`;
}

function resolveBranchKind(issue: JiraIssue): 'feat' | 'fix' {
  const issueType = issue.fields.issuetype?.name?.toLowerCase() ?? '';
  return ['bug', 'defect', 'incident', 'баг', 'ошибка'].some((name) => issueType.includes(name)) ? 'fix' : 'feat';
}

function pushTarget(config: Config): string {
  return `${config.githubWebUrl}/${config.githubRepo}.git`;
}

function githubGitEnv(config: Config): NodeJS.ProcessEnv {
  const credentials = Buffer.from(`x-access-token:${config.githubToken}`, 'utf8').toString('base64');

  return {
    ...process.env,
    GIT_CONFIG_COUNT: '1',
    GIT_CONFIG_KEY_0: `http.${config.githubWebUrl}/.extraheader`,
    GIT_CONFIG_VALUE_0: `Authorization: Basic ${credentials}`
  };
}

async function localBranchExists(config: Config, branch: string): Promise<boolean> {
  return await tryGit(config, ['rev-parse', '--verify', `refs/heads/${branch}`], false) !== undefined;
}

async function tryGit(config: Config, args: string[], streamOutput = true): Promise<Awaited<ReturnType<typeof git>> | undefined> {
  try {
    return await git(config, args, streamOutput);
  } catch {
    return undefined;
  }
}

function git(config: Config, args: string[], streamOutput = true, env?: NodeJS.ProcessEnv) {
  return runCommand('git', args, { cwd: config.projectDir, streamOutput, env });
}
