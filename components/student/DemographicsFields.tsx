import {
  CURRENT_EDUCATION_STAGES,
  HIGHEST_EDUCATION_LEVELS,
} from '@/lib/student-demographics'

export type DemographicsFormValues = {
  birthMonth: string
  birthYear: string
  currentEducationStage: string
  highestEducationLevel: string
}

type Props = {
  values: DemographicsFormValues
  onChange: (values: DemographicsFormValues) => void
}

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
]

const currentYear = new Date().getUTCFullYear()

export function DemographicsFields({ values, onChange }: Props) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
      <Field label="Birth month">
        <select
          required
          value={values.birthMonth}
          onChange={event => onChange({ ...values, birthMonth: event.target.value })}
          className="input bg-white"
        >
          <option value="">Select month</option>
          {MONTHS.map((month, index) => (
            <option key={month} value={index + 1}>{month}</option>
          ))}
        </select>
      </Field>
      <Field label="Birth year">
        <input
          required
          type="number"
          inputMode="numeric"
          min={currentYear - 120}
          max={currentYear - 18}
          value={values.birthYear}
          onChange={event => onChange({ ...values, birthYear: event.target.value })}
          className="input"
          placeholder="YYYY"
        />
      </Field>
      <Field label="Current education stage">
        <select
          required
          value={values.currentEducationStage}
          onChange={event => onChange({ ...values, currentEducationStage: event.target.value })}
          className="input bg-white"
        >
          <option value="">Select one</option>
          {CURRENT_EDUCATION_STAGES.map(option => (
            <option key={option.value} value={option.value}>{option.label}</option>
          ))}
        </select>
      </Field>
      <Field label="Highest completed education">
        <select
          required
          value={values.highestEducationLevel}
          onChange={event => onChange({ ...values, highestEducationLevel: event.target.value })}
          className="input bg-white"
        >
          <option value="">Select one</option>
          {HIGHEST_EDUCATION_LEVELS.map(option => (
            <option key={option.value} value={option.value}>{option.label}</option>
          ))}
        </select>
      </Field>
    </div>
  )
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="block text-sm font-medium text-slate-700 mb-1">{label}</span>
      {children}
    </label>
  )
}
