// Tests SQL de l'espace admin (PGlite). Mêmes aides que quota.test.ts.
import { PGlite } from '@electric-sql/pglite'
import { readFileSync } from 'node:fs'
import { beforeEach, describe, expect, it } from 'vitest'

const sql = (f: string) => readFileSync(new URL(`../migrations/${f}`, import.meta.url), 'utf8')

const SUPABASE_STUB = `
  create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
  create schema auth;
  create table auth.users(id uuid primary key, email text);
  create function auth.uid() returns uuid language sql stable as
    $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  grant usage on schema auth to anon, authenticated, service_role;
  grant usage on schema public to anon, authenticated, service_role;
`
const ADMIN = 'ad000000-0000-0000-0000-000000000001'
const OWNER = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'
const NEWUSER = 'cccccccc-cccc-cccc-cccc-cccccccccccc'
const CYBER = '11111111-1111-1111-1111-111111111111'

let db: PGlite
async function asUser<T>(uid: string, q: string, params: unknown[] = []) {
  await db.exec(`set request.jwt.claim.sub = '${uid}'`)
  await db.exec('set role authenticated')
  try { return await db.query<T>(q, params) } finally { await db.exec('reset role') }
}
const paidUntil = async () =>
  (await db.query<{ p: string }>('select paid_until::text as p from subscriptions where cyber_id = $1', [CYBER])).rows[0]?.p
const offset = async (days: number, months = 0) =>
  (await db.query<{ d: string }>(`select (((now() at time zone 'utc')::date + $1::int) + make_interval(months => $2::int))::date::text as d`, [days, months])).rows[0].d

beforeEach(async () => {
  db = new PGlite()
  await db.exec(SUPABASE_STUB)
  await db.exec(sql('0001_init.sql'))
  await db.exec(sql('0003_admin.sql'))
  await db.query(`insert into auth.users(id, email) values ($1,'guy@x.ci'),($2,'owner@x.ci'),($3,'Nouveau@X.ci')`, [ADMIN, OWNER, NEWUSER])
  await db.query('insert into admins(user_id) values ($1)', [ADMIN])
  await db.query(`insert into cybers(id, name, owner_user_id) values ($1,'Cyber A',$2)`, [CYBER, OWNER])
})

describe('droits', () => {
  it('un non-admin reçoit une erreur de permission sur chaque fonction, rien ne change', async () => {
    await expect(asUser(OWNER, 'select admin_extend($1, 1)', [CYBER])).rejects.toThrow(/administrateurs/)
    await expect(asUser(OWNER, 'select admin_set_limit($1, 5)', [CYBER])).rejects.toThrow(/administrateurs/)
    await expect(asUser(OWNER, `select admin_create_cyber('X', 'owner@x.ci')`)).rejects.toThrow(/administrateurs/)
    await expect(asUser(OWNER, 'select * from admin_list_cybers()')).rejects.toThrow(/administrateurs/)
    expect(await paidUntil()).toBeUndefined()
    expect((await db.query<{ n: number }>('select daily_ai_limit as n from cybers')).rows[0].n).toBe(30)
  })
  it('anonyme : refusé', async () => {
    await db.exec('set role anon')
    await expect(db.query('select admin_extend($1, 1)', [CYBER])).rejects.toThrow(/permission denied/)
    await expect(db.query('select * from admin_list_cybers()')).rejects.toThrow(/permission denied/)
    await db.exec('reset role')
  })
  it('is_admin() : vrai pour l’admin, faux pour les autres', async () => {
    expect((await asUser<{ is_admin: boolean }>(ADMIN, 'select is_admin()')).rows[0].is_admin).toBe(true)
    expect((await asUser<{ is_admin: boolean }>(OWNER, 'select is_admin()')).rows[0].is_admin).toBe(false)
  })
})

