import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

jest.mock("@/components/day/actions", () => ({
  setDone: jest.fn(),
  saveAnswer: jest.fn(),
  addTodo: jest.fn(),
  moveTodo: jest.fn(),
  deleteTodo: jest.fn(),
  saveJournal: jest.fn(),
}));

import * as actions from "@/components/day/actions";
import { AddTodo, HabitItem, TodoItem } from "@/components/day/items";
import { JournalEditor } from "@/components/day/journal-editor";
import type { DayItem } from "@/lib/days/queries";

const mocked = jest.mocked(actions);
const item: DayItem = {
  id: "i1", kind: "habit", title: "pray", prompt: "What did you pray about?",
  time_of_day: "07:00:00", answer: "", done_at: null,
};

beforeEach(() => jest.resetAllMocks());

describe("items", () => {
  it("saves an answer and closes the box", async () => {
    mocked.saveAnswer.mockResolvedValue({ error: null });
    const user = userEvent.setup();
    render(<HabitItem item={item} />);

    const toggle = screen.getByRole("button", { name: /pray/ });
    await user.click(toggle);
    await user.type(screen.getByLabelText("What did you pray about?"), "family");
    await user.click(screen.getByRole("button", { name: "Save" }));

    expect(mocked.saveAnswer).toHaveBeenCalledWith("i1", "family");
    await waitFor(() => expect(toggle).toHaveAttribute("aria-expanded", "false"));
  });

  it("keeps the typed answer when saving fails", async () => {
    mocked.saveAnswer.mockResolvedValue({ error: "nope" });
    const user = userEvent.setup();
    render(<HabitItem item={item} />);
    await user.click(screen.getByRole("button", { name: /pray/ }));
    await user.type(screen.getByLabelText("What did you pray about?"), "family");
    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(screen.getByLabelText("What did you pray about?")).toBeVisible();
    expect(screen.getByLabelText("What did you pray about?")).toHaveValue("family");
  });

  it("checks off, adds and moves to-dos", async () => {
    mocked.setDone.mockResolvedValue({ error: null });
    mocked.addTodo.mockResolvedValue({ error: null });
    mocked.moveTodo.mockResolvedValue({ error: null });
    const user = userEvent.setup();
    const todo: DayItem = { ...item, kind: "todo", title: "buy milk" };
    render(
      <>
        <ul><TodoItem item={todo} date="2026-12-25" moveTo="tomorrow" /></ul>
        <AddTodo dayId="d1" />
      </>,
    );
    await user.click(screen.getByRole("checkbox", { name: "Done: buy milk" }));
    expect(mocked.setDone).toHaveBeenCalledWith("i1", true);
    await user.click(screen.getByRole("button", { name: "Move buy milk to tomorrow" }));
    expect(mocked.moveTodo).toHaveBeenCalledWith("i1", "2026-12-25");
    await user.type(screen.getByLabelText("New to-do"), "call mom{Enter}");
    expect(mocked.addTodo).toHaveBeenCalledWith("d1", "call mom");
    await waitFor(() => expect(screen.getByLabelText("New to-do")).toHaveValue(""));
  });
});

describe("JournalEditor", () => {
  const box = () => screen.getByLabelText("Journal");
  const type = (value: string) => fireEvent.change(box(), { target: { value } });
  const wait = (ms: number) => act(() => jest.advanceTimersByTimeAsync(ms));

  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it("saves once typing pauses, then continues from the new revision", async () => {
    mocked.saveJournal
      .mockResolvedValueOnce({ status: "saved", revision: 1 })
      .mockResolvedValueOnce({ status: "saved", revision: 2 });
    render(<JournalEditor dayId="d1" journal={{ body: "", revision: 0 }} />);

    type("a");
    await wait(500);
    type("ab");
    await wait(500);
    expect(mocked.saveJournal).not.toHaveBeenCalled();
    await wait(500);
    expect(mocked.saveJournal.mock.calls).toEqual([["d1", "ab", 0]]);
    expect(screen.getByText("Saved")).toBeInTheDocument();

    type("abc");
    await wait(1000);
    expect(mocked.saveJournal).toHaveBeenLastCalledWith("d1", "abc", 1);
  });

  it("keeps the text and retries when a save fails", async () => {
    mocked.saveJournal
      .mockRejectedValueOnce(new Error("offline"))
      .mockResolvedValueOnce({ status: "saved", revision: 1 });
    render(<JournalEditor dayId="d1" journal={{ body: "", revision: 0 }} />);
    type("precious");
    await wait(1000);
    expect(screen.getByText(/Not saved/)).toBeInTheDocument();
    expect(box()).toHaveValue("precious");
    await wait(5000);
    expect(screen.getByText("Saved")).toBeInTheDocument();
  });

  it.each([
    ["Keep mine", "mine"],
    ["Use the other one", "theirs"],
  ])("on a conflict, '%s' keeps %s", async (button, expected) => {
    mocked.saveJournal
      .mockResolvedValueOnce({ status: "conflict", theirs: { body: "theirs", revision: 5 } })
      .mockResolvedValue({ status: "saved", revision: 6 });
    render(<JournalEditor dayId="d1" journal={{ body: "old", revision: 4 }} />);
    type("mine");
    await wait(1000);
    expect(screen.getByRole("alert")).toHaveTextContent("theirs");
    expect(box()).toHaveValue("mine");

    fireEvent.click(screen.getByRole("button", { name: button }));
    await wait(0);
    expect(box()).toHaveValue(expected);
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    if (expected === "mine") expect(mocked.saveJournal).toHaveBeenLastCalledWith("d1", "mine", 5);
    else expect(mocked.saveJournal).toHaveBeenCalledTimes(1);
  });

  it("takes newer text from a refresh, but never over unsaved text", async () => {
    mocked.saveJournal.mockResolvedValue({ status: "error" });
    const { rerender } = render(<JournalEditor dayId="d1" journal={{ body: "one", revision: 1 }} />);
    rerender(<JournalEditor dayId="d1" journal={{ body: "two", revision: 2 }} />);
    expect(box()).toHaveValue("two");
    type("two and more");
    rerender(<JournalEditor dayId="d1" journal={{ body: "three", revision: 3 }} />);
    expect(box()).toHaveValue("two and more");
  });

  it("saves straight away when the page is left", async () => {
    mocked.saveJournal.mockResolvedValue({ status: "saved", revision: 1 });
    const { unmount } = render(<JournalEditor dayId="d1" journal={{ body: "", revision: 0 }} />);
    type("bye");
    unmount();
    expect(mocked.saveJournal).toHaveBeenCalledWith("d1", "bye", 0);
  });
});
