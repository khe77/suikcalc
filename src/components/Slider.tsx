import { useState, useEffect, useId } from 'react';

type Props = {
  label: string;
  unit: string;          // '원' | '%' | '년'
  min: number;
  max: number;
  step: number;
  value: number;
  format?: (v: number) => string;
  onChange: (v: number) => void;
};

export default function Slider({ label, unit, min, max, step, value, format, onChange }: Props) {
  const id = useId();

  // Local string state so user can type freely; commits on blur.
  const [text, setText] = useState(String(value));
  useEffect(() => { setText(String(value)); }, [value]);

  const display = format ? format(value) : value.toLocaleString('en-US');

  function commitText() {
    const parsed = Number(text);
    onChange(Number.isFinite(parsed) ? parsed : min);
  }

  return (
    <div className="slider">
      <div className="slider-row">
        <label htmlFor={id} className="slider-label">{label}</label>
        <div className="slider-readout">
          <span className="slider-display">{display}</span>
          <span className="slider-unit">{unit}</span>
        </div>
      </div>
      <input
        type="range"
        id={id}
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        aria-valuetext={`${display} ${unit}`}
        className="slider-range"
      />
      <input
        type="number"
        min={min}
        max={max}
        step={step}
        value={text}
        onChange={(e) => setText(e.target.value)}
        onBlur={commitText}
        onKeyDown={(e) => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); }}
        aria-label={`${label} (숫자 직접 입력)`}
        className="slider-number"
      />
    </div>
  );
}
