// Pixel da Meta. Só carrega se VITE_META_PIXEL_ID estiver definido (ID numérico).
// Sem a variável, nenhum script da Meta entra na página.

type Fbq = ((...args: unknown[]) => void) & {
    callMethod?: (...args: unknown[]) => void
    queue: unknown[]
    loaded: boolean
    version: string
    push?: Fbq
}

declare global {
    interface Window {
        fbq?: Fbq
        _fbq?: Fbq
    }
}

export function idPixelMeta(): string | null {
    const cru = import.meta.env.VITE_META_PIXEL_ID
    if (typeof cru !== 'string') return null
    const id = cru.trim()
    if (!/^\d{6,20}$/.test(id)) return null
    return id
}

export function pixelMetaAtivo(): boolean {
    return idPixelMeta() !== null
}

let iniciado = false

export function garantirPixelMeta(): void {
    const id = idPixelMeta()
    if (!id || typeof window === 'undefined') return
    if (iniciado && window.fbq) return

    if (!window.fbq) {
        const fila: Fbq = function (...args: unknown[]) {
            if (fila.callMethod) fila.callMethod(...args)
            else fila.queue.push(args)
        } as Fbq
        fila.queue = []
        fila.loaded = true
        fila.version = '2.0'
        fila.push = fila
        window.fbq = fila
        window._fbq = fila
        const script = document.createElement('script')
        script.async = true
        script.src = 'https://connect.facebook.net/en_US/fbevents.js'
        document.head.appendChild(script)
    }

    window.fbq('init', id)
    iniciado = true
}

export function rastrearPixel(evento: 'PageView' | 'Lead' | 'CompleteRegistration', params?: Record<string, unknown>): void {
    if (!idPixelMeta() || typeof window === 'undefined') return
    garantirPixelMeta()
    if (params) window.fbq?.('track', evento, params)
    else window.fbq?.('track', evento)
}
