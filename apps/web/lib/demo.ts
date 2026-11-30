/** Penyimpanan sementara formulir publik lama hingga alur konsultasi v6 dibangun. */
export type ContactRequest = {
  id: string;
  name: string;
  email: string;
  topic: string;
  message: string;
  date: string;
  status: "Baru" | "Ditinjau" | "Selesai";
};

const CONTACT_KEY = "neo-agency-demo-contact-v1";

export function getContacts(): ContactRequest[] {
  if (typeof window === "undefined") return [];
  try {
    const stored = window.localStorage.getItem(CONTACT_KEY);
    const parsed: unknown = stored ? JSON.parse(stored) : [];
    return Array.isArray(parsed) ? parsed as ContactRequest[] : [];
  } catch {
    return [];
  }
}

export function saveContacts(contacts: ContactRequest[]) {
  window.localStorage.setItem(CONTACT_KEY, JSON.stringify(contacts));
  window.dispatchEvent(new Event("neo-demo-updated"));
}

export function createDemoId(prefix: string) {
  return prefix + "-" + Date.now().toString(36).toUpperCase();
}
