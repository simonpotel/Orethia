import { useEffect, useMemo, useRef } from 'react';
import { useGameState } from '@/hooks/useGameState';
import { game } from '@/store/gameStore';
import { axialToWorld, DEFAULT_HEX_SIZE } from '@/game/grid';
import { getMapBoundsFromTiles, type WorldMapBounds } from '@/game/mapBounds';
import { BIOMES } from '@/constants/biomes';
import { CampType, TROOP_TYPES } from '@/network/client/messageTypes';
import { troopAsset } from '@/components/game/uiAssets';
import { cameraView } from '@/game/cameraView';

const STATIC_CANVAS_SIZE = 768;
const REDRAW_INTERVAL_MS = 33;
const ZOOM_REFERENCE = 20;
const MINIMAP_WORLD_BASE = 110;
const TROOP_ICON_SIZE = 10;

const WATER_COLOR = '#1d3a47';
const COAST_COLOR = '#3a5566';
const NEUTRAL_CAMP = '#94a3b8';
const SELF_CAMP = '#4ade80';
const ENEMY_CAMP = '#fb7185';

function isWaterMesh(mesh: string) { return mesh.includes('water'); }
function isCoastMesh(mesh: string) { return mesh.includes('coast'); }

function ownerColor(ownerId: number, selfId: number | null) {
    if (ownerId <= 0) return NEUTRAL_CAMP;
    if (ownerId === selfId) return SELF_CAMP;
    return ENEMY_CAMP;
}

const TROOP_ICONS = new Map<number, HTMLImageElement>();
for (const type of TROOP_TYPES) {
    const img = new Image();
    img.src = troopAsset(type);
    TROOP_ICONS.set(type, img);
}

interface StaticAtlas {
    canvas: HTMLCanvasElement;
    bounds: WorldMapBounds;
    pxPerWorld: number;
}

