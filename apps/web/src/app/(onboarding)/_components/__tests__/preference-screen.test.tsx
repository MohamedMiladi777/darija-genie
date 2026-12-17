import { describe, it, expect, vi, beforeEach } from "vitest"
import { render, screen } from "@testing-library/react"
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

import PreferenceScreen from "@/app/(onboarding)/_components/preference-screen"

beforeEach(() => {
  vi.clearAllMocks()
  localStorage.clear()
})

describe('PreferenceScreen kind="fontSize"', () => {
  it("renders the heading", () => {
    render(<PreferenceScreen kind="fontSize" nextHref="/onboarding/script" />)
    expect(
      screen.getByRole("heading", { name: /choose your font size/i })
    ).toBeInTheDocument()
  })

  it("shows all 3 options", () => {
    render(<PreferenceScreen kind="fontSize" nextHref="/onboarding/script" />)
    expect(screen.getByText("Small")).toBeInTheDocument()
    expect(screen.getByText("Medium")).toBeInTheDocument()
    expect(screen.getByText("Large")).toBeInTheDocument()
  })

  it("selects Medium by default", () => {
    render(<PreferenceScreen kind="fontSize" nextHref="/onboarding/script" />)
    const mediumButton = screen.getByRole("button", { name: /medium/i })
    expect(mediumButton).toHaveAttribute("aria-pressed", "true")
  })

  it("selects Large on click and stores to localStorage", async () => {
    const user = userEvent.setup()
    render(<PreferenceScreen kind="fontSize" nextHref="/onboarding/script" />)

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
    render(<PreferenceScreen kind="fontSize" nextHref="/onboarding/script" />)

    await user.click(screen.getByRole("button", { name: /continue/i }))

    expect(mockPush).toHaveBeenCalledWith("/onboarding/script")
  })
})

describe('PreferenceScreen kind="script"', () => {
  it("selects Latin by default", () => {
    render(<PreferenceScreen kind="script" nextHref="/onboarding/interaction" />)

    expect(screen.getByRole("button", { name: /latin/i })).toHaveAttribute(
      "aria-pressed",
      "true"
    )
  })

  it("selects Arabic on click and stores to localStorage", async () => {
    const user = userEvent.setup()
    render(<PreferenceScreen kind="script" nextHref="/onboarding/interaction" />)

    await user.click(screen.getByRole("button", { name: /arabic/i }))

    expect(screen.getByRole("button", { name: /arabic/i })).toHaveAttribute(
      "aria-pressed",
      "true"
    )
    // Only one script at a time, so Latin is switched off.
    expect(screen.getByRole("button", { name: /latin/i })).toHaveAttribute(
      "aria-pressed",
      "false"
    )
    // Other screens read the choice under this key.
    expect(localStorage.getItem("darija-genie:text-script")).toBe("arabic")
  })
})

describe('PreferenceScreen kind="interaction"', () => {
  it("renders the heading", () => {
    render(
      <PreferenceScreen kind="interaction" nextHref="/onboarding/ready" />
    )
    expect(
      screen.getByRole("heading", { name: /choose your interaction mode/i })
    ).toBeInTheDocument()
  })

  it("shows Text and Audio options", () => {
    render(
      <PreferenceScreen kind="interaction" nextHref="/onboarding/ready" />
    )
    expect(screen.getByText("Text")).toBeInTheDocument()
    expect(screen.getByText("Audio")).toBeInTheDocument()
  })

  it("selects Text by default", () => {
    render(
      <PreferenceScreen kind="interaction" nextHref="/onboarding/ready" />
    )
    const textButton = screen.getByRole("button", { name: /text/i })
    expect(textButton).toHaveAttribute("aria-pressed", "true")
  })

  it("adds Audio when clicked so both are selected", async () => {
    const user = userEvent.setup()
    render(
      <PreferenceScreen kind="interaction" nextHref="/onboarding/ready" />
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
      <PreferenceScreen kind="interaction" nextHref="/onboarding/ready" />
    )

    // Text is the only selected option — clicking it should not deselect
    await user.click(screen.getByRole("button", { name: /text/i }))

    expect(
      screen.getByRole("button", { name: /text/i })
    ).toHaveAttribute("aria-pressed", "true")
  })
})

describe("PreferenceScreen pictures", () => {
  it.each([
    ["fontSize", "font-size"],
    ["script", "script"],
    ["interaction", "interaction"],
  ] as const)("shows the %s screen its own picture", (kind, artwork) => {
    const { container } = render(
      <PreferenceScreen kind={kind} nextHref="/onboarding/ready" />
    )
    const pictures = [...container.querySelectorAll("[data-artwork]")]

    expect(pictures.map((svg) => svg.getAttribute("data-artwork"))).toEqual([
      artwork,
    ])
  })
})
