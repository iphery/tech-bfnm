"use client";

import React from "react";

export default function SubmitButton({
  label = "Simpan",
  loadingLabel = "Menyimpan...",
  loading = false,
  disabled = false,
  onClick,
  icon,
  type = "button",
  variant = "primary", // "primary" | "success" | "danger" | "secondary"
  className = "",
}) {
  const isDisabled = disabled || loading;

  const variantClasses = {
    primary: "bg-primary text-white hover:bg-primary/90",
    success: "bg-success text-white hover:bg-success/90",
    danger: "bg-danger text-white hover:bg-danger/90",
    secondary:
      "border border-stroke bg-white text-black hover:bg-gray-100 dark:border-strokedark dark:bg-boxdark dark:text-white dark:hover:bg-meta-4/40",
  };

  return (
    <button
      type={type}
      disabled={isDisabled}
      onClick={isDisabled ? undefined : onClick}
      className={`inline-flex w-auto items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-xs font-semibold shadow-sm transition-all active:scale-[0.98] ${
        variantClasses[variant] || variantClasses.primary
      } ${
        isDisabled ? "cursor-not-allowed opacity-50" : "cursor-pointer"
      } ${className}`}
    >
      {loading ? (
        <>
          <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" />
          <span>{loadingLabel}</span>
        </>
      ) : (
        <>
          {icon && <span className="text-sm">{icon}</span>}
          <span>{label}</span>
        </>
      )}
    </button>
  );
}
