/** @jest-environment node */
import type { PGlite } from "@electric-sql/pglite";

import { A, B, createDatabase, runAs } from "../mocks/database";

let db: PGlite;
const as = (user: string | null, sql: string, params?: unknown[]) => runAs(db, user, sql, params);

async function names() {
  const { rows } = await db.query<{ name: string }>("select name from habits order by position, name");
  return rows.map((r) => r.name);
}

beforeAll(async () => {
  db = await createDatabase();
}, 60_000);

afterAll(() => db?.close());

beforeEach(async () => {
  await db.exec("delete from days; delete from habits; delete from settings;");
  await as(A, "insert into habits (name, time_of_day, position) values ('pray', '06:00', 1), ('read', '19:00', 2)");
  await as(A, "insert into settings (timezone) values ('Asia/Tokyo')");
  const { rows } = await as(A, "select open_day((now() at time zone 'Asia/Tokyo')::date) as id");
  await as(A, "select save_journal($1, 'private', 0)", [rows[0].id]);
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

describe.each(["habits", "settings", "days", "day_items", "journal_entries"])("another user and %s", (table) => {
  it("reads, updates and deletes 0 rows", async () => {
    expect((await db.query(`select * from ${table}`)).rows).not.toEqual([]);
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

it("stops a user attaching rows to someone else's day or habit", async () => {
  const day = (await db.query<{ id: string }>("select id from days")).rows[0].id;
  const habit = (await db.query<{ id: string }>("select id from habits")).rows[0].id;
  const foreignKey = /foreign key/;
  await expect(as(B, "insert into day_items (day_id, kind, title) values ($1, 'todo', 'x')", [day])).rejects.toThrow(foreignKey);
  await expect(as(B, "select add_todo($1, 'x')", [day])).rejects.toThrow(foreignKey);
  const { rows } = await as(B, "select open_day(current_date - 1) as id");
  await expect(
    as(B, "insert into day_items (day_id, kind, habit_id, title) values ($1, 'habit', $2, 'x')", [rows[0].id, habit]),
  ).rejects.toThrow(foreignKey);
  expect((await as(B, "select * from save_journal($1, 'hacked', 1)", [day])).rows).toEqual([]);
  expect((await db.query("select body from journal_entries")).rows).toEqual([{ body: "private" }]);
});

it.each(["open_day(current_date)", "add_todo(gen_random_uuid(), 'x')", "move_todo(gen_random_uuid(), current_date)", "save_journal(gen_random_uuid(), 'x', 0)"])(
  "refuses %s when signed out",
  async (call) => {
    await expect(as(null, `select ${call}`)).rejects.toThrow(/permission denied/);
  },
);
