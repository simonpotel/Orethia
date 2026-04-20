"use client";

import { useEffect } from "react";
import { getIPLocation } from "@/utils/geo";

export function GoogleTranslate() {
    useEffect(() => {
        const initTranslate = async () => {
            const location = await getIPLocation();
            
            // Si l'utilisateur est en France, on n'active pas Google Translate
            if (location && location.countryCode === 'FR') {
                console.log('User in France, skipping Google Translate');
                return;
            }

            (window as any).googleTranslateElementInit = () => {
                new (window as any).google.translate.TranslateElement(
                    {
                        pageLanguage: 'fr',
                        layout: (window as any).google.translate.TranslateElement.InlineLayout.SIMPLE,
                        autoDisplay: false
                    },
                    'google_translate_element'
                );
            };

            if (!document.getElementById("google-translate-script")) {
                const script = document.createElement("script");
                script.id = "google-translate-script";
                script.src = "//translate.google.com/translate_a/element.js?cb=googleTranslateElementInit";
                script.async = true;
                document.head.appendChild(script);
            }
        };

        initTranslate();
    }, []);

    return (
        <div
            id="google_translate_element"
            style={{ display: 'none' }}
            className="notranslate"
            aria-hidden="true"
        />
    );
}
