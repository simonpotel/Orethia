import { AVATAR_COLOR_STYLES, type ProfileAvatarOption } from '@/constants/avatars';

interface AvatarOptionCardProps {
    avatar: ProfileAvatarOption;
    disabled: boolean;
    isSaving: boolean;
    isSelected: boolean;
    savingLabel: string;
    selectedLabel: string;
    onSelect: (avatar: string) => void;
}

export function AvatarOptionCard({
    avatar,
    disabled,
    isSaving,
    isSelected,
    savingLabel,
    selectedLabel,
    onSelect,
}: AvatarOptionCardProps) {
    return (
        <button
            type="button"
            onClick={() => onSelect(avatar.path)}
            disabled={disabled}
            aria-pressed={isSelected}
            title={`${avatar.name} ${avatar.color}`}
            className={`group relative aspect-square overflow-hidden rounded-sm border bg-[#10171a] p-1.5 transition-all duration-150 disabled:cursor-wait disabled:opacity-60 ${isSelected ? 'border-[#F5D76E] shadow-[0_0_18px_rgba(245,215,110,0.22)]' : 'border-[#314245] hover:border-[#8b9ba0]'}`}
        >
            <img
                src={avatar.path}
                alt={`${avatar.name} ${avatar.color}`}
                className="h-full w-full rounded-sm object-cover transition-transform duration-200 group-hover:scale-[1.04]"
            />
            <span
                className="absolute bottom-2 right-2 h-3 w-3 rounded-full border border-black/50"
                style={{ backgroundColor: AVATAR_COLOR_STYLES[avatar.color] }}
            />
            {(isSelected || isSaving) && (
                <span className="absolute left-2 top-2 rounded-sm border border-black/40 bg-[#080c0e]/85 px-2 py-1 text-[9px] font-bold uppercase tracking-[0.18em] text-[#F5D76E]">
                    {isSaving ? savingLabel : selectedLabel}
                </span>
            )}
        </button>
    );
}
