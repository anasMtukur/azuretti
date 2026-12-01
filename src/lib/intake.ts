import { z } from "zod";
import { toMetricTonnes } from "@/lib/warehouse";

export const WEIGHT_UNITS = ["kg", "lbs", "mt", "sacks"] as const;
export const UNIT_LABELS: Record<(typeof WEIGHT_UNITS)[number], string> = {
  kg: "Kilograms", lbs: "Pounds", mt: "Metric tonnes", sacks: "Sacks",
};

export const INTAKE_STATUS_META = {
  submitted: { label: "Awaiting review", className: "bg-amber-100 text-amber-700" },
  accepted:  { label: "Accepted",        className: "bg-green-100 text-green-700" },
  declined:  { label: "Declined",        className: "bg-red-100 text-red-600" },
  cancelled: { label: "Cancelled",       className: "bg-neutral-100 text-neutral-500" },
} as const;

export function generateIntakeRef(sequence: number) {
  return `IR-${new Date().getFullYear()}-${String(sequence).padStart(4, "0")}`;
}

export const intakeItemSchema = z
  .object({
    commodityId:     z.string().uuid("Select a commodity"),
    rawQuantity:     z.number().positive("Quantity must be greater than zero"),
    rawUnit:         z.enum(WEIGHT_UNITS),
    avgSackWeightKg: z.number().positive().nullable().optional(),
    notes:           z.string().max(500).nullable().optional(),
  })
  .refine((i) => i.rawUnit !== "sacks" || !!i.avgSackWeightKg, {
    message: "Average sack weight is required when the unit is sacks",
    path: ["avgSackWeightKg"],
  });

const LOCATIONS = ["kano", "abuja", "france", "other"] as const;

export const intakeRequestSchema = z.object({
  warehouseLocation:   z.enum(LOCATIONS),
  expectedDropOffDate: z.string().nullable().optional(),
  notes:               z.string().max(2000).nullable().optional(),
  items:               z.array(intakeItemSchema).min(1, "Add at least one commodity"),
});

export const acceptIntakeSchema = z.object({
  warehouseLocation: z.enum(LOCATIONS),
  warehouseName:     z.string().max(200).nullable().optional(),
  notes:             z.string().max(2000).nullable().optional(),
  items:             z.array(intakeItemSchema).min(1, "Keep at least one commodity line"),
});

export const declineIntakeSchema = z.object({
  reason: z.string().trim().min(5, "Give the requester a reason (min 5 characters)").max(1000),
});

/** Single place that wraps your existing converter. */
export function lineToMt(i: { rawQuantity: number; rawUnit: (typeof WEIGHT_UNITS)[number]; avgSackWeightKg?: number | null }) {
  return toMetricTonnes(i.rawQuantity, i.rawUnit, i.avgSackWeightKg ?? undefined); // ← ADJUST to your signature
}