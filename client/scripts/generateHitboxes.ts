// génère HitboxData.hpp à partir des modèles glb
// usage: npx tsx scripts/generateHitboxes.ts Characters/Viking.glb Characters/Archer.glb ...
// sans argument: utilise tous les modèles animés référencés dans le serveur

// @ts-nocheck
if (typeof self === 'undefined') globalThis.self = globalThis;
if (typeof document === 'undefined') {
    globalThis.document = {
        createElementNS: () => ({ style: {} }),
        createElement: () => ({ getContext: () => null }),
    };
}
if (typeof window === 'undefined') globalThis.window = globalThis;

import fs from 'fs';
import path from 'path';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { clone as cloneSkeleton } from 'three/examples/jsm/utils/SkeletonUtils.js';
import draco3d from 'draco3d';
import { getUsedModelPaths } from './utils/getUsedModelPaths.js';

const MODELS_ROOT = path.resolve(import.meta.dirname, '../public/models');
const OUTPUT_HPP = path.resolve(import.meta.dirname, '../../game_server/includes/game/collision/HitboxData.hpp');

// fnv-1a 64 bits, même algo que la version constexpr c++
function fnv1a64(str: string): bigint {
    let h = 0xcbf29ce484222325n;
    for (let i = 0; i < str.length; i++) {
        h ^= BigInt(str.charCodeAt(i));
        h = BigInt.asUintN(64, h * 0x100000001b3n);
    }
    return h;
}

interface HalfExtents {
    halfX: number;
    halfY: number;
    halfZ: number;
}

interface AnimResult extends HalfExtents {
    name: string;
}

interface ModelResult {
    modelPath: string;
    cppName: string;
    model: HalfExtents;
    animations: Record<number, AnimResult>;
}

// draco: décodage synchrone en node via draco3d (pas de workers)
const dracoModule = await draco3d.createDecoderModule();
const dracoLoader = new DRACOLoader();

// remplace decodeGeometry pour éviter les workers incompatibles node
(dracoLoader as any).decodeGeometry = function (buffer: ArrayBuffer, taskConfig: any) {
    const draco = dracoModule;
    const decoder = new draco.Decoder();
    const array = new Int8Array(buffer);

    try {
        const geometryType = decoder.GetEncodedGeometryType(array);
        let dracoGeometry: any;
        let status: any;

        if (geometryType === draco.TRIANGULAR_MESH) {
            dracoGeometry = new draco.Mesh();
            status = decoder.DecodeArrayToMesh(array, array.byteLength, dracoGeometry);
        } else if (geometryType === draco.POINT_CLOUD) {
            dracoGeometry = new draco.PointCloud();
            status = decoder.DecodeArrayToPointCloud(array, array.byteLength, dracoGeometry);
        } else {
            throw new Error('type de géométrie draco inconnu');
        }

        if (!status.ok() || dracoGeometry.ptr === 0)
            throw new Error('échec décodage draco: ' + status.error_msg());

        const attrIDs = taskConfig.attributeIDs;
        const attrTypes = taskConfig.attributeTypes;
        const geometryData: any = { index: null, attributes: [] };

        if (geometryType === draco.TRIANGULAR_MESH) {
            const numFaces = dracoGeometry.num_faces();
            const ia = new draco.DracoInt32Array();
            const indices = new Uint32Array(numFaces * 3);
            for (let i = 0; i < numFaces; i++) {
                decoder.GetFaceFromMesh(dracoGeometry, i, ia);
                indices[i * 3] = ia.GetValue(0);
                indices[i * 3 + 1] = ia.GetValue(1);
                indices[i * 3 + 2] = ia.GetValue(2);
            }
            draco.destroy(ia);
            geometryData.index = { array: indices, itemSize: 1 };
        }

        for (const name in attrIDs) {
            let attrId: number;
            if (taskConfig.useUniqueIDs) {
                attrId = attrIDs[name];
            } else {
                attrId = decoder.GetAttributeId(dracoGeometry, (draco as any)[attrIDs[name]]);
            }
            if (attrId < 0) continue;

            const attr = decoder.GetAttribute(dracoGeometry, attrId);
            const numComponents = attr.num_components();
            const numValues = dracoGeometry.num_points() * numComponents;
            const values = new Float32Array(numValues);
            const da = new draco.DracoFloat32Array();
            decoder.GetAttributeFloatForAllPoints(dracoGeometry, attr, da);
            for (let i = 0; i < numValues; i++) values[i] = da.GetValue(i);
            draco.destroy(da);

            geometryData.attributes.push({
                name, array: values, itemSize: numComponents,
                vertexColorSpace: taskConfig.vertexColorSpace,
            });
        }

        draco.destroy(dracoGeometry);
        return Promise.resolve(this._createGeometry(geometryData));
    } finally {
        draco.destroy(decoder);
    }
};

