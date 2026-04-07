const fs = require('fs');
const path = require('path');

// This script finds all 3d models in public/models and generates an availableModels.ts array

const modelsDir = path.resolve(process.cwd(), 'public/models');
const outFile = path.resolve(process.cwd(), 'src/network/client/availableModels.ts');

function walkSync(dir, filelist = []) {
    if (!fs.existsSync(dir)) return filelist;
    fs.readdirSync(dir).forEach(file => {
        const filepath = path.join(dir, file);
        if (fs.statSync(filepath).isDirectory()) {
            filelist = walkSync(filepath, filelist);
        } else if (file.endsWith('.glb') || file.endsWith('.gltf')) {
            // Keep '/' for url paths
            filelist.push(filepath.replace(modelsDir + path.sep, '').replace(/\\/g, '/'));
        }
    });
    return filelist;
}

const files = walkSync(modelsDir);
const outContent = `// Fichier généré automatiquement. Ne pas éditer manuellement.\nexport const AVAILABLE_MODELS = ${JSON.stringify(files, null, 4)};\n`;

fs.writeFileSync(outFile, outContent);
console.log(`[findModels] Généré ${files.length} modèles dans availableModels.ts`);
