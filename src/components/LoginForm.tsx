// src/components/LoginForm.tsx - Step 2: Add API Integration
import React, { useState, useEffect } from "react";
import axios from "axios";
import { 
  useActiveAccount, 
  ConnectEmbed, 
  useAuthToken,
  useProfiles,
  useWalletInfo,
  useActiveWallet,
  useDisconnect
} from "thirdweb/react";
import { inAppWallet, createWallet } from "thirdweb/wallets";
import { client } from "../client";

interface LoginFormProps {
  tokenId: string | null;
}

const LoginForm: React.FC<LoginFormProps> = ({ tokenId }) => {
  const [isAuthenticating, setIsAuthenticating] = useState<boolean>(false);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [message, setMessage] = useState<string>("");

  const activeAccount = useActiveAccount();
  const activeWallet = useActiveWallet();
  const { disconnect } = useDisconnect();
  const walletAddress = activeAccount?.address;
  
  const API_BASE = "/api"; // Vite proxy
  
  // Authentication hooks
  const authToken = useAuthToken();
  const { data: profiles } = useProfiles({ client });
  const { data: walletInfo } = useWalletInfo(activeWallet?.id);

  const wallets = [
    inAppWallet({
      auth: {
        options: ["email", "google", "discord", "telegram", "farcaster", "x"],
      },
    }),
    createWallet("io.metamask"),
    createWallet("com.coinbase.wallet"),
    createWallet("me.rainbow"),
    createWallet("io.rabby"),
    createWallet("io.ethermail"),
  ];

  // Check if already authenticated
  useEffect(() => {
    const existingToken = localStorage.getItem("customToken");
    if (existingToken) {
      setIsAuthenticated(true);
      setMessage("✅ Already authenticated!");
    }
  }, []);

  // Handle authentication when wallet connects
  useEffect(() => {
    if (walletAddress && tokenId && !isAuthenticating && !isAuthenticated) {
      handleSaveToFirebase();
    }
  }, [walletAddress, tokenId, isAuthenticating, isAuthenticated, profiles]);

  const handleSaveToFirebase = async () => {
    if (!walletAddress || !tokenId) return;

    try {
      setIsAuthenticating(true);
      setMessage("💾 Saving user data to Firebase...");

      // Extract user data from Thirdweb profiles
      let userData: any = {
        address: walletAddress,
        authType: 'wallet'
      };

      // Get real user data from profiles
      if (profiles && profiles.length > 0) {
        const primaryProfile = profiles[0];
        userData.name = `User ${walletAddress.slice(0, 6)}`; // Safe fallback since 'name' doesn't exist
        userData.email = primaryProfile.details?.email;
        userData.authMethod = primaryProfile.type; // 'google', 'discord', etc.
        userData.thirdwebJWT = authToken; // Store Thirdweb's JWT if available
        
        console.log("📋 Using profile data:", primaryProfile);
      } else {
        // Fallback for external wallets
        const walletName = walletInfo?.name || activeWallet?.id || 'External Wallet';
        userData.name = `${walletName} User`;
        userData.email = `${walletAddress.toLowerCase()}@wallet.connect`;
        userData.walletType = activeWallet?.id;
      }

      console.log("🚀 Sending user data to Firebase:", userData);

      // Step 1: Save user data to Firebase using your API
      const saveResponse = await axios.post(API_BASE + "/loginUser", {
        userData: userData,
        token: tokenId,
      });

      console.log("✅ User data saved to Firebase:", saveResponse.data);
      setMessage("🔐 Getting Firebase custom token...");

      // Step 2: Get Firebase custom token using your verifyToken API
      const verifyResponse = await axios.post(API_BASE + "/verifyToken", {
        token: tokenId,
      });

      console.log("✅ Firebase token received:", verifyResponse.data);

      const { customToken, userData: returnedUserData } = verifyResponse.data;

      if (!customToken) {
        throw new Error("No custom token received from Firebase");
      }

      // Store Firebase custom token
      localStorage.setItem("customToken", customToken);
      // Also keep Thirdweb JWT if available
      if (authToken) {
        localStorage.setItem("thirdwebJWT", authToken);
      }

      console.log("🎉 Authentication complete!");
      console.log("Firebase Custom Token:", customToken.substring(0, 50) + "...");
      console.log("User Data from Firebase:", returnedUserData);

      setIsAuthenticated(true);
      setMessage("✅ Successfully authenticated and saved to Firebase!");

    } catch (error: any) {
      console.error("❌ Firebase save error:", error.response || error);
      
      let errorMessage = "Failed to save to Firebase";
      if (error.response?.data?.error) {
        errorMessage = error.response.data.error;
      } else if (error.message) {
        errorMessage = error.message;
      }
      
      setMessage("❌ " + errorMessage);
    } finally {
      setIsAuthenticating(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("customToken");
    localStorage.removeItem("thirdwebJWT");
    setIsAuthenticated(false);
    setMessage("👋 Logged out from Firebase.");
  };

  const handleDisconnect = () => {
    if (activeWallet) {
      disconnect(activeWallet);
      localStorage.removeItem("customToken");
      localStorage.removeItem("thirdwebJWT");
      setIsAuthenticated(false);
      setMessage("🔌 Wallet disconnected and logged out.");
    }
  };

  return (
    <div style={{ padding: "20px", maxWidth: "450px", margin: "0 auto" }}>
      {/* TokenId Display */}
      {tokenId && (
        <div style={{ 
          marginBottom: "20px", 
          padding: "15px", 
          backgroundColor: "rgba(0, 0, 0, 0.7)", 
          borderRadius: "8px",
          border: "1px solid rgba(255, 255, 255, 0.1)"
        }}>
          <strong style={{ color: "white" }}>Token ID from URL:</strong> 
          <span style={{ color: "#4caf50", fontFamily: "monospace" }}> {tokenId}</span>
        </div>
      )}

      <h3 style={{ 
        color: "white", 
        textAlign: "center", 
        marginBottom: "30px",
        fontSize: "24px",
        fontWeight: "400"
      }}>
        Login
      </h3>

      {/* Loading State */}
      {isAuthenticating && (
        <div style={{
          textAlign: "center",
          padding: "20px",
          backgroundColor: "rgba(33, 150, 243, 0.1)",
          borderRadius: "8px",
          marginBottom: "20px",
          border: "1px solid rgba(33, 150, 243, 0.3)"
        }}>
          <div style={{
            display: "inline-block",
            width: "20px",
            height: "20px",
            border: "2px solid #2196F3",
            borderTop: "2px solid transparent",
            borderRadius: "50%",
            animation: "spin 1s linear infinite",
            marginBottom: "10px"
          }} />
          <p style={{ color: "#2196F3", margin: "0", fontSize: "14px" }}>
            Saving to Firebase...
          </p>
        </div>
      )}

      {/* ConnectEmbed */}
      <div style={{ 
        display: "flex", 
        justifyContent: "center", 
        marginBottom: "30px" 
      }}>
        <ConnectEmbed
          client={client}
          wallets={wallets}
          onConnect={(wallet) => {
            console.log("🎯 Wallet connected:", wallet);
          }}
        />
      </div>

      {/* Connection & Authentication Status */}
      {walletAddress && (
        <div style={{ 
          padding: "20px",
          backgroundColor: isAuthenticated ? "rgba(76, 175, 80, 0.1)" : "rgba(255, 152, 0, 0.1)",
          borderRadius: "12px",
          border: isAuthenticated ? "1px solid rgba(76, 175, 80, 0.3)" : "1px solid rgba(255, 152, 0, 0.3)",
          marginBottom: "20px"
        }}>
          <h4 style={{ 
            color: isAuthenticated ? "#4caf50" : "#ff9800", 
            margin: "0 0 15px 0", 
            textAlign: "center" 
          }}>
            {isAuthenticated ? "✅ Authenticated & Saved to Firebase!" : "🔄 Connected - Saving to Firebase..."}
          </h4>
          
          {/* User Info */}
          <div style={{ marginBottom: "12px" }}>
            <strong style={{ color: "white", fontSize: "14px" }}>Address:</strong>
            <p style={{ 
              color: "#4caf50", 
              fontFamily: "monospace", 
              fontSize: "12px",
              margin: "4px 0",
              wordBreak: "break-all"
            }}>
              {walletAddress}
            </p>
          </div>

          {/* Profile Info */}
          {profiles && profiles.length > 0 && (
            <div style={{ marginBottom: "12px" }}>
              <strong style={{ color: "white", fontSize: "14px" }}>Profile:</strong>
              <div style={{ 
                backgroundColor: "rgba(0,0,0,0.3)", 
                padding: "8px", 
                borderRadius: "4px",
                marginTop: "4px"
              }}>
                <p style={{ color: "#4caf50", fontSize: "12px", margin: "2px 0" }}>
                  Type: {profiles[0].type}
                </p>
                {profiles[0].details?.email && (
                  <p style={{ color: "#ccc", fontSize: "12px", margin: "2px 0" }}>
                    Email: {profiles[0].details.email}
                  </p>
                )}
              </div>
            </div>
          )}

          {/* Authentication Status */}
          <div style={{ marginTop: "15px" }}>
            <strong style={{ color: "white", fontSize: "14px" }}>Firebase Status:</strong>
            <div style={{ marginTop: "8px" }}>
              <span style={{ 
                color: isAuthenticated ? "#4caf50" : "#ff9800",
                fontSize: "12px",
                fontWeight: "bold"
              }}>
                {isAuthenticated ? "✅ Saved to Firebase Database" : "⏳ Processing..."}
              </span>
            </div>
          </div>

          {/* Disconnect Button */}
          <div style={{ textAlign: "center", marginTop: "15px" }}>
            <button 
              onClick={handleDisconnect}
              style={{
                padding: "8px 16px",
                backgroundColor: "#f44336",
                color: "white",
                border: "none",
                borderRadius: "6px",
                cursor: "pointer",
                fontSize: "14px",
                fontWeight: "bold"
              }}
            >
              Disconnect Wallet
            </button>
          </div>
        </div>
      )}

      {/* Action Buttons */}
      {isAuthenticated && (
        <div style={{ 
          display: "flex", 
          gap: "10px", 
          justifyContent: "center", 
          marginBottom: "20px" 
        }}>
          <button 
            onClick={handleLogout}
            style={{
              padding: "10px 20px",
              backgroundColor: "#9e9e9e",
              color: "white",
              border: "none",
              borderRadius: "6px",
              cursor: "pointer",
              fontSize: "14px"
            }}
          >
            Clear Session Only
          </button>
          
          <button 
            onClick={handleDisconnect}
            style={{
              padding: "10px 20px",
              backgroundColor: "#f44336",
              color: "white",
              border: "none",
              borderRadius: "6px",
              cursor: "pointer",
              fontSize: "14px",
              fontWeight: "bold"
            }}
          >
            Disconnect & Logout
          </button>
        </div>
      )}

      {/* Message Display */}
      {message && (
        <div style={{ 
          color: message.startsWith("❌") ? "#f44336" : "#4caf50",
          padding: "15px",
          backgroundColor: message.startsWith("❌") ? "rgba(244, 67, 54, 0.1)" : "rgba(76, 175, 80, 0.1)",
          borderRadius: "8px",
          textAlign: "center",
          fontWeight: "bold",
          border: message.startsWith("❌") ? "1px solid rgba(244, 67, 54, 0.3)" : "1px solid rgba(76, 175, 80, 0.3)"
        }}>
          {message}
        </div>
      )}

      {/* CSS Animation */}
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