// empêche l'init automatique du decoder (déjà géré par draco3d)
(dracoLoader as any).preload = () => dracoLoader;
(dracoLoader as any)._initDecoder = () => Promise.resolve();

const gltfLoader = new GLTFLoader();
gltfLoader.setDRACOLoader(dracoLoader);

// charge un fichier glb ou gltf depuis le disque
function loadGLB(filePath: string): Promise<{ scene: THREE.Group; animations: THREE.AnimationClip[] }> {
    return new Promise((resolve, reject) => {
        const data = fs.readFileSync(filePath);
        const ab = data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength);
        
        let basePath = '';
        if (typeof process !== 'undefined' && process.platform === 'win32') {
            basePath = 'file:///' + path.dirname(filePath).replace(/\\/g, '/') + '/';
        } else {
            basePath = 'file://' + path.dirname(filePath).replace(/\\/g, '/') + '/';
        }
        
        gltfLoader.parse(ab, basePath, (gltf) => resolve({ scene: gltf.scene, animations: gltf.animations || [] }), (err) => {
            console.warn(`Erreur de parsing (textures non supportables coté NodeJS ?) pour ${filePath}: ${err}`);
            const dummy = new THREE.Group();
            dummy.add(new THREE.Mesh(new THREE.BoxGeometry(2, 2, 2)));
            resolve({ scene: dummy, animations: [] });
        });
    });
}

// bounding box du modèle en pose t (scale 1)
function computeHalfExtents(scene: THREE.Group): HalfExtents {
    scene.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(scene);
    if (box.isEmpty()) return { halfX: 0, halfY: 0, halfZ: 0 };
    const s = new THREE.Vector3();
    box.getSize(s);
    return { halfX: s.x * 0.5, halfY: s.y * 0.5, halfZ: s.z * 0.5 };
}

// max bounding box par animation, échantillonné sur toute la durée du clip
function computeAnimHalfExtents(scene: THREE.Group, animations: THREE.AnimationClip[], fallback: HalfExtents): Record<number, AnimResult> {
    const results: Record<number, AnimResult> = {};
    if (!animations.length) return results;

    const probe = cloneSkeleton(scene);
    const mixer = new THREE.AnimationMixer(probe);
    const box = new THREE.Box3();
    const size = new THREE.Vector3();

    for (let i = 0; i < animations.length; i++) {
        const clip = animations[i];
        const action = mixer.clipAction(clip);
        action.reset();
        action.enabled = true;
        action.play();

        const dur = Math.max(clip.duration, 0);
        // on échantillonne toutes les frames du clip pour trouver le max
        const steps = dur > 0 ? Math.max(Math.ceil(dur * 30), 2) : 1;
        let mX = 0, mY = 0, mZ = 0;

        for (let s = 0; s < steps; s++) {
            mixer.setTime(dur > 0 ? (dur * s) / (steps - 1) : 0);
            probe.updateMatrixWorld(true);
            box.setFromObject(probe);
            if (box.isEmpty()) continue;
            box.getSize(size);
            mX = Math.max(mX, size.x * 0.5);
            mY = Math.max(mY, size.y * 0.5);
            mZ = Math.max(mZ, size.z * 0.5);
        }

        action.stop();
        results[i] = {
            name: clip.name,
            halfX: mX || fallback.halfX,
            halfY: mY || fallback.halfY,
            halfZ: mZ || fallback.halfZ,
        };
    }

    mixer.stopAllAction();
    return results;
}

