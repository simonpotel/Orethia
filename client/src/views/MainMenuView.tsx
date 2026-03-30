import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useGameState } from '@/hooks/useGameState';
import { game } from '@/store/gameStore';
import { AppStatus } from '@/store/stateTypes';
import { useUserProfile } from '@/store/userStore';
import { LobbyScene } from '@/components/lobby/LobbyScene';

export function MainMenuView() {
    const navigate = useNavigate();
    const [showSettings, setShowSettings] = useState(false);
    const [showProfile, setShowProfile] = useState(false);
    const [isExitingProfile, setIsExitingProfile] = useState(false);
    const [isExitingSettings, setIsExitingSettings] = useState(false);
    const [isExitingMode, setIsExitingMode] = useState(false);

    const closeProfile = () => {
        setIsExitingProfile(true);
        setTimeout(() => {
            setShowProfile(false);
            setIsExitingProfile(false);
        }, 450);
    };

    const closeSettings = () => {
        setIsExitingSettings(true);
        setTimeout(() => {
            setShowSettings(false);
            setIsExitingSettings(false);
        }, 450);
    };

    const closeMode = () => {
        setIsExitingMode(true);
        setTimeout(() => {
            setSelectedMode(null);
            setIsExitingMode(false);
        }, 450);
    };

    // Données Joueur
    const profile = useUserProfile();

    const [selectedMode, setSelectedMode] = useState<'ranked' | 'unranked' | null>(null);

    return (
        <div className="relative w-full h-screen bg-[#141311] overflow-hidden font-cinzel text-white selection:bg-[#cba85d] selection:text-black">
            
            <style dangerouslySetInnerHTML={{ __html: `
                @import url('https://fonts.googleapis.com/css2?family=Cinzel:wght@400;700;900&family=Lato:wght@300;400;700&display=swap');
                @keyframes floatUp {
                    0% { transform: translateY(0) translateX(0) scale(1); opacity: 0; }
                    10% { opacity: 0.8; }
                    90% { opacity: 0.8; }
                    100% { transform: translateY(-100vh) translateX(20px) scale(0.5); opacity: 0; }
                }
                @keyframes fadeIn { from { opacity: 0; transform: translateY(20px); } to { opacity: 1; transform: translateY(0); } }
                .animate-fade-in { animation: fadeIn 1.2s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
                .delay-200 { animation-delay: 200ms; }
                .delay-400 { animation-delay: 400ms; }
                .gold-gradient-btn {
                    background: linear-gradient(to bottom, #dfbe73, #b38e40);
                    color: black; font-weight: 900; letter-spacing: 0.3em;
                    border: 1px solid #f0d494; transition: all 0.3s ease;
                }
                .gold-gradient-btn:hover { filter: brightness(1.15); transform: scale(1.02); }
                .gold-gradient-btn:active { transform: scale(0.98); }
            `}} />

            {/* --- BACKGROUND --- */}
            <div className="absolute inset-0 z-0">
                <LobbyScene hideLogo hideUI />
            </div>

            {/* --- MAIN HUD --- */}
            <div className="relative z-10 w-full h-full flex flex-col p-8 sm:p-12">
                
                {/* HUD TOP */}
                <div className="flex justify-between items-start animate-fade-in">
                    {/* Profile Widget */}
                    <div onClick={() => setShowProfile(true)} className="flex items-center gap-5 group cursor-pointer hover:brightness-110 transition-all">
                        <div className="w-14 h-14 rounded-full border-2 border-[#dfbe73]/50 overflow-hidden bg-black/40 shadow-[0_0_20px_rgba(223,190,115,0.2)] group-hover:border-[#dfbe73] transition-colors">
                            <img src="/photos/ARRender.png" className="w-full h-full object-cover grayscale opacity-80 group-hover:opacity-100 transition-opacity" alt="Profile" />
                        </div>
                        <div className="flex flex-col">
                            <span className="text-xl font-black tracking-widest text-[#dfbe73] uppercase group-hover:text-white transition-colors">{profile.pseudo}</span>
                            <span className="text-[10px] tracking-[0.4em] text-white/40 font-bold uppercase">Niveau {profile.level}</span>
                        </div>
                    </div>

                    {/* Currency & Shop */}
                    <div className="flex items-center gap-6">
                        <div className="flex items-center gap-3 bg-black/40 px-5 py-2 border border-white/5 rounded-sm">
                            <span className="text-xl">🪙</span>
                            <span className="text-lg font-bold tracking-widest">{profile.gold}</span>
                        </div>
                        <button className="gold-gradient-btn px-6 py-2 text-[10px] rounded-sm">BOUTIQUE</button>
                    </div>
                </div>

                {/* QUICK JOIN TOP */}
                <div className="absolute top-12 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2 animate-fade-in delay-200">
                    <button onClick={() => navigate('/game')} className="gold-gradient-btn px-10 py-3 text-xs shadow-[0_0_30px_rgba(223,190,115,0.3)] hover:shadow-[0_0_50px_rgba(223,190,115,0.5)]">
                        REJOINDRE RAPIDE
                    </button>
                    <span className="text-[10px] text-white/30 tracking-[0.4em] font-bold uppercase">Entrez dans la mêlée</span>
                </div>

                {/* CENTER CONTENT */}
                <div className="flex-1 flex flex-col items-center justify-center gap-12 animate-fade-in delay-200">
                    <div className="flex flex-col items-center">
                        <img src="/Logo_title_orethia.svg" className="w-full max-w-xl drop-shadow-[0_0_30px_rgba(203,168,93,0.2)] mb-4" alt="Orethia" />
                        <span className="text-xl md:text-2xl tracking-[0.6em] text-white/60 font-light translate-x-2">SEASONS OF WAR</span>
                    </div>

                    <div className="flex flex-col gap-6 w-full max-w-sm">
                        <button onClick={() => setSelectedMode('ranked')} className="gold-gradient-btn h-16 text-sm flex items-center justify-center shadow-[0_10px_20px_rgba(179,142,64,0.2)]">
                            PARTIE CLASSÉE
                        </button>
                        <button onClick={() => setSelectedMode('unranked')} className="gold-gradient-btn h-16 text-sm flex items-center justify-center shadow-[0_10px_20px_rgba(179,142,64,0.2)]">
                            PARTIE AMICALE
                        </button>
                        
                        <div className="h-px bg-white/5 my-4" />
                        
                        <div className="grid grid-cols-2 gap-4">
                            <SecondaryAction onClick={() => setShowSettings(true)} label="PARAMÈTRES" />
                            <SecondaryAction onClick={() => { game.fullDisconnectAndReset(); navigate('/'); }} label="QUITTER" danger />
                        </div>
                    </div>
                </div>

                {/* FOOTER INFO */}
                <div className="flex justify-between items-end opacity-20 text-[9px] tracking-[0.5em] font-bold uppercase animate-fade-in delay-400">
                    <span>ALPHA v0.1.2</span>
                    <span>© {new Date().getFullYear()} ORETHIA STUDIOS</span>
                </div>
            </div>

            {/* SETTINGS OVERLAY */}
            {showSettings && (
                <div className={`fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md ${isExitingSettings ? 'animate-fade-out' : 'animate-fade-in'}`}>
                    <div className={`bg-[#1a1814] border border-[#3a352a] p-12 max-w-md w-full flex flex-col gap-8 shadow-2xl ${isExitingSettings ? 'animate-scale-out' : 'animate-scale-in'}`}>
                        <h3 className="text-2xl font-black text-[#dfbe73] tracking-[0.4em] text-center uppercase">OPTIONS</h3>
                        <div className="space-y-6">
                            <div className="flex flex-col gap-3">
                                <span className="text-[10px] text-white/40 tracking-widest font-bold">SONS & MUSIQUES</span>
                                <input type="range" className="accent-[#dfbe73] w-full h-1 bg-white/10 rounded-full appearance-none" />
                            </div>
                        </div>
                        <button onClick={closeSettings} className="gold-gradient-btn py-3 text-xs">FERMER</button>
                    </div>
                </div>
            )}

            <ActiveSessionBanner />

            {/* SOCIAL HUD */}
            <div className="fixed left-8 top-1/2 -translate-y-1/2 flex flex-col gap-8 z-20 animate-fade-in delay-400">
                <FriendsHUD friends={profile.friends} />
                <PartyHUD members={profile.party} />
            </div>

            {/* MODE SELECTION OVERLAY */}
            {selectedMode && (
                <ModeSelectionOverlay 
                    mode={selectedMode} 
                    profile={profile}
                    onClose={closeMode} 
                    isExiting={isExitingMode}
                    onStart={() => navigate('/game')}
                />
            )}

            {/* PROFILE OVERLAY */}
            {showProfile && (
                <ProfileOverlay 
                    profile={profile} 
                    onClose={closeProfile} 
                    isExiting={isExitingProfile}
                />
            )}
        </div>
    );
}

