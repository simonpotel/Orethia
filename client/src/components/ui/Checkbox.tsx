import React from 'react';
import { palette } from './theme';

interface CheckboxProps {
    checked: boolean;
    onChange: (checked: boolean) => void;
    label?: string;
    description?: string;
}

export function Checkbox({ checked, onChange, label, description }: CheckboxProps) {
    return (
        <div 
            className="flex items-center gap-3 cursor-pointer group"
            onClick={() => onChange(!checked)}
        >
            <div className={`
                w-5 h-5 rounded-sm border transition-all flex items-center justify-center
                ${checked 
                    ? 'bg-[#F5D76E] border-[#F5D76E] shadow-[0_0_10px_rgba(245,215,110,0.3)]' 
                    : 'bg-[#1a2325] border-[#314245] group-hover:border-[#F5D76E]/50'}
            `}>
                {checked && (
                    <svg 
                        width="12" 
                        height="12" 
                        viewBox="0 0 12 12" 
                        fill="none" 
                        xmlns="http://www.w3.org/2000/svg"
                    >
                        <path 
                            d="M2 6L5 9L10 3" 
                            stroke="#1a1500" 
                            strokeWidth="2.5" 
                            strokeLinecap="round" 
                            strokeLinejoin="round"
                        />
                    </svg>
                )}
            </div>
            {(label || description) && (
                <div className="flex flex-col">
                    {label && <span className="text-sm font-medium text-[#f4eef5]">{label}</span>}
                    {description && <span className="text-[10px] text-[#8b9ba0] uppercase tracking-wider">{description}</span>}
                </div>
            )}
        </div>
    );
}
