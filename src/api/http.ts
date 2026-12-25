import type { Api } from "./types";

/**
 * REST client. Same endpoints the website uses (see docs/API.md).
 * Set EXPO_PUBLIC_API_URL to switch the app from mock data to your backend.
 */
export function createHttpApi(baseUrl: string, getToken: () => string | null, onSignedOut: () => void): Api {
  async function req<T>(path: string, init?: RequestInit): Promise<T> {
    const token = getToken();
    const res = await fetch(`${baseUrl.replace(/\/$/, "")}${path}`, {
      ...init,
      headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(init?.headers ?? {}) },
    });
    // The school ended this session (number changed, signed out by the office, or it simply expired).
    if (res.status === 401 && token && token === getToken()) onSignedOut();
    if (!res.ok) {
      let msg = `Request failed (${res.status})`;
      try {
        const j = await res.json();
        if (j?.message) msg = j.message;
      } catch {}
      throw new Error(msg);
    }
    return res.status === 204 ? (undefined as T) : ((await res.json()) as T);
  }
  const post = <T>(p: string, body: unknown) => req<T>(p, { method: "POST", body: JSON.stringify(body) });

  return {
    requestOtp: (admissionNo, phone) => post("/auth/otp", { admissionNo, phone }),
    verifyOtp: (admissionNo, phone, code) => post("/auth/verify", { admissionNo, phone, code }),
    students: () => req("/students"),
    linkStudent: (admissionNo) => post("/students/link", { admissionNo }),
    removeStudent: (id) => req(`/students/${id}`, { method: "DELETE" }),
    circulars: () => req("/circulars"),
    circular: (id) => req(`/circulars/${encodeURIComponent(id)}`),
    events: () => req("/events"),
    alerts: () => req("/alerts"),
    meetings: (s) => req(`/students/${s}/meetings`),
    bookMeeting: (s, slot, note) => post(`/students/${s}/meetings/${slot}`, { note }),
    cancelMeeting: (s, slot) => req(`/students/${s}/meetings/${slot}`, { method: "DELETE" }),
    gatePasses: (s) => req(`/students/${s}/gatepasses`),
    requestGatePass: (s, input) => post(`/students/${s}/gatepasses`, input),
    cancelGatePass: (s, pass) => req(`/students/${s}/gatepasses/${pass}`, { method: "DELETE" }),
    consents: (s) => req(`/students/${s}/consents`),
    answerConsent: (s, c, answer) => post(`/students/${s}/consents/${c}`, { answer }),
    performance: (s) => req(`/students/${s}/performance`),
    transport: (s) => req(`/students/${s}/transport`),
    timetable: (s) => req(`/students/${s}/timetable`),
    fees: (s) => req(`/students/${s}/fees`),
    homework: (s) => req(`/students/${s}/homework`),
    leaves: (s) => req(`/students/${s}/leaves`),
    applyLeave: (s, i) => post(`/students/${s}/leaves`, i),
    albums: () => req("/gallery/albums"),
    birthdays: (s) => req(`/students/${s}/birthdays`),
    teachers: () => req("/teachers"),
    resources: () => req("/resources"),
    schoolInfo: () => req("/school"),
    notifications: () => req("/notifications"),
    submitFeedback: (i) => post("/feedback", i),
  };
}
