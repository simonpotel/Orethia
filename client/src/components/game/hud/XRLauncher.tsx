import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/Button';
import { game } from '@/store/gameStore';
import { xrStore } from '@/store/xrStore';

export function XRLauncher() {
    const { t } = useTranslation();
    const [support, setSupport] = useState<{ vr: boolean; ar: boolean } | null>(null);
    const [mode, setMode] = useState<XRSessionMode | null>(xrStore.getState().mode);
    const prevMode = useRef<XRSessionMode | null>(mode);

    useEffect(() => {
        let cancelled = false;
        const xr = (navigator as unknown as { xr?: XRSystem }).xr;
        if (!xr?.isSessionSupported) {
            setSupport({ vr: false, ar: false });
            return;
        }
        Promise.all([
            xr.isSessionSupported('immersive-vr').catch(() => false),
            xr.isSessionSupported('immersive-ar').catch(() => false),
        ]).then(([vr, ar]) => {
            if (!cancelled) setSupport({ vr, ar });
        });
        return () => {
            cancelled = true;
        };
    }, []);

    useEffect(() => {
        const sync = (next: XRSessionMode | null) => {
            if (prevMode.current !== null && next === null) {
                game.toggleAr(false);
            }
            prevMode.current = next;
            setMode(next);
        };
        sync(xrStore.getState().mode);
        return xrStore.subscribe((s) => sync(s.mode));
    }, []);

    if (!support || (!support.vr && !support.ar)) return null;

    const enter = async (target: 'vr' | 'ar') => {
        game.toggleAr(true);
        try {
            if (target === 'vr') await xrStore.enterVR();
            else await xrStore.enterAR();
        } catch {
            game.toggleAr(false);
        }
    };

    const exit = () => xrStore.getState().session?.end().catch(() => {});

    const presenting = mode !== null;

    return (
        <div className="absolute top-3 left-1/2 -translate-x-1/2 z-[120] flex items-center gap-2 pointer-events-auto">
            {presenting ? (
                <Button onClick={exit} variant="danger" size="sm">
                    {t('xr.exit', { mode: mode === 'immersive-vr' ? 'VR' : 'AR', defaultValue: 'Exit {{mode}}' })}
                </Button>
            ) : (
                <>
                    {support.vr && (
                        <Button onClick={() => enter('vr')} variant="gold" size="sm">
                            {t('xr.enter_vr', 'Enter VR')}
                        </Button>
                    )}
                    {support.ar && (
                        <Button onClick={() => enter('ar')} variant="simple" size="sm">
                            {t('xr.enter_ar', 'Enter AR')}
                        </Button>
                    )}
                </>
            )}
        </div>
    );
}
