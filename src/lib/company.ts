"use client";

const COMPANY_STORAGE_KEY = "selectedCompanyId";
const COMPANY_NAME_STORAGE_KEY = "selectedCompanyName";
const COMPANY_CHANGED_EVENT = "selected-company-changed";

export function getSelectedCompanyId(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(COMPANY_STORAGE_KEY);
}

export function getSelectedCompanyName(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(COMPANY_NAME_STORAGE_KEY);
}

export function setSelectedCompanyId(companyId: string, companyName?: string) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(COMPANY_STORAGE_KEY, companyId);
  if (typeof companyName === "string") {
    window.localStorage.setItem(COMPANY_NAME_STORAGE_KEY, companyName);
  }
  window.dispatchEvent(new Event(COMPANY_CHANGED_EVENT));
}

export function clearSelectedCompanyId() {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(COMPANY_STORAGE_KEY);
  window.localStorage.removeItem(COMPANY_NAME_STORAGE_KEY);
  window.dispatchEvent(new Event(COMPANY_CHANGED_EVENT));
}
