import { useMemo, useRef, Suspense, type ReactNode } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Text, useTexture } from '@react-three/drei';
import * as THREE from 'three';
import { useGameState } from '@/hooks/useGameState';
import { game } from '@/store/gameStore';
import { CampType, type PacketSkillEntry } from '@/network/client/messageTypes';

function ARAnchor({ offset, damp = 6, children }: { offset: [number, number, number]; damp?: number; children: ReactNode }) {
    const ref = useRef<THREE.Group>(null);
    const { camera } = useThree();
    const targetPos = useRef(new THREE.Vector3());
    const yawEuler = useRef(new THREE.Euler(0, 0, 0, 'YXZ'));
    const yawQuat = useRef(new THREE.Quaternion());
    const offVec = useRef(new THREE.Vector3());

    useFrame((_, delta) => {
        const g = ref.current;
        if (!g) return;
        yawEuler.current.setFromQuaternion(camera.quaternion, 'YXZ');
        yawEuler.current.x = 0;
        yawEuler.current.z = 0;
        yawQuat.current.setFromEuler(yawEuler.current);
        offVec.current.set(offset[0], offset[1], offset[2]).applyQuaternion(yawQuat.current);
        targetPos.current.copy(camera.position).add(offVec.current);
        const a = 1 - Math.exp(-damp * delta);
        g.position.lerp(targetPos.current, a);
        g.quaternion.slerp(yawQuat.current, a);
    });

    return <group ref={ref}>{children}</group>;
}

type ARScoreRow = {
    id: number;
    pseudo: string;
    isAI: boolean;
    gold: number;
    camps: number;
    ports: number;
    regions: number;
    troopsTotal: number;
};

