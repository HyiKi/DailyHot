import axios from "axios";

// The ranking API is public. Do not forward credentials from other pages on this origin.
export default axios.create({
  baseURL: import.meta.env.VITE_GLOBAL_API,
  timeout: 15000,
});
