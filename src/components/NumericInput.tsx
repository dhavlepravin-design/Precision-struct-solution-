import React, { useEffect, useRef, useState } from 'react';

interface NumericInputProps {
  value: number;
  onValue: (value: number) => void;
  className?: string;
  allowDecimal?: boolean;
  placeholder?: string;
  ariaLabel?: string;
}

export const NumericInput: React.FC<NumericInputProps> = ({
  value,
  onValue,
  className = '',
  allowDecimal = true,
  placeholder,
  ariaLabel,
}) => {
  const [text, setText] = useState(String(value));
  const latestRef = useRef(text);
  latestRef.current = text;

  useEffect(() => {
    if (
      (Number(latestRef.current) !== value || latestRef.current === '') &&
      !(latestRef.current === '' && value === 0)
    ) {
      setText(String(value));
    }
  }, [value]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let cleaned = e.target.value.replace(allowDecimal ? /[^0-9.]/g : /[^0-9]/g, '');
    if (allowDecimal) {
      const dotIdx = cleaned.indexOf('.');
      if (dotIdx !== -1) {
        cleaned = cleaned.slice(0, dotIdx + 1) + cleaned.slice(dotIdx + 1).replace(/\./g, '');
      }
    }
    cleaned = cleaned.replace(/^0+(?=\d)/, '');
    setText(cleaned);
    if (cleaned !== '' && cleaned !== '.' && !isNaN(Number(cleaned))) {
      onValue(Number(cleaned));
    }
  };

  const handleBlur = () => {
    if (text === '' || text === '.' || isNaN(Number(text))) {
      setText(String(value));
    } else {
      setText(String(Number(text)));
    }
  };

  return (
    <input
      type="text"
      inputMode={allowDecimal ? 'decimal' : 'numeric'}
      value={text}
      placeholder={placeholder}
      aria-label={ariaLabel}
      onChange={handleChange}
      onBlur={handleBlur}
      onFocus={(e) => e.target.select()}
      className={className}
    />
  );
};
