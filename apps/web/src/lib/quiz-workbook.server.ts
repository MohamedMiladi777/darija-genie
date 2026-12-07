import "server-only"

import ExcelJS from "exceljs"

import { scenarioIds } from "@/app/(main)/learning/scenarios/scenario-data"

export const MAX_QUIZ_QUESTIONS_PER_BATCH = 100
export const MAX_WORKBOOK_BYTES = 1_000_000
export const MAX_AUDIO_BYTES = 4_000_000

export type WorkbookIssue = {
  row?: number
  field?: string
  message: string
}

export type ParsedListeningQuestion = {
  scenarioSlug: (typeof scenarioIds)[number]
  questionKey: string
  prompt: string
  correctAnswer: string
  acceptedAnswers: string[]
  audioFilename: string
  sortOrder: number
}

export type ParsedListeningWorkbook =
  | { ok: true; questions: ParsedListeningQuestion[] }
  | { ok: false; issues: WorkbookIssue[] }

const requiredHeaders = [
  "scenario",
  "question_id",
  "prompt",
  "correct_answer",
  "accepted_answers",
  "audio_filename",
] as const

function normalizeHeader(value: string): string {
  return value
    .toLowerCase()
    .replace(/\s*\([^)]*\)/g, "")
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
}

function cellText(
  worksheet: ExcelJS.Worksheet,
  rowNumber: number,
  columnNumber: number,
  field: string,
  issues: WorkbookIssue[]
): string {
  const cell = worksheet.getRow(rowNumber).getCell(columnNumber)
  if (cell.type === ExcelJS.ValueType.Formula) {
    issues.push({
      row: rowNumber,
      field,
      message: "Formulas are not supported; enter a plain value.",
    })
    return ""
  }

  const value = cell.value
  if (value === null || value === undefined) return ""
  if (typeof value === "string" || typeof value === "number") {
    return String(value).trim()
  }
  issues.push({
    row: rowNumber,
    field,
    message: "Enter plain text in this cell.",
  })
  return ""
}

function isAudioFilename(value: string): boolean {
  return (
    value.length <= 128 &&
    !value.includes("/") &&
    !value.includes("\\") &&
    /^[\p{L}\p{N}][\p{L}\p{N} ._()-]*\.(mp3|wav|m4a|webm|ogg)$/iu.test(value)
  )
}

export async function parseListeningWorkbook(
  workbookBytes: Uint8Array
): Promise<ParsedListeningWorkbook> {
  if (workbookBytes.byteLength === 0) {
    return { ok: false, issues: [{ message: "The workbook is empty." }] }
  }
  if (workbookBytes.byteLength > MAX_WORKBOOK_BYTES) {
    return {
      ok: false,
      issues: [{ message: "The workbook must be 1 MB or smaller." }],
    }
  }

  const workbook = new ExcelJS.Workbook()
  try {
    const excelBuffer = Buffer.from(workbookBytes) as unknown as Parameters<
      typeof workbook.xlsx.load
    >[0]
    await workbook.xlsx.load(excelBuffer)
  } catch {
    return {
      ok: false,
      issues: [
        {
          message:
            "This file could not be opened as an .xlsx workbook. Download a fresh template and try again.",
        },
      ],
    }
  }

  const worksheet = workbook.getWorksheet("Questions")
  if (!worksheet) {
    return {
      ok: false,
      issues: [
        {
          message:
            'The workbook needs a sheet named "Questions". Use the Darija Genie template.',
        },
      ],
    }
  }

  const issues: WorkbookIssue[] = []
  const headerColumns = new Map<string, number>()
  worksheet.getRow(1).eachCell((cell, columnNumber) => {
    if (typeof cell.value === "string") {
      headerColumns.set(normalizeHeader(cell.value), columnNumber)
    }
  })

  for (const header of requiredHeaders) {
    if (!headerColumns.has(header)) {
      issues.push({
        row: 1,
        field: header,
        message: `The "${header.replaceAll("_", " ")}" column is missing.`,
      })
    }
  }
  if (issues.length > 0) return { ok: false, issues }

  const questions: ParsedListeningQuestion[] = []
  const seenKeys = new Set<string>()

  for (let rowNumber = 2; rowNumber <= worksheet.rowCount; rowNumber += 1) {
    const read = (header: (typeof requiredHeaders)[number]) =>
      cellText(worksheet, rowNumber, headerColumns.get(header)!, header, issues)
    const values = {
      scenario: read("scenario"),
      question_id: read("question_id"),
      prompt: read("prompt"),
      correct_answer: read("correct_answer"),
      accepted_answers: read("accepted_answers"),
      audio_filename: read("audio_filename"),
    }
    if (Object.values(values).every((value) => value === "")) continue
    if (questions.length >= MAX_QUIZ_QUESTIONS_PER_BATCH) {
      issues.push({
        row: rowNumber,
        message: `A batch can contain at most ${MAX_QUIZ_QUESTIONS_PER_BATCH} questions.`,
      })
      break
    }

    const scenarioSlug =
      values.scenario as ParsedListeningQuestion["scenarioSlug"]
    if (!scenarioIds.includes(scenarioSlug)) {
      issues.push({
        row: rowNumber,
        field: "scenario",
        message: `Choose one of: ${scenarioIds.join(", ")}.`,
      })
    }

    const questionKey = values.question_id.toLowerCase()
    if (!/^[a-z0-9][a-z0-9_-]{1,63}$/.test(questionKey)) {
      issues.push({
        row: rowNumber,
        field: "question_id",
        message: "Use 2–64 letters, numbers, hyphens, or underscores.",
      })
    }

    const prompt = values.prompt
    if (!prompt || prompt.length > 500) {
      issues.push({
        row: rowNumber,
        field: "prompt",
        message: "Enter a prompt between 1 and 500 characters.",
      })
    }

    const correctAnswer = values.correct_answer
    if (!correctAnswer || correctAnswer.length > 500) {
      issues.push({
        row: rowNumber,
        field: "correct_answer",
        message: "Enter a correct answer between 1 and 500 characters.",
      })
    }

    const audioFilename = values.audio_filename
    if (!isAudioFilename(audioFilename)) {
      issues.push({
        row: rowNumber,
        field: "audio_filename",
        message: "Use a filename ending in .mp3, .wav, .m4a, .webm, or .ogg.",
      })
    }

    const duplicateKey = `${scenarioSlug}:${questionKey}`
    if (seenKeys.has(duplicateKey)) {
      issues.push({
        row: rowNumber,
        field: "question_id",
        message: "This question ID appears more than once in the workbook.",
      })
    }
    seenKeys.add(duplicateKey)

    questions.push({
      scenarioSlug,
      questionKey,
      prompt,
      correctAnswer,
      acceptedAnswers: [
        ...new Set(
          values.accepted_answers
            .split("|")
            .map((answer) => answer.trim())
            .filter(Boolean)
        ),
      ],
      audioFilename,
      sortOrder: questions.length,
    })
  }

  if (questions.length === 0 && issues.length === 0) {
    issues.push({
      message: "Add at least one question under the header row.",
    })
  }

  return issues.length > 0 ? { ok: false, issues } : { ok: true, questions }
}
