// récupère tous les chemins .glb distincts référencés dans le code serveur
// usage: npx tsx scripts/utils/getUsedModelPaths.ts
// @ts-nocheck

import path from 'path';
import { execSync } from 'child_process';

const SERVER_DIR = path.resolve(import.meta.dirname, '../../../game_server');

export function getUsedModelPaths(): string[] {
    // grep tous les .glb entre guillemets dans le code serveur
    const raw = execSync(
        `grep -roh '"[^"]*\\.glb"' "${SERVER_DIR}" --include="*.cpp" --include="*.hpp" --include="*.h"`,
        { encoding: 'utf-8' },
    );

    const seen = new Set<string>();
    for (const line of raw.split('\n')) {
        const trimmed = line.trim().replace(/^"|"$/g, '');
        if (trimmed.endsWith('.glb')) seen.add(trimmed);
    }

    return [...seen].sort();
}

// si exécuté directement, affiche la liste
const isMain = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(import.meta.filename);
if (isMain) {
    const paths = getUsedModelPaths();
    console.log(`${paths.length} modèles trouvés:\n`);
    for (const p of paths) console.log(`  ${p}`);
}
