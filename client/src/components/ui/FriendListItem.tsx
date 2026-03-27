import { Avatar } from '@/components/ui/Avatar';

type FriendStatus = 'online' | 'in-match' | 'offline';

interface FriendListItemProps {
    name: string;
    status: FriendStatus;
    statusText: string;
    avatarSrc: string;
}

export function FriendListItem({ name, status, statusText, avatarSrc }: FriendListItemProps) {
    return (
        <div className="flex items-center gap-3 lg:gap-4 p-2 lg:p-3 hover:bg-[#2a2620]/80 border border-transparent hover:border-[#3a352a] rounded-sm cursor-pointer transition-all group">
            <Avatar
                src={avatarSrc}
                alt={name}
                shape="square"
                status={status}
                hoverScale
                className="w-10 h-10 lg:w-12 lg:h-12"
            />
            <div className="min-w-0 flex-1">
                <div className="font-lato font-bold text-xs lg:text-sm text-[#e0dcd0] truncate group-hover:text-white transition-colors">
                    {name}
                </div>
                <div className="font-cinzel text-[8px] lg:text-[10px] text-[#8c8577] tracking-wider truncate">
                    {statusText}
                </div>
            </div>
        </div>
    );
}
