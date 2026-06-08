import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/Button';
import { ui } from '@/components/ui/theme';
import { xrStore } from '@/store/xrStore';

interface VRSettingsTabProps {
    onClose?: () => void;
}

export function VRSettingsTab({ onClose }: VRSettingsTabProps) {
    const { t } = useTranslation();
    const [support, setSupport] = useState<{ vr: boolean; ar: boolean } | null>(null);
    const [mode, setMode] = useState<XRSessionMode | null>(xrStore.getState().mode);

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
        setMode(xrStore.getState().mode);
        return xrStore.subscribe((s) => setMode(s.mode));
    }, []);

    const enter = async (target: 'vr' | 'ar') => {
        onClose?.();
        try {
            if (target === 'vr') await xrStore.enterVR();
            else await xrStore.enterAR();
        } catch (e) {
            console.error('[XR] failed to enter session', e);
        }
    };

    const exit = () => xrStore.getState().session?.end().catch(() => {});

    const presenting = mode !== null;
    const secure = window.isSecureContext;

    return (
        <div className="flex flex-col gap-4 w-full max-w-2xl">
            <h3 className={ui.label}>{t('settings.xr_settings', 'Virtual / Augmented Reality')}</h3>

            {support === null && (
                <div className={`${ui.card} p-4 text-sm text-[#8b9ba0]`}>
                    {t('settings.xr_checking', 'Checking headset support…')}
                </div>
            )}

            {support && !secure && (
                <div className={`${ui.card} p-4 text-sm text-[#fca5a5]`}>
                    {t('settings.xr_insecure', 'WebXR requires a secure (HTTPS) connection.')}
                </div>
            )}

            {support && !support.vr && !support.ar && (
                <div className={`${ui.card} p-4 text-sm text-[#8b9ba0]`}>
                    {t('settings.xr_unsupported', 'No VR/AR device detected on this browser. Open the game in a headset browser to enter immersive mode.')}
                </div>
            )}

            {support && (support.vr || support.ar) && (
                <div className={`${ui.card} flex flex-col gap-3 p-4`}>
                    <div className="flex items-center justify-between gap-3">
                        <div className="flex flex-col">
                            <span className="text-sm font-medium text-[#f4eef5]">
                                {t('settings.xr_status', 'Status')}
                            </span>
                            <span className="text-xs text-[#8b9ba0]">
                                {presenting
                                    ? t('settings.xr_active', 'Immersive session active ({{mode}})', { mode: mode === 'immersive-vr' ? 'VR' : 'AR' })
                                    : t('settings.xr_idle', 'Not in immersive mode')}
                            </span>
                        </div>
                        <span className={`px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-widest ${presenting ? 'bg-green-500/20 text-green-400' : 'bg-[#314245]/40 text-[#8b9ba0]'}`}>
                            {presenting ? 'LIVE' : 'OFF'}
                        </span>
                    </div>

                    {!presenting ? (
                        <div className="flex flex-wrap gap-2">
                            {support.vr && (
                                <Button variant="gold" onClick={() => enter('vr')} className="min-w-[140px]">
                                    {t('settings.xr_enter_vr', 'Enter VR')}
                                </Button>
                            )}
                            {support.ar && (
                                <Button variant="simple" onClick={() => enter('ar')} className="min-w-[140px]">
                                    {t('settings.xr_enter_ar', 'Enter AR')}
                                </Button>
                            )}
                        </div>
                    ) : (
                        <Button variant="danger" onClick={exit} className="min-w-[140px]">
                            {t('settings.xr_exit', 'Exit immersive')}
                        </Button>
                    )}
                </div>
            )}

            <p className="text-xs text-[#8b9ba0] leading-relaxed">
                {t('settings.xr_hint', 'In VR/AR: point with a controller to select units and click the ground to move them. Use the on-screen panels for the scoreboard and skills.')}
            </p>
        </div>
    );
}
