interface CoinBalanceButtonProps {
    coins: number;
}

export function CoinBalanceButton({ coins }: CoinBalanceButtonProps) {
    return (
        <div className="hidden sm:flex items-center gap-2 lg:gap-3 bg-[#263335] px-3 lg:px-4 py-1 lg:py-2 border border-[#314245] rounded-sm">
            <img src="/ui/Gold.webp" alt="Gold" className="w-5 h-5 lg:w-6 lg:h-6 rounded-full" />
            <span className="font-cinzel font-bold text-[#f4eef5] text-sm lg:text-lg">{coins.toLocaleString()}</span>
        </div>
    );
}
