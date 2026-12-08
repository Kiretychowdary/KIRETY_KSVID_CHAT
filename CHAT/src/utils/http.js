import axios from "axios";
import { host } from "./APIRoutes";

axios.interceptors.request.use((config) => {
  if (typeof config.url === "string" && config.url.startsWith(`${host}/api/`)) {
    try {
      const user = JSON.parse(localStorage.getItem("chat-app-user"));
      if (user?.token) config.headers.Authorization = `Bearer ${user.token}`;
    } catch {
      /* The route guard handles missing sessions. */
    }
  }
  return config;
});
axios.interceptors.response.use(
  (response) => response,
  (error) => {
    const url = error.config?.url || "";
    if (
      error.response?.status === 401 &&
      url.startsWith(`${host}/api/`) &&
      !/\/auth\/(login|register)$/.test(url)
    ) {
      localStorage.removeItem("chat-app-user");
      window.location.assign("/login");
    }
    return Promise.reject(error);
  },
);
