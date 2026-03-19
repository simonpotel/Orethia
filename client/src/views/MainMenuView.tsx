import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/Button';
import { LobbyScene } from '@/components/lobby/LobbyScene';
import { useGameState } from '@/hooks/useGameState';
import { game } from '@/store/gameStore';
import { AppStatus } from '@/store/stateTypes';

type Tab = 'play' | 'profile' | 'settings';
type PlaySubState = 'main' | 'multiplayer';

export function MainMenuView() {
    const navigate = useNavigate();
    const [activeTab, setActiveTab] = useState<Tab>('play');
    const [playState, setPlayState] = useState<PlaySubState>('main');

    // On récupère le status ici pour l'utiliser dans les cartes de jeu
    const status = useGameState(s => s.status);

    return (
        <LobbyScene>
            <div className="flex w-[85vw] max-w-6xl h-[80vh] min-h-[600px] backdrop-blur-md bg-black/50 rounded-2xl border border-white/10 shadow-[0_0_50px_rgba(0,0,0,0.8)] overflow-hidden">

                {/* --- SIDEBAR NAVIGATION --- */}
                <div className="w-64 md:w-80 bg-black/60 border-r border-[#cba85d]/20 p-6 flex flex-col gap-4 shrink-0">
                    <div className="flex flex-col items-center mb-10 mt-4">
                        <img
                            src="/Logo_title_orethia.svg"
                            alt="Orethia"
                            className="h-16 w-auto drop-shadow-[0_0_15px_rgba(203,168,93,0.3)] mb-4"
                        />
                        <div className="h-px w-full bg-gradient-to-r from-transparent via-[#cba85d]/50 to-transparent"></div>
                    </div>

                    <nav className="flex flex-col gap-3">
                        <button
                            onClick={() => {
                                setActiveTab('play');
                                setPlayState('main');
                            }}
                            className={`flex items-center gap-4 px-6 py-4 rounded-xl font-cinzel text-lg tracking-wider transition-all duration-300 ${activeTab === 'play'
                                    ? 'bg-gradient-to-r from-[#dfbe73]/20 to-transparent border-l-4 border-[#dfbe73] text-[#dfbe73] shadow-[inset_0_0_20px_rgba(223,190,115,0.1)]'
                                    : 'text-white/70 hover:bg-white/5 hover:text-white hover:border-l-4 hover:border-white/30 border-l-4 border-transparent'
                                }`}
                        >
                            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                            Jouer
                        </button>

                        <button
                            onClick={() => setActiveTab('profile')}
                            className={`flex items-center gap-4 px-6 py-4 rounded-xl font-cinzel text-lg tracking-wider transition-all duration-300 ${activeTab === 'profile'
                                    ? 'bg-gradient-to-r from-[#dfbe73]/20 to-transparent border-l-4 border-[#dfbe73] text-[#dfbe73] shadow-[inset_0_0_20px_rgba(223,190,115,0.1)]'
                                    : 'text-white/70 hover:bg-white/5 hover:text-white hover:border-l-4 hover:border-white/30 border-l-4 border-transparent'
                                }`}
                        >
                            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                            </svg>
                            Profil
                        </button>

                        <button
                            onClick={() => setActiveTab('settings')}
                            className={`flex items-center gap-4 px-6 py-4 rounded-xl font-cinzel text-lg tracking-wider transition-all duration-300 ${activeTab === 'settings'
                                    ? 'bg-gradient-to-r from-[#dfbe73]/20 to-transparent border-l-4 border-[#dfbe73] text-[#dfbe73] shadow-[inset_0_0_20px_rgba(223,190,115,0.1)]'
                                    : 'text-white/70 hover:bg-white/5 hover:text-white hover:border-l-4 hover:border-white/30 border-l-4 border-transparent'
                                }`}
                        >
                            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                            </svg>
                            Paramètres
                        </button>
                    </nav>

                    <div className="flex-1" />

                    <Button
                        onClick={() => {
                            game.fullDisconnectAndReset();
                            navigate('/');
                        }}
                        variant="danger"
                        className="w-full flex items-center justify-center gap-3 py-4 text-lg bg-red-900/40 hover:bg-red-800/60 border border-red-500/30 font-cinzel tracking-widest"
                    >
                        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                        </svg>
                        Quitter
                    </Button>
                </div>

                {/* --- MAIN CONTENT AREA --- */}
                <div className="flex-1 p-10 md:p-14 overflow-y-auto no-scrollbar relative bg-gradient-to-br from-transparent to-black/40">
                    {/* Active Session Recovery Banner */}
                    <ActiveSessionBanner />

                    {/* decorative background element */}
                    <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-[#cba85d]/5 rounded-full blur-[120px] pointer-events-none" />

                    {/* PLAY TAB */}
                    {activeTab === 'play' && (
                        <div className="flex flex-col h-full animate-fade-in relative z-10">
                            <h2 className="text-4xl font-cinzel font-bold text-white tracking-widest mb-2 drop-shadow-md">
                                {playState === 'main' ? 'MODES DE JEU' : 'MULTIJOUEUR'}
                            </h2>
                            <p className="text-[#a8a192] text-lg mb-12 font-lato">
                                {playState === 'main'
                                    ? 'Préparez-vous à entrer sur le champ de bataille.'
                                    : 'Affrontez d\'autres joueurs en ligne et prouvez votre valeur tactique.'}
                            </p>

                            {playState === 'main' ? (
                                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 max-w-4xl">
                                    {/* Solo Card */}
                                    <div className="group relative overflow-hidden rounded-2xl border border-white/10 bg-black/60 hover:border-white/30 transition-all duration-300 flex flex-col h-[400px]">
                                        <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/50 to-transparent z-10" />
                                        <div className="absolute inset-0 bg-[url('/photos/ARRender.png')] opacity-30 bg-cover bg-center grayscale mix-blend-overlay group-hover:scale-105 transition-transform duration-700" />

                                        <div className="absolute top-6 right-6 z-20 bg-black/50 backdrop-blur-sm px-3 py-1 rounded-full border border-white/10">
                                            <span className="text-xs font-semibold text-gray-400 tracking-wider">EN DÉVELOPPEMENT</span>
                                        </div>

                                        <div className="flex-1 flex items-center justify-center z-20 pointer-events-none">
                                            <svg className="w-24 h-24 text-white/20 group-hover:text-white/40 transition-colors duration-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M3.055 11H5a2 2 0 012 2v1a2 2 0 002 2 2 2 0 012 2v2.945M8 3.935V5.5A2.5 2.5 0 0010.5 8h.5a2 2 0 012 2 2 2 0 104 0 2 2 0 012-2h1.064M15 20.488V18a2 2 0 012-2h3.064M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                            </svg>
                                        </div>

                                        <div className="p-8 z-20">
                                            <h3 className="text-3xl font-cinzel font-bold text-white mb-3">Campagne Solo</h3>
                                            <p className="text-sm text-gray-400 mb-6 h-10 leading-relaxed">Découvrez l'histoire d'Orethia à travers une campagne épique contre l'intelligence artificielle.</p>
                                            <Button className="w-full bg-white/5 border border-white/10 text-gray-400 cursor-not-allowed py-3 text-lg font-cinzel" disabled>
                                                Prochainement
                                            </Button>
                                        </div>
                                    </div>

                                    {/* Multiplayer Card */}
                                    <div
                                        onClick={() => setPlayState('multiplayer')}
                                        className="group cursor-pointer relative overflow-hidden rounded-2xl border border-[#dfbe73]/40 bg-black/60 hover:border-[#dfbe73] hover:shadow-[0_0_40px_rgba(223,190,115,0.2)] transition-all duration-300 flex flex-col h-[400px]"
                                    >
                                        <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/40 to-transparent z-10" />
                                        <div className="absolute inset-0 bg-[url('/photos/ARVR.png')] opacity-60 bg-cover bg-center group-hover:scale-105 transition-transform duration-700" />

                                        <div className="absolute inset-0 bg-[#dfbe73]/10 opacity-0 group-hover:opacity-100 transition-opacity duration-300 z-10 mix-blend-overlay" />

                                        <div className="flex-1 flex items-center justify-center z-20 pointer-events-none">
                                            <div className="w-24 h-24 rounded-full border-2 border-[#dfbe73]/30 flex items-center justify-center group-hover:border-[#dfbe73]/80 group-hover:scale-110 transition-all duration-500 bg-black/30 backdrop-blur-sm">
                                                <svg className="w-12 h-12 text-[#dfbe73] ml-2" fill="currentColor" viewBox="0 0 24 24">
                                                    <path d="M8 5v14l11-7z" />
                                                </svg>
                                            </div>
                                        </div>

                                        <div className="p-8 z-20">
                                            <h3 className="text-3xl font-cinzel font-bold text-[#eaddca] mb-3 group-hover:text-[#dfbe73] transition-colors">Multijoueur</h3>
                                            <p className="text-sm text-gray-300 mb-6 h-10 leading-relaxed drop-shadow-md">Affrontez d'autres joueurs en ligne dans des batailles stratégiques sans merci.</p>
                                            <Button className="w-full bg-gradient-to-r from-[#dfbe73] to-[#b38e40] text-black font-bold border-none hover:brightness-110 py-3 text-lg font-cinzel shadow-[0_0_15px_rgba(223,190,115,0.4)]">
                                                Combattre
                                            </Button>
                                        </div>
                                    </div>
                                </div>
                            ) : (
                                <div className="flex flex-col h-full">
                                    <button
                                        onClick={() => setPlayState('main')}
                                        className="flex items-center gap-2 text-[#a8a192] hover:text-white transition-colors mb-8 w-fit bg-white/5 hover:bg-white/10 px-4 py-2 rounded-lg border border-white/5"
                                    >
                                        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" /></svg>
                                        Retour
                                    </button>

                                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 max-w-4xl">
                                        {/* Ranked Card */}
                                        <div className="group relative overflow-hidden rounded-2xl border border-white/10 bg-black/60 hover:border-[#dfbe73]/50 transition-all duration-300 flex flex-col h-[350px]">
                                            <div className="absolute inset-0 bg-gradient-to-t from-black/95 to-transparent z-10" />
                                            <div className="absolute inset-0 bg-gradient-to-br from-indigo-900/40 to-black/80 z-0" />

                                            <div className="absolute top-6 right-6 z-20 bg-black/50 backdrop-blur-sm px-3 py-1 rounded-full border border-white/10">
                                                <span className="text-xs font-semibold text-gray-400 tracking-wider">SAISON 1 BIENTÔT</span>
                                            </div>

                                            <div className="flex-1 flex items-center justify-center z-20">
                                                <svg className="w-20 h-20 text-indigo-400/50 group-hover:text-indigo-400/80 transition-colors duration-300 drop-shadow-[0_0_15px_rgba(99,102,241,0.3)]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                                                </svg>
                                            </div>
                                            <div className="p-8 z-20">
                                                <h3 className="text-2xl font-cinzel font-bold text-white mb-2">Partie Classée</h3>
                                                <p className="text-sm text-gray-400 mb-6 h-10">Montez dans le classement, gagnez des récompenses et devenez le meilleur.</p>
                                                <Button className="w-full bg-white/5 border border-white/10 text-gray-400 cursor-not-allowed py-3 font-cinzel" disabled>Bientôt Disponible</Button>
                                            </div>
                                        </div>

                                        {/* Unranked Card */}
                                        <div
                                            onClick={() => {
                                                if (status !== AppStatus.CONNECTED && status !== AppStatus.DISCONNECTED) {
                                                    game.fullDisconnectAndReset();
                                                    setTimeout(() => navigate('/game'), 150);
                                                } else {
                                                    navigate('/game');
                                                }
                                            }}
                                            className="group cursor-pointer relative overflow-hidden rounded-2xl border border-[#dfbe73]/40 bg-black/60 hover:border-[#dfbe73] hover:shadow-[0_0_30px_rgba(223,190,115,0.2)] transition-all duration-300 flex flex-col h-[350px]"
                                        >
                                            <div className="absolute inset-0 bg-gradient-to-t from-black/95 to-transparent z-10" />
                                            <div className="absolute inset-0 bg-[url('/photos/ARRender.png')] opacity-20 bg-cover bg-center group-hover:scale-105 transition-transform duration-700" />
                                            <div className="absolute inset-0 bg-gradient-to-br from-[#dfbe73]/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 z-10" />

                                            <div className="flex-1 flex items-center justify-center z-20">
                                                <div className="w-20 h-20 rounded-full border border-[#dfbe73]/30 flex items-center justify-center group-hover:scale-110 group-hover:bg-[#dfbe73]/10 transition-all duration-300">
                                                    <svg className="w-10 h-10 text-[#dfbe73]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M13 10V3L4 14h7v7l9-11h-7z" />
                                                    </svg>
                                                </div>
                                            </div>
                                            <div className="p-8 z-20">
                                                <h3 className="text-2xl font-cinzel font-bold text-[#eaddca] mb-2 group-hover:text-[#dfbe73] transition-colors">Non Classé</h3>
                                                <p className="text-sm text-gray-300 mb-6 h-10">Trouvez une partie rapide pour vous entraîner sans affecter votre rang.</p>
                                                <Button className="w-full bg-gradient-to-r from-[#dfbe73] to-[#b38e40] text-black font-bold border-none hover:brightness-110 py-3 font-cinzel">
                                                    Trouver une Partie
                                                </Button>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>
                    )}

                    {/* PROFILE TAB */}
                    {activeTab === 'profile' && (
                        <div className="flex flex-col h-full animate-fade-in relative z-10">
                            <h2 className="text-4xl font-cinzel font-bold text-white tracking-widest mb-10 drop-shadow-md">PROFIL DU JOUEUR</h2>

                            <div className="flex flex-col md:flex-row gap-10 mb-12 bg-black/40 p-8 rounded-2xl border border-white/5">
                                <div className="relative">
                                    <div className="w-40 h-40 rounded-full bg-gradient-to-br from-gray-800 to-black border-4 border-[#dfbe73] flex items-center justify-center shadow-[0_0_30px_rgba(223,190,115,0.2)] overflow-hidden">
                                        <svg className="w-20 h-20 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                                        </svg>
                                    </div>
                                    <div className="absolute -bottom-4 left-1/2 -translate-x-1/2 bg-[#dfbe73] text-black font-bold font-cinzel px-4 py-1 rounded-full text-sm border-2 border-black">
                                        NIV 1
                                    </div>
                                </div>
                                <div className="flex flex-col justify-center">
                                    <div className="flex items-center gap-4 mb-2">
                                        <h3 className="text-4xl font-cinzel font-bold text-white">Commandant Inconnu</h3>
                                        <button className="text-[#dfbe73] hover:text-white transition-colors" title="Modifier">
                                            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" /></svg>
                                        </button>
                                    </div>
                                    <p className="text-[#a8a192] text-lg mb-4 flex items-center gap-2">
                                        <span className="w-2 h-2 rounded-full bg-green-500" />
                                        En Ligne
                                    </p>
                                    <div className="w-full max-w-md bg-black/60 rounded-full h-3 border border-white/10 overflow-hidden">
                                        <div className="bg-gradient-to-r from-[#dfbe73] to-[#b38e40] h-full" style={{ width: '0%' }}></div>
                                    </div>
                                    <p className="text-xs text-gray-400 mt-2 text-right max-w-md">0 / 1000 XP</p>
                                </div>
                            </div>

                            <h3 className="text-xl font-cinzel text-[#dfbe73] mb-6">Statistiques Globales</h3>
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                                <div className="bg-black/40 border border-[#dfbe73]/20 rounded-xl p-6 flex flex-col items-center justify-center relative overflow-hidden group hover:border-[#dfbe73]/50 transition-colors">
                                    <div className="absolute -right-4 -top-4 w-16 h-16 bg-[#dfbe73]/5 rounded-full blur-xl group-hover:bg-[#dfbe73]/10 transition-colors" />
                                    <span className="text-4xl font-bold font-cinzel text-white mb-2 relative z-10">0</span>
                                    <span className="text-gray-400 text-xs uppercase tracking-widest relative z-10 font-bold">Parties Jouées</span>
                                </div>
                                <div className="bg-black/40 border border-[#dfbe73]/20 rounded-xl p-6 flex flex-col items-center justify-center relative overflow-hidden group hover:border-[#dfbe73]/50 transition-colors">
                                    <div className="absolute -right-4 -top-4 w-16 h-16 bg-[#dfbe73]/5 rounded-full blur-xl group-hover:bg-[#dfbe73]/10 transition-colors" />
                                    <span className="text-4xl font-bold font-cinzel text-[#dfbe73] mb-2 relative z-10">-</span>
                                    <span className="text-gray-400 text-xs uppercase tracking-widest relative z-10 font-bold">Taux de Victoire</span>
                                </div>
                                <div className="bg-black/40 border border-[#dfbe73]/20 rounded-xl p-6 flex flex-col items-center justify-center relative overflow-hidden group hover:border-[#dfbe73]/50 transition-colors">
                                    <div className="absolute -right-4 -top-4 w-16 h-16 bg-[#dfbe73]/5 rounded-full blur-xl group-hover:bg-[#dfbe73]/10 transition-colors" />
                                    <span className="text-4xl font-bold font-cinzel text-white mb-2 relative z-10">0</span>
                                    <span className="text-gray-400 text-xs uppercase tracking-widest relative z-10 font-bold">Victoires</span>
                                </div>
                                <div className="bg-black/40 border border-[#dfbe73]/20 rounded-xl p-6 flex flex-col items-center justify-center relative overflow-hidden group hover:border-[#dfbe73]/50 transition-colors">
                                    <div className="absolute -right-4 -top-4 w-16 h-16 bg-[#dfbe73]/5 rounded-full blur-xl group-hover:bg-[#dfbe73]/10 transition-colors" />
                                    <span className="text-4xl font-bold font-cinzel text-white mb-2 relative z-10">0</span>
                                    <span className="text-gray-400 text-xs uppercase tracking-widest relative z-10 font-bold">Temps de Jeu</span>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* SETTINGS TAB */}
                    {activeTab === 'settings' && (
                        <div className="flex flex-col h-full animate-fade-in relative z-10">
                            <div className="flex items-center justify-between mb-10">
                                <h2 className="text-4xl font-cinzel font-bold text-white tracking-widest drop-shadow-md">PARAMÈTRES</h2>
                                <Button variant="primary" className="px-8 py-2 border-none bg-gradient-to-r from-green-600 to-green-500 hover:from-green-500 hover:to-green-400 text-white shadow-lg">
                                    Appliquer
                                </Button>
                            </div>

                            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 max-w-5xl">
                                {/* Audio Box */}
                                <div className="bg-black/40 border border-white/5 rounded-2xl p-8 backdrop-blur-sm">
                                    <div className="flex items-center gap-4 mb-8 border-b border-white/10 pb-4">
                                        <svg className="w-6 h-6 text-[#dfbe73]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" />
                                        </svg>
                                        <h3 className="text-2xl font-cinzel text-white">Audio</h3>
                                    </div>
                                    <div className="space-y-8">
                                        <div className="flex flex-col gap-3">
                                            <div className="flex items-center justify-between text-white">
                                                <span className="font-lato font-semibold">Volume Principal</span>
                                                <span className="text-[#dfbe73] font-bold">80%</span>
                                            </div>
                                            <input type="range" className="w-full accent-[#dfbe73] h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer" defaultValue={80} />
                                        </div>
                                        <div className="flex flex-col gap-3">
                                            <div className="flex items-center justify-between text-white">
                                                <span className="font-lato font-semibold">Volume Musique</span>
                                                <span className="text-[#dfbe73] font-bold">60%</span>
                                            </div>
                                            <input type="range" className="w-full accent-[#dfbe73] h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer" defaultValue={60} />
                                        </div>
                                        <div className="flex flex-col gap-3">
                                            <div className="flex items-center justify-between text-white">
                                                <span className="font-lato font-semibold">Effets Sonores</span>
                                                <span className="text-[#dfbe73] font-bold">100%</span>
                                            </div>
                                            <input type="range" className="w-full accent-[#dfbe73] h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer" defaultValue={100} />
                                        </div>
                                    </div>
                                </div>

                                <div className="flex flex-col gap-8">
                                    {/* Video Box */}
                                    <div className="bg-black/40 border border-white/5 rounded-2xl p-8 backdrop-blur-sm">
                                        <div className="flex items-center gap-4 mb-8 border-b border-white/10 pb-4">
                                            <svg className="w-6 h-6 text-[#dfbe73]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                                            </svg>
                                            <h3 className="text-2xl font-cinzel text-white">Affichage</h3>
                                        </div>
                                        <div className="space-y-6">
                                            <div className="flex items-center justify-between text-white">
                                                <span className="font-lato font-semibold">Mode d'affichage</span>
                                                <select className="bg-black border border-white/20 rounded-lg px-4 py-2 text-white outline-none focus:border-[#dfbe73] w-48 appearance-none">
                                                    <option>Plein Écran</option>
                                                    <option>Fenêtré Sans Bord</option>
                                                    <option>Fenêtré</option>
                                                </select>
                                            </div>
                                            <div className="flex items-center justify-between text-white">
                                                <span className="font-lato font-semibold">Résolution</span>
                                                <select className="bg-black border border-white/20 rounded-lg px-4 py-2 text-white outline-none focus:border-[#dfbe73] w-48 appearance-none">
                                                    <option>1920x1080</option>
                                                    <option>2560x1440</option>
                                                    <option>3840x2160</option>
                                                </select>
                                            </div>
                                            <div className="flex items-center justify-between text-white">
                                                <span className="font-lato font-semibold">V-Sync</span>
                                                <label className="relative inline-flex items-center cursor-pointer">
                                                    <input type="checkbox" className="sr-only peer" defaultChecked />
                                                    <div className="w-11 h-6 bg-gray-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#dfbe73]"></div>
                                                </label>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Game Box */}
                                    <div className="bg-black/40 border border-white/5 rounded-2xl p-8 backdrop-blur-sm">
                                        <div className="flex items-center gap-4 mb-6 border-b border-white/10 pb-4">
                                            <svg className="w-6 h-6 text-[#dfbe73]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 4a2 2 0 114 0v1a1 1 0 001 1h3a1 1 0 011 1v3a1 1 0 01-1 1h-1a2 2 0 100 4h1a1 1 0 011 1v3a1 1 0 01-1 1h-3a1 1 0 01-1-1v-1a2 2 0 10-4 0v1a1 1 0 01-1 1H7a1 1 0 01-1-1v-3a1 1 0 00-1-1H4a2 2 0 110-4h1a1 1 0 001-1V7a1 1 0 011-1h3a1 1 0 001-1V4z" />
                                            </svg>
                                            <h3 className="text-2xl font-cinzel text-white">Jeu</h3>
                                        </div>
                                        <div className="flex items-center justify-between text-white">
                                            <span className="font-lato font-semibold">Langue</span>
                                            <select className="bg-black border border-white/20 rounded-lg px-4 py-2 text-white outline-none focus:border-[#dfbe73] w-48 appearance-none">
                                                <option>Français</option>
                                                <option>English</option>
                                                <option>Español</option>
                                            </select>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            </div>

            {/* INLINE STYLES FOR ANIMATIONS AND CUSTOM SCROLLING */}
            <style dangerouslySetInnerHTML={{
                __html: `
                @keyframes fadeIn {
                    from { opacity: 0; transform: translateY(15px); }
                    to { opacity: 1; transform: translateY(0); }
                }
                .animate-fade-in {
                    animation: fadeIn 0.5s cubic-bezier(0.16, 1, 0.3, 1) forwards;
                }
                
                /* Custom Scrollbar for the main content area */
                ::-webkit-scrollbar {
                    width: 8px;
                }
                ::-webkit-scrollbar-track {
                    background: rgba(0, 0, 0, 0.2);
                    border-radius: 4px;
                }
                ::-webkit-scrollbar-thumb {
                    background: rgba(223, 190, 115, 0.3);
                    border-radius: 4px;
                }
                ::-webkit-scrollbar-thumb:hover {
                    background: rgba(223, 190, 115, 0.6);
                }
            `}} />
        </LobbyScene>
    );
}

function ActiveSessionBanner() {
    const navigate = useNavigate();
    const status = useGameState(s => s.status);
    const lobbyId = useGameState(s => s.multiplayer.lobbyId);
    const gameStarted = useGameState(s => s.gameStarted);
    
    // Si on est déjà dans un lobby ou une game
    const isActive = status === AppStatus.IN_LOBBY || gameStarted || status === AppStatus.GAME_END;

    if (!isActive) return null;

    return (
        <div className="mb-10 animate-fade-in relative z-50">
            <div className="bg-[#dfbe73]/10 border border-[#dfbe73]/30 rounded-2xl p-6 flex items-center justify-between backdrop-blur-md">
                <div className="flex items-center gap-5">
                    <div className="w-12 h-12 bg-[#dfbe73]/20 rounded-xl flex items-center justify-center border border-[#dfbe73]/40">
                        <span className="text-2xl animate-pulse">⚔️</span>
                    </div>
                    <div>
                        <h4 className="text-[#dfbe73] font-cinzel font-bold tracking-widest uppercase">Bataille en cours</h4>
                        <p className="text-[#a8a192] text-xs font-lato">Une session est active dans le Royaume #{lobbyId}</p>
                    </div>
                </div>
                <div className="flex gap-4">
                    <button 
                        onClick={() => {
                            game.fullDisconnectAndReset();
                        }}
                        className="px-4 py-2 border border-red-500/30 text-red-400 hover:bg-red-500/10 rounded-lg text-xs font-cinzel uppercase tracking-widest transition-all"
                    >
                        Tout Quitter
                    </button>
                    <button 
                        onClick={() => navigate('/game')}
                        className="px-6 py-2 bg-[#dfbe73] text-black hover:bg-[#cba85d] rounded-lg text-xs font-bold font-cinzel uppercase tracking-widest transition-all shadow-[0_0_15px_rgba(223,190,115,0.3)]"
                    >
                        Rejoindre
                    </button>
                </div>
            </div>
        </div>
    );
}
