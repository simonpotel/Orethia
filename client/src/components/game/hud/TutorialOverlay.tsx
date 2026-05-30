import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/Button';
import { ui } from '@/components/ui/theme';
import { useAuth } from '@/hooks/useAuth';
import { useGameState } from '@/hooks/useGameState';

const TUTORIAL_STORAGE_PREFIX = 'orethia_tutorial_seen_v1';
const IS_DEV = import.meta.env.DEV || import.meta.env.ENV === 'dev' || import.meta.env.MODE === 'development';
const TUTORIAL_EVENTS = {
    moveOrder: 'orethia-tutorial-move-order',
    troopSelected: 'orethia-tutorial-troop-selected',
    campSelected: 'orethia-tutorial-camp-selected',
    troopRecruiting: 'orethia-tutorial-troop-recruiting',
} as const;
const GAME_TUTORIAL_FOCUS_STYLE = `
body[data-tutorial-focus="recruit"] [data-tutorial-target~="recruit"] {
    position: relative !important;
    isolation: isolate;
    z-index: 80 !important;
    filter: saturate(1.35) brightness(1.18);
    box-shadow: 0 0 0 2px rgba(245, 215, 110, 0.75), 0 0 28px rgba(245, 215, 110, 0.48) !important;
    background-color: rgba(245, 215, 110, 0.12) !important;
}
body[data-tutorial-focus="recruit"] [data-tutorial-target~="recruit"] img {
    filter: saturate(1.35) brightness(1.2) !important;
    opacity: 1 !important;
}
`;

interface TutorialStep {
    title: string;
    body: string;
    image: string;
    complete: boolean;
    task?: string;
    focusTarget?: string;
}

function tutorialStorageKey(userId: number) {
    return `${TUTORIAL_STORAGE_PREFIX}:${userId}`;
}

function readTutorialSeen(userId: number) {
    try {
        return window.localStorage.getItem(tutorialStorageKey(userId)) === '1';
    } catch {
        return true;
    }
}

function writeTutorialSeen(userId: number) {
    try {
        window.localStorage.setItem(tutorialStorageKey(userId), '1');
    } catch {
        return;
    }
}

