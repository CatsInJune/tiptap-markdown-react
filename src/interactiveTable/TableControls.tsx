'use client';

import { useEffect, useState } from 'react';
import type { InteractiveTableControls, InteractiveTableField } from './types';
import styles from './interactiveTable.module.css';

function decimalPlaces(n: number): number {
  const [base, exponent = '0'] = String(n).split('e');
  return Math.max(0, (base.split('.')[1]?.length ?? 0) - Number(exponent));
}

// 步长从 min 起算，恢复显示精度以免把 0.1 + 0.2 的浮点尾差传回宿主。
function normalize(n: number, { min, max, step }: InteractiveTableField): number {
  const index = (n - min) / step;
  const rounded = Math.round(index + Number.EPSILON * Math.max(1, Math.abs(index)));
  const precision = Math.min(100, Math.max(decimalPlaces(min), decimalPlaces(step)));
  const value = Number((min + rounded * step).toFixed(precision));
  return Math.min(max, Math.max(min, value));
}

interface FieldProps {
  field: InteractiveTableField;
  draft?: string;
  setDraft: (text: string | null) => void;
}

function Field({ field, draft, setDraft }: FieldProps) {
  const { label, inputLabel, unit = '', min, max, step, value, onChange } = field;
  return (
    <div className={styles.field}>
      <div className={styles.fieldHeader}>
        <span>{label}</span>
        <label className={styles.number}>
          <input
            type="number"
            inputMode="decimal"
            aria-label={inputLabel ?? label}
            min={min}
            max={max}
            step={step}
            value={draft ?? value}
            onChange={(event) => {
              const { value: text, valueAsNumber: n } = event.currentTarget;
              if (Number.isFinite(n) && normalize(n, field) === n) {
                setDraft(null);
                if (n !== value) onChange(n);
              } else {
                setDraft(text);
              }
            }}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.preventDefault();
                event.currentTarget.blur();
              }
            }}
            onBlur={(event) => {
              const n = event.currentTarget.valueAsNumber;
              if (draft === undefined) return;
              setDraft(null);
              if (!Number.isFinite(n)) return;
              const next = normalize(n, field);
              if (next !== value) onChange(next);
            }}
          />
          {unit}
        </label>
      </div>
      <input
        type="range"
        aria-label={label}
        aria-valuetext={value + unit}
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(event) => {
          setDraft(null);
          onChange(event.currentTarget.valueAsNumber);
        }}
      />
      <div className={styles.limits} aria-hidden="true">
        <span>{min}{unit}</span>
        <span>{max}{unit}</span>
      </div>
    </div>
  );
}

interface Draft {
  id: string;
  value: number;
  text: string;
}

/** 仅保留正在输入的无效文本。失焦、滑动和重置均恢复受控显示。 */
export function TableControls({
  title, resetLabel, onReset, reference, fields, description,
}: InteractiveTableControls) {
  const [draft, setDraft] = useState<Draft | null>(null);
  // 宿主切换字段或更新值时丢弃旧输入，稍后切回原值也不能恢复旧草稿。
  const active = draft && fields.some(
    (field) => field.id === draft.id && field.value === draft.value,
  ) ? draft : null;
  useEffect(() => {
    if (draft && !active) setDraft(null);
  }, [draft, active]);

  return (
    <div className={styles.controls} role="group" aria-label={title}>
      <div className={styles.header}>
        <span className={styles.title}>{title}</span>
        <button
          type="button"
          onClick={() => {
            setDraft(null);
            onReset();
          }}
        >
          {resetLabel}
        </button>
      </div>
      {reference && <div className={styles.reference}>{reference}</div>}
      <div className={styles.fields}>
        {fields.map((field) => (
          <Field
            key={field.id}
            field={field}
            draft={active?.id === field.id ? active.text : undefined}
            setDraft={(text) => setDraft(
              text == null ? null : { text, id: field.id, value: field.value },
            )}
          />
        ))}
      </div>
      {description && <div className={styles.note}>{description}</div>}
    </div>
  );
}