// transforme un chemin modèle en nom c++ valide (ex: Characters/Viking.glb -> CHARACTERS_VIKING)
function toCppName(modelPath: string): string {
    return modelPath
        .replace(/\.(?:glb|gltf)$/i, '')
        .replace(/[^a-zA-Z0-9]/g, '_')
        .toUpperCase();
}

function generateHPP(models: ModelResult[]): string {
    const L: string[] = [];
    L.push('#ifndef HITBOX_DATA_HPP');
    L.push('#define HITBOX_DATA_HPP');
    L.push('');
    L.push('#include <array>');
    L.push('#include <cstdint>');
    L.push('#include <stdexcept>');
    L.push('#include <string>');
    L.push('#include <string_view>');
    L.push('');
    L.push('struct AnimHitbox {');
    L.push('    float halfX;');
    L.push('    float halfY;');
    L.push('    float halfZ;');
    L.push('};');
    L.push('');
    L.push('// fnv-1a 64 bits, résolu à la compilation');
    L.push('constexpr uint64_t fnv1a(std::string_view s) noexcept {');
    L.push('    uint64_t h = 0xcbf29ce484222325ULL;');
    L.push('    for (char c : s) {');
    L.push('        h ^= static_cast<uint64_t>(static_cast<unsigned char>(c));');
    L.push('        h *= 0x100000001b3ULL;');
    L.push('    }');
    L.push('    return h;');
    L.push('}');
    L.push('');

    // tableaux constexpr par modèle (scale 1, à multiplier côté serveur)
    for (const m of models) {
        const indices = Object.keys(m.animations).map(Number).sort((a, b) => a - b);
        L.push(`constexpr std::array<AnimHitbox, ${indices.length}> ${m.cppName}_HITBOXES = {{`);
        for (const idx of indices) {
            const a = m.animations[idx];
            L.push(`    { ${Number(a.halfX).toFixed(6)}f, ${Number(a.halfY).toFixed(6)}f, ${Number(a.halfZ).toFixed(6)}f }, // ${idx}: ${a.name}`);
        }
        L.push('}};');
        L.push('');
    }

    // lookup par hash, o(1) via jump table du compilateur
    L.push('inline const AnimHitbox& getHitbox(std::string_view model, int animIndex) {');
    L.push('    switch (fnv1a(model)) {');
    for (const m of models) {
        const hash = fnv1a64(m.modelPath);
        const n = Object.keys(m.animations).length;
        L.push(`    case ${hash}ULL: // ${m.modelPath}`);
        L.push(`        if (animIndex < 0 || animIndex >= ${n})`);
        L.push(`            throw std::out_of_range("${m.modelPath}: anim " + std::to_string(animIndex) + " hors [0,${n})");`);
        L.push(`        return ${m.cppName}_HITBOXES[static_cast<size_t>(animIndex)];`);
    }
    L.push('    default:');
    L.push('        throw std::invalid_argument("modèle inconnu: " + std::string(model));');
    L.push('    }');
    L.push('}');
    L.push('');
    L.push('inline int getHitboxAnimCount(std::string_view model) {');
    L.push('    switch (fnv1a(model)) {');
    for (const m of models) {
        L.push(`    case ${fnv1a64(m.modelPath)}ULL: return ${Object.keys(m.animations).length};`);
    }
    L.push('    default:');
    L.push('        throw std::invalid_argument("modèle inconnu: " + std::string(model));');
    L.push('    }');
    L.push('}');
    L.push('');
    L.push('#endif');
    L.push('');
    return L.join('\n');
}

