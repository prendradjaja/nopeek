import { useState, useRef, useEffect } from 'react'
import { useLocalStorage } from '@uidotdev/usehooks'

const DOUBLE_TAP_MS = 300
const DATETIME_MS = 1000
const OVERLAY_VISIBLE_INITIAL_VALUE: boolean = import.meta.env.VITE_NOTEPAD !== 'true';

function App() {
  const [text, setText] = useLocalStorage('editor-text', '')
  const [overlayVisible, setOverlayVisible] = useState(
    OVERLAY_VISIBLE_INITIAL_VALUE
  )
  const [holdingBacktick, setHoldingBacktick] = useState(false)
  const lastBacktickTime = useRef(0)
  const lastDateTime = useRef(0)

  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const overlayRef = useRef<HTMLDivElement>(null)

  const syncScroll = () => {
    if (textareaRef.current && overlayRef.current) {
      overlayRef.current.style.top = `-${textareaRef.current.scrollTop}px`
    }
  }

  useEffect(() => {
    syncScroll()
  }, [text])

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === '`' || (e.key === 't' && e.ctrlKey)) {
      e.preventDefault()

      if (!holdingBacktick) {
        const now = Date.now()
        if (now - lastBacktickTime.current < DOUBLE_TAP_MS) {
          setOverlayVisible((v) => !v)
          lastBacktickTime.current = 0
        } else {
          lastBacktickTime.current = now
          setHoldingBacktick(true)
        }
      }
    }

    if (e.ctrlKey && (e.key === 'm' || e.key === 'j')) {
      e.preventDefault()
      const textarea = textareaRef.current
      if (!textarea) return

      const start = textarea.selectionStart
      const end = textarea.selectionEnd
      const newText = text.slice(0, start) + '\n' + text.slice(end)
      setText(newText)

      requestAnimationFrame(() => {
        textarea.selectionStart = textarea.selectionEnd = start + 1
      })
    }

    if (e.ctrlKey && e.key === 'w') {
      e.preventDefault()
      const textarea = textareaRef.current
      if (!textarea) return

      const end = textarea.selectionStart
      let start = end

      // Skip whitespace backwards
      while (start > 0 && /\s/.test(text[start - 1])) {
        start--
      }
      // Skip non-whitespace backwards
      while (start > 0 && !/\s/.test(text[start - 1])) {
        start--
      }

      const newText = text.slice(0, start) + text.slice(end)
      setText(newText)

      requestAnimationFrame(() => {
        textarea.selectionStart = textarea.selectionEnd = start
      })
    }

    if (e.ctrlKey && e.key === 'u') {
      e.preventDefault()
      const textarea = textareaRef.current
      if (!textarea) return

      const pos = textarea.selectionStart
      const lineStart = text.lastIndexOf('\n', pos - 1) + 1
      const newText = text.slice(0, lineStart) + text.slice(pos)
      setText(newText)

      requestAnimationFrame(() => {
        textarea.selectionStart = textarea.selectionEnd = lineStart
      })
    }

    if (e.altKey && e.key === 'ƒ') {
      e.preventDefault()
      const textarea = textareaRef.current
      if (!textarea) return

      let pos = textarea.selectionStart
      while (pos < text.length && /\s/.test(text[pos])) pos++
      while (pos < text.length && !/\s/.test(text[pos])) pos++

      requestAnimationFrame(() => {
        textarea.selectionStart = textarea.selectionEnd = pos
      })
    }

    if (e.altKey && e.key === '∫') {
      e.preventDefault()
      const textarea = textareaRef.current
      if (!textarea) return

      let pos = textarea.selectionStart
      while (pos > 0 && /\s/.test(text[pos - 1])) pos--
      while (pos > 0 && !/\s/.test(text[pos - 1])) pos--

      requestAnimationFrame(() => {
        textarea.selectionStart = textarea.selectionEnd = pos
      })
    }

    if (e.ctrlKey && e.shiftKey && e.key === 'D') {
      e.preventDefault()
      const textarea = textareaRef.current
      if (!textarea) return

      // First press inserts the date; a quick second press appends the time
      const now = new Date()
      let stamp: string
      if (now.getTime() - lastDateTime.current < DATETIME_MS) {
        const hours = now.getHours()
        const minutes = now.getMinutes().toString().padStart(2, '0')
        const ampm = hours >= 12 ? 'pm' : 'am'
        const hours12 = hours % 12 || 12
        stamp = ` ${hours12}:${minutes}${ampm}`
        lastDateTime.current = 0
      } else {
        const day = now.toLocaleDateString('en-US', { weekday: 'short' })
        const month = now.getMonth() + 1
        const date = now.getDate()
        stamp = `${day} ${month}/${date}`
        lastDateTime.current = now.getTime()
      }

      const pos = textarea.selectionStart
      const newText = text.slice(0, pos) + stamp + text.slice(textarea.selectionEnd)
      setText(newText)

      requestAnimationFrame(() => {
        textarea.selectionStart = textarea.selectionEnd = pos + stamp.length
      })
    }

    if (e.ctrlKey && e.shiftKey && e.key === 'T') {
      e.preventDefault()
      const textarea = textareaRef.current
      if (!textarea) return

      const now = new Date()
      const hours = now.getHours()
      const minutes = now.getMinutes().toString().padStart(2, '0')
      const ampm = hours >= 12 ? 'pm' : 'am'
      const hours12 = hours % 12 || 12
      const stamp = `${hours12}:${minutes}${ampm}`

      const pos = textarea.selectionStart
      const newText = text.slice(0, pos) + stamp + text.slice(textarea.selectionEnd)
      setText(newText)

      requestAnimationFrame(() => {
        textarea.selectionStart = textarea.selectionEnd = pos + stamp.length
      })
    }

    if (e.ctrlKey && e.shiftKey && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
      e.preventDefault()
      const textarea = textareaRef.current
      if (!textarea) return

      // Expand selection to full line boundaries
      const selStart = textarea.selectionStart
      const selEnd = textarea.selectionEnd
      const blockStart = text.lastIndexOf('\n', selStart - 1) + 1
      const blockEndRaw = text.indexOf('\n', selEnd)
      const blockEnd = blockEndRaw === -1 ? text.length : blockEndRaw
      const block = text.slice(blockStart, blockEnd)

      if (e.key === 'ArrowUp' && blockStart > 0) {
        const prevLineStart = text.lastIndexOf('\n', blockStart - 2) + 1
        const prevLine = text.slice(prevLineStart, blockStart - 1)
        const newText = text.slice(0, prevLineStart) + block + '\n' + prevLine + text.slice(blockEnd)
        setText(newText)
        requestAnimationFrame(() => {
          textarea.selectionStart = prevLineStart
          textarea.selectionEnd = prevLineStart + block.length
        })
      }

      if (e.key === 'ArrowDown' && blockEnd < text.length) {
        const nextLineEnd = text.indexOf('\n', blockEnd + 1)
        const actualNextEnd = nextLineEnd === -1 ? text.length : nextLineEnd
        const nextLine = text.slice(blockEnd + 1, actualNextEnd)
        const newText = text.slice(0, blockStart) + nextLine + '\n' + block + text.slice(actualNextEnd)
        const newBlockStart = blockStart + nextLine.length + 1
        setText(newText)
        requestAnimationFrame(() => {
          textarea.selectionStart = newBlockStart
          textarea.selectionEnd = newBlockStart + block.length
        })
      }
    }
  }

  const handleKeyUp = (e: React.KeyboardEvent) => {
    if (e.key === '`' || (e.key === 't' && e.ctrlKey)) {
      setHoldingBacktick(false)
    }
  }

  const showOverlay = holdingBacktick ? !overlayVisible : overlayVisible
  const lines = text.split('\n')

  return (
    <div className="editor-wrapper">
      <div
        ref={overlayRef}
        className="editor-overlay"
        style={{ visibility: showOverlay ? 'visible' : 'hidden' }}
      >
        {lines.map((line, i) => (
          <span key={i}>
            {line.split(/( +)/).map((segment, j) =>
              segment.match(/^ +$/) ? (
                segment
              ) : (
                <span key={j} className="line">
                  {segment}
                </span>
              )
            )}
            {i < lines.length - 1 && '\n'}
          </span>
        ))}
      </div>
      <textarea
        ref={textareaRef}
        className="editor-textarea"
        autoFocus
        value={text}
        onChange={(e) => setText(e.target.value)}
        onScroll={syncScroll}
        onKeyDown={handleKeyDown}
        onKeyUp={handleKeyUp}
        style={{ color: showOverlay ? 'transparent' : 'inherit', caretColor: 'black' }}
      />
    </div>
  )
}

export default App
