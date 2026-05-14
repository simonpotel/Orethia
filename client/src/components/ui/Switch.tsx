import React from 'react';

interface SwitchProps {
    checked: boolean;
    onChange: (checked: boolean) => void;
    label?: string;
    description?: string;
}

export function Switch({ checked, onChange, label, description }: SwitchProps) {
    return (
        <div 
            className="flex items-center justify-between w-full group cursor-pointer"
            onClick={() => onChange(!checked)}
        >
            {(label || description) && (
                <div className="flex flex-col gap-0.5">
                    {label && <span className="text-sm font-medium text-[#f4eef5]">{label}</span>}
                    {description && <span className="text-[10px] text-[#8b9ba0] uppercase tracking-wider">{description}</span>}
                </div>
            )}
            <div className={`
                relative w-11 h-6 rounded-full transition-all duration-200 p-1
                ${checked ? 'bg-[#F5D76E] shadow-[0_0_12px_rgba(245,215,110,0.25)]' : 'bg-[#1a2325] border border-[#314245] group-hover:border-[#F5D76E]/30'}
            `}>
                <div className={`
                    w-4 h-4 rounded-full transition-transform duration-200
                    ${checked ? 'translate-x-5 bg-[#1a1500]' : 'translate-x-0 bg-[#8b9ba0]'}
                `} />
            </div>
        </div>
    );
}