describe('admin_extend', () => {
  it('abonnement absent : part d’aujourd’hui', async () => {
    await asUser(ADMIN, 'select admin_extend($1, 1)', [CYBER])
    expect(await paidUntil()).toBe(await offset(0, 1))
  })
  it('abonnement expiré : part d’aujourd’hui, pas de l’ancienne date', async () => {
    await db.query(`insert into subscriptions(cyber_id, paid_until) values ($1, (now() at time zone 'utc')::date - 40)`, [CYBER])
    await asUser(ADMIN, 'select admin_extend($1, 1)', [CYBER])
    expect(await paidUntil()).toBe(await offset(0, 1))
  })
  it('abonnement actif : part de paid_until (rien n’est perdu)', async () => {
    await db.query(`insert into subscriptions(cyber_id, paid_until) values ($1, (now() at time zone 'utc')::date + 10)`, [CYBER])
    await asUser(ADMIN, 'select admin_extend($1, 2)', [CYBER])
    expect(await paidUntil()).toBe(await offset(10, 2))
  })
  it('refuse une durée invalide ou un cyber inconnu', async () => {
    await expect(asUser(ADMIN, 'select admin_extend($1, 0)', [CYBER])).rejects.toThrow(/Durée invalide/)
    await expect(asUser(ADMIN, 'select admin_extend($1, 37)', [CYBER])).rejects.toThrow(/Durée invalide/)
    await expect(asUser(ADMIN, 'select admin_extend($1, 1)', ['99999999-9999-9999-9999-999999999999'])).rejects.toThrow(/Cyber inconnu/)
  })
})

describe('admin_set_limit', () => {
  it('règle la limite, bornes 0 et 1000 acceptées', async () => {
    await asUser(ADMIN, 'select admin_set_limit($1, 50)', [CYBER])
    expect((await db.query<{ n: number }>('select daily_ai_limit as n from cybers')).rows[0].n).toBe(50)
    await asUser(ADMIN, 'select admin_set_limit($1, 0)', [CYBER])
    await asUser(ADMIN, 'select admin_set_limit($1, 1000)', [CYBER])
  })
  it('refuse < 0, > 1000 et cyber inconnu', async () => {
    await expect(asUser(ADMIN, 'select admin_set_limit($1, -1)', [CYBER])).rejects.toThrow(/Limite invalide/)
    await expect(asUser(ADMIN, 'select admin_set_limit($1, 1001)', [CYBER])).rejects.toThrow(/Limite invalide/)
    await expect(asUser(ADMIN, 'select admin_set_limit($1, 5)', ['99999999-9999-9999-9999-999999999999'])).rejects.toThrow(/Cyber inconnu/)
  })
})

describe('admin_create_cyber', () => {
  it('lie le cyber au compte trouvé par email (casse ignorée), limite 30', async () => {
    const id = (await asUser<{ admin_create_cyber: string }>(ADMIN, `select admin_create_cyber('  Cyber Neuf ', 'nouveau@x.ci')`)).rows[0].admin_create_cyber
    const row = (await db.query<{ name: string; owner_user_id: string; daily_ai_limit: number }>('select * from cybers where id = $1', [id])).rows[0]
    expect(row).toMatchObject({ name: 'Cyber Neuf', owner_user_id: NEWUSER, daily_ai_limit: 30 })
  })
  it('compte inexistant : message demandé, rien créé', async () => {
    await expect(asUser(ADMIN, `select admin_create_cyber('X', 'inconnu@x.ci')`))
      .rejects.toThrow('Compte introuvable : créez d\'abord l\'utilisateur dans Supabase')
    expect((await db.query('select 1 from cybers')).rows).toHaveLength(1)
  })
  it('refuse un nom vide et un compte qui a déjà un cyber', async () => {
    await expect(asUser(ADMIN, `select admin_create_cyber('  ', 'nouveau@x.ci')`)).rejects.toThrow(/nom/)
    await expect(asUser(ADMIN, `select admin_create_cyber('Bis', 'owner@x.ci')`)).rejects.toThrow(/déjà un cyber/)
  })
})

describe('admin_list_cybers', () => {
  it('renvoie nom, email, paid_until, limite et usage du jour (0 sans ligne)', async () => {
    await db.query(`insert into subscriptions(cyber_id, paid_until) values ($1,'2030-01-01')`, [CYBER])
    await db.query(`insert into ai_usage(cyber_id, day, count) values ($1,(now() at time zone 'utc')::date,7),($1,(now() at time zone 'utc')::date - 1,20)`, [CYBER])
    const r = (await asUser<{ name: string; owner_email: string; paid_until: unknown; daily_ai_limit: number; used_today: number }>(ADMIN, 'select * from admin_list_cybers()')).rows
    expect(r).toHaveLength(1)
    expect(r[0]).toMatchObject({ name: 'Cyber A', owner_email: 'owner@x.ci', daily_ai_limit: 30, used_today: 7 })
    expect(new Date(r[0].paid_until as string).toISOString().slice(0, 10)).toBe('2030-01-01')
  })
})
