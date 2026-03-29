// Global fetch interceptor to attach auth tokens and handle base URL
const originalFetch = window.fetch;

export function setupFetchInterceptor() {
  window.fetch = async (...args) => {
    let [resource, config] = args;
    
    // Handle URL prepending if VITE_API_BASE_URL is set
    const baseUrl = import.meta.env.VITE_API_BASE_URL || "";
    let urlStr = typeof resource === 'string' ? resource : resource instanceof URL ? resource.toString() : resource.url;
    
    if (urlStr.startsWith('/api') && baseUrl) {
      urlStr = `${baseUrl.replace(/\/$/, '')}${urlStr}`;
      if (typeof resource === 'string') {
        resource = urlStr;
      } else if (resource instanceof Request) {
        resource = new Request(urlStr, resource);
      }
    }

    config = config || {};
    const headers = new Headers(config.headers || {});
    
    const token = localStorage.getItem("auth_token");
    if (token) {
      headers.set("Authorization", `Bearer ${token}`);
    }
    
    config.headers = headers;

    try {
      const response = await originalFetch(resource, config);
      
      if (response.status === 401 && !urlStr.includes('/auth/login') && !urlStr.includes('/auth/register')) {
        localStorage.removeItem("auth_token");
        window.dispatchEvent(new Event("auth-expired"));
      }
      
      return response;
    } catch (error) {
      console.error("Fetch error:", error);
      throw error;
    }
  };
}
