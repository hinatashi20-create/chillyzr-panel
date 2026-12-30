export type LicenseStatus = "active" | "blocked" | "expired";
export type License = {
  id: string;
  license_key: string;
  status: string;
  expires_at: string | null;
  max_devices: number;
  created_at: string;
};
export type LicenseDevice = {
  id: string;
  license_id: string;
  device_id: string;
  device_name: string | null;
  created_at: string;
};
