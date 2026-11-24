'use client'
import { QuestionType, LikertOptions, ChoiceOptions } from '@/lib/types'

export interface QuestionLike {
  id: string
  bank_id?: number
  question_text: string
  question_type: QuestionType
  options_json: LikertOptions | ChoiceOptions | null
  is_required?: boolean
}

export function QuestionRenderer({ question, value, onChange }: {
  question: QuestionLike
  value: string
  onChange: (v: string) => void
}) {
  const opts = question.options_json
  const choices = opts && 'choices' in opts ? opts.choices : null
  const scale = opts && 'scale' in opts ? opts.scale : 5
  const lowLabel = opts && 'low_label' in opts ? opts.low_label : ''
  const highLabel = opts && 'high_label' in opts ? opts.high_label : ''

  return (
    <fieldset>
      <legend className="text-sm font-medium text-slate-800 mb-2">
        {question.question_text}
        {question.is_required && <span className="text-red-500 ml-1">*</span>}
      </legend>

      {question.question_type === 'short_text' && (
        <textarea aria-label={question.question_text} required={question.is_required} rows={3} value={value} onChange={e => onChange(e.target.value)}
          className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none" />
      )}

      {question.bank_id === 3 && choices && (
        <select aria-label={question.question_text} required={question.is_required} value={value} onChange={e=>onChange(e.target.value)} className="input">
          <option value="">Select country</option>
          {choices.map(country=><option key={country} value={country}>{country}</option>)}
        </select>
      )}

      {question.bank_id !== 3 && question.question_type === 'multiple_choice' && choices && (
        <div className="space-y-2">
          {choices.map(c => (
            <label key={c} className="flex items-center gap-2 cursor-pointer">
              <input type="radio" name={question.id} value={c} checked={value === c} onChange={() => onChange(c)}
                className="accent-blue-600" />
              <span className="text-sm text-slate-700">{c}</span>
            </label>
          ))}
        </div>
      )}

      {question.question_type === 'checkbox' && choices && (
        <div className="space-y-2">
          {choices.map(c => {
            const selected = value ? value.split('||') : []
            return (
              <label key={c} className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={selected.includes(c)}
                  onChange={e => {
                    const next = e.target.checked ? [...selected, c] : selected.filter(s => s !== c)
                    onChange(next.join('||'))
                  }}
                  className="accent-blue-600" />
                <span className="text-sm text-slate-700">{c}</span>
              </label>
            )
          })}
        </div>
      )}

      {question.question_type === 'likert' && (
        <div>
          <div className="flex gap-2 justify-between mb-1">
            {Array.from({ length: scale }, (_, i) => i + 1).map(n => (
              <button key={n} type="button" onClick={() => onChange(String(n))}
                className={`flex-1 py-2 rounded-lg border-2 text-sm font-medium transition-colors
                  ${value === String(n)
                    ? 'bg-blue-600 border-blue-600 text-white'
                    : 'border-slate-300 text-slate-600 hover:border-blue-400'}`}>
                {n}
              </button>
            ))}
          </div>
          {lowLabel && highLabel && (
            <div className="flex justify-between text-xs text-slate-400 mt-1">
              <span>{lowLabel}</span>
              <span>{highLabel}</span>
            </div>
          )}
        </div>
      )}
    </fieldset>
  )
}
