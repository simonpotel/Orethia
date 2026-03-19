// compression draco de tous les .glb d'un dossier
// usage: npx tsx scripts/draco.ts [dossier]
// sans argument: compresse tous les modèles référencés dans le serveur

import fs from 'fs';
import path from 'path';
import { execSync } from 'child_process';
import { getUsedModelPaths } from './utils/getUsedModelPaths.js';

const MODELS_ROOT = path.resolve(import.meta.dirname, '../public/models');

function compressFile(src: string, dst: string) {
    const dstDir = path.dirname(dst);
    if (!fs.existsSync(dstDir)) fs.mkdirSync(dstDir, { recursive: true });

    try {
        execSync(`npx -y @gltf-transform/cli draco "${src}" "${dst}"`, { stdio: 'inherit' });
    } catch (e) {
        console.error(`erreur sur ${src}:`, e);
    }
}

function compressDir(dir: string) {
    const src = path.resolve(dir);
    const dst = src + '_draco';

    if (!fs.existsSync(src)) {
        console.error(`dossier introuvable: ${src}`);
        process.exit(1);
    }

    if (!fs.existsSync(dst)) fs.mkdirSync(dst, { recursive: true });

    function walk(d: string) {
        for (const entry of fs.readdirSync(d, { withFileTypes: true })) {
            const fullSrc = path.join(d, entry.name);
            const rel = path.relative(src, fullSrc);
            const fullDst = path.join(dst, rel);

            if (entry.isDirectory()) {
                walk(fullSrc);
            } else if (entry.name.toLowerCase().endsWith('.glb')) {
                compressFile(fullSrc, fullDst);
            }
        }
    }

    walk(src);
}

const input = process.argv[2];

if (input) {
    compressDir(input);
} else {
    // compresse tous les modèles référencés dans le serveur
    const paths = getUsedModelPaths();
    console.log(`${paths.length} modèles à compresser\n`);

    const dst = path.join(MODELS_ROOT + '_draco');
    if (!fs.existsSync(dst)) fs.mkdirSync(dst, { recursive: true });

    for (const modelPath of paths) {
        const src = path.join(MODELS_ROOT, modelPath);
        if (!fs.existsSync(src)) {
            console.warn(`  ignoré (introuvable): ${modelPath}`);
            continue;
        }
        const out = path.join(dst, modelPath);
        console.log(`  ${modelPath}`);
        compressFile(src, out);
    }
}
