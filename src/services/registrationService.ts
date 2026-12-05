import { supabase } from '../lib/supabase'
import { Participant, RegistrationChild, RegistrationDetailed } from '../types/database'
import { Atribuicao, formatarNotaAtribuicao } from '../lib/attribution'

export interface SubmitRegistrationParams {
    participantData: Partial<Participant>
    eventId: string
    kitOption: string
    tshirtSize?: string
    tshirtSize2?: string
    stayingOnSite?: boolean
    paymentAmount: number
    notes?: string
    children?: RegistrationChild[]
    atribuicao?: Atribuicao
}

function assinaturaAntiga(error: { code?: string; message?: string; details?: string } | null): boolean {
    if (!error) return false
    const texto = `${error.code || ''} ${error.message || ''} ${error.details || ''}`
    return /PGRST202/i.test(texto) || /could not find the function/i.test(texto) || /schema cache/i.test(texto)
}

export async function createEventRegistration(params: SubmitRegistrationParams) {
    const participante = {
        full_name: params.participantData.full_name?.trim(),
        email: params.participantData.email?.trim().toLowerCase() || null,
        phone: params.participantData.phone?.trim() || null,
        cpf: params.participantData.cpf?.trim() || null,
        birth_date: params.participantData.birth_date || null,
        gender: params.participantData.gender || null,
        address: params.participantData.address || null,
        city: params.participantData.city || null,
        parish: params.participantData.parish || null,
        emergency_phone: params.participantData.emergency_phone || null
    }
    const atribuicao = params.atribuicao
    const base = {
        p_participant: participante,
        p_event_id: params.eventId,
        p_kit_option: params.kitOption,
        p_tshirt_size: params.tshirtSize || null,
        p_tshirt_size_2: params.tshirtSize2 || null,
        p_staying_on_site: params.stayingOnSite || false,
        p_payment_amount: params.paymentAmount,
        p_notes: params.notes || null,
        p_children: params.children || []
    }

    let { data, error } = await supabase.rpc('submit_event_registration', {
        ...base,
        p_origem: atribuicao?.origem || null,
        p_utm_source: atribuicao?.utmSource || null,
        p_utm_medium: atribuicao?.utmMedium || null,
        p_utm_campaign: atribuicao?.utmCampaign || null,
        p_fbclid: atribuicao?.fbclid || null,
        p_como_conheceu: atribuicao?.comoConheceu || null
    })

    // Banco ainda sem a migração: repete a chamada antiga e deixa a origem nas observações.
    if (error && assinaturaAntiga(error)) {
        const nota = [params.notes, atribuicao ? formatarNotaAtribuicao(atribuicao) : null].filter(Boolean).join('\n')
        const tentativa = await supabase.rpc('submit_event_registration', {
            ...base,
            p_notes: nota || null
        })
        data = tentativa.data
        error = tentativa.error
    }

    if (error) {
        console.error('Erro ao criar inscrição:', error)
        throw error
    }

    return {
        participant: {
            id: data.participant_id,
            full_name: params.participantData.full_name,
            email: params.participantData.email,
            phone: params.participantData.phone
        },
        registration: { id: data.registration_id },
        payment: { id: data.payment_id, amount: data.amount ?? params.paymentAmount, status: 'Pendente' }
    }
}

export async function uploadReceiptAndLinkPayment(params: {
    registrationId: string
    paymentId?: string
    file: File
    emailOrPhone: string
    eventSlug?: string
}): Promise<string> {
    const fileExt = params.file.name.split('.').pop()
    const cleanId = params.emailOrPhone.replace(/[^a-zA-Z0-9]/g, '_')
    const folder = params.eventSlug || 'adonai-2026'
    const fileName = `${folder}/${Date.now()}_${cleanId}.${fileExt}`

    const { error: uploadError } = await supabase.storage
        .from('pagamentos')
        .upload(fileName, params.file, {
            cacheControl: '3600',
            upsert: false
        })

    if (uploadError) {
        console.error('Erro no upload do comprovante:', uploadError)
        throw new Error('Falha no upload do arquivo. Tente novamente ou envie via WhatsApp.')
    }

    const { data: { publicUrl } } = supabase.storage
        .from('pagamentos')
        .getPublicUrl(fileName)

    const { error: linkError } = await supabase.rpc('link_payment_receipt', {
        p_registration_id: params.registrationId,
        p_receipt_url: publicUrl
    })

    if (linkError) {
        console.error('Erro ao vincular comprovante à inscrição:', linkError)
    }

    return publicUrl
}

