import axios from "axios";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL || "";
export const API = BACKEND_URL ? `${BACKEND_URL}/api` : "/api";

export const api = axios.create({ baseURL: API });

export async function analyzeContract(file) {
  const fd = new FormData();
  fd.append("file", file);
  try {
    const res = await api.post("/analyze", fd, {
      headers: { "Content-Type": "multipart/form-data" },
      timeout: 180000,
    });
    return res.data;
  } catch (err) {
    // Normalize error messages so the UI can show something meaningful.
    const status = err?.response?.status;
    const detail = err?.response?.data?.detail;
    if (status === 429 && detail) {
      throw new Error(`QUOTA_EXHAUSTED::${detail}`);
    }
    if (status === 502 || status === 504 || err?.code === "ECONNABORTED") {
      throw new Error(
        "TIMEOUT::The analysis took longer than the gateway allowed. This usually means Gemini's free-tier daily quota (20 generations/day) is exhausted and the retry loop ran out of time. Either enable billing on your Gemini key or wait until midnight Pacific time."
      );
    }
    if (detail) throw new Error(detail);
    throw err;
  }
}

export async function listContracts() {
  const res = await api.get("/contracts");
  return res.data;
}

export async function getContract(id) {
  const res = await api.get(`/contracts/${id}`);
  return res.data;
}

export async function deleteContract(id) {
  const res = await api.delete(`/contracts/${id}`);
  return res.data;
}

export async function startVoiceCall(contractId, phoneNumber) {
  const res = await api.post("/voice/call", {
    contract_id: contractId,
    phone_number: phoneNumber,
  });
  return res.data;
}
