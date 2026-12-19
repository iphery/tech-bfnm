"use client";

import React, { useState, useRef, useEffect } from "react";
import { HiOutlineChevronDown, HiOutlineCog6Tooth } from "react-icons/hi2";

export default function OptionDropdown({
  label = "Option",
  items = [],
  icon,
  align = "right",
  widthClass = "w-56",
}) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (e) => {
      if (e.key === "Escape") setOpen(false);
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  if (!items || items.length === 0) return null;

  return (
    <div ref={containerRef} className="relative inline-block text-left">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="inline-flex items-center gap-2 rounded-xl border border-stroke bg-white px-4 py-2 text-xs font-semibold text-black shadow-sm transition-all duration-200 hover:border-primary/50 hover:bg-primary/5 hover:text-primary active:scale-[0.99] dark:border-strokedark dark:bg-boxdark dark:text-white dark:hover:border-primary/50 dark:hover:bg-primary/10"
      >
        {icon !== undefined ? (
          icon
        ) : (
          <HiOutlineCog6Tooth className="text-base text-primary" />
        )}
        <span>{label}</span>
        <HiOutlineChevronDown
          className={`text-sm text-body transition-transform duration-200 dark:text-bodydark ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      {open && (
        <div
          className={`absolute z-50 mt-2 ${widthClass} overflow-hidden rounded-2xl border border-stroke bg-white p-1.5 shadow-xl dark:border-strokedark dark:bg-boxdark ${
            align === "left"
              ? "left-0 origin-top-left"
              : "right-0 origin-top-right"
          }`}
        >
          {items.map((item, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => {
                setOpen(false);
                item.onClick?.();
              }}
              className="group flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-medium text-black transition-all duration-150 hover:translate-x-0.5 hover:bg-primary/10 hover:text-primary dark:text-white dark:hover:bg-primary/20 dark:hover:text-primary"
            >
              {item.icon && (
                <span className="shrink-0 text-base transition-transform duration-150 group-hover:scale-110">
                  {item.icon}
                </span>
              )}
              <span className="truncate">{item.label}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
