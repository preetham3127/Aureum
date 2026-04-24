"import axios from \"axios\";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
export const API = `${BACKEND_URL}/api`;

export const api = axios.create({
  baseURL: API,
  timeout: 120000,
});

export const analyzeStock = (query, market = \"auto\") =>
  api.post(\"/analyze\", { query, market }).then((r) => r.data);

export const getRecent = () => api.get(\"/analyses/recent\").then((r) => r.data);
export const getAnalysis = (id) => api.get(`/analysis/${id}`).then((r) => r.data);

export const listHoldings = () => api.get(\"/portfolio/holdings\").then((r) => r.data);
export const addHolding = (h) => api.post(\"/portfolio/holdings\", h).then((r) => r.data);
export const deleteHolding = (id) => api.delete(`/portfolio/holdings/${id}`).then((r) => r.data);
export const evaluatePortfolio = (query) => api.post(\"/portfolio/evaluate\", { query }).then((r) => r.data);
"