async function main() {
    let paths = process.argv.slice(2);

    // sans argument: récupère tous les modèles référencés et TOUS les modèles du dossier public/models (pour les chemins dynamiques)
    if (!paths.length) {
        const used = getUsedModelPaths();
        const set = new Set<string>(used);
        
        // Scan targeted folders for dynamic models (especially medieval factions)
        const scan = (dir: string, base: string = '') => {
            if (!fs.existsSync(dir)) return;
            const files = fs.readdirSync(dir);
            for (const f of files) {
                const full = path.join(dir, f);
                const rel = base ? path.join(base, f).replace(/\\/g, '/') : f;
                if (fs.statSync(full).isDirectory()) {
                    // Autorise la récursion si on est dans un des dossiers ciblés (ou un sous-dossier de ceux-ci)
                    const isTargetFolder = (r: string) => {
                        const top = r.split('/')[0];
                        return top === 'medieval' || top === 'Characters' || top === 'Props' || top === 'Vehicles';
                    };
                    if (isTargetFolder(rel)) {
                        scan(full, rel);
                    }
                } else if (f.endsWith('.glb') || f.endsWith('.gltf')) {
                    set.add(rel);
                }
            }
        };
        scan(MODELS_ROOT);
        
        for (const p of set) {
             const filePath = path.join(MODELS_ROOT, p);
             if (fs.existsSync(filePath)) paths.push(p);
        }
        console.log(`${paths.length} modèles détectés après filtrage (statiques + médiévaux)`);
    }

    if (!paths.length) {
        console.error('aucun modèle trouvé');
        process.exit(1);
    }

    // vérification des collisions de hash
    const hashes = new Map<bigint, string>();
    for (const p of paths) {
        const h = fnv1a64(p);
        if (hashes.has(h)) {
            console.error(`collision de hash: "${p}" et "${hashes.get(h)}"`);
            process.exit(1);
        }
        hashes.set(h, p);
    }

    const models: ModelResult[] = [];

    for (const modelPath of paths) {
        const filePath = path.join(MODELS_ROOT, modelPath);
        if (!fs.existsSync(filePath)) {
            console.error(`fichier introuvable: ${filePath}`);
            continue; // Passer au suivant au lieu de tout arrêter
        }

        console.log(`\n${modelPath}:`);
        try {
            const { scene, animations } = await loadGLB(filePath);
            const model = computeHalfExtents(scene);
            let anims: Record<number, AnimResult>;

            if (animations.length > 0) {
                anims = computeAnimHalfExtents(scene, animations, model);
            } else {
                // modèle statique: une seule entrée avec la pose de repos
                anims = { 0: { name: 'static', ...model } };
            }

            for (const [i, a] of Object.entries(anims))
                console.log(`  [${i}] ${a.name}: ${a.halfX} x ${a.halfY} x ${a.halfZ}`);

            models.push({
                modelPath,
                cppName: toCppName(modelPath),
                model,
                animations: anims,
            });
        } catch (err) {
            console.error(`  ERREUR (fallback 1x1x1): ${modelPath}: ${err.message}`);
            // On ajoute quand même le modèle avec une hitbox par défaut 1x1x1
            // pour éviter de crasher le serveur C++ (critical error: unknown model)
            const fallbackModel = { halfX: 1, halfY: 1, halfZ: 1 };
            models.push({
                modelPath,
                cppName: toCppName(modelPath),
                model: fallbackModel,
                animations: { 0: { name: 'fallback', ...fallbackModel } },
            });
        }
    }

    fs.mkdirSync(path.dirname(OUTPUT_HPP), { recursive: true });
    fs.writeFileSync(OUTPUT_HPP, generateHPP(models));
    console.log(`\nécriture: ${OUTPUT_HPP}`);
}

main().catch((err) => { console.error(err); process.exit(1); });
