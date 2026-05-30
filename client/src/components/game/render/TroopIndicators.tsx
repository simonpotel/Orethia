import { memo, useEffect, useMemo, useRef, useState } from 'react';
import { Billboard, Text, useTexture } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { TROOP_TYPES } from '@/network/client/messageTypes';
import { useGameState } from '@/hooks/useGameState';
import { game } from '@/store/gameStore';
import { troopAsset, uiAsset } from '@/components/game/uiAssets';

const BAR_WIDTH = 1.23;
const BAR_HEIGHT = 0.18;
const BAR_CENTER_X = -0.03;
const HEART_X = -0.87;
const TROOP_ICON_X = 0.93;
const ICON_SCALE = 0.4;
const BORDER_W = 2.43;
const BORDER_H = 0.57;
const BG_W = 2.34;
const BG_H = 0.48;
const INDICATOR_Y_PADDING = 0.75;
const INDICATOR_MIN_Y = 2.05;
const INDICATOR_SCALE = 1.05;
const ZOOM_REFERENCE = 20; // zoom orthographique "normal" (cf. IsometricCamera)
const ZOOM_SCALE_MIN = 1.0;
const ZOOM_SCALE_MAX = 2.5;
const INDICATOR_BG_COLOR = '#081117';
const INDICATOR_BORDER_COLOR = '#8aa4ad';
const INDICATOR_EMPTY_COLOR = '#1f2937';
const INDICATOR_LOW_HP_COLOR = '#ef4444';
const INDICATOR_HIGH_HP_COLOR = '#22c55e';
const MIN_VISIBLE_FILL = 0.0001;
const MIN_RENDER_ZOOM = 9;
const tempColor = new THREE.Color();
const lowHpColor = new THREE.Color(INDICATOR_LOW_HP_COLOR);
const highHpColor = new THREE.Color(INDICATOR_HIGH_HP_COLOR);

function setupUiTexture(texture: THREE.Texture) {
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 4;
    texture.needsUpdate = true;
}

function troopIdsSelector(state: typeof game.state) {
    // on ne rerender que quand la liste des ids change.
    return Array.from(state.troops.keys()).sort((a, b) => a - b);
}

function getIndicatorHeight(entity: { y: number; scale: number; bbHalfY: number }) {
    const scaledHalfHeight = Math.max(entity.bbHalfY, 0.7) * Math.max(entity.scale, 1);
    return entity.y + Math.max(INDICATOR_MIN_Y, scaledHalfHeight * 2 + INDICATOR_Y_PADDING);
}

