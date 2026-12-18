"use client";

import React, { useEffect, useRef, useState } from "react";
import { Check, ChevronDown } from "lucide-react";

type Option = {
  label: string;
  value?: string;
  icon?: string;
};

interface SelectFieldProps {
  label?: string;
  value?: string;
  options?: Option[];
  onChange: (value: string) => void;
  placeholder?: string;
  compact?: boolean;
}

const SelectField = ({
  label,
  value = "",
  options = [],
  onChange,
  placeholder = "Select an option",
  compact = false,
}: SelectFieldProps) => {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  const selected = options.find((o) => (o.value ?? o.label) === value);

  return (
    <div ref={containerRef} className={`relative flex flex-col ${compact ? "" : "gap-1.5"}`}>
      {label && (
        <span className="text-base font-semibold text-ink font-nunito-sans">
          {label}
        </span>
      )}

      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={label || placeholder}
        onClick={() => setOpen((prev) => !prev)}
        className={
          compact
            ? "flex items-center gap-1.5 bg-transparent text-brand font-extrabold text-xs sm:text-sm outline-none border-0 cursor-pointer font-nunito-sans"
            : "w-full flex items-center justify-between gap-2 bg-surface-soft px-4 py-3 rounded-xl text-left outline-none border-0 cursor-pointer"
        }
      >
        <span className={selected ? (compact ? "text-brand" : "text-ink font-medium") : "text-muted"}>
          {selected ? `${selected.icon ? `${selected.icon} ` : ""}${selected.label}` : placeholder}
        </span>
        <ChevronDown
          size={compact ? 14 : 18}
          className={`shrink-0 text-muted transition-transform duration-200 ${open ? "rotate-180" : ""}`}
          aria-hidden
        />
      </button>

      {open && (
        <ul
          role="listbox"
          aria-label={label || placeholder}
          className="absolute left-0 top-full mt-1.5 z-50 min-w-full w-max max-w-[280px] max-h-60 overflow-y-auto bg-white rounded-2xl shadow-xl border border-line p-1.5 flex flex-col gap-0.5 list-none m-0"
        >
          {options.map((option) => {
            const optionVal = option.value ?? option.label;
            const isSelected = optionVal === value;
            return (
              <li key={optionVal}>
                <button
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onClick={() => {
                    onChange(optionVal);
                    setOpen(false);
                  }}
                  className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-left text-sm font-nunito-sans outline-none border-0 cursor-pointer transition-colors ${
                    isSelected
                      ? "bg-surface-soft text-primary font-bold"
                      : "bg-transparent text-ink hover:bg-surface-soft font-medium"
                  }`}
                >
                  <span className="truncate">
                    {option.icon ? `${option.icon} ` : ""}
                    {option.label}
                  </span>
                  {isSelected && <Check size={14} className="text-primary shrink-0" aria-hidden />}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
};

export default SelectField;
