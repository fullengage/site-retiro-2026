import { useEffect, useRef, useState, type ChangeEvent } from 'react'
import { brToIso, isoToBr, maskBirthDate } from '../lib/birthDatePtBr'

type Props = {
    id?: string
    name?: string
    value: string
    required?: boolean
    className?: string
    onChange: (event: ChangeEvent<HTMLInputElement>) => void
}

// Campo de data em pt-BR. `value` e o onChange continuam em YYYY-MM-DD, como o input type="date".
export const BirthDateInput = ({ id, name, value, required, className, onChange }: Props) => {
    const ref = useRef<HTMLInputElement>(null)
    const focused = useRef(false)
    const [text, setText] = useState(() => isoToBr(value))

    useEffect(() => {
        if (!focused.current) setText(isoToBr(value))
    }, [value])

    const emit = (nextText: string) => {
        const masked = maskBirthDate(nextText)
        const iso = brToIso(masked)
        setText(masked)
        ref.current?.setCustomValidity(!masked || iso ? '' : 'Informe a data no formato dd/mm/aaaa.')
        onChange({
            target: { name: name ?? '', value: iso, type: 'text' }
        } as ChangeEvent<HTMLInputElement>)
    }

    return (
        <input
            ref={ref}
            id={id}
            name={name}
            type="text"
            inputMode="numeric"
            autoComplete="bday"
            lang="pt-BR"
            placeholder="dd/mm/aaaa"
            maxLength={10}
            pattern="\d{2}/\d{2}/\d{4}"
            title="Data no formato dd/mm/aaaa"
            required={required}
            value={text}
            onFocus={() => { focused.current = true }}
            onBlur={() => { focused.current = false }}
            onChange={e => emit(e.target.value)}
            className={className}
        />
    )
}