function TroopIndicatorMarker({
    troopId,
    heartTexture,
    troopTextures,
}: {
    troopId: number;
    heartTexture: THREE.Texture;
    troopTextures: Map<number, THREE.Texture>;
}) {
    const rootRef = useRef<THREE.Group>(null);
    const fillRef = useRef<THREE.Mesh>(null);
    const fillMaterialRef = useRef<THREE.MeshBasicMaterial>(null);
    const troopIconMaterialRef = useRef<THREE.SpriteMaterial>(null);
    // troika text (drei <Text>) : on met à jour `.text` directement chaque frame.
    const hpTextRef = useRef<{ text: string } | null>(null);
    const lastHpPctRef = useRef<number>(-1);

    useFrame((state) => {
        // on lit directement le store live pour suivre les déplacements interpolés.
        const root = rootRef.current;
        const fill = fillRef.current;
        const fillMaterial = fillMaterialRef.current;
        const troopIconMaterial = troopIconMaterialRef.current;
        if (!root || !fill || !fillMaterial || !troopIconMaterial) return;

        const entity = game.state.entities.get(troopId);
        const troop = game.state.troops.get(troopId);

        if (!entity || !troop) {
            root.visible = false;
            return;
        }

        root.visible = true;

        const visualGroup = (window as any).__entityVisuals?.get(troopId);
        if (visualGroup) {
            // Use the real-time interpolated position but apply our height logic
            root.position.set(visualGroup.position.x, getIndicatorHeight(entity) - entity.y + visualGroup.position.y, visualGroup.position.z);
        } else {
            root.position.set(entity.x, getIndicatorHeight(entity), entity.z);
        }

        // garde une taille écran lisible quand on dézoome (caméra orthographique)
        const cam = state.camera as THREE.OrthographicCamera;
        const camZoom = cam.zoom || ZOOM_REFERENCE;
        const zoomScale = THREE.MathUtils.clamp(ZOOM_REFERENCE / camZoom, ZOOM_SCALE_MIN, ZOOM_SCALE_MAX);
        root.scale.setScalar(zoomScale);

        const hpRatio = troop.maxHp > 0 ? THREE.MathUtils.clamp(troop.hp / troop.maxHp, 0, 1) : 0;
        const fillScaleX = Math.max(hpRatio, MIN_VISIBLE_FILL);
        fill.scale.x = fillScaleX;
        fill.position.x = BAR_CENTER_X - (BAR_WIDTH * (1 - fillScaleX)) / 2;

        // on fait glisser la couleur du rouge vers le vert selon la vie restante.
        tempColor.copy(lowHpColor).lerp(highHpColor, hpRatio);
        fillMaterial.color.copy(tempColor);

        // % de vie restant sous le cœur (mis à jour seulement quand il change).
        const hpPct = Math.round(hpRatio * 100);
        if (hpTextRef.current && hpPct !== lastHpPctRef.current) {
            lastHpPctRef.current = hpPct;
            hpTextRef.current.text = `${hpPct}%`;
        }

        const nextTroopTexture = troopTextures.get(troop.troopType);
        if (nextTroopTexture && troopIconMaterial.map !== nextTroopTexture) {
            troopIconMaterial.map = nextTroopTexture;
            troopIconMaterial.needsUpdate = true;
        }
    });

    return (
        <group ref={rootRef} visible={false}>
            <Billboard follow>
                <group scale={INDICATOR_SCALE}>
                    <mesh position={[0.03, 0, -0.01]} renderOrder={40}>
                        <planeGeometry args={[BORDER_W, BORDER_H]} />
                        <meshBasicMaterial
                            color={INDICATOR_BORDER_COLOR}
                            transparent
                            opacity={0.72}
                            depthWrite={false}
                            depthTest={false}
                            toneMapped={false}
                        />
                    </mesh>

                    <mesh renderOrder={41}>
                        <planeGeometry args={[BG_W, BG_H]} />
                        <meshBasicMaterial
                            color={INDICATOR_BG_COLOR}
                            transparent
                            opacity={0.9}
                            depthWrite={false}
                            depthTest={false}
                            toneMapped={false}
                        />
                    </mesh>

                    <sprite position={[HEART_X, 0, 0.02]} scale={[ICON_SCALE, ICON_SCALE, ICON_SCALE]} renderOrder={42}>
                        <spriteMaterial
                            map={heartTexture}
                            transparent
                            depthWrite={false}
                            depthTest={false}
                            toneMapped={false}
                        />
                    </sprite>

                    {/* % de vie restant, juste sous le cœur */}
                    <Text
                        ref={hpTextRef as never}
                        position={[HEART_X, -0.34, 0.04]}
                        fontSize={0.22}
                        color="#ffffff"
                        anchorX="center"
                        anchorY="middle"
                        outlineWidth={0.018}
                        outlineColor="#081117"
                        renderOrder={44}
                        material-depthTest={false}
                        material-depthWrite={false}
                        material-toneMapped={false}
                    >
                        100%
                    </Text>

                    <mesh position={[BAR_CENTER_X, 0, 0.02]} renderOrder={42}>
                        <planeGeometry args={[BAR_WIDTH, BAR_HEIGHT]} />
                        <meshBasicMaterial
                            color={INDICATOR_EMPTY_COLOR}
                            transparent
                            opacity={0.9}
                            depthWrite={false}
                            depthTest={false}
                            toneMapped={false}
                        />
                    </mesh>

                    <mesh ref={fillRef} position={[BAR_CENTER_X, 0, 0.03]} renderOrder={43}>
                        <planeGeometry args={[BAR_WIDTH, BAR_HEIGHT]} />
                        <meshBasicMaterial
                            ref={fillMaterialRef}
                            color={INDICATOR_HIGH_HP_COLOR}
                            transparent
                            opacity={0.96}
                            depthWrite={false}
                            depthTest={false}
                            toneMapped={false}
                        />
                    </mesh>

                    <sprite position={[TROOP_ICON_X, 0, 0.02]} scale={[ICON_SCALE, ICON_SCALE, ICON_SCALE]} renderOrder={42}>
                        <spriteMaterial
                            ref={troopIconMaterialRef}
                            map={troopTextures.get(game.state.troops.get(troopId)?.troopType ?? TROOP_TYPES[0])}
                            transparent
                            depthWrite={false}
                            depthTest={false}
                            toneMapped={false}
                        />
                    </sprite>
                </group>
            </Billboard>
        </group>
    );
}

const MemoTroopIndicatorMarker = memo(TroopIndicatorMarker);

export function TroopIndicators() {
    const { camera } = useThree();
    const initialVisible = ((camera as THREE.OrthographicCamera).zoom ?? ZOOM_REFERENCE) >= MIN_RENDER_ZOOM;
    const [showIndicators, setShowIndicators] = useState(initialVisible);
    const showIndicatorsRef = useRef(initialVisible);
    const troopIds = useGameState(troopIdsSelector);
    const troopTexturePaths = useMemo(() => TROOP_TYPES.map((type) => troopAsset(type)), []);
    const textures = useTexture([uiAsset('Heart'), ...troopTexturePaths]) as THREE.Texture[];

    useEffect(() => {
        textures.forEach(setupUiTexture);
    }, [textures]);

    const heartTexture = textures[0];
    const troopTextures = useMemo(() => {
        const next = new Map<number, THREE.Texture>();
        TROOP_TYPES.forEach((type, index) => {
            const texture = textures[index + 1];
            if (texture) next.set(type, texture);
        });
        return next;
    }, [textures]);

    useFrame(() => {
        const zoom = (camera as THREE.OrthographicCamera).zoom ?? ZOOM_REFERENCE;
        const nextVisible = zoom >= MIN_RENDER_ZOOM;
        if (nextVisible !== showIndicatorsRef.current) {
            showIndicatorsRef.current = nextVisible;
            setShowIndicators(nextVisible);
        }
    });

    if (!showIndicators) return null;

    return (
        <group>
            {troopIds.map((troopId) => (
                <MemoTroopIndicatorMarker
                    key={troopId}
                    troopId={troopId}
                    heartTexture={heartTexture}
                    troopTextures={troopTextures}
                />
            ))}
        </group>
    );
}
