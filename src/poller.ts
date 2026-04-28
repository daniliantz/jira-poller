import { setTimeout as delay } from 'node:timers/promises';
import { jiraDescriptionToText } from './adf.js';
import { ensureCodexCliAvailable, runCodexForIssue } from './codexRunner.js';
import type { Config } from './config.js';
import { commitAndPush, createWorkBranch, ensureCleanWorktree, hasChanges } from './git.js';
import { createDraftPullRequest } from './github.js';
import { JiraClient } from './jiraClient.js';
import type { JiraIssue } from './types.js';

export type PollerOptions = {
  config: Config;
  jira?: JiraClient;
  runOnce: boolean;
};

export async function runPoller({ config, jira = new JiraClient(config), runOnce }: PollerOptions): Promise<void> {
  let isProcessing = false;
  let shouldStop = false;

  const stop = () => {
    shouldStop = true;
    console.log('Stopping after the current cycle.');
  };

  process.on('SIGINT', stop);
  process.on('SIGTERM', stop);

  console.log(`Jira poller started. Interval: ${config.pollIntervalMs} ms. Project: ${config.projectDir}`);

  do {
    if (isProcessing) {
      console.log('Previous cycle is still running; skipping this tick.');
    } else {
      isProcessing = true;
      try {
        await pollOnce(config, jira);
      } catch (error) {
        if (runOnce) {
          throw error;
        }

        console.error(error instanceof Error ? error.stack ?? error.message : error);
      } finally {
        isProcessing = false;
      }
    }

    if (runOnce || shouldStop) {
      break;
    }

    await delay(config.pollIntervalMs);
  } while (!shouldStop);
}

async function pollOnce(config: Config, jira: JiraClient): Promise<void> {
  console.log(`Searching Jira issues with JQL: ${config.jiraJql}`);
  const issue = await jira.findFirstTodoAiIssue();

  if (!issue) {
    console.log('No matching Jira issues found.');
    return;
  }

  await preflight(config);
  await processIssue(config, jira, issue);
}

async function preflight(config: Config): Promise<void> {
  await ensureCodexCliAvailable(config);
  await ensureCleanWorktree(config);
}

async function processIssue(config: Config, jira: JiraClient, issue: JiraIssue): Promise<void> {
  const summary = issue.fields.summary ?? '';
  const description = jiraDescriptionToText(issue.fields.description);
  const status = issue.fields.status?.name;
  const statusLabel = status ? ` [${status}]` : '';

  console.log(`Taking ${issue.key}${summary ? `: ${summary}` : ''}${statusLabel}`);

  const workBranch = await createWorkBranch(config, issue);
  const branchAction = workBranch.reused ? 'Reusing' : 'Created';
  console.log(`${branchAction} work branch ${workBranch.name} from ${workBranch.base}.`);

  await jira.transitionIssue(issue.key, config.inProgressStatus);
  await runCodexForIssue(config, issue, description);

  if (!await hasChanges(config)) {
    throw new Error(`Codex completed ${issue.key}, but no git changes were detected.`);
  }

  await commitAndPush(config, issue.key, summary, workBranch.name);
  const prUrl = await createDraftPullRequest(config, issue.key, summary, workBranch.name, workBranch.base);
  await jira.addPrComment(issue.key, prUrl);
  await jira.transitionIssue(issue.key, config.inReviewStatus);

  console.log(`${issue.key} is committed, pushed, opened as draft PR, commented in Jira, and moved to ${config.inReviewStatus}.`);
}
