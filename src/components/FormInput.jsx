"use client";

import React, { useState, useRef, useEffect } from "react";
import { HiOutlineX } from "react-icons/hi";
import { createPortal } from "react-dom";
import { HiOutlineChevronDown, HiOutlineCheck } from "react-icons/hi2";

function calcDropdownStyle(rect) {
  const maxHeight = 192;
  const gap = 3;
  const margin = 12;
  const spaceBelow = window.innerHeight - rect.bottom;
  const spaceAbove = rect.top;
  const openUpward = spaceBelow < maxHeight + gap + margin && spaceAbove > spaceBelow;

  return openUpward
    ? {
        position: "fixed",
        bottom: `${window.innerHeight - rect.top + gap}px`,
        top: "auto",
        left: `${rect.left}px`,
        width: `${rect.width}px`,
        maxHeight: `${Math.max(80, Math.min(maxHeight, spaceAbove - margin))}px`,
        zIndex: 999999,
      }
    : {
        position: "fixed",
        top: `${rect.bottom + gap}px`,
        bottom: "auto",
        left: `${rect.left}px`,
        width: `${rect.width}px`,
        maxHeight: `${Math.max(80, Math.min(maxHeight, spaceBelow - margin))}px`,
        zIndex: 999999,
      };
}

export function FormInput({
  label,
  labelAction,
  required = false,
  type = "text",
  value,
  onChange,
  onKeyDown,
  placeholder = "",
  error = false,
  errorMessage = "",
  icon,
  rightAction,
  onClear,
  inputRef,
  disabled = false,
  className = "",
}) {
  const effectiveRightAction =
    rightAction ??
    (onClear && String(value || "").length > 1 ? (
      <button
        type="button"
        onClick={onClear}
        title="Hapus pencarian"
        className="flex h-5 w-5 items-center justify-center rounded-full text-body transition hover:bg-gray-200 hover:text-black dark:text-bodydark dark:hover:bg-meta-4 dark:hover:text-white"
      >
        <HiOutlineX className="h-3.5 w-3.5" />
      </button>
    ) : null);
  return (
    <div className={`w-full ${className}`}>
      {label && (
        <div className="mb-1.5 flex items-center justify-between gap-2">
          <label className="block text-xs font-semibold text-black dark:text-white">
            {label}
            {required && <span className="ml-0.5 text-danger">*</span>}
          </label>
          {labelAction}
        </div>
      )}
      <div className="relative">
        {icon && (
          <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm text-body dark:text-bodydark">
            {icon}
          </span>
        )}
        <input
          ref={inputRef}
          type={type}
          value={value ?? ""}
          disabled={disabled}
          placeholder={placeholder}
          onChange={(e) => onChange?.(e.target.value, e)}
          onKeyDown={onKeyDown}
          className={`w-full rounded-xl border bg-white py-2.5 text-xs text-black outline-none transition placeholder:text-body/60 focus:border-primary focus:ring-2 focus:ring-primary/15 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-form-input dark:text-white dark:placeholder:text-bodydark/50 ${
            icon ? "pl-10" : "pl-3.5"
          } ${effectiveRightAction ? "pr-9" : "pr-3.5"} ${
            error
              ? "border-danger focus:border-danger focus:ring-danger/15"
              : "border-stroke dark:border-form-strokedark"
          }`}
        />
        {effectiveRightAction && (
          <div className="absolute right-2.5 top-1/2 flex -translate-y-1/2 items-center">
            {effectiveRightAction}
          </div>
        )}
      </div>
      {error && errorMessage && (
        <span className="mt-1 block text-[11px] font-medium text-danger">
          {errorMessage}
        </span>
      )}
    </div>
  );
}

