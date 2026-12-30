import { useEffect, useRef, useState, type ReactNode } from 'react'
import type { Parsed } from '../core/parse'

export function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string
  value: T
  options: [T, string][]
  onChange: (v: T) => void
}) {
  return (
    <div className="segmented" role="group" aria-label={label}>
      {options.map(([v, text]) => (
        <button key={v} aria-pressed={v === value} onClick={() => onChange(v)}>
          {text}
        </button>
      ))}
    </div>
  )
}

export const ModeSwitch = ({ practice, onChange }: { practice: boolean; onChange: (p: boolean) => void }) => (
  <Segmented
    label="حالت یادگیری"
    value={practice ? 'practice' : 'watch'}
    options={[
      ['watch', 'تماشا'],
      ['practice', 'تمرین'],
    ]}
    onChange={(v) => onChange(v === 'practice')}
  />
)

/** کادر عدد؛ هنگام خطا خودش فوکوس می‌گیرد تا معلوم باشد کجا باید نوشت */
export function NumberField({
  value,
  error,
  onChange,
}: {
  value: string
  error: string
  onChange: (v: string) => void
}) {
  const input = useRef<HTMLInputElement>(null)
  useEffect(() => {
    if (error) input.current?.focus()
  }, [error])
  return (
    <>
      <label className="number">
        عدد را اینجا بنویس:
        <input
          ref={input}
          dir="ltr"
          inputMode="numeric"
          value={value}
          placeholder="مثلاً 35"
          aria-invalid={!!error}
          onChange={(e) => onChange(e.target.value)}
        />
      </label>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
    </>
  )
}

/** ورودی «درخت دلخواه» با نمایش خطا کنار خودش */
export function CustomInput<T>({
  label,
  placeholder,
  parse,
  onSubmit,
  children,
}: {
  label: string
  placeholder: string
  parse: (s: string) => Parsed<T>
  onSubmit: (v: T) => void
  children?: ReactNode
}) {
  const [text, setText] = useState('')
  const [error, setError] = useState('')
  return (
    <details className="custom">
      <summary>ساخت درخت دلخواه</summary>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          const r = parse(text)
          setError(r.ok ? '' : r.error)
          if (r.ok) onSubmit(r.value)
        }}
      >
        <label>
          {label}
          <input dir="ltr" value={text} placeholder={placeholder} onChange={(e) => setText(e.target.value)} />
        </label>
        <button type="submit">ساختن</button>
        {children}
      </form>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
    </details>
  )
}
