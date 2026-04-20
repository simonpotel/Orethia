export const ui = {
    panel: 'bg-[#0a0a0c] border-[4px] border-[#0d0d0f] rounded-[6px] shadow-[inset_0_0_0_2px_#1e1e24,0_8px_16px_rgba(0,0,0,0.6)]',
    panelHeader: 'bg-[#0d0d0f]/40 border-b-2 border-[#0d0d0f]',
    glass: 'backdrop-blur-3xl bg-black/40 border border-white/10 shadow-[0_32px_64px_-16px_rgba(0,0,0,0.6)]',
    input: 'bg-[#050507] border-2 border-[#0d0d0f] text-[#f4eef5] text-xs px-2 py-1.5 placeholder-[#2a4a7a] focus:outline-none focus:border-[#e5c158] rounded-sm',
    inputModern: 'bg-white/5 border border-white/10 text-white text-sm px-4 py-3 focus:outline-none focus:border-[#e89a42]/50 focus:bg-white/10 rounded-2xl transition-all placeholder:text-white/20',
    buttonBase: 'border-[4px] rounded-[6px] text-white font-extrabold tracking-wide px-4 py-2 [text-shadow:_-1.5px_-1.5px_0_#0d0d0f,_1.5px_-1.5px_0_#0d0d0f,_-1.5px_1.5px_0_#0d0d0f,_1.5px_1.5px_0_#0d0d0f] transition-all duration-100 ease-in-out hover:brightness-110 active:scale-[0.96] active:translate-y-[2px] flex items-center justify-center gap-2 cursor-pointer',
    buttonAction: 'rounded-2xl text-white font-bold tracking-widest px-6 py-3 transition-all duration-300 flex items-center justify-center gap-2 cursor-pointer hover:-translate-y-1 active:translate-y-0',
    buttonPrimary: 'bg-[#e89a42] border-[#0d0d0f] shadow-[inset_0_0_0_2px_#f4ba63,0_8px_16px_rgba(0,0,0,0.4)]',
    buttonSecondary: 'bg-[#1e1e24] border-[#0d0d0f] shadow-[inset_0_0_0_2px_#2a2a35,0_8px_16px_rgba(0,0,0,0.4)]',
    buttonDanger: 'bg-[#d94848] border-[#0d0d0f] shadow-[inset_0_0_0_2px_#ff6b6b,0_8px_16px_rgba(0,0,0,0.4)]',
    buttonSuccess: 'bg-[#4ade80] border-[#0d0d0f] shadow-[inset_0_0_0_2px_#aff4c6,0_8px_16px_rgba(0,0,0,0.4)]',
    card: 'bg-[#0a0a0c] border-[3px] border-[#0d0d0f] rounded-[6px] shadow-[inset_0_0_0_2px_#1e1e24]',
    window: 'bg-[#0a0a0c] border-[4px] border-[#0d0d0f] rounded-[6px] shadow-[inset_0_0_0_2px_#1e1e24,0_12px_24px_rgba(0,0,0,0.7)]',
    label: 'text-[10px] font-extrabold uppercase tracking-wider text-[#e5c158] [text-shadow:0_1px_2px_rgba(0,0,0,0.8)]',
    title: 'text-[#f4eef5] font-extrabold uppercase tracking-widest [text-shadow:_-2px_-2px_0_#0d0d0f,_2px_-2px_0_#0d0d0f,_-2px_2px_0_#0d0d0f,_2px_2px_0_#0d0d0f]',
    textWhite: 'text-[#f4eef5]',
    textEmerald: 'text-[#4ade80]',
    textCyan: 'text-[#60a5fa]',
    textAmber: 'text-[#e5c158]',
    textOrange: 'text-[#e89a42]',
    textRed: 'text-[#d94848]',
    progressBase: 'h-2.5 w-full bg-[#050507] border-2 border-[#0d0d0f] rounded-sm overflow-hidden',
    progressFill: 'h-full transition-all duration-300 shadow-[inset_0_2px_4px_rgba(255,255,255,0.3)]',
    listItem: 'px-2 py-1.5 text-xs transition-all cursor-pointer border-2 font-bold mb-1 rounded-sm',
    listItemSelected: 'bg-[#e89a42]/20 text-[#e5c158] border-[#e89a42] shadow-[inset_0_0_4px_rgba(232,154,66,0.5)]',
    listItemDefault: 'text-[#2a2a35] hover:text-[#f4eef5] hover:bg-[#1e1e24] border-[#0d0d0f]',
} as const;


export const progressColors = {
    red: { bg: 'bg-[#0a1220]', fill: 'bg-[#d94848]' },
    blue: { bg: 'bg-[#0a1220]', fill: 'bg-[#2563eb]' },
    yellow: { bg: 'bg-[#0a1220]', fill: 'bg-[#eab308]' },
    green: { bg: 'bg-[#0a1220]', fill: 'bg-[#4ade80]' },
} as const;


