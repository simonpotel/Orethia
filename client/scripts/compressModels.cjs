const fs = require('fs');
const path = require('path');
const { NodeIO } = require('@gltf-transform/core');
const { KHRDracoMeshCompression } = require('@gltf-transform/extensions');
const { draco } = require('@gltf-transform/functions');
const draco3d = require('draco3d');

const MODELS_DIR = path.resolve(__dirname, '../public/models');

async function main() {
    console.log('Initializing Draco...');

    // Create decoder/encoder instances (they are async)
    const decoderModule = await draco3d.createDecoderModule();
    const encoderModule = await draco3d.createEncoderModule();

    // Initialize I/O
    const io = new NodeIO()
        .registerExtensions([KHRDracoMeshCompression])
        .registerDependencies({
            'draco3d.decoder': decoderModule,
            'draco3d.encoder': encoderModule,
        });

    async function processFile(filePath) {
        try {
            const stats = fs.statSync(filePath);
            const originalSize = stats.size;

            const document = await io.read(filePath);

            // Check if Draco is already used
            const usesDraco = document.getRoot().listExtensionsUsed()
                .some(ext => ext.extensionName === 'KHR_draco_mesh_compression');

            if (usesDraco) {
                console.log(`Skipping (already compressed): ${path.relative(MODELS_DIR, filePath)}`);
                return;
            }

            console.log(`Processing: ${path.relative(MODELS_DIR, filePath)} (${(originalSize / 1024).toFixed(1)} KB)`);

            await document.transform(
                draco({
                    method: 'edgebreaker',
                    // default quantization
                })
            );

            await io.write(filePath, document);

            const newStats = fs.statSync(filePath);
            const ratio = ((1 - newStats.size / originalSize) * 100).toFixed(1);
            console.log(`  -> Compressed: ${(newStats.size / 1024).toFixed(1)} KB (Saved ${ratio}%)`);

        } catch (e) {
            console.error(`  Error processing ${filePath}:`, e.message);
        }
    }

    async function findAndProcess(dir) {
        if (!fs.existsSync(dir)) return;
        const list = fs.readdirSync(dir);

        for (const file of list) {
            const fullPath = path.join(dir, file);
            const stat = fs.statSync(fullPath);
            if (stat.isDirectory()) {
                await findAndProcess(fullPath);
            } else if (file.endsWith('.glb')) {
                await processFile(fullPath);
            }
        }
    }

    console.log('Starting Draco compression...');
    console.log('Models directory:', MODELS_DIR);

    await findAndProcess(MODELS_DIR);
    console.log('Done!');
}

main().catch(err => console.error(err));
