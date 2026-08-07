"use client";

import { useState, useRef, useEffect } from "react";
import { INDIAN_UNIVERSITIES } from "@/lib/universities";
import { cn } from "@/lib/utils";

interface UniversitySelectProps {
  value: string; 
  onChange: (domain: string) => void;
  label?: string;
  error?: string;
}

export function UniversitySelect({ value, onChange, label, error }: UniversitySelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const dropdownRef = useRef<HTMLDivElement>(null);

  const selectedUniversity = INDIAN_UNIVERSITIES.find((u) => u.domain === value);

  
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const filteredUniversities = INDIAN_UNIVERSITIES.filter((u) =>
    u.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-1.5 relative" ref={dropdownRef}>
      {label && (
        <label className="block font-mono text-sm font-bold uppercase tracking-wider text-[var(--color-navy)]">
          {label}
        </label>
      )}
      
      {}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className={cn(
          "w-full rounded-none border-[1.5px] px-4 py-2.5 font-mono text-sm text-left flex justify-between items-center",
          "bg-[var(--background-offset)] text-[var(--color-navy)]",
          "transition-colors duration-200",
          error
            ? "border-[var(--color-danger)] focus:ring-[var(--color-danger)]"
            : "border-[var(--border)] focus:border-[var(--color-navy)]",
          "focus:outline-none focus:ring-1 focus:ring-offset-0"
        )}
      >
        <span className="truncate">
          {selectedUniversity ? selectedUniversity.name : "Select a university..."}
        </span>
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="ml-2 opacity-50 shrink-0"
        >
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>

      {}
      {isOpen && (
        <div className="absolute z-50 w-full mt-1 bg-[var(--background)] border-2 border-[var(--color-navy)] shadow-lg max-h-60 overflow-hidden flex flex-col tech-shadow">
          <div className="p-2 border-b-2 border-[var(--color-navy)]">
            <input
              type="text"
              placeholder="Search universities..."
              className="w-full bg-[var(--background-offset)] border-[1.5px] border-[var(--border)] px-3 py-2 text-sm font-mono focus:outline-none focus:border-[var(--color-navy)] text-[var(--color-navy)]"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              onClick={(e) => e.stopPropagation()} 
              autoFocus
            />
          </div>
          <ul className="overflow-y-auto flex-1 font-mono text-sm">
            {filteredUniversities.length === 0 ? (
              <li className="px-4 py-3 text-[var(--color-navy-light)] text-center">No results found</li>
            ) : (
              filteredUniversities.map((u) => (
                <li
                  key={u.domain}
                  className={cn(
                    "px-4 py-2 cursor-pointer hover:bg-[var(--color-navy)] hover:text-[var(--background)] transition-colors",
                    value === u.domain ? "bg-[var(--color-navy)] text-[var(--background)]" : "text-[var(--color-navy)]"
                  )}
                  onClick={() => {
                    onChange(u.domain);
                    setIsOpen(false);
                    setSearchTerm("");
                  }}
                >
                  {u.name}
                </li>
              ))
            )}
          </ul>
        </div>
      )}

      {error && <p className="text-xs font-mono text-[var(--color-danger)]">{error}</p>}
    </div>
  );
}
