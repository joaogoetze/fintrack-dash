import DateInput from "../../ui/DateInput/DateInput";

interface DueDateFieldProps {
  id: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
}

function DueDateField({ id, value, onChange, error }: DueDateFieldProps) {
  return (
    <div className="form-field">
      <label htmlFor={id}>Vencimento</label>
      <DateInput
        id={id}
        value={value}
        defaultToday
        onChange={onChange}
        aria-invalid={!!error}
      />
      {error && <span className="field-error">{error}</span>}
    </div>
  );
}

export default DueDateField;
