import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

jest.mock("@/app/login/actions", () => ({
  sendMagicLink: jest.fn(),
  verifyCode: jest.fn(),
}));

import { sendMagicLink, verifyCode } from "@/app/login/actions";
import { LoginForm } from "@/app/login/login-form";

describe("LoginForm", () => {
  it("renders an email field and submit button", () => {
    render(<LoginForm next="/" />);

    expect(screen.getByLabelText("Email")).toHaveAttribute("type", "email");
    expect(screen.getByRole("button", { name: "Email me a sign-in link" })).toBeEnabled();
  });

  it("passes the next path through a hidden field", () => {
    const { container } = render(<LoginForm next="/projects/1" />);

    expect(container.querySelector('input[name="next"]')).toHaveValue("/projects/1");
  });

  it("asks for the emailed code, keeping the email and next path", async () => {
    jest.mocked(sendMagicLink).mockResolvedValue({ status: "sent", email: "me@example.com" });
    jest.mocked(verifyCode).mockResolvedValue({ error: "That code is wrong." });
    const user = userEvent.setup();
    render(<LoginForm next="/habits" />);
    await user.type(screen.getByLabelText("Email"), "me@example.com");
    await user.click(screen.getByRole("button", { name: "Email me a sign-in link" }));
    await user.type(await screen.findByLabelText("Code"), "123456");
    await user.click(screen.getByRole("button", { name: "Sign in" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("wrong");
    const sent = Object.fromEntries(jest.mocked(verifyCode).mock.calls[0][1]);
    expect(sent).toEqual({ email: "me@example.com", next: "/habits", code: "123456" });
  });
});
