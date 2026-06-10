import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import type { Severity, VehicleStatus } from "./types";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function healthColor(score: number): string {
  if (score >= 85) return "text-emerald-400";
  if (score >= 70) return "text-blue-400";
  if (score >= 55) return "text-amber-400";
  if (score >= 40) return "text-orange-400";
  return "text-red-400";
}

export function healthBg(score: number): string {
  if (score >= 85) return "bg-emerald-500";
  if (score >= 70) return "bg-blue-500";
  if (score >= 55) return "bg-amber-500";
  if (score >= 40) return "bg-orange-500";
  return "bg-red-500";
}

export function healthLabel(score: number): string {
  if (score >= 85) return "Excellent";
  if (score >= 70) return "Good";
  if (score >= 55) return "Fair";
  if (score >= 40) return "Poor";
  return "Critical";
}

export function severityBg(sev: Severity): string {
  switch (sev) {
    case "critical": return "bg-red-500/20 text-red-400 border border-red-500/30";
    case "high":     return "bg-orange-500/20 text-orange-400 border border-orange-500/30";
    case "medium":   return "bg-amber-500/20 text-amber-400 border border-amber-500/30";
    case "low":      return "bg-blue-500/20 text-blue-400 border border-blue-500/30";
  }
}

export function severityDot(sev: Severity): string {
  switch (sev) {
    case "critical": return "bg-red-500";
    case "high":     return "bg-orange-500";
    case "medium":   return "bg-amber-500";
    case "low":      return "bg-blue-500";
  }
}

export function statusBadge(status: VehicleStatus): string {
  switch (status) {
    case "active":      return "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30";
    case "maintenance": return "bg-amber-500/20 text-amber-400 border border-amber-500/30";
    case "idle":        return "bg-slate-500/20 text-slate-400 border border-slate-500/30";
    case "offline":     return "bg-red-500/20 text-red-400 border border-red-500/30";
  }
}

export function fmt$(n: number): string {
  return "$" + n.toLocaleString();
}

export function fmtMiles(n: number): string {
  return n.toLocaleString() + " mi";
}

export function daysUntil(dateStr: string): number {
  const now = new Date();
  const target = new Date(dateStr);
  return Math.round((target.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
}
