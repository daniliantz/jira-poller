import { spawn } from 'node:child_process';

export type RunCommandOptions = {
  cwd: string;
  input?: string;
  env?: NodeJS.ProcessEnv;
  shell?: boolean;
  streamOutput?: boolean;
};

export type RunCommandResult = {
  stdout: string;
  stderr: string;
};

export function runCommand(
  command: string,
  args: string[],
  options: RunCommandOptions
): Promise<RunCommandResult> {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      cwd: options.cwd,
      env: options.env ?? process.env,
      shell: options.shell ?? false,
      stdio: ['pipe', 'pipe', 'pipe']
    });

    let stdout = '';
    let stderr = '';

    child.stdout.setEncoding('utf8');
    child.stderr.setEncoding('utf8');

    child.stdout.on('data', (chunk: string) => {
      stdout += chunk;
      if (options.streamOutput ?? true) {
        process.stdout.write(chunk);
      }
    });

    child.stderr.on('data', (chunk: string) => {
      stderr += chunk;
      if (options.streamOutput ?? true) {
        process.stderr.write(chunk);
      }
    });

    child.on('error', (error) => {
      reject(new Error(`Failed to start command: ${formatCommand(command, args)}\n${error.message}`));
    });

    child.on('close', (code) => {
      if (code === 0) {
        resolve({ stdout, stderr });
        return;
      }

      reject(new Error(formatCommandFailure(command, args, code, stdout, stderr)));
    });

    if (options.input !== undefined) {
      child.stdin.write(options.input);
    }

    child.stdin.end();
  });
}

function formatCommand(command: string, args: string[]): string {
  return [command, ...args].join(' ');
}

function formatCommandFailure(
  command: string,
  args: string[],
  code: number | null,
  stdout: string,
  stderr: string
): string {
  const output = [stderr.trim(), stdout.trim()].filter(Boolean).join('\n');
  const details = output ? `\n${output}` : '';
  return `Command failed with exit code ${code}: ${formatCommand(command, args)}${details}`;
}
