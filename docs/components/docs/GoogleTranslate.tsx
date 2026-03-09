"use client";

import { useEffect } from "react";

export function GoogleTranslate() {
    useEffect(() => {
        (window as any).googleTranslateElementInit = () => {
            new (window as any).google.translate.TranslateElement(
                {
                    pageLanguage: 'en',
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
