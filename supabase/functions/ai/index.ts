// Edge Function POST /ai (Deno). Enveloppe mince : auth, abonnement, quota, puis Gemini.
// La clé Gemini (GEMINI_API_KEY) et la clé service role n'existent qu'ici, en secrets.
import { createClient } from 'npm:@supabase/supabase-js@2'
import { decide, runAfterConsume, parseAiRequest, rejected, todayUtc, type AiAction } from './quota.ts'
import { buildGeminiBody, geminiText, offerText, originalCv, sourceText } from './prompts.ts'
import { validateOutput } from './validate.ts'

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, content-type, apikey, x-client-info',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } })

/** Appel Gemini (generateContent, JSON strict). Lève si la réponse est absente ou invalide : runAfterConsume rend alors l'unité. */
export async function callGemini(action: AiAction, input: unknown): Promise<unknown> {
  const model = Deno.env.get('GEMINI_MODEL') ?? 'gemini-3.5-flash-lite'
  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': Deno.env.get('GEMINI_API_KEY')! },
    body: JSON.stringify(buildGeminiBody(action, input)),
  })
  if (!res.ok) { console.error('gemini http', res.status, (await res.text()).slice(0, 300)); throw new Error(`gemini ${res.status}`) }
  const checked = validateOutput(action, geminiText(await res.json()), sourceText(action, input), offerText(action, input), originalCv(action, input))
  if (!checked.ok) { console.error('validation', action, checked.error); throw new Error(checked.error) }
  return checked.value
}

Deno.serve(async (req) => {
  try {
    return await handle(req)
  } catch {
    return json({ error: 'internal' }, 500)
  }
})

async function handle(req: Request): Promise<Response> {
  if (req.method === 'OPTIONS') return new Response(null, { headers: CORS })
  const serverDate = todayUtc(new Date())
  if (req.method !== 'POST') return json(rejected('invalid', { used: 0, limit: 0 }, serverDate), 405)

  const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
  const token = (req.headers.get('Authorization') ?? '').replace(/^Bearer /, '')
  const { data: auth } = await admin.auth.getUser(token)
  if (!auth?.user) return json({ error: 'unauthorized' }, 401)

  // Le cyber est déduit du compte connecté, jamais du corps de la requête.
  const { data: cyber } = await admin.from('cybers').select('id, daily_ai_limit').eq('owner_user_id', auth.user.id).maybeSingle()
  if (!cyber) return json({ error: 'no cyber' }, 403)

  const body = parseAiRequest(await req.json().catch(() => null))
  if (!body) return json(rejected('invalid', { used: 0, limit: cyber.daily_ai_limit }, serverDate), 400)

  const { data: sub } = await admin.from('subscriptions').select('paid_until').eq('cyber_id', cyber.id).maybeSingle()
  if (decide({ paidUntil: sub?.paid_until ?? null, today: serverDate }).kind === 'reject') {
    const { data: usage } = await admin.from('ai_usage').select('count').eq('cyber_id', cyber.id).eq('day', serverDate).maybeSingle()
    return json(rejected('expired', { used: usage?.count ?? 0, limit: cyber.daily_ai_limit }, serverDate))
  }

  const { data: rows, error } = await admin.rpc('consume_ai', { p_cyber: cyber.id })
  if (error || !rows?.[0]) return json({ error: 'quota check failed' }, 500)
  const quota = rows[0] as { ok: boolean; used: number; limit: number }
  if (!quota.ok) return json(rejected('quota', quota, serverDate))

  return json(await runAfterConsume({
    quota,
    serverDate,
    call: () => callGemini(body.action, body.input),
    refund: async () => {
      const { data, error } = await admin.rpc('refund_ai', { p_cyber: cyber.id })
      return error || !data?.[0] ? null : (data[0] as { used: number; limit: number })
    },
  }))
}