export function FormCurrencyInput({
  label,
  labelAction,
  required = false,
  value,
  onChange,
  placeholder = "0",
  error = false,
  errorMessage = "",
  disabled = false,
  className = "",
}) {
  const numericVal = value === "" || value === null || value === undefined ? "" : String(value).replace(/\D/g, "");
  const formatted = numericVal ? Number(numericVal).toLocaleString("id-ID") : "";

  const handleChange = (e) => {
    const raw = e.target.value.replace(/\D/g, "");
    onChange?.(raw === "" ? "" : Number(raw));
  };

  return (
    <div className={`w-full ${className}`}>
      {label && (
        <div className="mb-1.5 flex items-center justify-between gap-2">
          <label className="block text-xs font-semibold text-black dark:text-white">
            {label}
            {required && <span className="ml-0.5 text-danger">*</span>}
          </label>
          {labelAction}
        </div>
      )}
      <div className="relative">
        <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-semibold text-body dark:text-bodydark">
          Rp
        </span>
        <input
          type="text"
          inputMode="numeric"
          value={formatted}
          disabled={disabled}
          placeholder={placeholder}
          onChange={handleChange}
          className={`w-full rounded-xl border bg-white py-2.5 pl-9 pr-3.5 font-mono text-xs text-black outline-none transition placeholder:text-body/60 focus:border-primary focus:ring-2 focus:ring-primary/15 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-form-input dark:text-white dark:placeholder:text-bodydark/50 ${
            error
              ? "border-danger focus:border-danger focus:ring-danger/15"
              : "border-stroke dark:border-form-strokedark"
          }`}
        />
        {rightAction && (
          <div className="absolute right-2.5 top-1/2 flex -translate-y-1/2 items-center">
            {rightAction}
          </div>
        )}
      </div>
      {error && errorMessage && (
        <span className="mt-1 block text-[11px] font-medium text-danger">
          {errorMessage}
        </span>
      )}
    </div>
  );
}

