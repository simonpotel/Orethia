// récupère tous les chemins .glb distincts référencés dans le code serveur
// usage: npx tsx scripts/utils/getUsedModelPaths.ts
// @ts-nocheck

import path from 'path';
import { execSync } from 'child_process';

import fs from 'fs';

const SERVER_DIR = path.resolve(import.meta.dirname, '../../../game_server');

function findGLBInFile(filePath: string, results: Set<string>) {
    const content = fs.readFileSync(filePath, 'utf-8');
    const regex = /"([^"]*\.(?:glb|gltf))"/g;
    let match;
    while ((match = regex.exec(content)) !== null) {
        results.add(match[1]);
    }
}

function walkDir(dir: string, results: Set<string>) {
    const files = fs.readdirSync(dir);
    for (const file of files) {
        const filePath = path.join(dir, file);
        const stat = fs.statSync(filePath);
        if (stat.isDirectory()) {
            walkDir(filePath, results);
        } else if (file.endsWith('.cpp') || file.endsWith('.hpp') || file.endsWith('.h')) {
            findGLBInFile(filePath, results);
        }
    }
}

export function getUsedModelPaths(): string[] {
    const seen = new Set<string>();
    walkDir(SERVER_DIR, seen);
    return [...seen].sort();
}

// si exécuté directement, affiche la liste
const isMain = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(import.meta.filename);
if (isMain) {
    const paths = getUsedModelPaths();
    console.log(`${paths.length} modèles trouvés:\n`);
    for (const p of paths) console.log(`  ${p}`);
}
