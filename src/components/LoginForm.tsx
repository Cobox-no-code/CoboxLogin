// src/components/LoginForm.tsx - Alternative with more control
import React, { useState, useEffect } from "react";
import axios from "axios";
import { useActiveAccount, useDisconnect, ConnectButton } from "thirdweb/react";
import { inAppWallet, createWallet } from "thirdweb/wallets";
import { client } from "../client";

interface LoginFormProps {
  tokenId: string | null;
}

const LoginForm: React.FC<LoginFormProps> = ({ tokenId }) => {
  const [message, setMessage] = useState<string>("");
  const [isAuthenticating, setIsAuthenticating] = useState<boolean>(false);
  const [authStatus, setAuthStatus] = useState<'idle' | 'connecting' | 'authenticating' | 'success' | 'error'>('idle');

  const API_BASE = "/api"; // using Vite proxy

  const { disconnect } = useDisconnect();
  const activeAccount = useActiveAccount();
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
      setAuthStatus('authenticating');
      setMessage("🔐 Authenticating your wallet...");

      console.log("Authenticating wallet", {
        address: walletAddress,
        token: tokenId,
      });

      // Sign a message for authentication
      const message = `Authenticate wallet ${walletAddress} at ${new Date().toISOString()}`;
      const signature = await activeAccount.signMessage({ message });

      const res = await axios.post(API_BASE + "/walletAuth", {
        address: walletAddress,
        signature,
        message,
        token: tokenId,
      });

      const { idToken } = res.data;
      localStorage.setItem("idToken", idToken);
      console.log("✅ Wallet Auth Success. idToken:", idToken);
      
      setAuthStatus('success');
      setMessage("✅ Wallet authentication successful!");
      
      // Optional: Redirect after successful auth
      setTimeout(() => {
        // window.location.href = '/dashboard';
      }, 2000);

    } catch (err: any) {
      console.error("❌ Wallet Auth Error:", err.response || err);
      setAuthStatus('error');
      setMessage(
        "❌ " + (err.response?.data?.message || err.message || "Wallet auth failed")
      );
    } finally {
      setIsAuthenticating(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("idToken");
    disconnect();
    setAuthStatus('idle');
    setMessage("👋 Logged out successfully.");
  };

  const getStatusColor = () => {
    switch (authStatus) {
      case 'connecting': return '#ff9800';
      case 'authenticating': return '#2196F3';
      case 'success': return '#4caf50';
      case 'error': return '#f44336';
      default: return '#9e9e9e';
    }
  };

  return (
    <div style={{ padding: "20px", maxWidth: "450px", margin: "0 auto" }}>
      {/* Header */}
      <div style={{ textAlign: "center", marginBottom: "30px" }}>
        <h2 style={{ 
          color: "white", 
          fontSize: "28px",
          fontWeight: "300",
          marginBottom: "8px"
        }}>
          Web3 Authentication
        </h2>
        <p style={{ 
          color: "#ccc", 
          fontSize: "14px",
          margin: "0"
        }}>
          Connect your wallet to continue
        </p>
      </div>

      {/* TokenId Display */}
      {tokenId && (
        <div style={{ 
          marginBottom: "25px", 
          padding: "15px", 
          backgroundColor: "rgba(0, 0, 0, 0.7)", 
          borderRadius: "12px",
          border: "1px solid rgba(255, 255, 255, 0.1)"
        }}>
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <span style={{ color: "#4caf50", fontSize: "18px" }}>🔑</span>
            <div>
              <strong style={{ color: "white", fontSize: "14px" }}>Session Token:</strong>
              <div style={{ 
                color: "#4caf50", 
                fontFamily: "monospace", 
                fontSize: "12px",
                marginTop: "4px"
              }}>
                {tokenId}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Status Indicator */}
      <div style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        gap: "10px",
        marginBottom: "25px",
        padding: "12px",
        backgroundColor: "rgba(255, 255, 255, 0.05)",
        borderRadius: "8px",
        border: `1px solid ${getStatusColor()}30`
      }}>
        <div style={{
          width: "10px",
          height: "10px",
          borderRadius: "50%",
          backgroundColor: getStatusColor(),
          animation: isAuthenticating ? "pulse 1.5s infinite" : "none"
        }} />
        <span style={{ color: "white", fontSize: "14px" }}>
          Status: <strong style={{ color: getStatusColor() }}>
            {authStatus === 'idle' ? 'Ready' : 
             authStatus === 'connecting' ? 'Connecting' :
             authStatus === 'authenticating' ? 'Authenticating' :
             authStatus === 'success' ? 'Success' : 'Error'}
          </strong>
        </span>
      </div>

      {/* Thirdweb Connect Button */}
      <div style={{ 
        display: "flex", 
        justifyContent: "center", 
        marginBottom: "25px" 
      }}>
        <div style={{
          padding: "4px",
          background: "linear-gradient(45deg, #667eea, #764ba2)",
          borderRadius: "12px"
        }}>
          <ConnectButton
            client={client}
            connectModal={{ size: "compact" }}
            wallets={wallets}
          />
        </div>
      </div>

      {/* Connection Details */}
      {walletAddress && (
        <div style={{ 
          marginBottom: "25px",
          padding: "20px",
          backgroundColor: "rgba(76, 175, 80, 0.1)",
          borderRadius: "12px",
          border: "1px solid rgba(76, 175, 80, 0.3)"
        }}>
          <h4 style={{ 
            color: "white", 
            margin: "0 0 15px 0", 
            fontSize: "16px",
            display: "flex",
            alignItems: "center",
            gap: "8px"
          }}>
            <span>🔗</span> Wallet Connected
          </h4>
          
          <div style={{ marginBottom: "12px" }}>
            <span style={{ color: "#ccc", fontSize: "12px" }}>Address:</span>
            <div style={{ 
              color: "white", 
              fontFamily: "monospace", 
              fontSize: "14px",
              marginTop: "4px"
            }}>
              {walletAddress.slice(0, 6)}...{walletAddress.slice(-4)}
            </div>
          </div>
          
          <div style={{ marginBottom: "15px" }}>
            <span style={{ color: "#ccc", fontSize: "12px" }}>Full Address:</span>
            <div style={{ 
              color: "#4caf50", 
              fontFamily: "monospace", 
              fontSize: "11px",
              wordBreak: "break-all",
              marginTop: "4px",
              padding: "8px",
              backgroundColor: "rgba(0, 0, 0, 0.3)",
              borderRadius: "4px"
            }}>
              {walletAddress}
            </div>
          </div>
          
          <button 
            onClick={disconnect}
            style={{
              padding: "10px 16px",
              backgroundColor: "#f44336",
              color: "white",
              border: "none",
              borderRadius: "8px",
              cursor: "pointer",
              fontSize: "14px",
              fontWeight: "500"
            }}
          >
            Disconnect Wallet
          </button>
        </div>
      )}

      {/* Action Buttons */}
      <div style={{ 
        display: "flex", 
        gap: "10px", 
        justifyContent: "center",
        marginBottom: "25px" 
      }}>
        <button 
          onClick={handleLogout}
          style={{
            padding: "10px 20px",
            backgroundColor: "#9e9e9e",
            color: "white",
            border: "none",
            borderRadius: "8px",
            cursor: "pointer",
            fontSize: "14px"
          }}
        >
          Clear Session
        </button>
        
        <button 
          onClick={() => window.location.reload()}
          style={{
            padding: "10px 20px",
            backgroundColor: "#607d8b",
            color: "white",
            border: "none",
            borderRadius: "8px",
            cursor: "pointer",
            fontSize: "14px"
          }}
        >
          Refresh
        </button>
      </div>

      {/* Message Display */}
      {message && (
        <div style={{ 
          color: message.startsWith("❌") ? "#f44336" : "#4caf50",
          padding: "15px",
          backgroundColor: message.startsWith("❌") ? "rgba(244, 67, 54, 0.1)" : "rgba(76, 175, 80, 0.1)",
          borderRadius: "12px",
          textAlign: "center",
          fontWeight: "500",
          border: message.startsWith("❌") ? "1px solid rgba(244, 67, 54, 0.3)" : "1px solid rgba(76, 175, 80, 0.3)",
          fontSize: "14px"
        }}>
          {message}
        </div>
      )}

      {/* Add CSS animations */}
      <style>
        {`
          @keyframes pulse {
            0%, 100% { opacity: 1; }
            50% { opacity: 0.5; }
          }
          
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