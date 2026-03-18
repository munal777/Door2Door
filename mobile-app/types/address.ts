export type AddressLabel = "home" | "work" | "other";

export interface SavedAddress {
  id: number;
  label: AddressLabel;
  address_line: string;
  landmark: string;
  city: string;
  state: string;
  latitude: string;
  longitude: string;
  is_default: boolean;
  created_at: string;
  updated_at: string;
}

export interface SavedAddressPayload {
  label: AddressLabel;
  address_line: string;
  landmark: string;
  city: string;
  state: string;
  latitude: string;
  longitude: string;
  is_default: boolean;
}

export const ADDRESS_LABEL_OPTIONS: Array<{
  value: AddressLabel;
  label: string;
  description: string;
}> = [
  {
    value: "home",
    label: "Home",
    description: "Your main pickup point for personal shipments.",
  },
  {
    value: "work",
    label: "Work",
    description: "Ideal if dispatches often start from your office.",
  },
  {
    value: "other",
    label: "Other",
    description: "Use for an alternate drop-off or pickup location.",
  },
];
