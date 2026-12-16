// Tests SQL du schéma (remplace pgTAP : pas de CLI Supabase ici). PGlite = Postgres en WASM.
import { PGlite } from '@electric-sql/pglite'
import { readFileSync } from 'node:fs'
import { beforeEach, describe, expect, it } from 'vitest'

const migration = readFileSync(new URL('../migrations/0001_init.sql', import.meta.url), 'utf8')

// Ce que Supabase fournit et que PGlite n'a pas : rôles et auth.uid().
const SUPABASE_STUB = `
  create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
  create schema auth;
  create function auth.uid() returns uuid language sql stable as
    $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  grant usage on schema auth to anon, authenticated, service_role;
  grant usage on schema public to anon, authenticated, service_role;
`

const CYBER = '11111111-1111-1111-1111-111111111111'
const OTHER = '22222222-2222-2222-2222-222222222222'
const OWNER = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'
const OWNER2 = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'

let db: PGlite

async function asService<T>(sql: string, params: unknown[] = []) {
  await db.exec('reset role')
  await db.exec('set role service_role')
  try { return await db.query<T>(sql, params) } finally { await db.exec('reset role') }
}
async function asUser<T>(uid: string, sql: string, params: unknown[] = []) {
  await db.exec(`set request.jwt.claim.sub = '${uid}'`)
  await db.exec('set role authenticated')
  try { return await db.query<T>(sql, params) } finally { await db.exec('reset role') }
}
type Consume = { ok: boolean; used: number; limit: number }
const consume = async (c = CYBER) => (await asService<Consume>('select * from consume_ai($1)', [c])).rows[0]

beforeEach(async () => {
  db = new PGlite()
  await db.exec(SUPABASE_STUB)
  await db.exec(migration)
  await db.query(`insert into cybers(id, name, owner_user_id) values ($1,'Cyber A',$2),($3,'Cyber B',$4)`, [CYBER, OWNER, OTHER, OWNER2])
})

describe('consume_ai', () => {
  it('limite par défaut 30 : 30 appels passent, le 31e est refusé', async () => {
    for (let i = 1; i <= 30; i++) expect(await consume()).toEqual({ ok: true, used: i, limit: 30 })
    expect(await consume()).toEqual({ ok: false, used: 30, limit: 30 })
  })

  it('deux appels simultanés sur count = 29 : exactement un ok', async () => {
    // PGlite n'a qu'une connexion : les deux appels sont sérialisés. L'atomicité réelle
    // vient de l'UPDATE … WHERE count < limit unique (verrou de ligne Postgres).
    await db.query(`insert into ai_usage(cyber_id, day, count) values ($1, (now() at time zone 'utc')::date, 29)`, [CYBER])
    const res = await Promise.all([consume(), consume()])
    expect(res.filter((r) => r.ok)).toHaveLength(1)
    expect(res.filter((r) => !r.ok)).toEqual([{ ok: false, used: 30, limit: 30 }])
  })

  it('le compteur repart à 0 le jour suivant (jour UTC)', async () => {
    await db.query(`insert into ai_usage(cyber_id, day, count) values ($1, (now() at time zone 'utc')::date - 1, 30)`, [CYBER])
    expect(await consume()).toEqual({ ok: true, used: 1, limit: 30 })
  })

  it('respecte daily_ai_limit réglé par l’admin et isole les cybers', async () => {
    await db.query('update cybers set daily_ai_limit = 2 where id = $1', [CYBER])
    await consume(); await consume()
    expect((await consume()).ok).toBe(false)
    expect(await consume(OTHER)).toEqual({ ok: true, used: 1, limit: 30 })
  })

  it('n’est pas appelable par un utilisateur connecté ni anonyme', async () => {
    await expect(asUser(OWNER, 'select * from consume_ai($1)', [CYBER])).rejects.toThrow(/permission denied/)
    await db.exec('set role anon')
    await expect(db.query('select * from consume_ai($1)', [CYBER])).rejects.toThrow(/permission denied/)
    await db.exec('reset role')
  })
})

describe('refund_ai', () => {
  const refund = async () => (await asService<{ used: number; limit: number }>('select * from refund_ai($1)', [CYBER])).rows[0]
  it('rend une unité du jour', async () => {
    await consume(); await consume()
    expect(await refund()).toEqual({ used: 1, limit: 30 })
  })
  it('ne descend jamais sous 0 (avec ou sans ligne du jour)', async () => {
    expect(await refund()).toEqual({ used: 0, limit: 30 })
    await consume(); await refund()
    expect(await refund()).toEqual({ used: 0, limit: 30 })
  })
  it('n’est pas appelable par un utilisateur connecté', async () => {
    await expect(asUser(OWNER, 'select * from refund_ai($1)', [CYBER])).rejects.toThrow(/permission denied/)
  })
})

