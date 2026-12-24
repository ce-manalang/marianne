import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

jest.mock("@/app/(app)/habits/actions", () => ({
  saveHabit: jest.fn(),
  deleteHabit: jest.fn(),
  reorderHabits: jest.fn(),
  setHabitPaused: jest.fn(),
  addDefaultHabits: jest.fn(),
}));

import * as actions from "@/app/(app)/habits/actions";
import { HabitForm } from "@/app/(app)/habits/habit-form";
import { HabitList } from "@/app/(app)/habits/habit-list";

const mocked = jest.mocked(actions);
const base = { prompt: "", days: [1, 5], time_of_day: "06:00:00", paused_at: null, updated_at: "" };
const habits = [
  { ...base, id: "1", name: "pray" },
  { ...base, id: "2", name: "read", paused_at: "2026-12-01T00:00:00Z" },
];

beforeEach(() => {
  jest.resetAllMocks();
  mocked.reorderHabits.mockResolvedValue({ error: null });
  mocked.setHabitPaused.mockResolvedValue({ error: null });
});

it("moves, pauses and resumes habits", async () => {
  const user = userEvent.setup();
  render(<HabitList habits={habits} />);
  expect(screen.getByRole("button", { name: "Move pray up" })).toBeDisabled();
  expect(screen.getByRole("button", { name: "Move read down" })).toBeDisabled();

  await user.click(screen.getByRole("button", { name: "Move pray down" }));
  expect(mocked.reorderHabits).toHaveBeenCalledWith(["2", "1"]);
  await user.click(screen.getByRole("button", { name: "Pause pray" }));
  expect(mocked.setHabitPaused).toHaveBeenLastCalledWith("1", true);
  await user.click(screen.getByRole("button", { name: "Resume read" }));
  expect(mocked.setHabitPaused).toHaveBeenLastCalledWith("2", false);
});

it("shows a server error without losing what was typed", async () => {
  mocked.saveHabit.mockResolvedValue({ error: "You already have a habit with that name." });
  const user = userEvent.setup();
  render(<HabitForm />);

  await user.type(screen.getByLabelText("Name"), "pray");
  await user.click(screen.getByRole("checkbox", { name: "Sunday" }));
  await user.click(screen.getByRole("button", { name: "Save" }));

  expect(await screen.findByRole("alert")).toHaveTextContent("already have a habit");
  expect(screen.getByLabelText("Name")).toHaveValue("pray");
  expect(screen.getByRole("checkbox", { name: "Sunday" })).not.toBeChecked();
  const sent = mocked.saveHabit.mock.calls[0][2];
  expect(sent.getAll("days")).toEqual(["1", "2", "3", "4", "5", "6"]);
});

it("deletes only after confirming", async () => {
  const user = userEvent.setup();
  const confirm = jest.spyOn(window, "confirm").mockReturnValueOnce(false).mockReturnValueOnce(true);
  render(<HabitForm habit={habits[0]} />);

  await user.click(screen.getByRole("button", { name: "Delete" }));
  expect(mocked.deleteHabit).not.toHaveBeenCalled();
  await user.click(screen.getByRole("button", { name: "Delete" }));
  await waitFor(() => expect(mocked.deleteHabit).toHaveBeenCalledWith("1"));
  confirm.mockRestore();
});
