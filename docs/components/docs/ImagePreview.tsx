"use client";

import { motion, AnimatePresence } from "framer-motion";
import Image from "next/image";
import { useState } from "react";
import { Maximize2, X } from "lucide-react";

interface ImagePreviewProps {
    src: string;
    alt?: string;
    caption?: string;
}

export function ImagePreview({ src, alt, caption }: ImagePreviewProps) {
    const [isOpen, setIsOpen] = useState(false);

    return (
        <>
            <figure className="my-6 group relative">
                <motion.div
                    whileHover={{ y: -2 }}
                    transition={{ duration: 0.2 }}
                    className="relative aspect-video w-full overflow-hidden rounded-xl border border-[var(--border-secondary)] bg-[var(--bg-hover)] cursor-zoom-in group"
                    onClick={() => setIsOpen(true)}
                >
                    <Image
                        src={src}
                        alt={alt || caption || "Image preview"}
                        fill
                        className="object-cover transition-transform duration-500 group-hover:scale-[1.02]"
                        sizes="(max-width: 1200px) 100vw, 1200px"
                    />

                    {/* Simple Overlay Indicator */}
                    <div className="absolute top-3 right-3 p-1.5 rounded-lg bg-[var(--bg-primary)] border border-[var(--border-secondary)] shadow-sm opacity-0 transition-opacity duration-200 group-hover:opacity-100 flex items-center justify-center">
                        <Maximize2 className="w-3.5 h-3.5 text-[var(--text-muted)]" />
                    </div>
                </motion.div>

                {caption && (
                    <figcaption className="mt-2 text-[12px] text-[var(--text-muted)] text-center font-medium opacity-60">
                        {caption}
                    </figcaption>
                )}
            </figure>

            {/* Lightbox */}
            <AnimatePresence>
                {isOpen && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 z-[100] flex items-center justify-center bg-black/90 p-4 md:p-12 backdrop-blur-xl"
                        onClick={() => setIsOpen(false)}
                    >
                        <motion.button
                            initial={{ opacity: 0, scale: 0.8 }}
                            animate={{ opacity: 1, scale: 1 }}
                            whileHover={{ scale: 1.1 }}
                            whileTap={{ scale: 0.9 }}
                            className="absolute top-8 right-8 p-3 rounded-full bg-white/10 text-white hover:bg-white/20 transition-colors z-[101]"
                            onClick={(e) => {
                                e.stopPropagation();
                                setIsOpen(false);
                            }}
                        >
                            <X className="w-6 h-6" />
                        </motion.button>

                        <motion.div
                            initial={{ scale: 0.9, y: 20, opacity: 0 }}
                            animate={{ scale: 1, y: 0, opacity: 1 }}
                            exit={{ scale: 0.9, y: 20, opacity: 0 }}
                            transition={{ type: "spring", damping: 25, stiffness: 200 }}
                            className="relative w-full h-full max-w-6xl overflow-hidden rounded-2xl shadow-2xl"
                            onClick={(e) => e.stopPropagation()}
                        >
                            <Image
                                src={src}
                                alt={alt || caption || "Image preview"}
                                fill
                                className="object-contain"
                                priority
                            />
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>
        </>
    );
}
