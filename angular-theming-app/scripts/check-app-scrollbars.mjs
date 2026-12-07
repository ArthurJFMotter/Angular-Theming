import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const walk = (dir) =>
    readdirSync(dir).flatMap((name) => {
        const path = join(dir, name);
        if (statSync(path).isDirectory()) return walk(path);
        return path.endsWith('.scss') ? [path] : [];
    });

const pattern = /scrollbar-(width|color)|::-webkit-scrollbar/;
const hits = walk('src').flatMap((file) =>
    readFileSync(file, 'utf8')
        .split('\n')
        .flatMap((line, i) =>
            pattern.test(line) && !line.includes('scrollbar-allow')
                ? [`${file}:${i + 1}  ${line.trim()}`]
                : [],
        ),
);

if (hits.length) {
    console.error(
        'Component styles must not set their own scrollbar styles: in Chromium they disable the ' +
        'shaped scrollbar on that element. Remove them, or add a "scrollbar-allow" comment on the ' +
        'line if it is intentional:\n' + hits.join('\n'),
    );
    process.exit(1);
}
console.log('app scrollbar guard OK');