describe('RLS', () => {
  beforeEach(async () => {
    await db.query(`insert into subscriptions(cyber_id, paid_until) values ($1,'2030-01-01'),($2,'2030-01-01')`, [CYBER, OTHER])
    await db.query(`insert into ai_usage(cyber_id, day, count) values ($1,'2026-12-16',5),($2,'2026-12-16',7)`, [CYBER, OTHER])
  })

  it('un utilisateur ne voit que son cyber', async () => {
    expect((await asUser<{ id: string }>(OWNER, 'select id from cybers')).rows).toEqual([{ id: CYBER }])
    expect((await asUser<{ cyber_id: string }>(OWNER, 'select cyber_id from subscriptions')).rows).toEqual([{ cyber_id: CYBER }])
    expect((await asUser<{ count: number }>(OWNER, 'select count from ai_usage')).rows).toEqual([{ count: 5 }])
  })

  it('un utilisateur ne peut pas modifier son quota, son abonnement ni sa limite', async () => {
    await expect(asUser(OWNER, 'update ai_usage set count = 0')).rejects.toThrow(/permission denied/)
    // RLS filtre l'UPDATE (0 ligne touchée, pas d'erreur) : on vérifie que rien n'a bougé.
    expect((await asUser(OWNER, `update subscriptions set paid_until = '2099-01-01'`)).affectedRows).toBe(0)
    expect((await asUser(OWNER, 'update cybers set daily_ai_limit = 9999')).affectedRows).toBe(0)
    await db.query('delete from subscriptions where cyber_id = $1', [OTHER])
    await expect(asUser(OWNER, `insert into subscriptions(cyber_id, paid_until) values ('${OTHER}','2099-01-01')`)).rejects.toThrow(/row-level security/)
    await expect(asUser(OWNER, `insert into ai_usage(cyber_id, day, count) values ('${CYBER}','2026-12-17',0)`)).rejects.toThrow(/permission denied/)
    await expect(asUser(OWNER, 'delete from ai_usage')).rejects.toThrow(/permission denied/)
    expect((await db.query<{ count: number }>('select count from ai_usage where cyber_id = $1', [CYBER])).rows[0].count).toBe(5)
    expect((await db.query<{ paid_until: unknown }>(`select paid_until::text from subscriptions where cyber_id = $1`, [CYBER])).rows[0].paid_until).toBe('2030-01-01')
    expect((await db.query<{ daily_ai_limit: number }>('select daily_ai_limit from cybers where id = $1', [CYBER])).rows[0].daily_ai_limit).toBe(30)
  })

  it('un admin voit tout et règle limite et abonnement', async () => {
    await db.query('insert into admins(user_id) values ($1)', [OWNER2])
    expect((await asUser(OWNER2, 'select id from cybers')).rows).toHaveLength(2)
    await asUser(OWNER2, 'update cybers set daily_ai_limit = 50 where id = $1', [CYBER])
    await asUser(OWNER2, `update subscriptions set paid_until = '2031-01-01' where cyber_id = $1`, [CYBER])
    expect((await db.query<{ daily_ai_limit: number }>('select daily_ai_limit from cybers where id = $1', [CYBER])).rows[0].daily_ai_limit).toBe(50)
  })

  it('l’admin ne peut pas trafiquer ai_usage directement non plus', async () => {
    await db.query('insert into admins(user_id) values ($1)', [OWNER2])
    await expect(asUser(OWNER2, 'update ai_usage set count = 0')).rejects.toThrow(/permission denied/)
  })
})

describe('server_today', () => {
  it("renvoie la date UTC du serveur à un utilisateur connecté, pas à anon", async () => {
    const migration2 = readFileSync(new URL('../migrations/0002_server_today.sql', import.meta.url), 'utf8')
    await db.exec(migration2)
    const r = await asUser<{ server_today: string | Date }>(OWNER, 'select server_today()')
    expect(new Date(r.rows[0].server_today as string).toISOString().slice(0, 10)).toBe(new Date().toISOString().slice(0, 10))
    await db.exec('set role anon')
    await expect(db.query('select server_today()')).rejects.toThrow()
    await db.exec('reset role')
  })
})