export async function fetchAllDetailedRegistrations(eventSlug?: string): Promise<RegistrationDetailed[]> {
    try {
        let query = supabase
            .from('registrations')
            .select('*, participant:participants(*), event:events(*), payment:payments(*)')
            .order('created_at', { ascending: false })

        if (eventSlug && eventSlug !== 'all') {
            const { data: evt } = await supabase.from('events').select('id').eq('slug', eventSlug).maybeSingle()
            if (!evt) return []
            query = query.eq('event_id', evt.id)
        }

        const { data, error } = await query

        if (error || !data) {
            console.error('Erro ao carregar inscrições:', error)
            return []
        }

        return data.map((reg: any) => {
            const rawPayment = Array.isArray(reg.payment) ? reg.payment[0] : reg.payment
            const rawParticipant = Array.isArray(reg.participant) ? reg.participant[0] : reg.participant
            const rawEvent = Array.isArray(reg.event) ? reg.event[0] : reg.event

            return {
                id: reg.id,
                created_at: reg.created_at,
                kit_option: reg.kit_option || 'Kit Inscrição',
                tshirt_size: reg.tshirt_size,
                tshirt_size_2: reg.tshirt_size_2,
                staying_on_site: reg.staying_on_site || false,
                assigned_angel: reg.assigned_angel,
                status: reg.status,
                notes: reg.notes,
                children: Array.isArray(reg.children) ? reg.children : [],
                origem: reg.origem || null,
                utm_source: reg.utm_source || null,
                utm_medium: reg.utm_medium || null,
                utm_campaign: reg.utm_campaign || null,
                fbclid: reg.fbclid || null,
                como_conheceu: reg.como_conheceu || null,
                participant: rawParticipant ? {
                    id: rawParticipant.id || '',
                    full_name: rawParticipant.full_name || rawParticipant.name || 'Participante',
                    email: rawParticipant.email || '',
                    phone: rawParticipant.phone || rawParticipant.whatsapp || '',
                    cpf: rawParticipant.cpf || '',
                    birth_date: rawParticipant.birth_date || null,
                    gender: rawParticipant.gender || null,
                    address: rawParticipant.address || '',
                    city: rawParticipant.city || '',
                    parish: rawParticipant.parish || '',
                    emergency_phone: rawParticipant.emergency_phone || ''
                } : {
                    id: '',
                    full_name: 'Participante',
                    email: '',
                    phone: '',
                    cpf: '',
                    birth_date: null,
                    gender: null,
                    address: '',
                    city: '',
                    parish: '',
                    emergency_phone: ''
                },
                event: {
                    ...rawEvent,
                    kit_options: Array.isArray(rawEvent?.kit_options) ? rawEvent.kit_options : [],
                    pix_info: rawEvent?.pix_info || {}
                },
                payment: rawPayment ? {
                    id: rawPayment.id,
                    registration_id: reg.id,
                    amount: Number(rawPayment.amount) || 0,
                    status: (rawPayment.status === 'confirmed' || rawPayment.status === 'Pago' || reg.status === 'Confirmada')
                        ? 'Pago'
                        : (rawPayment.status === 'rejected' || rawPayment.status === 'Cancelado')
                            ? 'Cancelado'
                            : 'Pendente',
                    payment_method: rawPayment.payment_method || 'PIX',
                    payment_receipt_url: rawPayment.payment_receipt_url,
                    paid_at: rawPayment.paid_at
                } : null
            }
        })
    } catch (err) {
        console.error('Erro ao buscar inscrições:', err)
        return []
    }
}

export async function updatePaymentAndRegistrationStatus(params: {
    registrationId: string
    paymentStatus: 'Pendente' | 'Pago' | 'Cancelado'
}) {
    const { error: paymentError } = await supabase
        .from('payments')
        .update({ status: params.paymentStatus, paid_at: params.paymentStatus === 'Pago' ? new Date().toISOString() : null })
        .eq('registration_id', params.registrationId)

    if (paymentError) {
        console.error('Erro ao atualizar pagamento:', paymentError)
        throw paymentError
    }

    const { data, error } = await supabase
        .from('registrations')
        .update({ status: params.paymentStatus === 'Pago' ? 'Confirmada' : 'Pendente' })
        .eq('id', params.registrationId)
        .select()
        .single()

    if (error) {
        console.error('Erro ao atualizar status da inscrição:', error)
        throw error
    }

    return data
}

export async function updateRegistrationAngel(registrationId: string, angelName: string | null) {
    const { data, error } = await supabase
        .from('registrations')
        .update({ assigned_angel: angelName ? angelName.trim() : null })
        .eq('id', registrationId)
        .select()
        .single()

    if (error) {
        console.error('Erro ao atribuir anjo:', error)
        throw error
    }

    return data
}

export async function updateBulkRegistrationAngel(registrationIds: string[], angelName: string | null) {
    if (!registrationIds || registrationIds.length === 0) return

    const { data, error } = await supabase
        .from('registrations')
        .update({ assigned_angel: angelName ? angelName.trim() : null })
        .in('id', registrationIds)

    if (error) {
        console.error('Erro ao atribuir anjo em lote:', error)
        throw error
    }

    return data
}

