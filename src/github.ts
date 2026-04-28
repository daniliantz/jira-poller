import type { Config } from './config.js';

type GithubPullResponse = {
  html_url?: string;
  message?: string;
  errors?: unknown;
};

export async function createDraftPullRequest(
  config: Config,
  issueKey: string,
  summary: string,
  branch: string,
  baseBranch: string
): Promise<string> {
  const pathname = `/repos/${repoPath(config.githubRepo)}/pulls`;
  const response = await fetch(`${config.githubApiBaseUrl}${pathname}`, {
    method: 'POST',
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${config.githubToken}`,
      'Content-Type': 'application/json',
      'User-Agent': 'jira-poller',
      'X-GitHub-Api-Version': '2022-11-28'
    },
    body: JSON.stringify({
      title: `${issueKey}: ${summary || 'Automated Jira task'}`,
      body: buildPullRequestBody(issueKey),
      head: branch,
      base: baseBranch,
      draft: true
    })
  });

  const payload = await readGithubResponse(response);

  if (!response.ok) {
    throw new Error(`GitHub API POST ${pathname} failed: ${response.status} ${response.statusText} ${formatGithubError(payload)}`);
  }

  if (!payload.html_url) {
    throw new Error(`Draft PR was created, but GitHub response did not include html_url: ${JSON.stringify(payload)}`);
  }

  return payload.html_url;
}

function buildPullRequestBody(issueKey: string): string {
  return `Automated changes for Jira issue ${issueKey}.

Created by jira-poller.`;
}

function repoPath(repo: string): string {
  return repo.split('/').map(encodeURIComponent).join('/');
}

async function readGithubResponse(response: Response): Promise<GithubPullResponse> {
  const text = await response.text();
  if (!text) {
    return {};
  }

  try {
    return JSON.parse(text) as GithubPullResponse;
  } catch {
    return { message: text };
  }
}

function formatGithubError(payload: GithubPullResponse): string {
  const details = payload.message ?? JSON.stringify(payload);
  return details ? String(details) : 'No response body.';
}
