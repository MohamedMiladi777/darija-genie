import { describe, it, expect, vi, beforeEach } from "vitest"
import { render, screen, act } from "@testing-library/react"
import userEvent from "@testing-library/user-event"

const mockPush = vi.fn()

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: mockPush, replace: vi.fn(), back: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
  usePathname: () => "/onboarding/font-size",
}))

vi.mock("@/lib/local-retention", () => ({
  saveProfileSnapshotFromLocalPreferences: vi.fn(),
  loadProfileSnapshot: () => null,
}))

vi.mock("@workspace/ui/components/button", () => ({
  Button: ({ children, onClick, ...props }: any) => (
    <button onClick={onClick} {...props}>
      {children}
    </button>
  ),
  buttonVariants: ({ className }: any) => className ?? "",
}))

vi.mock("@/components/icons", () => ({
  ArrowRightIcon: (props: any) => <span data-testid="arrow-icon" {...props} />,
  CheckIcon: (props: any) => <span data-testid="check-icon" {...props} />,
  LanguagesIcon: (props: any) => (
    <span data-testid="languages-icon" {...props} />
  ),
  MessageIcon: (props: any) => <span data-testid="message-icon" {...props} />,
  TextSizeIcon: (props: any) => (
    <span data-testid="text-size-icon" {...props} />
  ),
}))

import OnboardingPreference from "@/app/(onboarding)/_components/onboarding-preference"

beforeEach(() => {
  vi.clearAllMocks()
  localStorage.clear()
})

describe('OnboardingPreference kind="fontSize"', () => {
  it("renders the heading", () => {
    render(<OnboardingPreference kind="fontSize" nextHref="/onboarding/5" />)
    expect(
      screen.getByRole("heading", { name: /choose your font size/i })
    ).toBeInTheDocument()
  })

  it("shows all 3 options", () => {
    render(<OnboardingPreference kind="fontSize" nextHref="/onboarding/5" />)
    expect(screen.getByText("Small")).toBeInTheDocument()
    expect(screen.getByText("Medium")).toBeInTheDocument()
    expect(screen.getByText("Large")).toBeInTheDocument()
  })

  it("selects Medium by default", () => {
    render(<OnboardingPreference kind="fontSize" nextHref="/onboarding/5" />)
    const mediumButton = screen.getByRole("button", { name: /medium/i })
    expect(mediumButton).toHaveAttribute("aria-pressed", "true")
  })

  it("selects Large on click and stores to localStorage", async () => {
    const user = userEvent.setup()
    render(<OnboardingPreference kind="fontSize" nextHref="/onboarding/5" />)

    await user.click(screen.getByRole("button", { name: /large/i }))

    expect(
      screen.getByRole("button", { name: /large/i })
    ).toHaveAttribute("aria-pressed", "true")
    expect(
      screen.getByRole("button", { name: /medium/i })
    ).toHaveAttribute("aria-pressed", "false")
    expect(localStorage.getItem("darija-genie:font-size")).toBe("large")
  })

  it("navigates to nextHref on Continue", async () => {
    const user = userEvent.setup()
    render(<OnboardingPreference kind="fontSize" nextHref="/onboarding/5" />)

    await user.click(screen.getByRole("button", { name: /continue/i }))

    expect(mockPush).toHaveBeenCalledWith("/onboarding/5")
  })
})

describe('OnboardingPreference kind="interaction"', () => {
  it("renders the heading", () => {
    render(
      <OnboardingPreference kind="interaction" nextHref="/onboarding/6" />
    )
    expect(
      screen.getByRole("heading", { name: /choose your interaction mode/i })
    ).toBeInTheDocument()
  })

  it("shows Text and Audio options", () => {
    render(
      <OnboardingPreference kind="interaction" nextHref="/onboarding/6" />
    )
    expect(screen.getByText("Text")).toBeInTheDocument()
    expect(screen.getByText("Audio")).toBeInTheDocument()
  })

  it("selects Text by default", () => {
    render(
      <OnboardingPreference kind="interaction" nextHref="/onboarding/6" />
    )
    const textButton = screen.getByRole("button", { name: /text/i })
    expect(textButton).toHaveAttribute("aria-pressed", "true")
  })

  it("adds Audio when clicked so both are selected", async () => {
    const user = userEvent.setup()
    render(
      <OnboardingPreference kind="interaction" nextHref="/onboarding/6" />
    )

    await user.click(screen.getByRole("button", { name: /audio/i }))

    expect(
      screen.getByRole("button", { name: /text/i })
    ).toHaveAttribute("aria-pressed", "true")
    expect(
      screen.getByRole("button", { name: /audio/i })
    ).toHaveAttribute("aria-pressed", "true")
    expect(localStorage.getItem("darija-genie:interaction-modes")).toBe(
      "text,audio"
    )
  })

  it("prevents deselecting the last option", async () => {
    const user = userEvent.setup()
    render(
      <OnboardingPreference kind="interaction" nextHref="/onboarding/6" />
    )

    // Text is the only selected option — clicking it should not deselect
    await user.click(screen.getByRole("button", { name: /text/i }))

    expect(
      screen.getByRole("button", { name: /text/i })
    ).toHaveAttribute("aria-pressed", "true")
  })
})
