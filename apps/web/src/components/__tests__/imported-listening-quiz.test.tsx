import { describe, it, expect, vi, beforeEach } from "vitest"
import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}))

vi.mock("@workspace/ui/components/button", () => ({
  Button: ({ children, ...props }: any) => (
    <button {...props}>{children}</button>
  ),
  buttonVariants: () => "",
}))

vi.mock("@workspace/ui/components/card", () => ({
  Card: ({ children, ...props }: any) => <div {...props}>{children}</div>,
  CardContent: ({ children, ...props }: any) => (
    <div {...props}>{children}</div>
  ),
  CardHeader: ({ children, ...props }: any) => (
    <div {...props}>{children}</div>
  ),
  CardTitle: ({ children, ...props }: any) => <h3 {...props}>{children}</h3>,
}))

vi.mock("@/components/icons", () => ({
  ArrowRightIcon: (props: any) => <span data-testid="arrow-icon" {...props} />,
  CheckIcon: (props: any) => <span data-testid="check-icon" {...props} />,
  RefreshIcon: (props: any) => <span data-testid="refresh-icon" {...props} />,
}))

import ImportedListeningQuiz from "@/components/imported-listening-quiz"
import type { ListeningQuestionContent } from "@/lib/quiz-content.server"

const mockQuestions: ListeningQuestionContent[] = [
  {
    id: "id-1",
    questionKey: "q1",
    scenarioSlug: "test",
    prompt: "What is this word?",
    correctAnswer: "أتاي",
    acceptedAnswers: ["اتاي", "atay"],
    audioUrl: "/api/content/audio/test-1",
    sortOrder: 1,
  },
  {
    id: "id-2",
    questionKey: "q2",
    scenarioSlug: "test",
    prompt: "Type what you hear",
    correctAnswer: "خبز",
    acceptedAnswers: ["khobz"],
    audioUrl: "/api/content/audio/test-2",
    sortOrder: 2,
  },
]

describe("ImportedListeningQuiz", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("renders empty state when questions array is empty", () => {
    render(<ImportedListeningQuiz scenario="Café" questions={[]} />)
    expect(
      screen.getByText(/no published listening questions/i)
    ).toBeInTheDocument()
  })

  it("renders the first question prompt and heading", () => {
    render(
      <ImportedListeningQuiz scenario="Café" questions={mockQuestions} />
    )
    expect(screen.getByText("Listen and write")).toBeInTheDocument()
    expect(screen.getByText("What is this word?")).toBeInTheDocument()
  })

  it("shows progress indicator", () => {
    render(
      <ImportedListeningQuiz scenario="Café" questions={mockQuestions} />
    )
    expect(screen.getByText("Question 1 of 2")).toBeInTheDocument()
  })

  it("disables check button when textarea is empty", () => {
    render(
      <ImportedListeningQuiz scenario="Café" questions={mockQuestions} />
    )
    const button = screen.getByRole("button", { name: /check answer/i })
    expect(button).toBeDisabled()
  })

  it("enables check button after typing an answer", async () => {
    const user = userEvent.setup()
    render(
      <ImportedListeningQuiz scenario="Café" questions={mockQuestions} />
    )
    const textarea = screen.getByLabelText("Your answer")
    await user.type(textarea, "some answer")

    const button = screen.getByRole("button", { name: /check answer/i })
    expect(button).toBeEnabled()
  })

  it("shows correct feedback for the right answer", async () => {
    const user = userEvent.setup()
    render(
      <ImportedListeningQuiz scenario="Café" questions={mockQuestions} />
    )
    const textarea = screen.getByLabelText("Your answer")
    await user.type(textarea, "أتاي")
    await user.click(screen.getByRole("button", { name: /check answer/i }))

    expect(screen.getByText(/correct — nice work!/i)).toBeInTheDocument()
  })

  it("accepts an alternative answer", async () => {
    const user = userEvent.setup()
    render(
      <ImportedListeningQuiz scenario="Café" questions={mockQuestions} />
    )
    const textarea = screen.getByLabelText("Your answer")
    await user.type(textarea, "atay")
    await user.click(screen.getByRole("button", { name: /check answer/i }))

    expect(screen.getByText(/correct — nice work!/i)).toBeInTheDocument()
  })

  it("shows the correct answer on wrong submission", async () => {
    const user = userEvent.setup()
    render(
      <ImportedListeningQuiz scenario="Café" questions={mockQuestions} />
    )
    const textarea = screen.getByLabelText("Your answer")
    await user.type(textarea, "wrong answer")
    await user.click(screen.getByRole("button", { name: /check answer/i }))

    expect(screen.getByText(/not quite/i)).toBeInTheDocument()
    expect(screen.getByText("أتاي")).toBeInTheDocument()
  })

  it("shows next question button after checking", async () => {
    const user = userEvent.setup()
    render(
      <ImportedListeningQuiz scenario="Café" questions={mockQuestions} />
    )
    const textarea = screen.getByLabelText("Your answer")
    await user.type(textarea, "أتاي")
    await user.click(screen.getByRole("button", { name: /check answer/i }))

    expect(
      screen.getByRole("button", { name: /next question/i })
    ).toBeInTheDocument()
  })

  it("advances to question 2 when clicking next", async () => {
    const user = userEvent.setup()
    render(
      <ImportedListeningQuiz scenario="Café" questions={mockQuestions} />
    )

    const textarea = screen.getByLabelText("Your answer")
    await user.type(textarea, "أتاي")
    await user.click(screen.getByRole("button", { name: /check answer/i }))
    await user.click(screen.getByRole("button", { name: /next question/i }))

    expect(screen.getByText("Question 2 of 2")).toBeInTheDocument()
    expect(
      screen.getByRole("heading", { level: 1, name: "Listen and write" })
    ).toBeInTheDocument()
  })

  it("shows practice complete with correct count after all questions", async () => {
    const user = userEvent.setup()
    render(
      <ImportedListeningQuiz scenario="Café" questions={mockQuestions} />
    )

    // Answer question 1 correctly
    await user.type(screen.getByLabelText("Your answer"), "أتاي")
    await user.click(screen.getByRole("button", { name: /check answer/i }))
    await user.click(screen.getByRole("button", { name: /next question/i }))

    // Answer question 2 incorrectly
    await user.type(screen.getByLabelText("Your answer"), "wrong")
    await user.click(screen.getByRole("button", { name: /check answer/i }))
    await user.click(screen.getByRole("button", { name: /finish quiz/i }))

    expect(screen.getByText("Practice complete")).toBeInTheDocument()
    expect(screen.getByText(/1 of 2 correct/)).toBeInTheDocument()
  })

  it("resets the quiz when clicking try again", async () => {
    const user = userEvent.setup()
    render(
      <ImportedListeningQuiz scenario="Café" questions={mockQuestions} />
    )

    // Complete the quiz
    await user.type(screen.getByLabelText("Your answer"), "أتاي")
    await user.click(screen.getByRole("button", { name: /check answer/i }))
    await user.click(screen.getByRole("button", { name: /next question/i }))

    await user.type(screen.getByLabelText("Your answer"), "خبز")
    await user.click(screen.getByRole("button", { name: /check answer/i }))
    await user.click(screen.getByRole("button", { name: /finish quiz/i }))

    expect(screen.getByText("Practice complete")).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: /try again/i }))

    expect(screen.getByText("Question 1 of 2")).toBeInTheDocument()
    expect(screen.getByText("What is this word?")).toBeInTheDocument()
  })
})
