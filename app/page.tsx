'use client'

import { useState, useRef } from 'react'

export default function Home() {
  const [file, setFile] = useState<File | null>(null)
  const [notes, setNotes] = useState<string[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [dragOver, setDragOver] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0]
    if (selectedFile && selectedFile.type === 'application/pdf') {
      setFile(selectedFile)
      setError('')
      setNotes([])
    } else {
      setError('Please select a valid PDF file')
    }
  }

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    setDragOver(true)
  }

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault()
    setDragOver(false)
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setDragOver(false)
    const droppedFile = e.dataTransfer.files[0]
    if (droppedFile && droppedFile.type === 'application/pdf') {
      setFile(droppedFile)
      setError('')
      setNotes([])
    } else {
      setError('Please drop a valid PDF file')
    }
  }

  const handleUpload = async () => {
    if (!file) return

    setLoading(true)
    setError('')

    const formData = new FormData()
    formData.append('file', file)

    try {
      const response = await fetch('/api/convert', {
        method: 'POST',
        body: formData,
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Failed to convert PDF')
      }

      setNotes(data.notes)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
    } finally {
      setLoading(false)
    }
  }

  const handleRemoveFile = () => {
    setFile(null)
    setNotes([])
    setError('')
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  const handleCopyNotes = () => {
    const notesText = notes.map((note, index) => `${index + 1}. ${note}`).join('\n')
    navigator.clipboard.writeText(notesText)
    alert('Notes copied to clipboard!')
  }

  return (
    <div className="container">
      <div className="header">
        <h1>📚 PDF to Notes Converter</h1>
        <p>Transform your PDFs into clear, point-wise study notes instantly</p>
      </div>

      <div className="card">
        {!loading && notes.length === 0 && (
          <>
            <div
              className={`upload-section ${dragOver ? 'dragover' : ''}`}
              onClick={() => fileInputRef.current?.click()}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
            >
              <div className="upload-icon">📄</div>
              <h2>Upload Your PDF</h2>
              <p>Drag and drop your PDF here, or click to browse</p>
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf"
                onChange={handleFileChange}
                className="file-input"
              />
              <button className="upload-btn" onClick={(e) => e.stopPropagation()}>
                Choose File
              </button>
            </div>

            {file && (
              <div className="file-info">
                <span className="file-name">📎 {file.name}</span>
                <button onClick={handleRemoveFile} className="remove-btn">
                  Remove
                </button>
              </div>
            )}

            {file && (
              <div style={{ textAlign: 'center', marginTop: '20px' }}>
                <button onClick={handleUpload} className="upload-btn">
                  Convert to Notes
                </button>
              </div>
            )}

            {error && <div className="error">{error}</div>}
          </>
        )}

        {loading && (
          <div className="loading">
            <div className="spinner"></div>
            <p>Converting your PDF to notes...</p>
          </div>
        )}

        {!loading && notes.length > 0 && (
          <div className="notes-section">
            <h2>
              <span>📝</span>
              Your Study Notes
            </h2>
            <ul className="notes-list">
              {notes.map((note, index) => (
                <li key={index} className="note-item">
                  <span className="note-number">{index + 1}</span>
                  {note}
                </li>
              ))}
            </ul>
            <div className="action-buttons">
              <button onClick={handleCopyNotes} className="copy-btn">
                📋 Copy All Notes
              </button>
              <button onClick={handleRemoveFile} className="new-btn">
                🔄 Convert Another PDF
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
