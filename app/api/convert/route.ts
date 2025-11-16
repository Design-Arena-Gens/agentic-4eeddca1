import { NextRequest, NextResponse } from 'next/server'
// @ts-ignore
import pdf from 'pdf-parse'

function extractPointWiseNotes(text: string): string[] {
  // Remove excessive whitespace and newlines
  let cleanedText = text.replace(/\s+/g, ' ').trim()

  // Split into sentences
  const sentences = cleanedText.match(/[^.!?]+[.!?]+/g) || []

  // Filter and clean sentences
  const notes: string[] = []

  for (const sentence of sentences) {
    const trimmed = sentence.trim()

    // Skip very short or very long sentences
    if (trimmed.length < 15 || trimmed.length > 300) continue

    // Skip sentences that are likely headers or page numbers
    if (trimmed.match(/^(chapter|page|\d+)$/i)) continue

    // Clean up the sentence
    let cleaned = trimmed
      .replace(/\s+/g, ' ')
      .replace(/^\d+\.?\s*/, '') // Remove leading numbers
      .trim()

    if (cleaned.length >= 15) {
      notes.push(cleaned)
    }
  }

  // If we have too many notes, take only the most substantial ones
  if (notes.length > 50) {
    // Sort by length and take the longer ones (more content)
    notes.sort((a, b) => b.length - a.length)
    return notes.slice(0, 50)
  }

  // If we have very few notes, try to split by paragraphs
  if (notes.length < 5) {
    const paragraphs = cleanedText.split(/\n\n+/)
    const paraList: string[] = []

    for (const para of paragraphs) {
      const trimmed = para.trim()
      if (trimmed.length >= 30 && trimmed.length <= 400) {
        paraList.push(trimmed)
      }
    }

    if (paraList.length > notes.length) {
      return paraList.slice(0, 30)
    }
  }

  return notes.slice(0, 30)
}

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData()
    const file = formData.get('file') as File

    if (!file) {
      return NextResponse.json(
        { error: 'No file provided' },
        { status: 400 }
      )
    }

    if (file.type !== 'application/pdf') {
      return NextResponse.json(
        { error: 'File must be a PDF' },
        { status: 400 }
      )
    }

    // Convert file to buffer
    const bytes = await file.arrayBuffer()
    const buffer = Buffer.from(bytes)

    // Parse PDF
    const data = await pdf(buffer)

    if (!data.text || data.text.trim().length === 0) {
      return NextResponse.json(
        { error: 'Could not extract text from PDF. The PDF might be image-based or encrypted.' },
        { status: 400 }
      )
    }

    // Extract point-wise notes
    const notes = extractPointWiseNotes(data.text)

    if (notes.length === 0) {
      return NextResponse.json(
        { error: 'Could not generate notes from the PDF content' },
        { status: 400 }
      )
    }

    return NextResponse.json({ notes })

  } catch (error) {
    console.error('Error processing PDF:', error)
    return NextResponse.json(
      { error: 'Failed to process PDF. Please try another file.' },
      { status: 500 }
    )
  }
}