export function TutorialOverlay() {
    const { t } = useTranslation();
    const { user } = useAuth();
    const userId = user?.id ?? null;
    const totalTiles = useGameState((s) => s.mapLoad.totalTiles);
    const tilesReceived = useGameState((s) => s.map.tiles.length);
    const troopModelsReady = useGameState((s) => s.mapLoad.troopModelsReady);
    const selectedCampId = useGameState((s) => s.selectedCampId);
    const selectedTroopIds = useGameState((s) => s.selectedTroopIds);
    const camps = useGameState((s) => s.camps);
    const selfPlayerId = useGameState((s) => s.multiplayer.selfPlayerId);
    const [currentStep, setCurrentStep] = useState(0);
    const [activeTaskStep, setActiveTaskStep] = useState<number | null>(null);
    const [seen, setSeen] = useState(true);
    const [didRecruitTroop, setDidRecruitTroop] = useState(false);
    const [didMoveTroops, setDidMoveTroops] = useState(false);
    const [didSelectTroop, setDidSelectTroop] = useState(false);
    const [didSelectCamp, setDidSelectCamp] = useState(false);
    const focusedCampStepRef = useRef<string | null>(null);

    const mapReady = totalTiles > 0 && tilesReceived >= totalTiles && troopModelsReady;
    const hasPlayed = !IS_DEV && !!user && (
        (user.unranked_playtime ?? 0) > 0 ||
        (user.ranked_playtime ?? 0) > 0 ||
        (user.unranked_wins ?? 0) > 0 ||
        (user.unranked_losses ?? 0) > 0 ||
        (user.ranked_wins ?? 0) > 0 ||
        (user.ranked_losses ?? 0) > 0
    );
    const shouldShow = mapReady && !!user && !hasPlayed && !seen;
    const selectedCamp = selectedCampId !== null ? camps.get(selectedCampId) : null;
    const ownCampEntry = useMemo(() => {
        if (selfPlayerId === null) return null;
        for (const entry of camps.entries()) {
            const [, camp] = entry;
            if (camp.ownerId === selfPlayerId) return entry;
        }
        return null;
    }, [camps, selfPlayerId]);
    const isRecruiting = didRecruitTroop || (selectedCamp?.recruitmentCooldownRemaining ?? 0) > 0;

    const steps = useMemo<TutorialStep[]>(() => [
        { title: t('hud.tutorial.step_1_title'), body: t('hud.tutorial.step_1_body'), image: '/speaking.webp', complete: true },
        { title: t('hud.tutorial.step_2_title'), body: t('hud.tutorial.step_2_body'), task: t('hud.tutorial.step_2_task'), image: '/explanation.webp', complete: selectedCampId !== null || didSelectCamp },
        { title: t('hud.tutorial.step_3_title'), body: t('hud.tutorial.step_3_body'), task: t('hud.tutorial.step_3_task'), image: '/speaking.webp', complete: isRecruiting, focusTarget: 'recruit' },
        { title: t('hud.tutorial.step_4_title'), body: t('hud.tutorial.step_4_body'), task: t('hud.tutorial.step_4_task'), image: '/hands.webp', complete: selectedTroopIds.size > 0 || didSelectTroop },
        { title: t('hud.tutorial.step_5_title'), body: t('hud.tutorial.step_5_body'), task: t('hud.tutorial.step_5_task'), image: '/by_the_way.webp', complete: didMoveTroops },
        { title: t('hud.tutorial.step_6_title'), body: t('hud.tutorial.step_6_body'), image: '/by_the_way.webp', complete: true },
    ], [didMoveTroops, didSelectCamp, didSelectTroop, isRecruiting, selectedCampId, selectedTroopIds.size, t]);

    useEffect(() => {
        if (!userId || hasPlayed) {
            setSeen(true);
            return;
        }
        setSeen(IS_DEV ? false : readTutorialSeen(userId));
        setCurrentStep(0);
        setActiveTaskStep(null);
        setDidRecruitTroop(false);
        setDidMoveTroops(false);
        setDidSelectTroop(false);
        setDidSelectCamp(false);
    }, [hasPlayed, userId]);

    useEffect(() => {
        const onMoveOrder = () => setDidMoveTroops(true);
        const onTroopSelected = () => setDidSelectTroop(true);
        const onCampSelected = () => setDidSelectCamp(true);
        const onTroopRecruiting = () => setDidRecruitTroop(true);

        window.addEventListener(TUTORIAL_EVENTS.moveOrder, onMoveOrder);
        window.addEventListener(TUTORIAL_EVENTS.troopSelected, onTroopSelected);
        window.addEventListener(TUTORIAL_EVENTS.campSelected, onCampSelected);
        window.addEventListener(TUTORIAL_EVENTS.troopRecruiting, onTroopRecruiting);
        return () => {
            window.removeEventListener(TUTORIAL_EVENTS.moveOrder, onMoveOrder);
            window.removeEventListener(TUTORIAL_EVENTS.troopSelected, onTroopSelected);
            window.removeEventListener(TUTORIAL_EVENTS.campSelected, onCampSelected);
            window.removeEventListener(TUTORIAL_EVENTS.troopRecruiting, onTroopRecruiting);
        };
    }, []);

    const maxStep = Math.max(0, steps.length - 1);
    const safeCurrentStep = Math.min(Math.max(currentStep, 0), maxStep);
    const step = steps[safeCurrentStep] ?? steps[0];
    const isLastStep = safeCurrentStep >= maxStep;
    const hasPendingTask = !!step.task && !step.complete;
    const isTaskFocused = activeTaskStep === safeCurrentStep && !!step.task;

    useEffect(() => {
        if (currentStep !== safeCurrentStep) {
            setCurrentStep(safeCurrentStep);
        }
    }, [currentStep, safeCurrentStep]);

    useEffect(() => {
        if (activeTaskStep === safeCurrentStep && step.complete) {
            setActiveTaskStep(null);
        }
    }, [activeTaskStep, safeCurrentStep, step.complete]);

    useEffect(() => {
        const focusTarget = shouldShow && isTaskFocused && hasPendingTask ? step.focusTarget : null;
        if (!focusTarget) return;

        document.body.dataset.tutorialFocus = focusTarget;
        return () => {
            if (document.body.dataset.tutorialFocus === focusTarget) {
                delete document.body.dataset.tutorialFocus;
            }
        };
    }, [hasPendingTask, isTaskFocused, shouldShow, step.focusTarget]);

    useEffect(() => {
        if (!shouldShow || !isTaskFocused || !hasPendingTask || safeCurrentStep !== 1 || !ownCampEntry) return;

        const [campId, camp] = ownCampEntry;
        const focusKey = `${campId}:${camp.x.toFixed(1)}:${camp.z.toFixed(1)}`;
        if (focusedCampStepRef.current === focusKey) return;
        focusedCampStepRef.current = focusKey;

        window.dispatchEvent(new CustomEvent('rts-camera-focus', {
            detail: {
                x: camp.x,
                z: camp.z,
                zoom: 20,
                durationMs: 950,
            },
        }));
    }, [hasPendingTask, isTaskFocused, ownCampEntry, safeCurrentStep, shouldShow]);

    if (!shouldShow) return null;

    function closeTutorial() {
        if (userId) writeTutorialSeen(userId);
        setSeen(true);
    }

    function goToStep(stepIndex: number) {
        setCurrentStep(Math.min(Math.max(stepIndex, 0), maxStep));
        setActiveTaskStep(null);
    }

    if (isTaskFocused && step.task) {
        return (
            <>
                <style dangerouslySetInnerHTML={{ __html: GAME_TUTORIAL_FOCUS_STYLE }} />
                <div className="fixed left-1/2 top-4 z-[2600] w-[min(34rem,calc(100vw-1.5rem))] -translate-x-1/2 pointer-events-auto">
                    <div className={`${ui.panel} border-[#F5D76E]/35 bg-[#0d1417]/94 px-4 py-3 shadow-[0_14px_34px_rgba(0,0,0,0.5)]`}>
                        <div className="flex items-center justify-between gap-3">
                            <div>
                                <div className="text-[9px] font-black uppercase tracking-[0.2em] text-[#F5D76E]">
                                    {step.title}
                                </div>
                                <div className="mt-1 text-[11px] font-black uppercase tracking-[0.1em] text-[#f4eef5]">
                                    {step.task}
                                </div>
                            </div>
                            <div className="shrink-0 text-[9px] font-black uppercase tracking-[0.14em] text-[#F5D76E]">
                                {t('hud.tutorial.try_it')}
                            </div>
                        </div>
                    </div>
                </div>
            </>
        );
    }

    return (
        <div className="fixed inset-x-0 bottom-0 z-[2600] pointer-events-none px-3 pb-3 sm:px-6 sm:pb-6">
            <div className="relative mx-auto flex max-w-5xl items-end justify-center gap-0 sm:justify-start">
                <div className="relative hidden h-[20rem] w-[15rem] shrink-0 overflow-hidden sm:block">
                    <img
                        src={step.image}
                        alt=""
                        className="absolute bottom-[-2.2rem] left-[-1.4rem] h-[24rem] w-auto object-contain drop-shadow-[0_16px_30px_rgba(0,0,0,0.55)]"
                    />
                </div>

                <div className="pointer-events-auto mb-3 w-full max-w-[38rem] sm:mb-16 sm:-ml-8">
                    <div className={`${ui.panel} relative border-[#F5D76E]/35 bg-[#0d1417]/94 p-4 shadow-[0_18px_48px_rgba(0,0,0,0.55)]`}>
                        <div className="absolute -left-3 bottom-8 hidden h-6 w-6 rotate-45 border-b border-l border-[#F5D76E]/25 bg-[#0d1417]/94 sm:block" />

                        <div className="mb-2 flex items-center justify-between gap-3">
                            <div className="text-[9px] font-black uppercase tracking-[0.22em] text-[#F5D76E]">
                                {t('hud.tutorial.speaker')}
                            </div>
                            <div className="text-[9px] font-black uppercase tracking-[0.16em] text-[#8b9ba0]">
                                {t('hud.tutorial.progress', { current: safeCurrentStep + 1, total: steps.length })}
                            </div>
                        </div>

                        <div className="text-[14px] font-black uppercase tracking-[0.08em] text-[#f4eef5]">
                            {step.title}
                        </div>
                        <div className="mt-2 text-[12px] font-semibold leading-relaxed text-[#c7d0d2]">
                            {step.body}
                        </div>
                        {step.task && (
                            <div className={`mt-3 flex items-center justify-between gap-3 rounded-sm border px-3 py-2 text-[10px] font-black uppercase tracking-[0.12em] ${step.complete ? 'border-[#4ade80]/35 bg-[#102016]/78 text-[#4ade80]' : 'border-[#F5D76E]/25 bg-[#1a1500]/70 text-[#F5D76E]'}`}>
                                <span>{step.task}</span>
                                <span>{step.complete ? t('hud.tutorial.done') : t('hud.tutorial.try_it')}</span>
                            </div>
                        )}

                        <div className="mt-4 flex items-center gap-1.5">
                            {steps.map((item, index) => (
                                <button
                                    key={item.title}
                                    type="button"
                                    onClick={() => goToStep(index)}
                                    className={`h-2.5 rounded-full transition-all ${index === safeCurrentStep ? 'w-8 bg-[#F5D76E]' : item.complete ? 'w-2.5 bg-[#4ade80]/80' : 'w-2.5 bg-[#3a352a]'}`}
                                    aria-label={t('hud.tutorial.go_to_step', { step: index + 1 })}
                                />
                            ))}
                        </div>

                        <div className="mt-4 flex items-center justify-end gap-2">
                            <Button variant="simple" size="sm" onClick={closeTutorial}>
                                {t('hud.tutorial.skip')}
                            </Button>
                            {safeCurrentStep > 0 && (
                                <Button variant="simple" size="sm" onClick={() => goToStep(safeCurrentStep - 1)}>
                                    {t('hud.tutorial.back')}
                                </Button>
                            )}
                            <Button
                                variant="gold"
                                size="sm"
                                onClick={() => {
                                    if (hasPendingTask) {
                                        setActiveTaskStep(safeCurrentStep);
                                        return;
                                    }
                                    if (isLastStep) {
                                        closeTutorial();
                                        return;
                                    }
                                    goToStep(safeCurrentStep + 1);
                                }}
                            >
                                {hasPendingTask ? t('hud.tutorial.understood') : isLastStep ? t('hud.tutorial.finish') : t('hud.tutorial.next')}
                            </Button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
