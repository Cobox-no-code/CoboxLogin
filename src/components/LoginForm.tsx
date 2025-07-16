// src/components/LoginForm.tsx
import React, { useState, useEffect } from "react";
import axios from "axios";
import { useActiveAccount, useDisconnect, ConnectButton, useActiveWallet } from "thirdweb/react";
import { inAppWallet, createWallet } from "thirdweb/wallets";
import { client } from "../client";

interface LoginFormProps {
  tokenId: string | null;
}

const LoginForm: React.FC<LoginFormProps> = ({ tokenId }) => {
  const [message, setMessage] = useState<string>("");
  const [isAuthenticating, setIsAuthenticating] = useState<boolean>(false);

  const API_BASE = "/api"; // using Vite proxy

  const { disconnect } = useDisconnect();
  const activeAccount = useActiveAccount();
  const activeWallet = useActiveWallet();
  const walletAddress = activeAccount?.address;

  const wallets = [
    inAppWallet({
      auth: {
        options: ["google", "discord", "telegram", "farcaster", "email", "x"],
      },
    }),
    createWallet("io.metamask"),
    createWallet("com.coinbase.wallet"),
    createWallet("me.rainbow"),
    createWallet("io.rabby"),
    createWallet("io.ethermail"),
  ];

  // Handle wallet connection for authentication
  useEffect(() => {
    if (walletAddress && tokenId && !isAuthenticating) {
      handleWalletAuth();
    }
  }, [walletAddress, tokenId, isAuthenticating]);

  const handleWalletAuth = async () => {
    if (!walletAddress || !activeAccount || isAuthenticating) return;

    try {
      setIsAuthenticating(true);
      console.log("Authenticating wallet", {
        address: walletAddress,
        token: tokenId,
      });

      // Sign a message for authentication
      const messageToSign = `Authenticate wallet ${walletAddress}`;
      const signature = await activeAccount.signMessage({ message: messageToSign });

      const res = await axios.post(API_BASE + "/walletAuth", {
        address: walletAddress,
        signature,
        message: messageToSign,
        token: tokenId,
      });

      const { idToken } = res.data;
      localStorage.setItem("idToken", idToken);
      console.log("✅ Wallet Auth Success. idToken:", idToken);
      setMessage("✅ Wallet authentication successful!");
    } catch (err: any) {
      console.error("❌ Wallet Auth Error:", err.response || err);
      setMessage(
        "❌ " + (err.response?.data?.message || err.message || "Wallet auth failed")
      );
    } finally {
      setIsAuthenticating(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("idToken");
    if (activeWallet) {
      disconnect(activeWallet);
    }
    setMessage("👋 Logged out.");
  };

  const handleDisconnect = () => {
    if (activeWallet) {
      disconnect(activeWallet);
    }
  };

  return (
    <div style={{ padding: "20px", maxWidth: "400px", margin: "0 auto" }}>
      {/* TokenId Display */}
      {tokenId && (
        <div style={{ 
          marginBottom: "20px", 
          padding: "15px", 
          backgroundColor: "rgba(0, 0, 0, 0.7)", 
          borderRadius: "8px",
          border: "1px solid rgba(255, 255, 255, 0.1)"
        }}>
          <strong style={{ color: "white" }}>Token ID:</strong> 
          <span style={{ color: "#4caf50", fontFamily: "monospace" }}> {tokenId}</span>
        </div>
      )}

      <h3 style={{ 
        color: "white", 
        textAlign: "center", 
        marginBottom: "30px",
        fontSize: "24px",
        fontWeight: "300"
      }}>
        Connect Your Wallet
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
            Authenticating wallet...
          </p>
        </div>
      )}

      {/* Thirdweb Connect Button */}
      <div style={{ 
        display: "flex", 
        justifyContent: "center", 
        marginBottom: "30px" 
      }}>
        <ConnectButton
          client={client}
          connectModal={{ size: "compact" }}
          wallets={wallets}
        />
      </div>

      {/* Connection Status */}
      {walletAddress && (
        <div style={{ 
          textAlign: "center", 
          marginBottom: "20px",
          padding: "15px",
          backgroundColor: "rgba(76, 175, 80, 0.1)",
          borderRadius: "8px",
          border: "1px solid rgba(76, 175, 80, 0.3)"
        }}>
          <p style={{ color: "white", marginBottom: "8px", fontSize: "14px" }}>
            <strong>Connected:</strong> {walletAddress.slice(0, 6)}...{walletAddress.slice(-4)}
          </p>
          <p style={{ 
            fontSize: "12px", 
            color: "#ccc", 
            wordBreak: "break-all", 
            marginBottom: "15px",
            fontFamily: "monospace"
          }}>
            {walletAddress}
          </p>
          <button 
            onClick={handleDisconnect}
            style={{
              padding: "8px 16px",
              backgroundColor: "#f44336",
              color: "white",
              border: "none",
              borderRadius: "6px",
              cursor: "pointer",
              fontSize: "14px"
            }}
          >
            Disconnect Wallet
          </button>
        </div>
      )}

      {/* Logout Button */}
      <div style={{ textAlign: "center", marginBottom: "20px" }}>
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
          Clear Session
        </button>
      </div>

      {/* Message Display */}
      {message && (
        <div style={{ 
          color: message.startsWith("❌") ? "#f44336" : "#4caf50",
          marginTop: "20px",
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

      {/* Add CSS animation for loading spinner */}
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