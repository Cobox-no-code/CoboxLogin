// src/utils/ImmutableLogin.tsx (note: singular filename to match your import)
import { passport as passportModule, config as immConfig } from "@imtbl/sdk";

const { Passport } = passportModule;

export const passport = new Passport({
  baseConfig: {
    environment: immConfig.Environment.PRODUCTION, // Use PRODUCTION for live
    publishableKey: import.meta.env.VITE_IMMUTABLE_PUBLISHABLE_KEY!,
  },
  clientId: import.meta.env.VITE_IMMUTABLE_CLIENT_ID!,
  redirectUri: window.location.origin + "/redirect",
  logoutRedirectUri: window.location.origin,
  audience: "platform_api",
  scope: "openid offline_access email transact",
});

// Helper functions for better error handling
export const initializePassport = async () => {
  try {
    await passport.loginCallback();
    return true;
  } catch (error) {
    console.error("Passport initialization error:", error);
    return false;
  }
};

export const getPassportAddress = async () => {
  try {
    const provider = await passport.connectEvm();
    const accounts = await provider.request({ method: 'eth_requestAccounts' });
    return accounts?.[0] || null;
  } catch (error) {
    console.error("Error getting passport address:", error);
    return null;
  }
};