import axios from "axios";

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || "";
export const API = `${BACKEND_URL}/api`;

export const api = axios.create({
  baseURL: API,
  timeout: 120000,
  headers: {
    "Content-Type": "application/json",
  },
});

// Add response interceptor for better error handling
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response) {
      // Server responded with error status
      const { status, data } = error.response;
      console.error(`API Error (${status}):`, data?.detail || data?.message || error.message);
    } else if (error.request) {
      // Request made but no response
      console.error("Network Error: No response from server", error.message);
    } else {
      // Error in request setup
      console.error("Request Error:", error.message);
    }
    return Promise.reject(error);
  }
);

export const analyzeStock = (query, market = "auto") => {
  if (!query || !query.trim()) {
    return Promise.reject(new Error("Query cannot be empty"));
  }
  return api
    .post("/analyze", { query: query.trim(), market })
    .then((r) => r.data)
    .catch((error) => {
      const message = error.response?.data?.detail || error.message || "Analysis failed";
      throw new Error(message);
    });
};

export const getRecent = () =>
  api
    .get("/analyses/recent")
    .then((r) => r.data)
    .catch((error) => {
      console.warn("Failed to load recent analyses:", error.message);
      return [];
    });

export const getAnalysis = (id) =>
  api
    .get(`/analysis/${id}`)
    .then((r) => r.data)
    .catch((error) => {
      const message = error.response?.data?.detail || error.message || "Failed to load analysis";
      throw new Error(message);
    });

export const listHoldings = () =>
  api
    .get("/portfolio/holdings")
    .then((r) => r.data)
    .catch((error) => {
      console.warn("Failed to load holdings:", error.message);
      return [];
    });

export const addHolding = (h) =>
  api
    .post("/portfolio/holdings", h)
    .then((r) => r.data)
    .catch((error) => {
      const message = error.response?.data?.detail || error.message || "Failed to add holding";
      throw new Error(message);
    });

export const deleteHolding = (id) =>
  api
    .delete(`/portfolio/holdings/${id}`)
    .then((r) => r.data)
    .catch((error) => {
      const message = error.response?.data?.detail || error.message || "Failed to delete holding";
      throw new Error(message);
    });

export const evaluatePortfolio = (query) => {
  if (!query || !query.trim()) {
    return Promise.reject(new Error("Query cannot be empty"));
  }
  return api
    .post("/portfolio/evaluate", { query: query.trim() })
    .then((r) => r.data)
    .catch((error) => {
      const message = error.response?.data?.detail || error.message || "Evaluation failed";
      throw new Error(message);
    });
};
