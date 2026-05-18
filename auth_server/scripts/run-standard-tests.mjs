import { spawnSync } from 'node:child_process';

const extraArgs = process.argv.slice(2);
const commands = ['test:unit', 'test:http-fast'];

let exitCode = 0;

for (const command of commands) {
    const result = spawnSync('npm', ['run', command, '--', ...extraArgs], {
        stdio: 'inherit',
        shell: process.platform === 'win32',
    });

    if ((result.status ?? 1) !== 0) {
        exitCode = result.status ?? 1;
    }
}

process.exit(exitCode);