export function Minimap() {
    const tileCount = useGameState((s) => s.map.tiles.length);
    const mapSeed = useGameState((s) => s.map.seed);
    const options = useGameState((s) => s.options);

    const visibleCanvasRef = useRef<HTMLCanvasElement>(null);
    const atlasRef = useRef<StaticAtlas | null>(null);
    const optionsRef = useRef(options);
    optionsRef.current = options;

    const size = Math.max(96, Math.min(360, options.minimapSize));

    // atlas statique (tiles) : reconstruit quand la carte change.
    useEffect(() => {
        const tiles = game.state.map.tiles;
        if (!tiles.length) { atlasRef.current = null; return; }
        const bounds = getMapBoundsFromTiles(tiles, 4, true);
        const span = Math.max(bounds.width, bounds.depth, 1);
        const pxPerWorld = STATIC_CANVAS_SIZE / span;

        const canvas = document.createElement('canvas');
        canvas.width = STATIC_CANVAS_SIZE;
        canvas.height = STATIC_CANVAS_SIZE;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        ctx.fillStyle = WATER_COLOR;
        ctx.fillRect(0, 0, STATIC_CANVAS_SIZE, STATIC_CANVAS_SIZE);

        const offX = (STATIC_CANVAS_SIZE - bounds.width * pxPerWorld) / 2;
        const offY = (STATIC_CANVAS_SIZE - bounds.depth * pxPerWorld) / 2;
        const tilePx = Math.max(2, Math.ceil(DEFAULT_HEX_SIZE * 2 * pxPerWorld));

        for (const tile of tiles) {
            const mesh = tile.mesh ?? '';
            let color: string;
            if (isWaterMesh(mesh)) continue;
            else if (isCoastMesh(mesh)) color = COAST_COLOR;
            else color = BIOMES[tile.biome]?.color ?? '#5a8a3a';

            const { x, z } = axialToWorld({ q: tile.q, r: tile.r }, DEFAULT_HEX_SIZE);
            const px = (x - bounds.minX) * pxPerWorld + offX;
            const py = (z - bounds.minZ) * pxPerWorld + offY;
            ctx.fillStyle = color;
            ctx.fillRect(px - tilePx / 2, py - tilePx / 2, tilePx, tilePx);
        }

        atlasRef.current = { canvas, bounds, pxPerWorld };
    }, [tileCount, mapSeed]);

    // setup du canvas visible (rerun si la taille change).
    useEffect(() => {
        const canvas = visibleCanvasRef.current;
        if (!canvas) return;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = size * dpr;
        canvas.height = size * dpr;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.scale(dpr, dpr);

        let cancelled = false;
        let lastDraw = 0;

        const render = (now: number) => {
            if (cancelled) return;
            requestAnimationFrame(render);
            if (now - lastDraw < REDRAW_INTERVAL_MS) return;
            lastDraw = now;

            const opts = optionsRef.current;
            const atlas = atlasRef.current;
            const half = size / 2;

            ctx.clearRect(0, 0, size, size);

            ctx.save();
            ctx.beginPath();
            ctx.arc(half, half, half, 0, Math.PI * 2);
            ctx.closePath();
            ctx.fillStyle = WATER_COLOR;
            ctx.fill();
            ctx.clip();

            if (!atlas) { ctx.restore(); return; }

            // zoom utilisateur : >100% = vue plus large (montre plus de monde).
            const zoomFactor = Math.max(0.4, Math.min(3, opts.minimapZoom / 100));
            const worldVisible = MINIMAP_WORLD_BASE * (ZOOM_REFERENCE / Math.max(1, cameraView.zoom)) * zoomFactor;
            const pxPerWorld = size / worldVisible;
            const { bounds, pxPerWorld: atlasPxPerWorld } = atlas;
            const atlasOffX = (STATIC_CANVAS_SIZE - bounds.width * atlasPxPerWorld) / 2;
            const atlasOffY = (STATIC_CANVAS_SIZE - bounds.depth * atlasPxPerWorld) / 2;
            const camAtlasX = (cameraView.targetX - bounds.minX) * atlasPxPerWorld + atlasOffX;
            const camAtlasY = (cameraView.targetZ - bounds.minZ) * atlasPxPerWorld + atlasOffY;

            // repère caméra ou repère monde si rotation désactivée.
            const rX = opts.minimapRotate ? cameraView.rightX : 1;
            const rZ = opts.minimapRotate ? cameraView.rightZ : 0;
            const fX = opts.minimapRotate ? cameraView.forwardX : 0;
            const fZ = opts.minimapRotate ? cameraView.forwardZ : -1;

            const project = (wx: number, wz: number): [number, number] => {
                const dx = wx - cameraView.targetX;
                const dz = wz - cameraView.targetZ;
                const mx = dx * rX + dz * rZ;
                const my = -(dx * fX + dz * fZ);
                return [half + mx * pxPerWorld, half + my * pxPerWorld];
            };

            if (opts.minimapShowTerrain) {
                const S = pxPerWorld / atlasPxPerWorld;
                ctx.save();
                ctx.translate(half, half);
                ctx.transform(S * rX, -S * fX, S * rZ, -S * fZ, 0, 0);
                ctx.translate(-camAtlasX, -camAtlasY);
                ctx.imageSmoothingEnabled = true;
                ctx.imageSmoothingQuality = 'low';
                ctx.drawImage(atlas.canvas, 0, 0);
                ctx.restore();
            }

            const selfId = game.state.multiplayer.selfPlayerId;
            const camps = game.state.camps;

            if (opts.minimapShowRegions) {
                game.state.regions.forEach((region) => {
                    if (!region.campIds.length) return;
                    const points: Array<{ x: number; z: number }> = [];
                    for (const id of region.campIds) {
                        const c = camps.get(id);
                        if (c) points.push({ x: c.x, z: c.z });
                    }
                    if (points.length < 2) return;
                    const cx = region.centerX, cz = region.centerZ;
                    points.sort((a, b) => Math.atan2(a.z - cz, a.x - cx) - Math.atan2(b.z - cz, b.x - cx));

                    const r = Math.round(Math.min(1, Math.max(0, region.colorR)) * 255);
                    const g = Math.round(Math.min(1, Math.max(0, region.colorG)) * 255);
                    const b = Math.round(Math.min(1, Math.max(0, region.colorB)) * 255);
                    ctx.beginPath();
                    points.forEach((p, i) => {
                        const [px, py] = project(p.x, p.z);
                        if (i === 0) ctx.moveTo(px, py);
                        else ctx.lineTo(px, py);
                    });
                    ctx.closePath();
                    ctx.fillStyle = `rgba(${r},${g},${b},0.18)`;
                    ctx.fill();
                    ctx.strokeStyle = `rgba(${r},${g},${b},0.85)`;
                    ctx.lineWidth = 1;
                    ctx.stroke();
                });
            }

            if (opts.minimapShowTroops) {
                game.state.troops.forEach((troop, troopId) => {
                    const entity = game.state.entities.get(troopId);
                    if (!entity) return;
                    const [px, py] = project(entity.x, entity.z);
                    if (px < -TROOP_ICON_SIZE || px > size + TROOP_ICON_SIZE ||
                        py < -TROOP_ICON_SIZE || py > size + TROOP_ICON_SIZE) return;

                    ctx.fillStyle = ownerColor(troop.ownerId, selfId);
                    if (opts.minimapShowTroopIcons) {
                        ctx.beginPath();
                        ctx.arc(px, py, TROOP_ICON_SIZE / 2 + 0.5, 0, Math.PI * 2);
                        ctx.fill();
                        const icon = TROOP_ICONS.get(troop.troopType);
                        if (icon && icon.complete && icon.naturalWidth > 0) {
                            ctx.drawImage(icon, px - TROOP_ICON_SIZE / 2, py - TROOP_ICON_SIZE / 2, TROOP_ICON_SIZE, TROOP_ICON_SIZE);
                        }
                    } else {
                        ctx.fillRect(px - 1.5, py - 1.5, 3, 3);
                    }
                });
            }

            if (opts.minimapShowCamps) {
                camps.forEach((camp) => {
                    const [px, py] = project(camp.x, camp.z);
                    if (px < -6 || px > size + 6 || py < -6 || py > size + 6) return;
                    ctx.fillStyle = ownerColor(camp.ownerId, selfId);
                    ctx.strokeStyle = 'rgba(0,0,0,0.7)';
                    ctx.lineWidth = 1;
                    if (camp.campType === CampType.PORT) {
                        ctx.beginPath();
                        ctx.moveTo(px, py - 4);
                        ctx.lineTo(px + 4, py);
                        ctx.lineTo(px, py + 4);
                        ctx.lineTo(px - 4, py);
                        ctx.closePath();
                        ctx.fill();
                        ctx.stroke();
                    } else {
                        ctx.fillRect(px - 3, py - 3, 6, 6);
                        ctx.strokeRect(px - 3, py - 3, 6, 6);
                    }
                });
            }

            ctx.restore();

            if (opts.minimapShowPlayerArrow) {
                ctx.save();
                ctx.translate(half, half);
                ctx.beginPath();
                ctx.moveTo(0, -7);
                ctx.lineTo(5, 4);
                ctx.lineTo(-5, 4);
                ctx.closePath();
                ctx.fillStyle = '#F5D76E';
                ctx.strokeStyle = 'rgba(0,0,0,0.7)';
                ctx.lineWidth = 1;
                ctx.fill();
                ctx.stroke();
                ctx.restore();
            }

            ctx.beginPath();
            ctx.arc(half, half, half - 0.5, 0, Math.PI * 2);
            ctx.strokeStyle = '#1a2325';
            ctx.lineWidth = 1;
            ctx.stroke();
        };

        requestAnimationFrame(render);
        return () => { cancelled = true; };
    }, [size]);

    const handleClick = (event: React.MouseEvent<HTMLDivElement>) => {
        const atlas = atlasRef.current;
        if (!atlas) return;
        const opts = optionsRef.current;
        const rect = event.currentTarget.getBoundingClientRect();
        const half = size / 2;
        const px = ((event.clientX - rect.left) / rect.width) * size - half;
        const py = ((event.clientY - rect.top) / rect.height) * size - half;

        const zoomFactor = Math.max(0.4, Math.min(3, opts.minimapZoom / 100));
        const worldVisible = MINIMAP_WORLD_BASE * (ZOOM_REFERENCE / Math.max(1, cameraView.zoom)) * zoomFactor;
        const pxPerWorld = size / worldVisible;
        const mx = px / pxPerWorld;
        const my = -py / pxPerWorld;
        const rX = opts.minimapRotate ? cameraView.rightX : 1;
        const rZ = opts.minimapRotate ? cameraView.rightZ : 0;
        const fX = opts.minimapRotate ? cameraView.forwardX : 0;
        const fZ = opts.minimapRotate ? cameraView.forwardZ : -1;
        const dx = mx * rX + my * fX;
        const dz = mx * rZ + my * fZ;

        window.dispatchEvent(new CustomEvent('rts-camera-focus', {
            detail: { x: cameraView.targetX + dx, z: cameraView.targetZ + dz, durationMs: 280 },
        }));
    };

    const wrapStyle = useMemo(() => ({
        width: size,
        height: size,
        opacity: Math.max(0.2, Math.min(1, options.minimapOpacity / 100)),
    }), [size, options.minimapOpacity]);

    if (!options.minimapEnabled) return null;

    return (
        <div
            onClick={handleClick}
            className="pointer-events-auto relative cursor-pointer rounded-full border border-[#1a2325] bg-[#1d3a47] shadow-[0_8px_24px_rgba(0,0,0,0.6)]"
            style={wrapStyle}
        >
            <canvas
                ref={visibleCanvasRef}
                className="block h-full w-full rounded-full"
            />
        </div>
    );
}
