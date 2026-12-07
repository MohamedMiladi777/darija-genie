import ExcelJS from "exceljs"

import { requireContentEditor } from "@/lib/content-editor-auth"
import { scenarioIds } from "@/app/(main)/learning/scenarios/scenario-data"

export const runtime = "nodejs"

const questionColumns = [
  { header: "Scenario", key: "scenario", width: 20 },
  { header: "Question ID", key: "question_id", width: 24 },
  { header: "Prompt", key: "prompt", width: 42 },
  { header: "Correct answer", key: "correct_answer", width: 32 },
  {
    header: "Accepted answers (separate with |)",
    key: "accepted_answers",
    width: 44,
  },
  { header: "Audio filename", key: "audio_filename", width: 30 },
]

export async function GET(): Promise<Response> {
  const editor = await requireContentEditor()
  if (!editor.ok) return editor.response

  const workbook = new ExcelJS.Workbook()
  workbook.creator = "Darija Genie"
  workbook.subject = "Listening quiz content template"
  workbook.title = "Darija Genie listening quiz questions"
  workbook.created = new Date()

  const questions = workbook.addWorksheet("Questions")
  questions.columns = questionColumns
  questions.views = [{ state: "frozen", ySplit: 1 }]
  questions.autoFilter = "A1:F1"
  questions.getRow(1).font = { bold: true, color: { argb: "FFFFFFFF" } }
  questions.getRow(1).fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FF193CB8" },
  }
  questions.getRow(1).height = 30
  for (let row = 2; row <= 101; row += 1) {
    questions.getCell(row, 1).dataValidation = {
      type: "list",
      allowBlank: false,
      formulae: [`"${scenarioIds.join(",")}"`],
      showErrorMessage: true,
      errorTitle: "Choose a scenario",
      error: `Use one of: ${scenarioIds.join(", ")}`,
    }
  }

  const instructions = workbook.addWorksheet("Read Me")
  instructions.columns = [{ width: 34 }, { width: 96 }]
  instructions.addRows([
    ["Darija Genie — listening quiz import", ""],
    [
      "One workbook per batch",
      "Use the Questions tab. Each non-empty row is one listening question.",
    ],
    ["Scenario", `Choose one of: ${scenarioIds.join(", ")}`],
    [
      "Question ID",
      "A unique short ID, such as restaurant-tea-01. Do not reuse IDs already published for this scenario.",
    ],
    [
      "Prompt",
      "The instruction learners see, e.g. Listen and type what you hear.",
    ],
    [
      "Correct answer",
      "The preferred answer, in Darija script or transliteration.",
    ],
    [
      "Accepted answers",
      "Optional alternatives separated with | (a vertical bar).",
    ],
    [
      "Audio filename",
      "The exact name of a recording uploaded with this workbook, e.g. restaurant-tea-01.mp3.",
    ],
    [
      "Audio files",
      "Supported formats: MP3, WAV, M4A, WebM, OGG. Keep each file under 4 MB.",
    ],
    [
      "Import limits",
      "Up to 100 questions per workbook. Formulas are not supported; enter plain values.",
    ],
    [
      "Publishing",
      "Imports are drafts. Preview the questions and audio in Darija Genie, then publish the batch.",
    ],
    [
      "Example",
      "See the Example tab. Delete the example row before using it as your Questions sheet.",
    ],
  ])
  instructions.getRow(1).font = { bold: true, size: 16 }
  instructions.eachRow((row, rowNumber) => {
    if (rowNumber > 1) row.getCell(1).font = { bold: true }
    row.alignment = { vertical: "top", wrapText: true }
    row.height = rowNumber === 1 ? 28 : 34
  })

  const example = workbook.addWorksheet("Example")
  example.columns = questionColumns
  example.addRow(questionColumns.map((column) => column.header))
  example.addRow([
    "restaurant-1",
    "restaurant-tea-01",
    "Listen and type what you hear.",
    "بغيت أتاي عافاك",
    "bghit atay afak | بغيت أتاي عافاك",
    "restaurant-tea-01.mp3",
  ])
  example.getRow(1).font = { bold: true, color: { argb: "FFFFFFFF" } }
  example.getRow(1).fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FF193CB8" },
  }
  example.getRow(2).alignment = { vertical: "top", wrapText: true }
  example.views = [{ state: "frozen", ySplit: 1 }]

  const file = await workbook.xlsx.writeBuffer()
  return new Response(new Uint8Array(file), {
    headers: {
      "Cache-Control": "private, no-store",
      "Content-Disposition":
        'attachment; filename="darija-genie-listening-quiz-template.xlsx"',
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    },
  })
}