function compactGold(value: number) {
    if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}M`;
    if (value >= 1000) return `${(value / 1000).toFixed(1)}k`;
    return `${value}`;
}

function ARScoreboard() {
    const gameStarted = useGameState((s) => s.gameStarted);
    const lobbyPlayers = useGameState((s) => s.multiplayer.players);
    const selfPlayerId = useGameState((s) => s.multiplayer.selfPlayerId);
    const camps = useGameState((s) => s.camps);
    const regions = useGameState((s) => s.regions);
    const players = useGameState((s) => s.players);
    const troops = useGameState((s) => s.troops);
    const eliminated = useGameState((s) => s.eliminatedPlayers);

    const rows = useMemo<ARScoreRow[]>(() => {
        const ids = new Set<number>();
        const campsBy = new Map<number, number>();
        const portsBy = new Map<number, number>();
        const regionsBy = new Map<number, number>();
        const troopsBy = new Map<number, number>();

        lobbyPlayers.forEach((p) => ids.add(p.id));
        players.forEach((_, id) => ids.add(id));
        camps.forEach((camp) => {
            if (camp.ownerId <= 0) return;
            ids.add(camp.ownerId);
            campsBy.set(camp.ownerId, (campsBy.get(camp.ownerId) ?? 0) + 1);
            if (camp.campType === CampType.PORT) portsBy.set(camp.ownerId, (portsBy.get(camp.ownerId) ?? 0) + 1);
        });
        regions.forEach((r) => {
            if (r.controllingPlayerId <= 0) return;
            ids.add(r.controllingPlayerId);
            regionsBy.set(r.controllingPlayerId, (regionsBy.get(r.controllingPlayerId) ?? 0) + 1);
        });
        troops.forEach((troop) => {
            if (troop.ownerId <= 0) return;
            ids.add(troop.ownerId);
            troopsBy.set(troop.ownerId, (troopsBy.get(troop.ownerId) ?? 0) + 1);
        });

        return Array.from(ids)
            .map((id) => {
                const lp = lobbyPlayers.find((p) => p.id === id);
                return {
                    id,
                    pseudo: lp?.pseudo ?? `CMD ${id}`,
                    isAI: lp?.isAI ?? false,
                    gold: players.get(id)?.gold ?? 0,
                    camps: campsBy.get(id) ?? 0,
                    ports: portsBy.get(id) ?? 0,
                    regions: regionsBy.get(id) ?? 0,
                    troopsTotal: troopsBy.get(id) ?? 0,
                };
            })
            .sort((a, b) => b.camps - a.camps || b.regions - a.regions || b.troopsTotal - a.troopsTotal || b.gold - a.gold || a.id - b.id);
    }, [camps, lobbyPlayers, players, regions, troops]);

    if (!gameStarted || rows.length === 0) return null;

    const W = 0.62;
    const HEADER = 0.06;
    const ROW = 0.05;
    const PAD = 0.025;
    const H = HEADER + rows.length * ROW + PAD * 2;
    const topY = H / 2 - PAD;
    const left = -W / 2 + 0.02;
    const right = W / 2 - 0.02;

    return (
        <ARAnchor offset={[-0.5, 0.28, -1.15]}>
            <mesh position={[0, 0, -0.003]}>
                <planeGeometry args={[W, H]} />
                <meshBasicMaterial color="#0a0f10" transparent opacity={0.85} toneMapped={false} />
            </mesh>
            <mesh position={[0, 0, -0.004]}>
                <planeGeometry args={[W + 0.008, H + 0.008]} />
                <meshBasicMaterial color="#314245" transparent opacity={0.9} toneMapped={false} />
            </mesh>
            <Text position={[left, topY, 0]} anchorX="left" anchorY="top" fontSize={0.026} color="#F5D76E" letterSpacing={0.05}>
                SCOREBOARD
            </Text>
            {rows.map((r, i) => {
                const isSelf = r.id === selfPlayerId;
                const isOut = eliminated.has(r.id) || (r.camps <= 0 && r.troopsTotal <= 0);
                const y = topY - HEADER - i * ROW;
                const color = isSelf ? '#F5D76E' : isOut ? '#5b6b6f' : '#f4eef5';
                return (
                    <group key={r.id}>
                        {isSelf && (
                            <mesh position={[0, y - 0.018, -0.002]}>
                                <planeGeometry args={[W - 0.02, ROW - 0.006]} />
                                <meshBasicMaterial color="#F5D76E" transparent opacity={0.12} toneMapped={false} />
                            </mesh>
                        )}
                        <Text position={[left, y, 0]} anchorX="left" anchorY="top" fontSize={0.022} color={color}>
                            {`${i + 1}. ${r.pseudo.slice(0, 12)}${r.isAI ? ' [AI]' : ''}`}
                        </Text>
                        <Text position={[right, y, 0]} anchorX="right" anchorY="top" fontSize={0.02} color={color}>
                            {`G${compactGold(r.gold)}  C${r.camps} R${r.regions} P${r.ports}  x${r.troopsTotal}`}
                        </Text>
                    </group>
                );
            })}
        </ARAnchor>
    );
}

const AR_SKILL_ICON_BY_ID: Record<number, string> = {
    0: 'Bloodlust', 1: 'Warhorn', 2: 'Runemend', 3: 'Hailstorm',
    4: 'Bulwark', 5: 'Bonebreaker', 6: 'Siegefall',
};

function ARSkillButton({ skill, x, enabled, cooldownRatio }: { skill: PacketSkillEntry; x: number; enabled: boolean; cooldownRatio: number }) {
    const icon = AR_SKILL_ICON_BY_ID[skill.id] ?? skill.icon;
    const texture = useTexture(`/ui/${icon}-icon.png`);
    return (
        <group position={[x, 0, 0]}>
            <mesh position={[0, 0, -0.002]}>
                <planeGeometry args={[0.11, 0.11]} />
                <meshBasicMaterial color={enabled ? '#F5D76E' : '#314245'} transparent opacity={0.85} toneMapped={false} />
            </mesh>
            <mesh
                onClick={(e) => {
                    e.stopPropagation();
                    if (enabled) game.useSkill(skill.id);
                }}
            >
                <planeGeometry args={[0.1, 0.1]} />
                <meshBasicMaterial map={texture} transparent opacity={enabled ? 1 : 0.3} toneMapped={false} />
            </mesh>
            {cooldownRatio > 0 && (
                <mesh position={[0, -0.05 + (0.1 * cooldownRatio) / 2, 0.001]}>
                    <planeGeometry args={[0.1, 0.1 * cooldownRatio]} />
                    <meshBasicMaterial color="#0a0f10" transparent opacity={0.6} toneMapped={false} />
                </mesh>
            )}
        </group>
    );
}

function ARSkillBar() {
    const skills = useGameState((s) => s.skills);
    const gameStarted = useGameState((s) => s.gameStarted);
    const selectedTroopIds = useGameState((s) => s.selectedTroopIds);
    const troops = useGameState((s) => s.troops);
    const skillCooldowns = useGameState((s) => s.skillCooldowns);

    if (!gameStarted || skills.length === 0) return null;

    return (
        <ARAnchor offset={[0, -0.4, -0.9]} damp={8}>
            <Suspense fallback={null}>
                {skills.map((skill, i) => {
                    const cd = skillCooldowns.get(skill.id);
                    const remaining = cd?.remaining ?? 0;
                    const onCooldown = remaining > 0;
                    const ratio = onCooldown ? Math.min(1, remaining / (cd?.total || 1)) : 0;
                    const hasCaster = Array.from(selectedTroopIds).some((id) => troops.get(id)?.troopType === skill.troopType);
                    const x = (i - (skills.length - 1) / 2) * 0.13;
                    return <ARSkillButton key={skill.id} skill={skill} x={x} enabled={!onCooldown && hasCaster} cooldownRatio={ratio} />;
                })}
            </Suspense>
        </ARAnchor>
    );
}

export function ARHud() {
    return (
        <>
            <ARScoreboard />
            <ARSkillBar />
        </>
    );
}
