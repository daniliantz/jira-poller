import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

let resolvedCodexBin: string | undefined;

export function resolveCodexBin(command: string): string {
  if (resolvedCodexBin) {
    return resolvedCodexBin;
  }

  const directPath = command.includes(path.sep) ? command : undefined;
  if (directPath && isExecutable(directPath)) {
    resolvedCodexBin = directPath;
    return resolvedCodexBin;
  }

  const pathMatch = findExecutableOnPath(command);
  if (pathMatch) {
    resolvedCodexBin = pathMatch;
    return resolvedCodexBin;
  }

  const bundledCodex = findBundledCodexCli();
  if (bundledCodex) {
    resolvedCodexBin = bundledCodex;
    return resolvedCodexBin;
  }

  throw new Error(
    'Cannot find Codex CLI executable. Run `npm run codex:login:status` in the same terminal and make sure `codex` is available in PATH.'
  );
}

function findExecutableOnPath(command: string): string | undefined {
  for (const entry of process.env.PATH?.split(path.delimiter) ?? []) {
    const directory = entry.startsWith('~/') ? path.join(os.homedir(), entry.slice(2)) : entry;
    const candidate = path.join(directory, command);
    if (isExecutable(candidate)) {
      return candidate;
    }
  }

  return undefined;
}

function findBundledCodexCli(): string | undefined {
  const extensionRoots = [
    path.join(os.homedir(), '.vscode', 'extensions'),
    path.join(os.homedir(), '.vscode-insiders', 'extensions'),
    path.join(os.homedir(), '.cursor', 'extensions'),
    path.join(os.homedir(), '.windsurf', 'extensions')
  ];

  for (const root of extensionRoots) {
    if (!fs.existsSync(root)) {
      continue;
    }

    const extensionNames = fs.readdirSync(root)
      .filter((name) => name.startsWith('openai.chatgpt-'))
      .sort()
      .reverse();

    for (const extensionName of extensionNames) {
      const binRoot = path.join(root, extensionName, 'bin');
      if (!fs.existsSync(binRoot)) {
        continue;
      }

      for (const platformDirectory of fs.readdirSync(binRoot)) {
        const candidate = path.join(binRoot, platformDirectory, codexExecutableName());
        if (isExecutable(candidate)) {
          return candidate;
        }
      }
    }
  }

  return undefined;
}

function codexExecutableName(): string {
  return process.platform === 'win32' ? 'codex.exe' : 'codex';
}

function isExecutable(filePath: string): boolean {
  try {
    fs.accessSync(filePath, fs.constants.X_OK);
    return true;
  } catch {
    return false;
  }
}
