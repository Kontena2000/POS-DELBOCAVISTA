"use client";

import { useState, useEffect } from "react";

interface TimeDisplayProps {
  date: Date | string;
  format?: "time" | "date" | "datetime";
  className?: string;
}

export function TimeDisplay({ date, format = "time", className }: TimeDisplayProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return <span className={className}>--:--</span>;
  }

  const d = typeof date === "string" ? new Date(date) : date;

  let formatted = "";
  if (format === "time") {
    formatted = d.toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false
    });
  } else if (format === "date") {
    formatted = d.toLocaleDateString("id-ID", {
      year: "numeric",
      month: "short",
      day: "numeric"
    });
  } else {
    formatted = `${d.toLocaleDateString("id-ID", {
      year: "numeric",
      month: "short",
      day: "numeric"
    })} ${d.toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: false
    })}`;
  }

  return <span className={className}>{formatted}</span>;
}