function FriendsHUD({ friends }: { friends: any[] }) {
    return (
        <div className="bg-black/40 backdrop-blur-md border border-white/5 p-4 rounded-sm flex flex-col gap-4 w-48 shadow-2xl">
            <div className="flex justify-between items-center border-b border-white/10 pb-2">
                <span className="text-[10px] text-[#dfbe73] tracking-widest font-black uppercase">Amis</span>
                <span className="text-[8px] text-white/40">{friends.filter(f => f.status !== 'offline').length}/{friends.length}</span>
            </div>
            <div className="flex flex-col gap-3 max-h-64 overflow-y-auto pr-2 custom-scrollbar">
                {friends.map((friend, i) => (
                    <div key={i} className="flex items-center gap-3 group cursor-pointer">
                        <div className={`w-2 h-2 rounded-full ${friend.status === 'online' ? 'bg-green-500 shadow-[0_0_10px_rgba(34,197,94,0.5)]' : friend.status === 'ingame' ? 'bg-blue-500 shadow-[0_0_10px_rgba(59,130,246,0.5)]' : 'bg-white/10'}`} />
                        <div className="flex flex-col">
                            <span className="text-[10px] font-bold group-hover:text-[#dfbe73] transition-colors">{friend.pseudo}</span>
                            <span className="text-[7px] text-white/30 uppercase tracking-[0.2em]">Nv. {friend.level} • {friend.status === 'ingame' ? 'En combat' : friend.status}</span>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}

function PartyHUD({ members }: { members: any[] }) {
    return (
        <div className="bg-[#dfbe73]/5 backdrop-blur-md border border-[#dfbe73]/20 p-4 rounded-sm flex flex-col gap-4 w-48 shadow-2xl">
            <span className="text-[10px] text-[#dfbe73] tracking-widest font-black uppercase border-b border-[#dfbe73]/10 pb-2">Groupe</span>
            <div className="flex flex-col gap-3">
                {members.map((member, i) => (
                    <div key={i} className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full border border-[#dfbe73]/30 bg-black/40 overflow-hidden relative">
                            <img src="/photos/ARRender.png" className="w-full h-full object-cover grayscale opacity-60" alt="" />
                            {member.isLeader && <span className="absolute bottom-0 right-0 text-[8px]">👑</span>}
                        </div>
                        <span className="text-[10px] font-bold">{member.pseudo}</span>
                    </div>
                ))}
                {members.length < 4 && (
                    <button className="border border-dashed border-[#dfbe73]/20 py-2 text-[8px] text-white/20 hover:text-[#dfbe73] hover:border-[#dfbe73]/40 transition-all uppercase tracking-widest font-bold mt-1">
                        + Inviter
                    </button>
                )}
            </div>
        </div>
    );
}

function ModeSelectionOverlay({ mode, profile, onClose, onStart, isExiting }: { mode: 'ranked' | 'unranked', profile: any, onClose: () => void, onStart: () => void, isExiting: boolean }) {
    const isRanked = mode === 'ranked';
    
    return (
        <div className={`fixed inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-xl ${isExiting ? 'animate-fade-out' : 'animate-fade-in'}`}>
            <div className={`max-w-4xl w-full flex flex-col gap-8 p-12 ${isExiting ? 'animate-slide-out-down' : 'animate-slide-in-up'}`}>
                
                {/* Header */}
                <div className="flex justify-between items-end border-b border-[#dfbe73]/20 pb-6">
                    <div className="flex flex-col">
                        <span className="text-[10px] text-[#dfbe73] tracking-[0.5em] font-black uppercase mb-1">Sélection de mode</span>
                        <h2 className="text-4xl font-black tracking-[0.2em] uppercase">{isRanked ? 'Partie Classée' : 'Partie Amicale'}</h2>
                    </div>
                    <button onClick={onClose} className="text-white/30 hover:text-white text-xs tracking-widest font-bold uppercase transition-colors">Retour</button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
                    {/* Left: Progression */}
                    <div className="flex flex-col gap-8 bg-[#1a1814] border border-[#3a352a] p-8 relative overflow-hidden">
                        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-[#dfbe73]/50 to-transparent" />
                        
                        <div className="flex flex-col items-center gap-4">
                            <div className="text-6xl mb-2">{profile.rankBadge}</div>
                            <h3 className="text-xl font-black text-[#dfbe73] tracking-widest uppercase">{profile.rank}</h3>
                            <div className="flex flex-col items-center gap-1">
                                <span className="text-3xl font-black tracking-widest">{profile.mmr} MMR</span>
                                {isRanked && (
                                    <span className="text-[10px] text-white/40 tracking-widest font-bold uppercase">
                                        -{profile.nextRankMMR - profile.mmr} MMR avant le prochain rang
                                    </span>
                                )}
                            </div>
                        </div>

                        {/* Progress Bar */}
                        {isRanked && (
                            <div className="w-full space-y-2">
                                <div className="flex justify-between text-[8px] font-black tracking-widest text-[#dfbe73]/60 uppercase">
                                    <span>Bronze</span>
                                    <span>Argent</span>
                                    <span>Or</span>
                                </div>
                                <div className="h-1.5 w-full bg-white/5 rounded-full overflow-hidden border border-white/5 p-[1px]">
                                    <div 
                                        className="h-full bg-gradient-to-r from-[#b38e40] to-[#dfbe73] rounded-full shadow-[0_0_10px_rgba(223,190,115,0.5)] transition-all duration-1000"
                                        style={{ width: `${(profile.mmr / 2000) * 100}%` }}
                                    />
                                </div>
                            </div>
                        )}

                        <div className="grid grid-cols-3 gap-4 mt-4">
                            <div className="flex flex-col items-center p-3 bg-black/40 border border-white/5">
                                <span className="text-[8px] text-white/30 font-bold uppercase mb-1">Victoires</span>
                                <span className="text-lg font-black text-green-500/80">42</span>
                            </div>
                            <div className="flex flex-col items-center p-3 bg-black/40 border border-white/5">
                                <span className="text-[8px] text-white/30 font-bold uppercase mb-1">Défaites</span>
                                <span className="text-lg font-black text-red-500/80">18</span>
                            </div>
                            <div className="flex flex-col items-center p-3 bg-black/40 border border-white/5">
                                <span className="text-[8px] text-white/30 font-bold uppercase mb-1">Ratio</span>
                                <span className="text-lg font-black text-[#dfbe73]">2.3</span>
                            </div>
                        </div>
                    </div>

                    {/* Right: Leaderboard / Info */}
                    <div className="flex flex-col gap-6">
                        {isRanked ? (
                            <div className="bg-[#1a1814] border border-[#3a352a] p-8 flex flex-col gap-6">
                                <h4 className="text-xs font-black text-[#dfbe73] tracking-[0.3em] uppercase border-b border-white/5 pb-3">Classement Actuel</h4>
                                <div className="flex flex-col gap-4">
                                    {profile.topPlayers.map((player: any, i: number) => (
                                        <div key={i} className={`flex justify-between items-center p-3 border ${player.pseudo === profile.pseudo ? 'border-[#dfbe73]/30 bg-[#dfbe73]/5' : 'border-white/5 bg-black/20'} transition-all hover:border-[#dfbe73]/20`}>
                                            <div className="flex items-center gap-4">
                                                <span className={`text-xs font-black ${i === 0 ? 'text-yellow-500' : i === 1 ? 'text-slate-400' : i === 2 ? 'text-amber-700' : 'text-white/20'}`}>#{i + 1}</span>
                                                <span className="text-xs font-bold tracking-widest">{player.pseudo}</span>
                                            </div>
                                            <div className="flex items-center gap-4">
                                                <span className="text-[8px] text-white/40 uppercase font-black">{player.rank}</span>
                                                <span className="text-xs font-black text-[#dfbe73]">{player.mmr}</span>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        ) : (
                            <div className="bg-[#1a1814] border border-[#3a352a] p-8 flex flex-col gap-6">
                                <h4 className="text-xs font-black text-[#dfbe73] tracking-[0.3em] uppercase border-b border-white/5 pb-3">Mode Amical</h4>
                                <p className="text-xs text-white/40 leading-loose tracking-wide">
                                    Le mode amical vous permet de tester vos stratégies sans affecter votre classement. 
                                    Affrontez d'autres joueurs dans des conditions réelles pour parfaire votre art de la guerre.
                                </p>
                                <div className="space-y-4 pt-4">
                                    <div className="flex gap-4 items-center">
                                        <div className="w-10 h-10 bg-[#dfbe73]/10 flex items-center justify-center text-xl">🛡️</div>
                                        <div className="flex flex-col">
                                            <span className="text-[10px] font-black uppercase">Entrainement Sûr</span>
                                            <span className="text-[8px] text-white/30 uppercase font-bold">Aucune perte de MMR</span>
                                        </div>
                                    </div>
                                    <div className="flex gap-4 items-center">
                                        <div className="w-10 h-10 bg-[#dfbe73]/10 flex items-center justify-center text-xl">⚔️</div>
                                        <div className="flex flex-col">
                                            <span className="text-[10px] font-black uppercase">Matchmaking Rapide</span>
                                            <span className="text-[8px] text-white/30 uppercase font-bold">Adversaires de votre niveau</span>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}

                        <button onClick={onStart} className="gold-gradient-btn w-full h-16 text-sm flex items-center justify-center shadow-[0_10px_30px_rgba(223,190,115,0.2)]">
                            REJOINDRE LA PARTIE
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}


function SecondaryAction({ label, onClick, danger }: { label: string, onClick: () => void, danger?: boolean }) {
    return (
        <button onClick={onClick} className={`py-2 text-[10px] tracking-[0.3em] font-bold border-b border-transparent transition-all uppercase ${danger ? 'text-red-500/50 hover:text-red-500 hover:border-red-500/20' : 'text-white/30 hover:text-white hover:border-white/10'}`}>
            {label}
        </button>
    );
}

function ActiveSessionBanner() {
    const navigate = useNavigate();
    const status = useGameState(s => s.status);
    const lobbyId = useGameState(s => s.multiplayer?.lobbyId);
    if (status !== AppStatus.IN_LOBBY) return null;

    return (
        <div className="fixed bottom-10 right-10 z-50 animate-fade-in shadow-2xl overflow-hidden group">
            <div className="bg-[#1a1814] border border-[#dfbe73]/30 p-6 flex flex-col gap-4 min-w-[300px] backdrop-blur-xl">
                <div className="absolute inset-0 bg-[#dfbe73]/5 group-hover:bg-[#dfbe73]/10 transition-colors" />
                <div className="relative z-10">
                    <span className="text-[9px] text-[#dfbe73] tracking-[0.4em] font-black uppercase">Session Active</span>
                    <h4 className="text-white font-bold tracking-widest">ROYAUME #{lobbyId}</h4>
                    <div className="flex gap-4 mt-4">
                        <button onClick={() => game.fullDisconnectAndReset()} className="text-[9px] text-white/30 hover:text-white tracking-widest font-bold uppercase transition-colors">ABANDONNER</button>
                        <button onClick={() => navigate('/game')} className="gold-gradient-btn px-6 py-2 text-[9px]">REJOINDRE</button>
                    </div>
                </div>
            </div>
        </div>
    );
}
function ProfileOverlay({ profile, onClose, isExiting }: { profile: any, onClose: () => void, isExiting: boolean }) {
    return (
        <div className={`fixed inset-0 z-[60] flex items-center justify-center bg-black/90 backdrop-blur-2xl font-cinzel ${isExiting ? 'animate-fade-out' : 'animate-fade-in'}`}>
            <div className={`max-w-5xl w-full h-[85vh] flex bg-[#1a1814] border border-[#dfbe73]/20 shadow-[0_0_100px_rgba(0,0,0,0.8)] relative overflow-hidden rounded-sm ${isExiting ? 'animate-scale-out' : 'animate-scale-in'}`}>
                
                {/* Close Button */}
                <button onClick={onClose} className="absolute top-8 right-8 z-10 text-white/40 hover:text-white transition-colors group">
                    <span className="text-[10px] tracking-[0.3em] font-black uppercase">Fermer</span>
                </button>

                {/* Left Panel: Identity & Stats */}
                <div className="w-1/3 border-r border-white/5 p-12 flex flex-col gap-12 bg-black/20">
                    <div className="flex flex-col items-center text-center gap-6">
                        <div className="w-32 h-32 rounded-full border-4 border-[#dfbe73]/30 overflow-hidden shadow-2xl relative">
                            <img src="/photos/ARRender.png" className="w-full h-full object-cover" alt="Avatar" />
                            <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                        </div>
                        <div className="space-y-1">
                            <h2 className="text-4xl font-black tracking-widest text-[#dfbe73] uppercase">{profile.pseudo}</h2>
                            <p className="text-[10px] text-white/40 tracking-[0.5em] font-bold uppercase">Maître de Guerre</p>
                        </div>
                        <div className="flex flex-col items-center gap-2 w-full">
                            <div className="flex justify-between w-full text-[9px] font-black tracking-widest text-[#dfbe73]/60 uppercase">
                                <span>Niveau {profile.level}</span>
                                <span>85%</span>
                            </div>
                            <div className="h-1 w-full bg-white/5 rounded-full overflow-hidden">
                                <div className="h-full bg-gradient-to-r from-[#dfbe73] to-[#dfbe73]/20 w-[85%] shadow-[0_0_10px_rgba(223,190,115,0.3)]" />
                            </div>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4">
                        <StatItem label="Parties Jouées" value={profile.stats.gamesPlayed} />
                        <div className="grid grid-cols-2 gap-4">
                            <StatItem label="Victoires" value={profile.stats.wins} color="text-green-500" />
                            <StatItem label="Défaites" value={profile.stats.losses} color="text-red-500" />
                        </div>
                        <StatItem label="Taux de Victoire" value={profile.stats.winRate} prominent />
                    </div>

                    <div className="mt-auto flex flex-col items-center gap-2">
                        <div className="text-5xl">{profile.rankBadge}</div>
                        <span className="text-xs font-black tracking-widest text-[#dfbe73] uppercase">{profile.rank}</span>
                        <span className="text-lg font-black tracking-[0.2em]">{profile.mmr} MMR</span>
                    </div>
                </div>

                {/* Right Panel: Content */}
                <div className="flex-1 p-12 overflow-y-auto custom-scrollbar flex flex-col gap-12">
                    
                    {/* Recent Activity */}
                    <section className="space-y-6">
                        <h3 className="text-xs font-black text-[#dfbe73] tracking-[0.4em] uppercase border-b border-white/5 pb-3">Activité Récente</h3>
                        <div className="space-y-4">
                            {profile.recentActivity.map((activity: any, i: number) => (
                                <div key={i} className="flex justify-between items-center p-4 bg-white/5 border border-white/5 hover:bg-white/[0.08] transition-all group">
                                    <div className="flex items-center gap-4">
                                        <ActivityIcon type={activity.type} />
                                        <span className="text-xs font-bold tracking-wide group-hover:text-[#dfbe73] transition-colors">{activity.text}</span>
                                    </div>
                                    <span className="text-[8px] text-white/20 uppercase font-black">{activity.date}</span>
                                </div>
                            ))}
                        </div>
                    </section>

                    {/* Achievements */}
                    <section className="space-y-6">
                        <h3 className="text-xs font-black text-[#dfbe73] tracking-[0.4em] uppercase border-b border-white/5 pb-3">Hauts Faits</h3>
                        <div className="grid grid-cols-2 gap-4">
                            {profile.achievements.map((achievement: any, i: number) => (
                                <div key={i} className={`flex items-center gap-4 p-4 ${achievement.date ? 'bg-[#dfbe73]/5 border-[#dfbe73]/20' : 'bg-black/20 border-white/5 opacity-40'} border`}>
                                    <div className="text-3xl">{achievement.icon}</div>
                                    <div className="flex flex-col">
                                        <span className="text-[10px] font-black uppercase tracking-widest group-hover:text-[#dfbe73]">{achievement.name}</span>
                                        <span className="text-[8px] text-white/40 tracking-tight leading-tight">{achievement.description}</span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </section>

                </div>
            </div>
        </div>
    );
}

function StatItem({ label, value, color = "text-white", prominent = false }: { label: string, value: any, color?: string, prominent?: boolean }) {
    return (
        <div className={`p-4 bg-black/40 border border-white/5 flex flex-col items-center gap-1 ${prominent ? 'border-[#dfbe73]/20 bg-[#dfbe73]/5' : ''}`}>
            <span className="text-[8px] text-white/30 font-black uppercase tracking-widest">{label}</span>
            <span className={`${prominent ? 'text-2xl' : 'text-lg'} font-black ${color} tracking-widest`}>{value}</span>
        </div>
    );
}

function ActivityIcon({ type }: { type: string }) {
    switch (type) {
        case 'victory': return <span className="text-green-500">🏆</span>;
        case 'defeat': return <span className="text-red-500">💀</span>;
        case 'achievement': return <span className="text-yellow-500">✨</span>;
        case 'level_up': return <span className="text-blue-500">⚡</span>;
        default: return null;
    }
}
