// A tela mostra dd/mm/aaaa. O valor que segue para o formulário (e para o banco) continua YYYY-MM-DD.

export const isoToBr = (iso: string): string => {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso)
    return match ? `${match[3]}/${match[2]}/${match[1]}` : ''
}

export const maskBirthDate = (raw: string): string => {
    const trimmed = raw.trim()
    const iso = /^(\d{4})-(\d{2})-(\d{2})/.exec(trimmed)
    if (iso) return `${iso[3]}/${iso[2]}/${iso[1]}`
    const digits = trimmed.replace(/\D/g, '').slice(0, 8)
    const parts = [digits.slice(0, 2), digits.slice(2, 4), digits.slice(4, 8)].filter(Boolean)
    return parts.join('/')
}

// Vazio ou incompleto vira ''. Só uma data de calendário real vira ISO.
export const brToIso = (text: string): string => {
    const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(text)
    if (!match) return ''
    const day = Number(match[1])
    const month = Number(match[2])
    const year = Number(match[3])
    const date = new Date(year, month - 1, day)
    if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) return ''
    return `${match[3]}-${match[2]}-${match[1]}`
}

export const BIRTH_DATE_INVALID_MESSAGE = 'Informe a data no formato dd/mm/aaaa.'

// Vazio é válido (o required do formulário cobre a obrigatoriedade). Data incompleta ou impossível não.
export const birthDateValidityMessage = (text: string): string =>
    !text || brToIso(text) ? '' : BIRTH_DATE_INVALID_MESSAGE
