import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/Button';
import { ui } from '@/components/ui/theme';
import type { SafeUser } from '@/services/authService';
import { AIDifficulty, type AIDifficulty as AIDifficultyType } from '@/network/client/messageTypes';

type LobbyMenuKey = 'play' | 'social' | 'lobby' | 'profile' | 'leaderboard' | 'shop';

interface MenuTutorialOverlayProps {
    activeMenu: LobbyMenuKey;
    user?: SafeUser | null;
    onEnterAI?: (difficulty: AIDifficultyType) => void;
}

interface MenuTutorialStep {
    title: string;
    body: string;
    task?: string;
    targetMenu?: LobbyMenuKey;
    image: string;
    launchAI?: boolean;
}

const MENU_TUTORIAL_STORAGE_PREFIX = 'orethia_menu_tutorial_seen_v1';
const IS_DEV = import.meta.env.DEV || import.meta.env.ENV === 'dev' || import.meta.env.MODE === 'development';

function menuTutorialStorageKey(userId: number) {
    return `${MENU_TUTORIAL_STORAGE_PREFIX}:${userId}`;
}

function readMenuTutorialSeen(userId: number) {
    try {
        return window.localStorage.getItem(menuTutorialStorageKey(userId)) === '1';
    } catch {
        return true;
    }
}

function writeMenuTutorialSeen(userId: number) {
    try {
        window.localStorage.setItem(menuTutorialStorageKey(userId), '1');
    } catch {
        return;
    }
}

