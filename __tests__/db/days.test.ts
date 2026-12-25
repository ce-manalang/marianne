/** @jest-environment node */
import type { PGlite } from "@electric-sql/pglite";

import { A, createDatabase, runAs } from "../mocks/database";

let db: PGlite;
const as = async (sql: string, params?: unknown[]) => (await runAs(db, A, sql, params)).rows;

const TODAY = "(now() at time zone 'Asia/Manila')::date";
const open = async (offset = 0) => (await as(`select open_day(${TODAY} + $1::int) as id`, [offset]))[0].id as string;
const items = async (dayId: string) =>
  (await as("select title from day_items where day_id = $1 order by kind, position", [dayId])).map((r) => r.title);
const addHabit = (name: string, extra = "") =>
  db.exec(`insert into habits (owner_id, name, time_of_day, position, created_at) values
    ('${A}', '${name}', '06:00', (select count(*) + 1 from habits), now() - interval '10 days'); ${extra}`);

beforeAll(async () => {
  db = await createDatabase();
}, 60_000);
afterAll(() => db?.close());
beforeEach(async () => {
  await db.exec("delete from days; delete from habits; delete from settings;");
  await addHabit("pray");
  await addHabit("read");
});

describe("open_day", () => {
  it("creates a day once, with the scheduled habits in order", async () => {
    await db.exec(`update habits set days = array[(extract(dow from ${TODAY})::int + 1) % 7]::smallint[] where name = 'read'`);
    await addHabit("draw");
    const day = await open();
    expect(await open()).toBe(day);
    expect(await items(day)).toEqual(["pray", "draw"]);
  });

  it("keeps today in step with habit changes, but never drops answers", async () => {
    const day = await open();
    await as("update day_items set answer = 'yes', done_at = now() where title = 'pray'");
    await addHabit("draw", "update habits set paused_at = now() where name in ('pray', 'read')");
    await open();
    expect(await items(day)).toEqual(["pray", "draw"]);

    await db.exec("update habits set name = 'sketch' where name = 'draw'; delete from habits where name = 'pray'");
    await open();
    expect(await items(day)).toEqual(["pray", "sketch"]);
  });

  it("leaves past days alone when habits change", async () => {
    const day = await open(-2);
    await addHabit("draw", "update habits set name = 'prayer' where name = 'pray'; delete from habits where name = 'read'");
    await open(-2);
    expect(await items(day)).toEqual(["pray", "read"]);
  });

  it("fills an unopened past day with the habits that were active then", async () => {
    await db.exec("update habits set paused_at = now() - interval '5 days' where name = 'read'");
    await addHabit("new", "update habits set created_at = now() where name = 'new'");
    expect(await items(await open(-2))).toEqual(["pray"]);
    expect(await items(await open(-7))).toEqual(["pray", "read"]);
    expect(await items(await open(-20))).toEqual([]);
  });

  it("allows tomorrow but nothing later", async () => {
    expect(await items(await open(1))).toEqual(["pray", "read"]);
    await expect(open(2)).rejects.toThrow(/too far ahead/);
  });

  it("uses the timezone from settings", async () => {
    // These two are 25 hours apart, so their dates always differ.
    const tooFar = "select open_day((now() at time zone 'Pacific/Kiritimati')::date + 1)";
    await as("insert into settings (timezone) values ('Pacific/Pago_Pago')");
    await expect(as(tooFar)).rejects.toThrow(/too far ahead/);
    await as("update settings set timezone = 'Pacific/Kiritimati'");
    await as(tooFar);
  });
});

describe("to-dos", () => {
  it("are added in order and move only while unfinished", async () => {
    const today = await open();
    await as("select add_todo($1, ' buy milk ')", [today]);
    await as("select add_todo($1, 'call mom')", [today]);
    expect(await items(today)).toEqual(["pray", "read", "buy milk", "call mom"]);

    const move = async (title: string) =>
      (await as(`select move_todo((select id from day_items where title = $1), ${TODAY} + 1) as moved`, [title]))[0].moved;
    await as("update day_items set done_at = now() where title = 'call mom'");
    expect(await move("buy milk")).toBe(true);
    expect(await move("call mom")).toBe(false);
    expect(await move("pray")).toBe(false);

    // Tomorrow existed only because of the move, and still gets its habits.
    expect(await items(await open(1))).toEqual(["pray", "read", "buy milk"]);
  });
});

describe("save_journal", () => {
  const save = async (day: string, body: string, revision: number) =>
    (await as("select * from save_journal($1, $2, $3)", [day, body, revision]))[0];

  it("saves in sequence and refuses to overwrite a newer version", async () => {
    const day = await open();
    expect(await save(day, "one", 0)).toEqual({ saved: true, body: "one", revision: 1 });
    expect(await save(day, "two", 1)).toEqual({ saved: true, body: "two", revision: 2 });
    expect(await save(day, "stale", 1)).toEqual({ saved: false, body: "two", revision: 2 });
    expect(await save(day, "stale", 0)).toEqual({ saved: false, body: "two", revision: 2 });
    expect(await as("select body from journal_entries")).toEqual([{ body: "two" }]);
  });

  it("treats a repeated save as saved", async () => {
    const day = await open();
    await save(day, "one", 0);
    expect(await save(day, "one", 0)).toEqual({ saved: true, body: "one", revision: 1 });
  });
});
