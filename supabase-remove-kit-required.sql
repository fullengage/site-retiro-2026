-- Remove a obrigatoriedade de kit e camiseta na inscrição.
-- NÃO apaga colunas: kit_option, tshirt_size e tshirt_size_2 ficam por causa do histórico.
-- NÃO torna birth_date nem gender NOT NULL: há participantes antigos sem esses dados.
-- A obrigatoriedade de nascimento e sexo fica no formulário e em registrationService.ts.
-- Este arquivo NÃO foi executado por este PR. Rodar manualmente no SQL Editor quando for aprovado.

-- Como desfazer:
-- 1. Casado(a):
--      ALTER TABLE public.registrations DROP COLUMN IF EXISTS is_married;
-- 2. Voltar a exigir kit (só funciona se não houver kit_option nulo):
--      UPDATE public.registrations SET kit_option = 'Inscrição' WHERE kit_option IS NULL;
--      ALTER TABLE public.registrations ALTER COLUMN kit_option SET NOT NULL;
-- 3. Camiseta: o DROP NOT NULL abaixo não muda nada se a coluna já era anulável.
--    Para desfazer, somente se ela era NOT NULL e não houver nulos:
--      ALTER TABLE public.registrations ALTER COLUMN tshirt_size SET NOT NULL;
--      ALTER TABLE public.registrations ALTER COLUMN tshirt_size_2 SET NOT NULL;
-- 4. Se o bloco de CHECK imprimir um NOTICE, recrie o constraint com a definição impressa.
-- 5. Função antiga (a que cobra pelo nome da opção e recusa nome vazio):
--      DROP FUNCTION IF EXISTS public.submit_event_registration(jsonb, uuid, text, text, text, boolean, numeric, text, jsonb, boolean);
--    e recrie o bloco 3 de supabase-eventos-dinamicos.sql.

ALTER TABLE public.registrations ALTER COLUMN kit_option DROP NOT NULL;
ALTER TABLE public.registrations ALTER COLUMN tshirt_size DROP NOT NULL;
ALTER TABLE public.registrations ALTER COLUMN tshirt_size_2 DROP NOT NULL;

ALTER TABLE public.registrations
    ADD COLUMN IF NOT EXISTS is_married boolean;

COMMENT ON COLUMN public.registrations.is_married IS
    'É casado(a)? Gravado pelo formulário quando a coluna existe. Antes desta migração, deduz-se pelo nome do esposo(a) nas observações (texto "cônjuge:").';

-- Os scripts do repositório não criam CHECK em kit_option/tshirt.
-- Se a produção tiver um check feito à mão, remove e deixa a definição no log para desfazer.
DO $$
DECLARE
    r record;
BEGIN
    FOR r IN
        SELECT con.conname, pg_get_constraintdef(con.oid) AS def
        FROM pg_constraint con
        JOIN pg_class rel ON rel.oid = con.conrelid
        JOIN pg_namespace nsp ON nsp.oid = rel.relnamespace
        WHERE nsp.nspname = 'public'
          AND rel.relname = 'registrations'
          AND con.contype = 'c'
          AND pg_get_constraintdef(con.oid) ~* 'kit_option|tshirt_size'
    LOOP
        RAISE NOTICE '%', format(
            'CHECK removido. Para desfazer: ALTER TABLE public.registrations ADD CONSTRAINT %I %s',
            r.conname, r.def
        );
        EXECUTE format('ALTER TABLE public.registrations DROP CONSTRAINT %I', r.conname);
    END LOOP;
END $$;

-- A função nova aceita kit vazio e camiseta nula.
-- Preço: se p_kit_option bater no nome de uma opção do evento, usa o preço dela
-- (é o que o formulário novo envia: adulto ou a opção "casal").
-- Se o nome vier vazio ou não existir, usa a opção com "casal" no nome quando
-- is_married ou as observações citam o cônjuge; senão a opção individual.
-- O valor digitado no navegador (p_payment_amount) só entra se o evento não tiver opção.
DROP FUNCTION IF EXISTS public.submit_event_registration(jsonb, uuid, text, text, text, boolean, numeric, text, jsonb);

