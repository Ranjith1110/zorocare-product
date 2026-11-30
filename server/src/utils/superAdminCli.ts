import readline from 'node:readline';
import { Writable } from 'node:stream';
import { HttpError } from './httpError.js';

export async function prompt(question: string, hidden = false) {
    if (hidden && !process.stdin.isTTY) throw new Error('Use an interactive terminal to enter the password.');
    const output = hidden ? new Writable({
        write(_chunk, _encoding, callback) { callback(); },
    }) : process.stdout;
    if (hidden) process.stdout.write(question);
    const terminal = readline.createInterface({ input: process.stdin, output, terminal: hidden || process.stdin.isTTY });
    try {
        return await new Promise<string>(resolve => terminal.question(hidden ? '' : question, resolve));
    } finally {
        terminal.close();
        if (hidden) process.stdout.write('\n');
    }
}

export function reportCliFailure(error: unknown, fallback: string) {
    console.error(error instanceof HttpError ? error.message : fallback);
    process.exitCode = 1;
}
