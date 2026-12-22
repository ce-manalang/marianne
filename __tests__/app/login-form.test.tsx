import { render, screen } from "@testing-library/react";

jest.mock("@/app/login/actions", () => ({
  sendMagicLink: jest.fn(),
}));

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
});
