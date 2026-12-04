"use client";

import React from "react";
import { motion } from "motion/react";

export const SPRING_SNAPPY = {
  type: "spring" as const,
  stiffness: 420,
  damping: 32,
  mass: 0.8,
};

export const SPRING_GENTLE = {
  type: "spring" as const,
  stiffness: 260,
  damping: 26,
};

interface SurfaceCardProps {
  children: React.ReactNode;
  className?: string;
  interactive?: boolean;
  delay?: number;
}

export function SurfaceCard({
  children,
  className = "",
  interactive = false,
  delay = 0,
}: SurfaceCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ ...SPRING_GENTLE, delay }}
      whileHover={
        interactive
          ? { y: -2, transition: { duration: 0.16, ease: "easeOut" } }
          : undefined
      }
      className={`rounded-2xl bg-white border border-stone-200/90 shadow-[0_1px_2px_rgba(20,20,19,0.04),0_6px_20px_-8px_rgba(20,20,19,0.06)] ${
        interactive ? "transition-shadow hover:shadow-[0_4px_14px_rgba(20,20,19,0.07),0_12px_28px_-10px_rgba(15,118,110,0.12)] hover:border-stone-300" : ""
      } ${className}`}
    >
      {children}
    </motion.div>
  );
}

export interface TabOption<T extends string> {
  key: T;
  label: string;
  count?: number;
}

interface SlidingTabsProps<T extends string> {
  items: Array<TabOption<T>>;
  value: T;
  onChange: (next: T) => void;
  layoutId: string;
  className?: string;
}

export function SlidingTabs<T extends string>({
  items,
  value,
  onChange,
  layoutId,
  className = "",
}: SlidingTabsProps<T>) {
  return (
    <div
      role="tablist"
      className={`inline-flex flex-wrap items-center gap-1 rounded-xl bg-stone-100/90 border border-stone-200/80 p-1 ${className}`}
    >
      {items.map((item) => {
        const active = item.key === value;
        return (
          <button
            key={item.key}
            role="tab"
            type="button"
            aria-selected={active}
            onClick={() => onChange(item.key)}
            className={`relative px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              active ? "text-white" : "text-stone-600 hover:text-stone-900"
            }`}
          >
            {active && (
              <motion.span
                layoutId={layoutId}
                transition={SPRING_SNAPPY}
                className="absolute inset-0 rounded-lg bg-zinc-900 shadow-xs"
              />
            )}
            <span className="relative z-10 flex items-center gap-1.5">
              <span>{item.label}</span>
              {typeof item.count === "number" && (
                <span
                  className={`tabular-nums text-[10px] px-1.5 py-0.2 rounded-full ${
                    active
                      ? "bg-white/15 text-zinc-100"
                      : "bg-stone-200/80 text-stone-700"
                  }`}
                >
                  {item.count}
                </span>
              )}
            </span>
          </button>
        );
      })}
    </div>
  );
}

export function AnimatedProgressBar({
  percent,
  className = "",
  barClassName = "bg-teal-600",
}: {
  percent: number;
  className?: string;
  barClassName?: string;
}) {
  const clamped = Math.max(0, Math.min(100, percent));
  return (
    <div
      className={`w-full h-2 rounded-full bg-stone-100 overflow-hidden border border-stone-200/60 ${className}`}
    >
      <motion.div
        initial={{ width: 0 }}
        animate={{ width: `${clamped}%` }}
        transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
        className={`h-full rounded-full ${barClassName}`}
      />
    </div>
  );
}

export function TapButton({
  children,
  className = "",
  onClick,
  type = "button",
  disabled = false,
  ariaLabel,
  title,
}: {
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
  type?: "button" | "submit" | "reset";
  disabled?: boolean;
  ariaLabel?: string;
  title?: string;
}) {
  return (
    <motion.button
      type={type}
      disabled={disabled}
      onClick={onClick}
      aria-label={ariaLabel}
      title={title}
      whileTap={disabled ? undefined : { scale: 0.97 }}
      whileHover={disabled ? undefined : { y: -1 }}
      transition={{ duration: 0.14 }}
      className={className}
    >
      {children}
    </motion.button>
  );
}
