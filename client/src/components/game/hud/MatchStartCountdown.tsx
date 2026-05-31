const COUNTDOWN_ITEMS = ['3', '2', '1', 'GO'];
const START_DELAY_MS = 1500;

export function MatchStartCountdown() {
    return (
        <div className="pointer-events-none fixed inset-0 z-[2600] flex items-center justify-center overflow-hidden">
            <div className="absolute inset-0 bg-[#080c0e]/18 backdrop-blur-[1px]" />
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(245,215,110,0.22),transparent_34%)]" />

            <div className="relative h-52 w-52 sm:h-64 sm:w-64">
                <div className="absolute inset-0 rounded-full border border-[#F5D76E]/25 shadow-[0_0_80px_rgba(245,215,110,0.26)] match-start-ring" />
                <div className="absolute inset-[18%] rounded-full border border-[#F5D76E]/20 shadow-[0_0_42px_rgba(245,215,110,0.18)] match-start-ring match-start-ring-delayed" />

                {COUNTDOWN_ITEMS.map((item, index) => (
                    <div
                        key={item}
                        className="match-start-count absolute inset-0 flex items-center justify-center font-cinzel text-[5.5rem] font-black leading-none tracking-[0.06em] text-[#F5D76E] opacity-0 [text-shadow:0_0_18px_rgba(245,215,110,0.9),0_10px_34px_rgba(0,0,0,0.9)] sm:text-[7rem]"
                        style={{ animationDelay: `${START_DELAY_MS + index * 900}ms` }}
                    >
                        {item}
                    </div>
                ))}
            </div>

            <style dangerouslySetInnerHTML={{
                __html: `
                    @keyframes matchStartCount {
                        0% { opacity: 0; transform: scale(0.55); filter: blur(10px); }
                        18% { opacity: 1; transform: scale(1); filter: blur(0); }
                        72% { opacity: 1; transform: scale(1.08); filter: blur(0); }
                        100% { opacity: 0; transform: scale(1.55); filter: blur(8px); }
                    }

                    @keyframes matchStartRing {
                        0% { opacity: 0.15; transform: scale(0.78); }
                        50% { opacity: 0.65; transform: scale(1.08); }
                        100% { opacity: 0.15; transform: scale(0.78); }
                    }

                    .match-start-count {
                        animation: matchStartCount 850ms cubic-bezier(0.16, 1, 0.3, 1) forwards;
                    }

                    .match-start-ring {
                        animation: matchStartRing 900ms ease-in-out infinite;
                    }

                    .match-start-ring-delayed {
                        animation-delay: 180ms;
                    }
                `
            }} />
        </div>
    );
}