CREATE OR REPLACE FUNCTION public.submit_event_registration(
    p_participant jsonb,
    p_event_id uuid,
    p_kit_option text,
    p_tshirt_size text DEFAULT NULL,
    p_tshirt_size_2 text DEFAULT NULL,
    p_staying_on_site boolean DEFAULT false,
    p_payment_amount numeric DEFAULT 0,
    p_notes text DEFAULT NULL,
    p_children jsonb DEFAULT '[]'::jsonb,
    p_is_married boolean DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_participant_id uuid;
    v_email text := normalize_email(p_participant->>'email');
    v_phone_digits text := normalize_digits(p_participant->>'phone');
    v_cpf_digits text := normalize_digits(p_participant->>'cpf');
    v_registration_id uuid;
    v_payment_id uuid;
    v_event events%ROWTYPE;
    v_amount numeric;
    v_min_age int;
    v_birth date := NULLIF(p_participant->>'birth_date', '')::date;
    v_is_married boolean := COALESCE(p_is_married, COALESCE(p_notes, '') ILIKE '%cônjuge:%');
    v_kit text := NULLIF(btrim(COALESCE(p_kit_option, '')), '');
BEGIN
    SELECT * INTO v_event FROM events WHERE id = p_event_id;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Evento não encontrado.';
    END IF;

    IF v_kit IS NOT NULL THEN
        SELECT (k->>'price')::numeric INTO v_amount
        FROM jsonb_array_elements(COALESCE(v_event.kit_options, '[]'::jsonb)) k
        WHERE k->>'name' = v_kit
        LIMIT 1;
    END IF;

    IF v_amount IS NULL AND v_is_married THEN
        SELECT (k->>'price')::numeric INTO v_amount
        FROM jsonb_array_elements(COALESCE(v_event.kit_options, '[]'::jsonb)) k
        WHERE COALESCE(k->>'name', '') ~* 'casal'
        LIMIT 1;
    END IF;

    IF v_amount IS NULL THEN
        SELECT (k->>'price')::numeric INTO v_amount
        FROM jsonb_array_elements(COALESCE(v_event.kit_options, '[]'::jsonb)) k
        WHERE COALESCE(k->>'name', '') !~* 'casal'
        LIMIT 1;
    END IF;

    IF v_amount IS NULL THEN
        SELECT (k->>'price')::numeric INTO v_amount
        FROM jsonb_array_elements(COALESCE(v_event.kit_options, '[]'::jsonb)) k
        LIMIT 1;
    END IF;

    IF v_amount IS NULL THEN
        v_amount := COALESCE(p_payment_amount, 0);
    END IF;

    v_min_age := NULLIF(v_event.content->>'min_age', '')::int;
    IF v_min_age IS NOT NULL THEN
        IF v_birth IS NULL THEN
            RAISE EXCEPTION 'Informe sua data de nascimento.';
        END IF;
        IF v_birth > COALESCE(v_event.start_date, current_date) - make_interval(years => v_min_age) THEN
            RAISE EXCEPTION 'A inscrição é para maiores de % anos. Crianças entram como filhos do responsável.', v_min_age;
        END IF;
    END IF;

    IF v_email IS NOT NULL THEN
        SELECT id INTO v_participant_id FROM participants WHERE normalize_email(email) = v_email LIMIT 1;
    END IF;

    IF v_participant_id IS NULL AND v_phone_digits IS NOT NULL THEN
        SELECT id INTO v_participant_id FROM participants WHERE normalize_digits(phone) = v_phone_digits LIMIT 1;
    END IF;

    IF v_participant_id IS NULL AND v_cpf_digits IS NOT NULL THEN
        SELECT id INTO v_participant_id FROM participants WHERE normalize_digits(cpf) = v_cpf_digits LIMIT 1;
    END IF;

    IF v_participant_id IS NULL THEN
        INSERT INTO participants (full_name, email, phone, cpf, birth_date, gender, address, city, parish, emergency_phone)
        VALUES (
            p_participant->>'full_name', p_participant->>'email', p_participant->>'phone', p_participant->>'cpf',
            v_birth, NULLIF(p_participant->>'gender', ''),
            NULLIF(p_participant->>'address', ''), NULLIF(p_participant->>'city', ''),
            NULLIF(p_participant->>'parish', ''), NULLIF(p_participant->>'emergency_phone', '')
        ) RETURNING id INTO v_participant_id;
    ELSE
        UPDATE participants SET
            full_name = COALESCE(NULLIF(p_participant->>'full_name', ''), full_name),
            email = COALESCE(NULLIF(p_participant->>'email', ''), email),
            phone = COALESCE(NULLIF(p_participant->>'phone', ''), phone),
            cpf = COALESCE(NULLIF(p_participant->>'cpf', ''), cpf),
            birth_date = COALESCE(v_birth, birth_date),
            gender = COALESCE(NULLIF(p_participant->>'gender', ''), gender),
            address = COALESCE(NULLIF(p_participant->>'address', ''), address),
            city = COALESCE(NULLIF(p_participant->>'city', ''), city),
            parish = COALESCE(NULLIF(p_participant->>'parish', ''), parish),
            emergency_phone = COALESCE(NULLIF(p_participant->>'emergency_phone', ''), emergency_phone),
            updated_at = now()
        WHERE id = v_participant_id;
    END IF;

    IF EXISTS (SELECT 1 FROM registrations WHERE participant_id = v_participant_id AND event_id = p_event_id) THEN
        RAISE EXCEPTION 'Você já está inscrito(a) neste evento.';
    END IF;

    INSERT INTO registrations (
        participant_id, event_id, kit_option, tshirt_size, tshirt_size_2,
        staying_on_site, status, notes, children, is_married
    )
    VALUES (
        v_participant_id, p_event_id, v_kit, p_tshirt_size, p_tshirt_size_2,
        COALESCE(p_staying_on_site, false), 'Pendente',
        NULLIF(p_notes, ''), COALESCE(p_children, '[]'::jsonb), v_is_married
    )
    RETURNING id INTO v_registration_id;

    INSERT INTO payments (registration_id, amount, status, payment_method)
    VALUES (v_registration_id, v_amount, 'Pendente', 'PIX')
    RETURNING id INTO v_payment_id;

    RETURN jsonb_build_object(
        'participant_id', v_participant_id,
        'registration_id', v_registration_id,
        'payment_id', v_payment_id,
        'amount', v_amount
    );
END;
$$;

GRANT EXECUTE ON FUNCTION public.submit_event_registration(jsonb, uuid, text, text, text, boolean, numeric, text, jsonb, boolean) TO anon, authenticated;
