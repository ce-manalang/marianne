/** @jest-environment node */
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { PGlite } from "@electric-sql/pglite";

const A = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const B = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
const MIGRATIONS = join(process.cwd(), "supabase/migrations");

// The parts of a Supabase database that the migrations rely on. The default
// privileges copy Supabase's, so a missing revoke would show up here.
const SUPABASE_STUB = `
  create role anon nologin;
  create role authenticated nologin;
  create role service_role nologin bypassrls;
  create schema auth;
  create table auth.users (id uuid primary key);
  create function auth.uid() returns uuid language sql stable as
    $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  grant usage on schema auth, public to anon, authenticated, service_role;
  alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
  alter default privileges in schema public grant all on functions to anon, authenticated, service_role;
  insert into auth.users values ('${A}'), ('${B}');
`;

let db: PGlite;

/** Runs one statement the way Supabase's API would for this user. */
function as(user: string | null, sql: string, params: unknown[] = []) {
  return db.transaction(async (tx) => {
    await tx.query("select set_config('request.jwt.claim.sub', $1, true)", [user ?? ""]);
    await tx.exec(`set local role ${user ? "authenticated" : "anon"}`);
    return tx.query<Record<string, unknown>>(sql, params);
  });
}

async function names() {
  const { rows } = await db.query<{ name: string }>("select name from habits order by position, name");
  return rows.map((r) => r.name);
}

beforeAll(async () => {
  db = new PGlite();
  await db.exec(SUPABASE_STUB);
  for (const file of readdirSync(MIGRATIONS).filter((f) => f.endsWith(".sql")).sort()) {
    await db.exec(readFileSync(join(MIGRATIONS, file), "utf8"));
  }
}, 60_000);

afterAll(() => db?.close());

beforeEach(async () => {
  await db.exec("delete from habits; delete from settings;");
  await as(A, "insert into habits (name, time_of_day, position) values ('pray', '06:00', 1), ('read', '19:00', 2)");
  await as(A, "insert into settings (timezone) values ('Asia/Tokyo')");
});

it("turns on RLS for every public table", async () => {
  const { rows } = await db.query<{ relname: string }>(
    "select relname from pg_class where relnamespace = 'public'::regnamespace and relkind in ('r', 'p') and not relrowsecurity",
  );
  expect(rows).toEqual([]);
});

it("lets the owner read, change and delete their rows", async () => {
  expect((await as(A, "select * from habits")).rows).toHaveLength(2);
  expect((await as(A, "update habits set prompt = 'hi' where name = 'pray'")).affectedRows).toBe(1);
  expect((await as(A, "delete from habits where name = 'read'")).affectedRows).toBe(1);
  expect((await as(A, "select timezone from settings")).rows).toEqual([{ timezone: "Asia/Tokyo" }]);
});

describe.each(["habits", "settings"])("another user and %s", (table) => {
  it("reads, updates and deletes 0 rows", async () => {
    const before = (await db.query(`select * from ${table} order by 1`)).rows;
    expect((await as(B, `select * from ${table}`)).rows).toEqual([]);
    expect((await as(B, `update ${table} set created_at = now()`)).affectedRows).toBe(0);
    expect((await as(B, `delete from ${table}`)).affectedRows).toBe(0);
    expect((await db.query(`select * from ${table} order by 1`)).rows).toEqual(before);
  });

  it("is refused entirely when signed out", async () => {
    await expect(as(null, `select * from ${table}`)).rejects.toThrow(/permission denied/);
  });
});

it("stops a user writing rows that belong to someone else", async () => {
  const policy = /row-level security/;
  await expect(
    as(B, "insert into habits (owner_id, name, time_of_day) values ($1, 'x', '06:00')", [A]),
  ).rejects.toThrow(policy);
  await db.exec("delete from settings");
  await expect(as(B, "insert into settings (owner_id) values ($1)", [A])).rejects.toThrow(policy);
  await expect(as(A, "update habits set owner_id = $1", [B])).rejects.toThrow(policy);
});

it("reorders only the caller's habits, and not when signed out", async () => {
  const { rows } = await as(A, "select id from habits order by position desc");
  const ids = rows.map((r) => r.id);
  await as(B, "select reorder_habits($1)", [ids]);
  expect(await names()).toEqual(["pray", "read"]);
  await as(A, "select reorder_habits($1)", [ids]);
  expect(await names()).toEqual(["read", "pray"]);
  await expect(as(null, "select reorder_habits($1)", [ids])).rejects.toThrow(/permission denied/);
});

it("refuses duplicate names (any case) and invalid days", async () => {
  await expect(as(A, "insert into habits (name, time_of_day) values ('PRAY', '06:00')")).rejects.toThrow(
    /habits_owner_name_key/,
  );
  for (const days of ["{}", "{7}", "{0,0,1,2,3,4,5,6}"]) {
    await expect(
      as(A, "insert into habits (name, time_of_day, days) values ('x', '06:00', $1::smallint[])", [days]),
    ).rejects.toThrow(/habits_days_check/);
  }
  await as(B, "insert into habits (name, time_of_day) values ('pray', '06:00')");
});