export async function fetchRegisteredAngels(): Promise<string[]> {
    try {
        const { data } = await supabase
            .from('settings')
            .select('value')
            .eq('key', 'registered_angels')
            .maybeSingle()

        if (data?.value) {
            try {
                const parsed = typeof data.value === 'string' ? JSON.parse(data.value) : data.value
                if (Array.isArray(parsed) && parsed.length > 0) {
                    return parsed.filter(Boolean).sort()
                }
            } catch {
                // fallback
            }
        }

        // Fallback: busca de todas as inscrições existentes
        const { data: regAngels } = await supabase
            .from('registrations')
            .select('assigned_angel')

        const unique = Array.from(
            new Set((regAngels || []).map(r => r.assigned_angel?.trim()).filter(Boolean))
        ).sort() as string[]

        return unique.length > 0 ? unique : [
            'Cassiano', 'Duda', 'Eduardo', 'Felipe', 'Gabi', 'Gabriel',
            'Isa', 'Izabella', 'João V', 'Julia', 'Léo', 'Mabel',
            'Maria Fernanda', 'Maria Laura', 'Marie', 'Marina', 'Matheus',
            'Rabachin', 'Rafa', 'Sophia', 'Varini', 'Vini'
        ]
    } catch (err) {
        console.error('Erro ao buscar lista de anjos:', err)
        return []
    }
}

export async function saveRegisteredAngels(angels: string[]): Promise<boolean> {
    try {
        const cleanList = Array.from(new Set(angels.map(a => a.trim()).filter(Boolean))).sort()
        const { error } = await supabase
            .from('settings')
            .upsert({
                key: 'registered_angels',
                value: JSON.stringify(cleanList),
                updated_at: new Date().toISOString()
            })

        if (error) throw error
        return true
    } catch (err) {
        console.error('Erro ao salvar anjos:', err)
        return false
    }
}

export async function renameAngel(oldName: string, newName: string, eventId?: string) {
    const trimmedOld = oldName.trim()
    const trimmedNew = newName.trim()
    if (!trimmedOld || !trimmedNew || trimmedOld === trimmedNew) return

    // 1. Atualiza registros no banco
    let query = supabase
        .from('registrations')
        .update({ assigned_angel: trimmedNew })
        .eq('assigned_angel', trimmedOld)

    if (eventId) {
        query = query.eq('event_id', eventId)
    }

    const { error } = await query
    if (error) throw error

    // 2. Atualiza a lista em settings
    const angels = await fetchRegisteredAngels()
    const updated = angels.map(a => (a === trimmedOld ? trimmedNew : a))
    if (!updated.includes(trimmedNew)) {
        updated.push(trimmedNew)
    }
    await saveRegisteredAngels(updated)
}

export async function deleteRegistrationCascade(registrationId: string) {
    const { error } = await supabase
        .from('registrations')
        .delete()
        .eq('id', registrationId)

    if (error) {
        console.error('Erro ao excluir inscrição:', error)
        throw error
    }
}

export interface AdminEnrollParticipantParams {
    participantId: string
    eventId: string
    kitOption: string
    paymentAmount: number
    paymentStatus?: 'Pendente' | 'Pago'
    stayingOnSite?: boolean
    tshirtSize?: string
    tshirtSize2?: string
    assignedAngel?: string
    notes?: string
}

export async function adminEnrollParticipantInEvent(params: AdminEnrollParticipantParams) {
    try {
        // 1. Verifica se o participante já está no evento
        const { data: existing } = await supabase
            .from('registrations')
            .select('id')
            .eq('participant_id', params.participantId)
            .eq('event_id', params.eventId)
            .maybeSingle()

        if (existing) {
            throw new Error('Este participante já está inscrito neste retiro.')
        }

        const regStatus = params.paymentStatus === 'Pago' ? 'Confirmada' : 'Pendente'

        // 2. Insere a inscrição
        const { data: reg, error: regError } = await supabase
            .from('registrations')
            .insert({
                participant_id: params.participantId,
                event_id: params.eventId,
                kit_option: params.kitOption,
                tshirt_size: params.tshirtSize || null,
                tshirt_size_2: params.tshirtSize2 || null,
                staying_on_site: params.stayingOnSite || false,
                assigned_angel: params.assignedAngel || null,
                status: regStatus,
                notes: params.notes || null
            })
            .select()
            .single()

        if (regError || !reg) {
            console.error('Erro ao inscrever participante:', regError)
            throw regError || new Error('Falha ao criar inscrição.')
        }

        // 3. Insere o pagamento
        const { data: pay, error: payError } = await supabase
            .from('payments')
            .insert({
                registration_id: reg.id,
                amount: params.paymentAmount,
                status: params.paymentStatus || 'Pendente',
                payment_method: 'PIX',
                paid_at: params.paymentStatus === 'Pago' ? new Date().toISOString() : null
            })
            .select()
            .single()

        if (payError) {
            console.error('Erro ao criar pagamento da inscrição:', payError)
        }

        return { registration: reg, payment: pay }
    } catch (err) {
        console.error('Erro ao inscrever participante:', err)
        throw err
    }
}

export async function transferRegistrationEvent(params: {
    registrationId: string
    targetEventId: string
    kitOption?: string
}) {
    const { data, error } = await supabase
        .from('registrations')
        .update({
            event_id: params.targetEventId,
            ...(params.kitOption ? { kit_option: params.kitOption } : {})
        })
        .eq('id', params.registrationId)
        .select('*, event:events(*)')
        .single()

    if (error) {
        console.error('Erro ao transferir inscrição de evento:', error)
        throw error
    }

    return data
}
