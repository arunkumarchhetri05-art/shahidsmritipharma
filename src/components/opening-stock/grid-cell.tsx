"use client";

import React, { useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/utils';

/**
 * Excel-like editable cell.
 *  • Click / focus → edit in place, value selected
 *  • Enter or ↓ → save & move down     ↑ → save & move up
 *  • Tab / Shift+Tab → save & move right / left (native)
 *  • Esc → cancel edit
 *  • Saves on blur only if the value changed. If onCommit returns false the
 *    value is reverted and the cell flashes red.
 */
export interface GridCellProps {
  value: string | number | null | undefined;
  type?: 'text' | 'number' | 'date';
  grid: string;           // grid id, used for keyboard navigation
  row: number;
  col: number;
  align?: 'left' | 'right' | 'center';
  step?: string;
  min?: number;
  placeholder?: string;
  format?: (v: string) => string; // display format when not focused
  onCommit: (value: string) => Promise<boolean | void> | boolean | void;
  className?: string;
  ariaLabel?: string;
}

function focusCell(grid: string, row: number, col: number) {
  const el = document.querySelector<HTMLInputElement>(
    `input[data-grid="${grid}"][data-row="${row}"][data-col="${col}"]`
  );
  if (el) {
    el.focus();
    el.select?.();
  }
}

export function GridCell({
  value,
  type = 'text',
  grid,
  row,
  col,
  align = 'left',
  step,
  min,
  placeholder,
  format,
  onCommit,
  className,
  ariaLabel,
}: GridCellProps) {
  const original = value == null ? '' : String(value);
  const [draft, setDraft] = useState(original);
  const [focused, setFocused] = useState(false);
  const [state, setState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const skipBlurCommit = useRef(false);

  useEffect(() => {
    if (!focused) setDraft(original);
  }, [original, focused]);

  const commit = async () => {
    if (draft === original) return;
    setState('saving');
    try {
      const ok = await onCommit(draft);
      if (ok === false) {
        setDraft(original);
        setState('error');
      } else {
        setState('saved');
      }
    } catch {
      setDraft(original);
      setState('error');
    }
    setTimeout(() => setState('idle'), 1200);
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') {
      skipBlurCommit.current = true;
      setDraft(original);
      (e.target as HTMLInputElement).blur();
      return;
    }
    if (e.key === 'Enter' || e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      if (type === 'number' && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) e.preventDefault();
      if (e.key === 'Enter') e.preventDefault();
      const next = e.key === 'ArrowUp' ? row - 1 : row + 1;
      (e.target as HTMLInputElement).blur(); // triggers commit
      requestAnimationFrame(() => focusCell(grid, next, col));
    }
  };

  const display = !focused && format && draft !== '' ? format(draft) : draft;

  return (
    <input
      aria-label={ariaLabel}
      data-grid={grid}
      data-row={row}
      data-col={col}
      type={focused || type === 'date' ? type : 'text'}
      inputMode={type === 'number' ? 'decimal' : undefined}
      step={step}
      min={min}
      placeholder={placeholder}
      value={display}
      onChange={(e) => setDraft(e.target.value)}
      onFocus={(e) => {
        setFocused(true);
        requestAnimationFrame(() => e.target.select?.());
      }}
      onBlur={() => {
        setFocused(false);
        if (skipBlurCommit.current) {
          skipBlurCommit.current = false;
          return;
        }
        void commit();
      }}
      onKeyDown={onKeyDown}
      className={cn(
        'w-full h-9 px-2 bg-transparent text-sm outline-none border border-transparent rounded-[3px]',
        'hover:border-slate-300 hover:bg-white focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-500/20',
        'transition-colors tabular-nums [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none',
        align === 'right' && 'text-right',
        align === 'center' && 'text-center',
        state === 'saving' && 'bg-amber-50 border-amber-300',
        state === 'saved' && 'bg-emerald-50 border-emerald-300',
        state === 'error' && 'bg-rose-50 border-rose-400',
        className
      )}
    />
  );
}
