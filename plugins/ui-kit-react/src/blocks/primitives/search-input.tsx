import '../tokens/tokens.css';
import './search-input.css';

export interface SearchInputProps {
  /** Accessible name. The placeholder does not replace it. */
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}

export const SearchInput = ({
  label,
  value,
  onChange,
  placeholder,
}: SearchInputProps) => (
  <input
    type="search"
    className="dx-search"
    aria-label={label}
    placeholder={placeholder}
    value={value}
    onChange={event => onChange(event.target.value)}
  />
);
