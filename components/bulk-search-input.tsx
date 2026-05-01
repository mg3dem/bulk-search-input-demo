"use client"

import * as React from "react"
import { cn } from "@/lib/utils"

interface SearchItem {
  value: string
  found: boolean
}

interface BulkSearchInputProps {
  placeholder?: string
  onSearch?: (items: SearchItem[]) => void
  validateItem?: (value: string) => Promise<boolean> | boolean
  className?: string
  bulkThreshold?: number
}

export function BulkSearchInput({
  placeholder = "Search by ID...",
  onSearch,
  validateItem,
  className,
  bulkThreshold = 2,
}: BulkSearchInputProps) {
  const [items, setItems] = React.useState<SearchItem[]>([])
  const [isBulkMode, setIsBulkMode] = React.useState(false)
  const [isValidating, setIsValidating] = React.useState(false)
  const editorRef = React.useRef<HTMLDivElement>(null)
  const debounceRef = React.useRef<NodeJS.Timeout | null>(null)
  const lastValidatedText = React.useRef<string>("")

  const parseInput = (value: string): string[] => {
    return value
      .split(/[,\s\t\n]+/)
      .map((item) => item.trim())
      .filter((item) => /^\d+$/.test(item))
  }

  const validateAndHighlight = React.useCallback(async (text: string) => {
    const parsed = parseInput(text)
    
    if (parsed.length === 0) {
      setItems([])
      setIsBulkMode(false)
      onSearch?.([])
      return
    }

    if (parsed.length >= bulkThreshold) {
      setIsBulkMode(true)
    }

    // Skip if text hasn't changed
    if (text === lastValidatedText.current) return
    lastValidatedText.current = text

    setIsValidating(true)
    const uniqueValues = [...new Set(parsed)]

    const validatedItems: SearchItem[] = await Promise.all(
      uniqueValues.map(async (value) => {
        const found = validateItem ? await validateItem(value) : true
        return { value, found }
      })
    )

    setItems(validatedItems)
    setIsValidating(false)
    onSearch?.(validatedItems)

    // Apply highlighting
    if (editorRef.current) {
      const invalidValues = validatedItems.filter((item) => !item.found).map((item) => item.value)
      applyHighlighting(invalidValues)
    }
  }, [validateItem, onSearch, bulkThreshold])

  const applyHighlighting = (invalidValues: string[]) => {
    if (!editorRef.current) return

    const selection = window.getSelection()
    const range = selection?.rangeCount ? selection.getRangeAt(0) : null
    
    // Calculate cursor position as text offset
    let cursorOffset = 0
    if (range && editorRef.current.contains(range.startContainer)) {
      const walker = document.createTreeWalker(
        editorRef.current,
        NodeFilter.SHOW_TEXT,
        null
      )
      let node = walker.nextNode()
      while (node && node !== range.startContainer) {
        cursorOffset += node.textContent?.length || 0
        node = walker.nextNode()
      }
      cursorOffset += range.startOffset
    }

    const text = editorRef.current.innerText

    if (invalidValues.length === 0) {
      editorRef.current.innerText = text
    } else {
      const pattern = new RegExp(`\\b(${invalidValues.join("|")})\\b`, "g")
      editorRef.current.innerHTML = text.replace(
        pattern,
        '<span class="text-red-500 underline decoration-red-500 decoration-wavy underline-offset-2">$1</span>'
      )
    }

    // Restore cursor
    restoreCursor(cursorOffset)
  }

  const restoreCursor = (offset: number) => {
    if (!editorRef.current || offset <= 0) return

    const selection = window.getSelection()
    const newRange = document.createRange()
    const walker = document.createTreeWalker(
      editorRef.current,
      NodeFilter.SHOW_TEXT,
      null
    )
    
    let currentOffset = 0
    let node = walker.nextNode()

    while (node) {
      const nodeLength = node.textContent?.length || 0
      if (currentOffset + nodeLength >= offset) {
        const posInNode = Math.min(offset - currentOffset, nodeLength)
        newRange.setStart(node, posInNode)
        newRange.collapse(true)
        selection?.removeAllRanges()
        selection?.addRange(newRange)
        break
      }
      currentOffset += nodeLength
      node = walker.nextNode()
    }
  }

  const handleInput = () => {
    if (!editorRef.current) return

    const text = editorRef.current.innerText

    // Debounce validation
    if (debounceRef.current) {
      clearTimeout(debounceRef.current)
    }

    debounceRef.current = setTimeout(() => {
      validateAndHighlight(text)
    }, 300)
  }

  const handlePaste = (e: React.ClipboardEvent<HTMLDivElement>) => {
    e.preventDefault()
    const text = e.clipboardData.getData("text/plain")
    document.execCommand("insertText", false, text)
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    // Allow normal enter behavior for multiline
    if (e.key === "Enter" && !e.shiftKey) {
      // Let the default behavior happen (new line)
    }
  }

  const clearAll = () => {
    setItems([])
    setIsBulkMode(false)
    lastValidatedText.current = ""
    if (editorRef.current) {
      editorRef.current.innerText = ""
    }
    onSearch?.([])
  }

  const foundCount = items.filter((item) => item.found).length
  const notFoundCount = items.filter((item) => !item.found).length

  return (
    <div className={cn("w-full space-y-2", className)}>
      <div
        ref={editorRef}
        contentEditable
        onInput={handleInput}
        onPaste={handlePaste}
        onKeyDown={handleKeyDown}
        suppressContentEditableWarning
        data-placeholder={placeholder}
        className={cn(
          "border-input bg-background focus:border-ring focus:ring-ring/50 relative w-full rounded-md border p-3 text-sm shadow-xs outline-none transition-all focus:ring-[3px]",
          "min-h-[40px] max-h-[120px] overflow-y-auto",
          "empty:before:text-muted-foreground empty:before:pointer-events-none empty:before:content-[attr(data-placeholder)]",
          isValidating && "opacity-70"
        )}
        style={{ whiteSpace: "pre-wrap", wordBreak: "break-word" }}
      />

      {!isBulkMode && (
        <p className="text-muted-foreground text-xs">
          Enter multiple numeric IDs separated by commas or spaces
        </p>
      )}

      {isBulkMode && (
        <div className="flex items-center justify-between">
          <div className="text-muted-foreground flex gap-4 text-sm">
            <span>
              <span className="text-foreground font-medium">{items.length}</span>{" "}
              total
            </span>
            {foundCount > 0 && (
              <span>
                <span className="font-medium text-green-600 dark:text-green-400">
                  {foundCount}
                </span>{" "}
                found
              </span>
            )}
            {notFoundCount > 0 && (
              <span>
                <span className="font-medium text-red-500">
                  {notFoundCount}
                </span>{" "}
                not found
              </span>
            )}
            {isValidating && (
              <span className="text-muted-foreground animate-pulse">
                Validating...
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={clearAll}
            className="text-muted-foreground hover:text-foreground text-sm underline-offset-4 transition-colors hover:underline"
          >
            Clear all
          </button>
        </div>
      )}
    </div>
  )
}
