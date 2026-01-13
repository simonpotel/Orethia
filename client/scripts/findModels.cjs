const fs = require('fs');
const path = require('path');

const MODELS_DIR = path.resolve(__dirname, '../public/models');
const OUTPUT_FILE = path.resolve(__dirname, '../src/network/client/availableModels.ts');

function findModels(dir, baseDir) {
    let results = [];
    if (!fs.existsSync(dir)) return results;
    const list = fs.readdirSync(dir);
    list.forEach(file => {
        const fullPath = path.join(dir, file);
        const stat = fs.statSync(fullPath);
        if (stat && stat.isDirectory()) {
            results = results.concat(findModels(fullPath, baseDir));
        } else if (file.endsWith('.glb')) {
            results.push(path.relative(baseDir, fullPath));
        }
    });
    return results;
}

const models = findModels(MODELS_DIR, MODELS_DIR).sort();

const content = `export const AVAILABLE_MODELS = [
${models.map(m => `    "${m}"`).join(',\n')}
] as const;

export type AvailableModel = typeof AVAILABLE_MODELS[number];
`;

fs.writeFileSync(OUTPUT_FILE, content);
console.log(`Updated ${models.length} models in availableModels.ts`);