export function MenuTutorialOverlay({ activeMenu, user, onEnterAI }: MenuTutorialOverlayProps) {
    const { t } = useTranslation();
    const [currentStep, setCurrentStep] = useState(0);
    const [activeTaskStep, setActiveTaskStep] = useState<number | null>(null);
    const [seen, setSeen] = useState(true);
    const [visitedMenus, setVisitedMenus] = useState<Set<LobbyMenuKey>>(() => new Set());

    const hasPlayed = !IS_DEV && !!user && (
        (user.unranked_playtime ?? 0) > 0 ||
        (user.ranked_playtime ?? 0) > 0 ||
        (user.unranked_wins ?? 0) > 0 ||
        (user.unranked_losses ?? 0) > 0 ||
        (user.ranked_wins ?? 0) > 0 ||
        (user.ranked_losses ?? 0) > 0
    );
    const shouldShow = !!user && !hasPlayed && !seen;

    const steps = useMemo<MenuTutorialStep[]>(() => [
        {
            title: t('lobby.menu_tutorial.step_1_title'),
            body: t('lobby.menu_tutorial.step_1_body'),
            image: '/speaking.webp',
        },
        {
            title: t('lobby.menu_tutorial.step_2_title'),
            body: t('lobby.menu_tutorial.step_2_body'),
            task: t('lobby.menu_tutorial.step_2_task'),
            targetMenu: 'social',
            image: '/hands.webp',
        },
        {
            title: t('lobby.menu_tutorial.step_3_title'),
            body: t('lobby.menu_tutorial.step_3_body'),
            task: t('lobby.menu_tutorial.step_3_task'),
            targetMenu: 'lobby',
            image: '/explanation.webp',
        },
        {
            title: t('lobby.menu_tutorial.step_4_title'),
            body: t('lobby.menu_tutorial.step_4_body'),
            task: t('lobby.menu_tutorial.step_4_task'),
            targetMenu: 'leaderboard',
            image: '/by_the_way.webp',
        },
        {
            title: t('lobby.menu_tutorial.step_5_title'),
            body: t('lobby.menu_tutorial.step_5_body'),
            task: t('lobby.menu_tutorial.step_5_task'),
            targetMenu: 'profile',
            image: '/speaking.webp',
        },
        {
            title: t('lobby.menu_tutorial.step_6_title'),
            body: t('lobby.menu_tutorial.step_6_body'),
            task: t('lobby.menu_tutorial.step_6_task'),
            targetMenu: 'shop',
            image: '/explanation.webp',
        },
        {
            title: t('lobby.menu_tutorial.step_7_title'),
            body: t('lobby.menu_tutorial.step_7_body'),
            image: '/by_the_way.webp',
            launchAI: true,
        },
    ], [t]);

    useEffect(() => {
        if (!user || hasPlayed) {
            setSeen(true);
            return;
        }
        setSeen(IS_DEV ? false : readMenuTutorialSeen(user.id));
        setCurrentStep(0);
        setActiveTaskStep(null);
        setVisitedMenus(new Set());
    }, [hasPlayed, user]);

    useEffect(() => {
        setVisitedMenus((current) => {
            if (current.has(activeMenu)) return current;
            const next = new Set(current);
            next.add(activeMenu);
            return next;
        });
    }, [activeMenu]);

    const step = steps[currentStep] ?? steps[0];
    const isLastStep = currentStep >= steps.length - 1;
    const isStepComplete = !step.targetMenu || visitedMenus.has(step.targetMenu) || activeMenu === step.targetMenu;
    const hasPendingTask = !!step.task && !isStepComplete;
    const isTaskFocused = activeTaskStep === currentStep && !!step.task;

    useEffect(() => {
        if (activeTaskStep === currentStep && isStepComplete) {
            setActiveTaskStep(null);
        }
    }, [activeTaskStep, currentStep, isStepComplete]);

    if (!shouldShow) return null;

    function closeTutorial() {
        if (user) writeMenuTutorialSeen(user.id);
        setSeen(true);
    }

    function goToStep(stepIndex: number) {
        setCurrentStep(stepIndex);
        setActiveTaskStep(null);
    }

    function launchEasyAI() {
        closeTutorial();
        onEnterAI?.(AIDifficulty.DRENGR);
    }

    if (isTaskFocused && step.task) {
        return (
            <div className="fixed left-1/2 top-24 z-[2600] w-[min(34rem,calc(100vw-1.5rem))] -translate-x-1/2 pointer-events-auto">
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
                        <Button variant="simple" size="sm" onClick={() => setActiveTaskStep(null)}>
                            {t('lobby.menu_tutorial.review')}
                        </Button>
                    </div>
                </div>
            </div>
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
                                {t('lobby.menu_tutorial.speaker')}
                            </div>
                            <div className="text-[9px] font-black uppercase tracking-[0.16em] text-[#8b9ba0]">
                                {t('lobby.menu_tutorial.progress', { current: currentStep + 1, total: steps.length })}
                            </div>
                        </div>

                        <div className="text-[14px] font-black uppercase tracking-[0.08em] text-[#f4eef5]">
                            {step.title}
                        </div>
                        <div className="mt-2 text-[12px] font-semibold leading-relaxed text-[#c7d0d2]">
                            {step.body}
                        </div>

                        {step.task && (
                            <div className={`mt-3 flex items-center justify-between gap-3 rounded-sm border px-3 py-2 text-[10px] font-black uppercase tracking-[0.12em] ${isStepComplete ? 'border-[#4ade80]/35 bg-[#102016]/78 text-[#4ade80]' : 'border-[#F5D76E]/25 bg-[#1a1500]/70 text-[#F5D76E]'}`}>
                                <span>{step.task}</span>
                                <span>{isStepComplete ? t('lobby.menu_tutorial.done') : t('lobby.menu_tutorial.try_it')}</span>
                            </div>
                        )}

                        <div className="mt-4 flex items-center gap-1.5">
                            {steps.map((item, index) => {
                                const complete = !item.targetMenu || visitedMenus.has(item.targetMenu);
                                return (
                                    <button
                                        key={item.title}
                                        type="button"
                                        onClick={() => goToStep(index)}
                                        className={`h-2.5 rounded-full transition-all ${index === currentStep ? 'w-8 bg-[#F5D76E]' : complete ? 'w-2.5 bg-[#4ade80]/80' : 'w-2.5 bg-[#3a352a]'}`}
                                        aria-label={t('lobby.menu_tutorial.go_to_step', { step: index + 1 })}
                                    />
                                );
                            })}
                        </div>

                        <div className="mt-4 flex items-center justify-end gap-2">
                            <Button variant="simple" size="sm" onClick={closeTutorial}>
                                {t('lobby.menu_tutorial.skip')}
                            </Button>
                            {currentStep > 0 && (
                                <Button variant="simple" size="sm" onClick={() => goToStep(Math.max(0, currentStep - 1))}>
                                    {t('lobby.menu_tutorial.back')}
                                </Button>
                            )}
                            <Button
                                variant="gold"
                                size="sm"
                                onClick={() => {
                                    if (hasPendingTask) {
                                        setActiveTaskStep(currentStep);
                                        return;
                                    }
                                    if (step.launchAI || isLastStep) {
                                        launchEasyAI();
                                        return;
                                    }
                                    goToStep(Math.min(currentStep + 1, steps.length - 1));
                                }}
                            >
                                {hasPendingTask
                                    ? t('lobby.menu_tutorial.understood')
                                    : step.launchAI
                                        ? t('lobby.menu_tutorial.launch_ai')
                                        : isLastStep
                                            ? t('lobby.menu_tutorial.finish')
                                            : t('lobby.menu_tutorial.next')}
                            </Button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
