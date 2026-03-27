// récupère tous les chemins .glb distincts référencés dans le code serveur
// usage: npx tsx scripts/utils/getUsedModelPaths.ts
// @ts-nocheck

import fs from 'fs';
import path from 'path';

const SERVER_DIR = path.resolve(import.meta.dirname, '../../../game_server');

function* getFiles(dir: string): Generator<string> {
    if (!fs.existsSync(dir)) return;
    const entries = fs.readdirSync(dir, { withFileTypes: true });
    for (const entry of entries) {
        const res = path.join(dir, entry.name);
        if (entry.isDirectory()) {
            yield* getFiles(res);
        } else {
            const ext = path.extname(res);
            if (['.cpp', '.hpp', '.h'].includes(ext)) {
                yield res;
            }
        }
    }
}

export function getUsedModelPaths(): string[] {
    const seen = new Set<string>();
    const glbRegex = /"[^"]*\.glb"/g;

    for (const filePath of getFiles(SERVER_DIR)) {
        try {
            const content = fs.readFileSync(filePath, 'utf-8');
            const matches = content.match(glbRegex);
            if (matches) {
                for (const match of matches) {
                    const trimmed = match.replace(/^"|"$/g, '');
                    seen.add(trimmed);
                }
            }
        } catch (error) {
            console.error(`Error reading file ${filePath}:`, error);
        }
    }

    const result = [...seen].sort();
    return result;
}

// si exécuté directement, affiche la liste
const isMain = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(import.meta.filename);
if (isMain) {
    const paths = getUsedModelPaths();
    console.log(`${paths.length} modèles trouvés:\n`);
    for (const p of paths) console.log(`  ${p}`);
}
