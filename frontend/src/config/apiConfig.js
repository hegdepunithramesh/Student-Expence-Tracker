/**
 * Centralized API Configuration
 * All backend URLs and ports should be configured here
 */

// Backend URL configuration
// Use environment variable in production, fallback to localhost in development
export const API_CONFIG = {
  // Use Vite environment variable (configured in deployment platform)
  BASE_URL: import.meta.env.VITE_API_URL || "http://localhost:5000",
  
  // Backend port (for reference)
  PORT: 5000,
  
  // Timeout settings
  TIMEOUT: 10000, // 10 seconds
};

// Helper function to get full URL for static assets
export const getAssetUrl = (path) => {
  if (!path) return null;
  // Remove leading slash if present
  const cleanPath = path.startsWith('/') ? path.slice(1) : path;
  return `${API_CONFIG.BASE_URL}/${cleanPath}`;
};

// Export default for convenience
export default API_CONFIG;

