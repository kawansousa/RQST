import React, { useEffect, useState } from 'react'
import { Zap } from 'lucide-react'

export const SplashScreen: React.FC = () => {
    const [isVisible, setIsVisible] = useState(true)
    const [isFading, setIsFading] = useState(false)

    useEffect(() => {
        // Start fade out before removing
        const fadeTimer = setTimeout(() => setIsFading(true), 2000)
        const removeTimer = setTimeout(() => setIsVisible(false), 2500)
        return () => {
            clearTimeout(fadeTimer)
            clearTimeout(removeTimer)
        }
    }, [])

    if (!isVisible) return null

    return (
        <div className={`fixed inset-0 bg-black flex items-center justify-center z-[100] transition-opacity duration-500 ${isFading ? 'opacity-0' : 'opacity-100'}`}>
            <div className="flex flex-col items-center gap-6">
                <div className="relative group">
                    <div className="absolute -inset-4 bg-white/10 blur-xl rounded-full animate-pulse transition-all duration-1000 group-hover:bg-white/20"></div>
                    <div className="w-24 h-24 bg-white rounded-2xl flex items-center justify-center shadow-[0_0_40px_rgba(255,255,255,0.1)] relative z-10 animate-[bounce_2s_infinite]">
                        <Zap size={48} className="text-black fill-black" strokeWidth={3} />
                    </div>
                </div>

                <div className="flex flex-col items-center gap-4">
                    <h1 className="text-5xl font-black tracking-tighter text-white select-none">
                        RQST
                    </h1>
                    <div className="h-1 w-24 bg-gray-800 rounded-full overflow-hidden">
                        <div className="h-full bg-white w-full origin-left animate-[grow_1.5s_ease-out]"></div>
                    </div>
                </div>

                <style>{`
                    @keyframes grow {
                        0% { transform: scaleX(0); }
                        100% { transform: scaleX(1); }
                    }
                `}</style>
            </div>
        </div>
    )
}
