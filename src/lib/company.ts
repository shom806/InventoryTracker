"use client";

const COMPANY_STORAGE_KEY = "selectedCompanyId";

export function getSelectedCompanyId(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(COMPANY_STORAGE_KEY);
}

export function setSelectedCompanyId(companyId: string) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(COMPANY_STORAGE_KEY, companyId);
}

export function clearSelectedCompanyId() {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(COMPANY_STORAGE_KEY);
}
