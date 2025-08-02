// src/components/ImmutableLogin.tsx

import { passport as passportModule, config as immConfig } from "@imtbl/sdk";


const { Passport } = passportModule;
export const passport = new Passport({
  baseConfig: {
    environment: immConfig.Environment.SANDBOX,
    publishableKey: import.meta.env.VITE_IMMUTABLE_PUBLISHABLE_KEY!,
  },
  clientId: import.meta.env.VITE_IMMUTABLE_CLIENT_ID!,
  redirectUri: window.location.origin + "/redirect",
  logoutRedirectUri: window.location.origin + "/logout",
  audience: "platform_api",
  scope: "openid offline_access email transact",
});

