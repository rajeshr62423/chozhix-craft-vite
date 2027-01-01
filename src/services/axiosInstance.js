import axios from "axios";

const baseURL = import.meta.env.VITE_API_URL || "";

const axiosInstance = axios.create({
  baseURL,
  timeout: 15000,
  headers: {
    "Content-Type": "application/json",
  },
});

axiosInstance.interceptors.request.use(
  (config) => {
    try {
      const token = localStorage.getItem("resucraft_auth_token");
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
      const overrideUrl = localStorage.getItem("resucraft_api_base_url");
      if (overrideUrl && !config.url?.startsWith("http")) {
        config.baseURL = overrideUrl;
      }
    } catch {
      // Ignore storage access errors
    }
    return config;
  },
  (error) => Promise.reject(error)
);

axiosInstance.interceptors.response.use(
  (response) => response,
  (error) => {
    let message = "An unexpected error occurred. Please try again.";
    let code = "UNKNOWN_ERROR";

    if (error.code === "ECONNABORTED") {
      message = "The request timed out. Please check your connection and try again.";
      code = "TIMEOUT";
    } else if (!error.response) {
      message = "Unable to reach the server. Changes are saved locally in your browser.";
      code = "NETWORK_ERROR";
    } else {
      const status = error.response.status;
      const serverMsg = error.response.data?.message || error.response.data?.error;
      if (serverMsg) {
        message = serverMsg;
      } else if (status === 401) {
        message = "Your session has expired. Please sign in again.";
      } else if (status === 403) {
        message = "You do not have permission to perform this action.";
      } else if (status === 404) {
        message = "The requested resource could not be found.";
      } else if (status >= 500) {
        message = "The server encountered an error. Please try again later.";
      }
      code = `HTTP_${status}`;
    }

    const normalized = new Error(message);
    normalized.code = code;
    normalized.status = error.response?.status || 0;
    normalized.original = error;
    return Promise.reject(normalized);
  }
);

export function isBackendConfigured() {
  const envUrl = import.meta.env.VITE_API_URL;
  let overrideUrl = "";
  try {
    overrideUrl = localStorage.getItem("resucraft_api_base_url") || "";
  } catch {
    overrideUrl = "";
  }
  return Boolean((overrideUrl || envUrl || "").trim());
}

export default axiosInstance;