export function FormSelect({
  label,
  labelAction,
  required = false,
  value,
  onChange,
  options = [],
  placeholder = "-- Pilih --",
  error = false,
  errorMessage = "",
  disabled = false,
  className = "",
}) {
  const [open, setOpen] = useState(false);
  const [dropdownStyle, setDropdownStyle] = useState({});
  const containerRef = useRef(null);
  const triggerRef = useRef(null);
  const dropdownRef = useRef(null);

  const updatePosition = () => {
    if (!triggerRef.current) return;
    setDropdownStyle(calcDropdownStyle(triggerRef.current.getBoundingClientRect()));
  };

  useEffect(() => {
    if (!open) return;
    updatePosition();

    const handleClickOutside = (e) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target) &&
        (!dropdownRef.current || !dropdownRef.current.contains(e.target))
      ) {
        setOpen(false);
      }
    };
    const handleEsc = (e) => {
      if (e.key === "Escape") setOpen(false);
    };
    const handleScrollOrResize = () => updatePosition();

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEsc);
    window.addEventListener("scroll", handleScrollOrResize, true);
    window.addEventListener("resize", handleScrollOrResize);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEsc);
      window.removeEventListener("scroll", handleScrollOrResize, true);
      window.removeEventListener("resize", handleScrollOrResize);
    };
  }, [open]);

  const selectedOption = options.find((opt) => String(opt.value) === String(value ?? ""));

  return (
    <div ref={containerRef} className={`relative w-full ${className}`}>
      {label && (
        <div className="mb-1.5 flex items-center justify-between gap-2">
          <label className="block text-xs font-semibold text-black dark:text-white">
            {label}
            {required && <span className="ml-0.5 text-danger">*</span>}
          </label>
          {labelAction}
        </div>
      )}
      <button
        ref={triggerRef}
        type="button"
        disabled={disabled}
        onClick={() => setOpen((prev) => !prev)}
        className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl border bg-white px-3.5 py-2.5 text-left text-xs text-black outline-none transition-all duration-150 hover:border-primary/50 focus:border-primary focus:ring-2 focus:ring-primary/15 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-form-input dark:text-white dark:hover:border-primary/50 ${
          error ? "border-danger" : "border-stroke dark:border-form-strokedark"
        }`}
      >
        <span className={`truncate ${!selectedOption?.value ? "text-body/70 dark:text-bodydark/70" : ""}`}>
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <HiOutlineChevronDown
          className={`shrink-0 text-sm text-body transition-transform duration-200 dark:text-bodydark ${
            open ? "rotate-180 text-primary" : ""
          }`}
        />
      </button>

      {error && errorMessage && (
        <span className="mt-1 block text-[11px] font-medium text-danger">
          {errorMessage}
        </span>
      )}

      {open &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            ref={dropdownRef}
            style={dropdownStyle}
            className="overflow-y-auto rounded-xl border border-stroke bg-white p-1.5 shadow-2xl dark:border-strokedark dark:bg-boxdark"
          >
            {options.length === 0 ? (
              <div className="p-3 text-center text-xs text-body dark:text-bodydark">
                Tidak ada pilihan
              </div>
            ) : (
              options.map((opt, idx) => {
                const isSelected = String(opt.value) === String(value ?? "");
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      onChange?.(opt.value);
                      setOpen(false);
                    }}
                    className={`flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-xs transition-all duration-150 hover:bg-primary/10 hover:text-primary dark:hover:bg-primary/20 dark:hover:text-primary ${
                      isSelected
                        ? "bg-primary/10 font-semibold text-primary dark:bg-primary/20"
                        : "text-black dark:text-white"
                    }`}
                  >
                    <span className="truncate">{opt.label}</span>
                    {isSelected && <HiOutlineCheck className="shrink-0 text-sm text-primary" />}
                  </button>
                );
              })
            )}
          </div>,
          document.body
        )}
    </div>
  );
}

export function SearchDropdownInput({
  label,
  labelAction,
  required = false,
  value,
  onChange,
  items = [],
  onSelect,
  renderItem,
  placeholder = "Cari...",
  emptyText = "Data tidak ditemukan",
  minChars = 2,
  icon,
  rightAction,
  onClear,
  inputRef,
  disabled = false,
  className = "",
}) {
  const effectiveRightAction =
    rightAction ??
    (onClear && String(value || "").length > 1 ? (
      <button
        type="button"
        onClick={onClear}
        title="Hapus pencarian"
        className="flex h-5 w-5 items-center justify-center rounded-full text-body transition hover:bg-gray-200 hover:text-black dark:text-bodydark dark:hover:bg-meta-4 dark:hover:text-white"
      >
        <HiOutlineX className="h-3.5 w-3.5" />
      </button>
    ) : null);
  const [open, setOpen] = useState(false);
  const [dropdownStyle, setDropdownStyle] = useState({});
  const containerRef = useRef(null);
  const inputWrapperRef = useRef(null);
  const dropdownRef = useRef(null);

  const showDropdown = open && (value || "").length >= minChars;

  const updatePosition = () => {
    if (!inputWrapperRef.current) return;
    setDropdownStyle(calcDropdownStyle(inputWrapperRef.current.getBoundingClientRect()));
  };

  useEffect(() => {
    if (!showDropdown) return;
    updatePosition();

    const handleClickOutside = (e) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target) &&
        (!dropdownRef.current || !dropdownRef.current.contains(e.target))
      ) {
        setOpen(false);
      }
    };
    const handleEsc = (e) => {
      if (e.key === "Escape") setOpen(false);
    };
    const handleScrollOrResize = () => updatePosition();

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEsc);
    window.addEventListener("scroll", handleScrollOrResize, true);
    window.addEventListener("resize", handleScrollOrResize);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEsc);
      window.removeEventListener("scroll", handleScrollOrResize, true);
      window.removeEventListener("resize", handleScrollOrResize);
    };
  }, [showDropdown]);

  return (
    <div ref={containerRef} className={`relative w-full ${className}`}>
      {label && (
        <div className="mb-1.5 flex items-center justify-between gap-2">
          <label className="block text-xs font-semibold text-black dark:text-white">
            {label}
            {required && <span className="ml-0.5 text-danger">*</span>}
          </label>
          {labelAction}
        </div>
      )}
      <div ref={inputWrapperRef} className="relative">
        {icon && (
          <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm text-body dark:text-bodydark">
            {icon}
          </span>
        )}
        <input
          ref={inputRef}
          type="text"
          value={value ?? ""}
          disabled={disabled}
          placeholder={placeholder}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            onChange?.(e.target.value, e);
            setOpen(true);
          }}
          className={`w-full rounded-xl border border-stroke bg-white py-2.5 text-xs text-black outline-none transition placeholder:text-body/60 hover:border-primary/50 focus:border-primary focus:ring-2 focus:ring-primary/15 disabled:cursor-not-allowed disabled:opacity-60 dark:border-form-strokedark dark:bg-form-input dark:text-white dark:placeholder:text-bodydark/50 ${
            icon ? "pl-10 pr-3.5" : "px-3.5"
          }`}
        />
        {rightAction && (
          <div className="absolute right-2.5 top-1/2 flex -translate-y-1/2 items-center">
            {rightAction}
          </div>
        )}
      </div>

      {showDropdown &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            ref={dropdownRef}
            style={dropdownStyle}
            className="overflow-y-auto rounded-xl border border-stroke bg-white p-1.5 shadow-2xl dark:border-strokedark dark:bg-boxdark"
          >
            {items.length === 0 ? (
              <div className="p-3 text-center text-xs text-body dark:text-bodydark">
                {emptyText}
              </div>
            ) : (
              items.map((item, idx) => (
                <div
                  key={idx}
                  onClick={() => {
                    onSelect?.(item);
                    setOpen(false);
                  }}
                  className="group cursor-pointer rounded-lg p-2 text-xs transition-all duration-150 hover:bg-primary/10 hover:text-primary dark:hover:bg-primary/20"
                >
                  {renderItem ? renderItem(item) : String(item)}
                </div>
              ))
            )}
          </div>,
          document.body
        )}
    </div>
  );
}
