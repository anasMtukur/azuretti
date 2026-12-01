import { z } from "zod";

export type ProfileKind = "exporter" | "buyer" | "none";

export function profileKindForRole(role: string): ProfileKind {
  if (role === "exporter" || role === "farmer") return "exporter";
  if (role === "buyer") return "buyer";
  return "none"; // investors etc. have no company profile
}

export interface AccountField { key: string; label: string; required?: boolean; wide?: boolean }

export const ACCOUNT_FIELDS: Record<ProfileKind, AccountField[]> = {
  exporter: [
    { key: "companyName",    label: "Company name", required: true },
    { key: "registrationNo", label: "Registration number" },
    { key: "exportLicense",  label: "Export license" },
    { key: "phone",          label: "Phone" },
    { key: "country",        label: "Country", required: true },
    { key: "state",          label: "State" },
    { key: "address",        label: "Address", wide: true },
  ],
  buyer: [
    { key: "companyName",    label: "Company name", required: true },
    { key: "registrationNo", label: "Registration number" },
    { key: "vatNumber",      label: "VAT number" },
    { key: "businessType",   label: "Business type" },
    { key: "phone",          label: "Phone" },
    { key: "country",        label: "Country", required: true },
    { key: "city",           label: "City" },
    { key: "address",        label: "Address", wide: true },
  ],
  none: [],
};

const required = (label: string) => z.string().trim().min(1, `${label} is required`).max(200);
const optional = z.string().trim().max(300).nullish().transform((v) => v || null);

export const exporterAccountSchema = z.object({
  name:           required("Name"),
  companyName:    required("Company name"),
  country:        required("Country"),
  registrationNo: optional,
  exportLicense:  optional,
  phone:          optional,
  state:          optional,
  address:        optional,
});

export const buyerAccountSchema = z.object({
  name:           required("Name"),
  companyName:    required("Company name"),
  country:        required("Country"),
  registrationNo: optional,
  vatNumber:      optional,
  businessType:   optional,
  phone:          optional,
  city:           optional,
  address:        optional,
});

export const basicAccountSchema = z.object({ name: required("Name") });

export const commodityPrefsSchema = z.object({
  commodityIds: z.array(z.string().uuid()).max(100),
});

export const passwordChangeSchema = z.object({
  currentPassword: z.string().min(1, "Enter your current password"),
  newPassword:     z.string().min(8, "New password must be at least 8 characters").max(128),
});