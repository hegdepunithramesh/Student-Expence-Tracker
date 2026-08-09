import axios from "axios";
import { API_CONFIG } from "../config/apiConfig";

// Use centralized config for backend URL
const backendUrl = API_CONFIG.BASE_URL;

const API = axios.create({
  baseURL: backendUrl,
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
  timeout: API_CONFIG.TIMEOUT,
});

// Add request interceptor for debugging and auth token injection
API.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    console.log(`Making ${config.method?.toUpperCase()} request to: ${config.baseURL}${config.url}`);
    return config;
  },
  (error) => {
    console.error("Request error:", error);
    return Promise.reject(error);
  }
);

// Add response interceptor for better error handling
API.interceptors.response.use(
  (response) => {
    return response;
  },
  (error) => {
    // Enhanced error logging
    if (error.code === 'ECONNREFUSED') {
      console.error("Connection refused. Is the backend server running on port 5000?");
    } else if (error.message === 'Network Error' || error.message.includes('Failed to fetch')) {
      console.error("Network error. Check CORS settings and server availability.");
    } else if (error.response) {
      console.error(`Server responded with error: ${error.response.status} - ${error.response.statusText}`);
    } else {
      console.error("Request error:", error.message);
    }
    return Promise.reject(error);
  }
);

export default API;
