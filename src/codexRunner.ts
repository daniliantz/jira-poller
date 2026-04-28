import { resolveCodexBin } from './codexCli.js';
import type { Config } from './config.js';
import type { JiraIssue } from './types.js';
import { runCommand } from './command.js';

const REQUIRED_CODEX_EXEC_OPTIONS = ['--cd', '--sandbox', '--full-auto'];

export async function ensureCodexCliAvailable(config: Config): Promise<void> {
  const codexBin = resolveCodexBin(config.codexBin);
  const help = await runCommand(codexBin, ['exec', '--help'], {
    cwd: config.projectDir,
    streamOutput: false
  });

  const helpText = `${help.stdout}\n${help.stderr}`;
  for (const requiredOption of REQUIRED_CODEX_EXEC_OPTIONS) {
    if (!helpText.includes(requiredOption)) {
      throw new Error(`Installed Codex CLI does not support ${requiredOption}. Update Codex CLI and try again.`);
    }
  }
}

export async function runCodexForIssue(config: Config, issue: JiraIssue, description: string): Promise<void> {
  const prompt = buildCodexPrompt(issue, description);
  const codexBin = resolveCodexBin(config.codexBin);

  await runCommand(codexBin, buildCodexExecArgs(config), {
    cwd: config.projectDir,
    input: prompt
  });
}

export function buildCodexExecArgs(config: Pick<Config, 'projectDir' | 'codexSandbox'>): string[] {
  return [
    'exec',
    '--cd',
    config.projectDir,
    '--sandbox',
    config.codexSandbox,
    '--full-auto',
    '-'
  ];
}

export function buildCodexPrompt(issue: JiraIssue, description: string): string {
  const summary = issue.fields.summary ?? '';

  return `You are working in this repository. Implement the Jira issue below in the existing codebase.

Issue: ${issue.key}${summary ? ` - ${summary}` : ''}

Description:
${description || '(No description provided.)'}

Requirements:
- Work on the branch that is already checked out for this Jira issue.
- Keep the changes scoped to this issue.
- Inspect the project before editing and follow the existing style.
- Run the relevant checks when feasible.
- Do not create a git commit and do not push; jira-poller will handle git after you finish.
- Finish with a concise summary of what changed and what you verified.
`;
}
