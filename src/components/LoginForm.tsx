// src/components/LoginForm.tsx
import React, { useState, useEffect } from "react";
import axios from "axios";
import {
  useActiveAccount,
  ConnectEmbed,
  useAuthToken,
  useProfiles,
  useWalletInfo,
  useActiveWallet,
  useDisconnect,
} from "thirdweb/react";
import { inAppWallet, createWallet } from "thirdweb/wallets";
import { client } from "../client";
import { passport } from "../utils/Immutablelogins";

interface LoginFormProps {
  tokenId: string | null;
}

const LoginForm: React.FC<LoginFormProps> = ({ tokenId }) => {
  const [isAuthenticating, setIsAuthenticating] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [message, setMessage] = useState("");
  const [immutableAddress, setImmutableAddress] = useState<string | null>(null);
  const [isImmutableLoggedIn, setIsImmutableLoggedIn] = useState(false);

  const activeAccount = useActiveAccount();
  const activeWallet = useActiveWallet();
  const { disconnect } = useDisconnect();
  const walletAddress = activeAccount?.address;

  const authToken = useAuthToken();
  const { data: profiles } = useProfiles({ client });
  const { data: walletInfo } = useWalletInfo(activeWallet?.id);

  const wallets = [
    inAppWallet({ auth: { options: ["email", "google", "discord", "telegram", "farcaster", "x"] } }),
    createWallet("io.metamask"),
    createWallet("io.ethermail"),
    createWallet("com.coinbase.wallet"),
    createWallet("me.rainbow"),
    createWallet("io.rabby"),
  ];

  const API_BASE =
    import.meta.env.VITE_API_BASE_URL ||
    "https://app.cobox.co/api";

  useEffect(() => {
    // Check for existing auth
    if (localStorage.getItem("customToken")) {
      setIsAuthenticated(true);
      setMessage("✅ You are already logged in!");
    }
    
    // Check if user was previously logged in with Immutable
    const savedImmutableAddress = localStorage.getItem("immutable_address");
    if (savedImmutableAddress) {
      setImmutableAddress(savedImmutableAddress);
      setIsImmutableLoggedIn(true);
      
      // If we have the address, complete the login process
      completeImmutableLogin(savedImmutableAddress);
    }

    // Check if we're returning from auth with error
    const urlParams = new URLSearchParams(window.location.search);
    if (urlParams.get('auth') === 'failed') {
      setMessage("❌ Authentication failed. Please try again.");
      // Clean up URL
      window.history.replaceState({}, document.title, window.location.pathname);
    }
  }, []);

  useEffect(() => {
    if (walletAddress && tokenId && !isAuthenticating && !isAuthenticated) {
      handleSaveToFirebase();
    }
  }, [walletAddress, tokenId, isAuthenticating, isAuthenticated, profiles]);

  const completeImmutableLogin = async (address: string) => {
    try {
      setIsAuthenticating(true);
      setMessage("🔄 Completing Immutable login...");

      // Get tokens from localStorage (set by redirect page)
      const accessToken = localStorage.getItem("immutable_access_token");

      // Prepare user data for the new API endpoint
      const requestBody = {
        email: `${address.toLowerCase()}@immutable.passport`,
        name: `Immutable User ${address.slice(0, 6)}`,
        wallet_address: address,
        mobile_number: "",
        verificationToken: accessToken || tokenId || ""
      };

      // Call the new API endpoint
      const res = await axios.post(
        `${API_BASE}/users/login-or-create`,
        requestBody,
        { headers: { "Content-Type": "application/json" } }
      );

      if (res.data.user) {
        // Store user data
        localStorage.setItem("customToken", accessToken || tokenId || "");
        localStorage.setItem("userId", res.data.user.id.toString());
        setIsAuthenticated(true);
        setMessage("✅ Immutable Passport login successful!");
      }
    } catch (error: any) {
      console.error("Error completing Immutable login:", error);
      setMessage("❌ " + (error.response?.data?.message || error.message || "Failed to complete login"));
    } finally {
      setIsAuthenticating(false);
    }
  };

  const handleImmutableLogin = async () => {
    if (!passport) {
      setMessage("❌ Passport instance not available");
      return;
    }

    try {
      setIsAuthenticating(true);
      setMessage("🚀 Redirecting to Immutable Passport...");

      // This will redirect to Immutable's auth page
      // User will be redirected to /redirect after authentication
      await passport.connectEvm();
      
    } catch (error: any) {
      console.error("Immutable login error:", error);
      setMessage("❌ " + (error.message || "Passport login failed"));
      setIsImmutableLoggedIn(false);
      setImmutableAddress(null);
      setIsAuthenticating(false);
    }
  };

  const handleSaveToFirebase = async () => {
    if (!walletAddress || !tokenId) return;
    try {
      setIsAuthenticating(true);
      setMessage("🔄 Logging you in…");
      
      let email = "";
      let name = "";
      let mobile_number = "";
      
      if (profiles && profiles.length > 0) {
        const p = profiles[0];
        email = p.details?.email || `${walletAddress.toLowerCase()}@wallet.connect`;
        // Extract name from email if available, or use wallet address
        const emailName = email.split('@')[0];
        name = emailName !== walletAddress.toLowerCase() ? emailName : `User ${walletAddress.slice(0, 6)}`;
        // Check if phone number exists in profile details
        mobile_number = (p.details as any)?.phone || "";
      } else {
        const walletName = walletInfo?.name || activeWallet?.id || "External Wallet";
        name = `${walletName} User`;
        email = `${walletAddress.toLowerCase()}@wallet.connect`;
      }

      // Prepare request body for the new API endpoint
      const requestBody = {
        email: email,
        name: name,
        wallet_address: walletAddress,
        mobile_number: mobile_number,
        verificationToken: tokenId
      };
      
      const res = await axios.post(
        `${API_BASE}/users/login-or-create`,
        requestBody,
        { headers: { "Content-Type": "application/json" } }
      );
      
      if (res.data.user) {
        if (authToken) localStorage.setItem("thirdwebJWT", authToken);
        localStorage.setItem("customToken", tokenId);
        localStorage.setItem("userId", res.data.user.id.toString());
        setIsAuthenticated(true);
        setMessage("✅ You are now logged in!");
      }
    } catch (e: any) {
      console.error(e);
      setMessage("❌ " + (e.response?.data?.message || e.message || "Login failed."));
    } finally {
      setIsAuthenticating(false);
    }
  };

  const handleDisconnect = () => {
    if (activeWallet) {
      disconnect(activeWallet);
      localStorage.removeItem("customToken");
      localStorage.removeItem("thirdwebJWT");
      localStorage.removeItem("userId");
      setIsAuthenticated(false);
      setMessage("🔌 Wallet disconnected and logged out.");
    }
  };

  const handleImmutableLogout = () => {
    // Clear Immutable-specific data
    localStorage.removeItem("immutable_address");
    localStorage.removeItem("immutable_access_token");
    localStorage.removeItem("immutable_id_token");
    localStorage.removeItem("customToken");
    localStorage.removeItem("userId");
    
    setIsImmutableLoggedIn(false);
    setImmutableAddress(null);
    setIsAuthenticated(false);
    setMessage("👋 Logged out from Immutable Passport");
  };

  const handleLogout = () => {
    localStorage.removeItem("customToken");
    localStorage.removeItem("thirdwebJWT");
    localStorage.removeItem("userId");
    setIsAuthenticated(false);
    setMessage("👋 You have logged out.");
  };

  return (
    <div style={{ padding: 20, maxWidth: 450, margin: "0 auto" }}>
      {tokenId && (
        <div style={{ marginBottom: 20, padding: 15, backgroundColor: "rgba(0,0,0,0.7)", borderRadius: 8 }}>
          <strong style={{ color: "white" }}>Session Token:</strong>
          <span style={{ color: "#4caf50", fontFamily: "monospace" }}> {tokenId}</span>
        </div>
      )}
      
      <h3 style={{ color: "white", textAlign: "center", marginBottom: 12, fontSize: 24 }}>
        Login
      </h3>
      
      <button
        onClick={handleImmutableLogin}
        disabled={isImmutableLoggedIn || isAuthenticating}
        style={{
          width: "100%",
          padding: "12px 0",
          backgroundColor: isImmutableLoggedIn ? "#4caf50" : "#2563EB",
          color: "white",
          fontWeight: 600,
          borderRadius: 8,
          marginBottom: 24,
          border: "none",
          cursor: isImmutableLoggedIn || isAuthenticating ? "default" : "pointer",
          opacity: isAuthenticating ? 0.7 : 1,
        }}
      >
        {isImmutableLoggedIn ? "✅ Connected with Immutable Passport" : 
         isAuthenticating ? "🔄 Connecting..." : 
         "Login with Immutable Passport"}
      </button>

      {/* Show Immutable connection status */}
      {isImmutableLoggedIn && immutableAddress && (
        <div
          style={{
            padding: 15,
            backgroundColor: "rgba(76,175,80,0.1)",
            borderRadius: 8,
            border: "1px solid rgba(76,175,80,0.3)",
            marginBottom: 20,
          }}
        >
          <h4 style={{ color: "#4caf50", margin: "0 0 10px", textAlign: "center" }}>
            🟢 Immutable Passport Connected
          </h4>
          <div style={{ marginBottom: 10 }}>
            <strong style={{ color: "white", fontSize: 14 }}>Passport Address:</strong>
            <p
              style={{
                color: "#4caf50",
                fontFamily: "monospace",
                fontSize: 12,
                margin: "4px 0",
                wordBreak: "break-all",
              }}
            >
              {immutableAddress}
            </p>
          </div>
          <div style={{ textAlign: "center" }}>
            <button
              onClick={handleImmutableLogout}
              style={{
                padding: "8px 16px",
                backgroundColor: "#f44336",
                color: "white",
                border: "none",
                borderRadius: 6,
                cursor: "pointer",
                fontSize: 14,
              }}
            >
              Disconnect Passport
            </button>
          </div>
        </div>
      )}

      {isAuthenticating && (
        <div
          style={{
            textAlign: "center",
            padding: 20,
            backgroundColor: "rgba(33,150,243,0.1)",
            borderRadius: 8,
            marginBottom: 20,
            border: "1px solid rgba(33,150,243,0.3)",
          }}
        >
          <div
            style={{
              display: "inline-block",
              width: 20,
              height: 20,
              border: "2px solid #2196F3",
              borderTop: "2px solid transparent",
              borderRadius: "50%",
              animation: "spin 1s linear infinite",
              marginBottom: 10,
            }}
          />
          <p style={{ color: "#2196F3", margin: 0, fontSize: 14 }}>
            {message.includes("Redirecting") ? "Redirecting to Immutable..." : "Authenticating…"}
          </p>
        </div>
      )}

      <div style={{ display: "flex", justifyContent: "center", marginBottom: 30 }}>
        <ConnectEmbed client={client} wallets={wallets} onConnect={(w) => console.log(w)} />
      </div>

      {walletAddress && (
        <div
          style={{
            padding: 20,
            backgroundColor: isAuthenticated ? "rgba(76,175,80,0.1)" : "rgba(255,152,0,0.1)",
            borderRadius: 12,
            border: isAuthenticated
              ? "1px solid rgba(76,175,80,0.3)"
              : "1px solid rgba(255,152,0,0.3)",
            marginBottom: 20,
          }}
        >
          <h4
            style={{
              color: isAuthenticated ? "#4caf50" : "#ff9800",
              margin: "0 0 15px",
              textAlign: "center",
            }}
          >
            {isAuthenticated ? "✅ Successfully Logged In" : "🔄 Processing…"}
          </h4>
          <div style={{ marginBottom: 15 }}>
            <strong style={{ color: "white", fontSize: 14 }}>Wallet Address:</strong>
            <p
              style={{
                color: "#4caf50",
                fontFamily: "monospace",
                fontSize: 12,
                margin: "4px 0",
                wordBreak: "break-all",
              }}
            >
              {walletAddress}
            </p>
          </div>
          {profiles && profiles.length > 0 && (
            <div style={{ marginBottom: 15 }}>
              <strong style={{ color: "white", fontSize: 14 }}>Login Method:</strong>
              <p style={{ color: "#ccc", fontSize: 12, margin: "4px 0" }}>
                {profiles[0].type} ({profiles[0].details?.email || "No email"})
              </p>
            </div>
          )}
          <div style={{ display: "flex", gap: 10, justifyContent: "center", marginTop: 15 }}>
            <button
              onClick={handleDisconnect}
              style={{
                padding: "8px 16px",
                backgroundColor: "#f44336",
                color: "white",
                border: "none",
                borderRadius: 6,
                cursor: "pointer",
                fontSize: 14,
              }}
            >
              Disconnect
            </button>
            {isAuthenticated && (
              <button
                onClick={handleLogout}
                style={{
                  padding: "8px 16px",
                  backgroundColor: "#9e9e9e",
                  color: "white",
                  border: "none",
                  borderRadius: 6,
                  cursor: "pointer",
                  fontSize: 14,
                }}
              >
                Logout
              </button>
            )}
          </div>
        </div>
      )}

      {message && (
        <div
          style={{
            color: message.startsWith("❌") ? "#f44336" : "#4caf50",
            padding: 15,
            backgroundColor: message.startsWith("❌")
              ? "rgba(244,67,54,0.1)"
              : "rgba(76,175,80,0.1)",
            borderRadius: 8,
            textAlign: "center",
            fontWeight: "bold",
            border: message.startsWith("❌")
              ? "1px solid rgba(244,67,54,0.3)"
              : "1px solid rgba(76,175,80,0.3)",
          }}
        >
          {message}
        </div>
      )}

      <style>
        {`
          @keyframes spin {
            0% { transform: rotate(0deg); }
            100% { transform: rotate(360deg); }
          }
        `}
      </style>
    </div>
  );
};

export default LoginForm;