import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import type { QualityTier } from './types'

/**
 * Monitora FPS dentro do Canvas R3F e rebaixa qualidade automaticamente se < 24fps por > 2.5s.
 * Fica fora de useAdaptiveQuality para o three não entrar no primeiro carregamento da home.
 */
export function useFpsMonitor(
    quality: QualityTier,
    onDegrade: () => void,
    enabled: boolean
) {
    const framesRef = useRef(0)
    const elapsedRef = useRef(0)
    const lowStreakRef = useRef(0)

    useFrame((_, dt) => {
        if (!enabled || quality === 'low') return
        // Ignora spikes isolados de troca de aba
        if (dt > 0.25) return

        framesRef.current += 1
        elapsedRef.current += dt

        if (elapsedRef.current >= 1.25) {
            const fps = framesRef.current / elapsedRef.current
            framesRef.current = 0
            elapsedRef.current = 0

            if (fps < 24) {
                lowStreakRef.current += 1
                if (lowStreakRef.current >= 2) {
                    lowStreakRef.current = 0
                    onDegrade()
                }
            } else {
                lowStreakRef.current = 0
            }
        }
    })
}
