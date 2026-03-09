const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const input = process.argv[2];
if (!input) {
    process.exit(1);
}

const src = path.resolve(input);
const dst = src + '_draco';

if (!fs.existsSync(src)) {
    process.exit(1);
}

if (!fs.existsSync(dst)) {
    fs.mkdirSync(dst, { recursive: true });
}

function walk(dir) {
    const entries = fs.readdirSync(dir, { withFileTypes: true });
    for (const entry of entries) {
        const fullSrc = path.join(dir, entry.name);
        const rel = path.relative(src, fullSrc);
        const fullDst = path.join(dst, rel);

        if (entry.isDirectory()) {
            if (!fs.existsSync(fullDst)) {
                fs.mkdirSync(fullDst, { recursive: true });
            }
            walk(fullSrc);
        } else if (entry.name.toLowerCase().endsWith('.glb')) {
            try {
                execSync(`npx -y @gltf-transform/cli draco "${fullSrc}" "${fullDst}"`, { stdio: 'inherit' });
            } catch (e) {
                console.error(e);
            }
        }
    }
}

walk(src);
