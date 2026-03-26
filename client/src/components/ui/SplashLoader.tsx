export function SplashLoader({ message = "LOADING ORETHIA WORLD..." }: { message?: string }) {
    return (
        <div style={{
            position: 'fixed',
            top: '0 !important',
            left: '0 !important',
            width: '100vw',
            height: '100vh',
            zIndex: 2147483647,
            backgroundColor: '#000',
            overflow: 'hidden',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            margin: 0,
            padding: 0
        }}>
            <div style={{
                position: 'absolute',
                top: 0, left: 0, width: '100%', height: '100%',
                backgroundImage: 'url(/loading_screen_orethia.png)',
                backgroundSize: 'cover',
                backgroundPosition: 'center',
                backgroundColor: '#000'
            }} />

            <div style={{
                position: 'absolute', inset: 0,
                background: 'linear-gradient(to top, rgba(0,0,0,0.7) 0%, rgba(0,0,0,0.1) 40%, rgba(0,0,0,0.4) 100%)'
            }} />

            <div style={{
                position: 'absolute',
                bottom: '30px',
                right: '40px',
                display: 'flex',
                alignItems: 'center',
                gap: '15px'
            }}>
                <div style={{
                    color: 'rgba(255,255,255,0.9)',
                    fontSize: '14px',
                    fontWeight: 'bold',
                    letterSpacing: '2px',
                    textTransform: 'uppercase',
                    textShadow: '0 2px 4px rgba(0,0,0,0.8)'
                }}>
                    {message}
                </div>

                <div className="splash-spinner" style={{
                    width: '30px',
                    height: '30px',
                    border: '3px solid rgba(255, 255, 255, 0.2)',
                    borderTop: '3px solid #f59e0b',
                    borderRadius: '50%',
                    boxShadow: '0 0 10px rgba(245, 158, 11, 0.5)'
                }} />

                <style>
                    {`
                        @keyframes splash-spin {
                            0% { transform: rotate(0deg); }
                            100% { transform: rotate(360deg); }
                        }
                        .splash-spinner {
                            animation: splash-spin 1s linear infinite;
                        }
                    `}
                </style>
            </div>
        </div>
    );
}

// Compatibilité avec les anciens imports
export const SplashLoaderContent = SplashLoader;
export const SplashLoader3D = SplashLoader;
