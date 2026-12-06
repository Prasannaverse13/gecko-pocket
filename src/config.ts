// Public URL of the Gecko Pocket proxy server (Render free tier, see render.yaml). Override with EXPO_PUBLIC_API_URL for local dev.
// If Render gives your service a different name, change it here, in eas.json, and in SIWS_DOMAIN / SIWS_URI on the server.
export const PROD_URL = "https://gecko-pocket-api.onrender.com";
export const API_URL = (process.env.EXPO_PUBLIC_API_URL || PROD_URL).replace(/\/$/, "");
export const APP_IDENTITY = { name: "Gecko Pocket", uri: PROD_URL, icon: "favicon.ico" };
