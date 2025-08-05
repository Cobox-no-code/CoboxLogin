// src/components/LoginForm.tsx
import React, { useState, useEffect } from "react";
import axios from "axios";
import {             // ← import
  useActiveAccount,
  ConnectEmbed,
  useAuthToken,
  useProfiles,
  useWalletInfo,
  useActiveWallet,
  useDisconnect,
} from "thirdweb/react";
import {jwtDecode} from "jwt-decode";
import { inAppWallet, createWallet } from "thirdweb/wallets";
import { client } from "../client";
import { passport } from "../utils/Immutablelogins";
import { useNavigate } from "react-router-dom";

interface LoginFormProps {
  tokenId: string | null;
}

const LoginForm: React.FC<LoginFormProps> = ({ tokenId }) => {
  const navigate = useNavigate(); // ← hook

  const [isAuthenticating, setIsAuthenticating] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [message, setMessage] = useState("");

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
    "https://us-central1-nocodestudio-6a434.cloudfunctions.net";

  useEffect(() => {
    if (localStorage.getItem("customToken")) {
      setIsAuthenticated(true);
      setMessage("✅ You are already logged in!");
    }
  }, []);

  useEffect(() => {
    if (walletAddress && tokenId && !isAuthenticating && !isAuthenticated) {
      handleSaveToFirebase();
    }
  }, [walletAddress, tokenId, isAuthenticating, isAuthenticated, profiles]);

  const handleImmutableLogin = async () => {
    try {
      setIsAuthenticating(true);
      setMessage("🚀 Opening Passport popup…");

      // 1) open popup & await login
      await passport.connectImx();

      // 2) grab tokens
      const accessToken = await passport.getAccessToken();
      const idToken     = await passport.getIdToken();

      // 3) persist them
      localStorage.setItem("immutable_access_token", accessToken || "");
      localStorage.setItem("immutable_id_token", idToken || "");

      if (!idToken) {
        throw new Error("ID Token is undefined");
      }
      const decoded: any = jwtDecode(idToken);
      const userData = {
        immutableId: decoded.sub,
        email: decoded.email,
        displayName: decoded.name,
      };
      await axios.post(
        `${API_BASE}/loginUser`,
        { userData, token: accessToken },
        { headers: { "Content-Type": "application/json" } }
      );

      setMessage("✅ Passport login & Firestore seed successful!");

      // 4) redirect user
      navigate("/dashboard", { replace: true });

    } catch (e: any) {
      console.error(e);
      setMessage("❌ " + (e.response?.data?.error || e.message || "Popup login failed."));
    } finally {
      setIsAuthenticating(false);
    }
  };

  const handleSaveToFirebase = async () => {
    if (!walletAddress || !tokenId) return;
    try {
      setIsAuthenticating(true);
      setMessage("🔄 Logging you in…");
      let userData: any = { address: walletAddress, authType: "wallet" };
      if (profiles && profiles.length > 0) {
        const p = profiles[0];
        userData.name = `User ${walletAddress.slice(0, 6)}`;
        userData.email = p.details?.email;
        userData.authMethod = p.type;
        userData.thirdwebJWT = authToken;
      } else {
        const name = walletInfo?.name || activeWallet?.id || "External Wallet";
        userData.name = `${name} User`;
        userData.email = `${walletAddress.toLowerCase()}@wallet.connect`;
        userData.walletType = activeWallet?.id;
      }
      const res = await axios.post(`${API_BASE}/loginUser`, {
        userData,
        token: tokenId,
      });
      if (authToken) localStorage.setItem("thirdwebJWT", authToken);
      localStorage.setItem("customToken", res.data.customToken || tokenId);
      setIsAuthenticated(true);
      setMessage("✅ You are now logged in!");
    } catch (e: any) {
      console.error(e);
      setMessage("❌ " + (e.response?.data?.error || e.message || "Login failed."));
    } finally {
      setIsAuthenticating(false);
    }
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

  const handleLogout = () => {
    localStorage.removeItem("customToken");
    localStorage.removeItem("thirdwebJWT");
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
        style={{
          width: "100%",
          padding: "12px 0",
          backgroundColor: "#2563EB",
          color: "white",
          fontWeight: 600,
          borderRadius: 8,
          marginBottom: 24,
          border: "none",
          cursor: "pointer",
        }}
      >
        Login with Immutable Passport
      </button>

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
          <p style={{ color: "#2196F3", margin: 0, fontSize: 14 }}>Authenticating…</p>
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








// // src/components/LoginForm.tsx
// import React, { useState, useEffect } from "react";
// import axios from "axios";
// import {
//   useActiveAccount,
//   ConnectEmbed,
//   useAuthToken,
//   useProfiles,
//   useWalletInfo,
//   useActiveWallet,
//   useDisconnect,
// } from "thirdweb/react";
// import { inAppWallet, createWallet } from "thirdweb/wallets";
// import { client } from "../client";
// import { passport } from "./Immutablelogins";

// interface LoginFormProps {
//   tokenId: string | null;
// }

// const LoginForm: React.FC<LoginFormProps> = ({ tokenId }) => {
//   const [isAuthenticating, setIsAuthenticating] = useState(false);
//   const [isAuthenticated, setIsAuthenticated] = useState(false);
//   const [message, setMessage] = useState("");

//   const activeAccount = useActiveAccount();
//   const activeWallet = useActiveWallet();
//   const { disconnect } = useDisconnect();
//   const walletAddress = activeAccount?.address;

//   const authToken = useAuthToken();
//   const { data: profiles } = useProfiles({ client });
//   const { data: walletInfo } = useWalletInfo(activeWallet?.id);

//   const wallets = [
//     inAppWallet({ auth: { options: ["email", "google", "discord", "telegram", "farcaster", "x"] } }),
//     createWallet("io.metamask"),
//     createWallet("io.ethermail"),
//     createWallet("com.coinbase.wallet"),
//     createWallet("me.rainbow"),
//     createWallet("io.rabby"),
//   ];

//   const API_BASE =
//     import.meta.env.VITE_API_BASE_URL ||
//     "https://us-central1-nocodestudio-6a434.cloudfunctions.net";

//   useEffect(() => {
//     if (localStorage.getItem("customToken")) {
//       setIsAuthenticated(true);
//       setMessage("✅ You are already logged in!");
//     }
//   }, []);

//   useEffect(() => {
//     if (walletAddress && tokenId && !isAuthenticating && !isAuthenticated) {
//       handleSaveToFirebase();
//     }
//   }, [walletAddress, tokenId, isAuthenticating, isAuthenticated, profiles]);

//   const handleImmutableLogin = async () => {
//     try {
//       setIsAuthenticating(true);
//       setMessage("🚀 Opening Passport popup…");

//       // Opens the Immutable Passport popup and waits for login
//       await passport.connectImx();

//       // Fetch tokens from the SDK
//       const accessToken = await passport.getAccessToken();
//       const idToken     = await passport.getIdToken();
//       // If you need the refresh token:
//       // const refreshToken = await passport.getRefreshToken();

//       // Persist them so they survive reloads
//       localStorage.setItem("immutable_access_token", accessToken || "");
//       localStorage.setItem("immutable_id_token", idToken || "");
//       // localStorage.setItem("immutable_refresh_token", refreshToken);

//       setMessage("✅ Passport popup login successful!");
//     } catch (e: any) {
//       console.error(e);
//       setMessage("❌ " + (e.response?.data?.error || e.message || "Popup login failed."));
//     } finally {
//       setIsAuthenticating(false);
//     }
//   };

//   const handleSaveToFirebase = async () => {
//     if (!walletAddress || !tokenId) return;

//     try {
//       setIsAuthenticating(true);
//       setMessage("🔄 Logging you in…");

//       let userData: any = { address: walletAddress, authType: "wallet" };

//       if (profiles && profiles.length > 0) {
//         const p = profiles[0];
//         userData.name = `User ${walletAddress.slice(0, 6)}`;
//         userData.email = p.details?.email;
//         userData.authMethod = p.type;
//         userData.thirdwebJWT = authToken;
//       } else {
//         const name = walletInfo?.name || activeWallet?.id || "External Wallet";
//         userData.name = `${name} User`;
//         userData.email = `${walletAddress.toLowerCase()}@wallet.connect`;
//         userData.walletType = activeWallet?.id;
//       }

//       const res = await axios.post(`${API_BASE}/loginUser`, {
//         userData,
//         token: tokenId,
//       });

//       if (authToken) localStorage.setItem("thirdwebJWT", authToken);
//       localStorage.setItem("customToken", res.data.customToken || tokenId);

//       setIsAuthenticated(true);
//       setMessage("✅ You are now logged in!");
//     } catch (e: any) {
//       console.error(e);
//       setMessage("❌ " + (e.response?.data?.error || e.message || "Login failed."));
//     } finally {
//       setIsAuthenticating(false);
//     }
//   };

//   const handleDisconnect = () => {
//     if (activeWallet) {
//       disconnect(activeWallet);
//       localStorage.removeItem("customToken");
//       localStorage.removeItem("thirdwebJWT");
//       setIsAuthenticated(false);
//       setMessage("🔌 Wallet disconnected and logged out.");
//     }
//   };

//   const handleLogout = () => {
//     localStorage.removeItem("customToken");
//     localStorage.removeItem("thirdwebJWT");
//     setIsAuthenticated(false);
//     setMessage("👋 You have logged out.");
//   };

//   return (
//     <div style={{ padding: 20, maxWidth: 450, margin: "0 auto" }}>
//       {tokenId && (
//         <div style={{ marginBottom: 20, padding: 15, backgroundColor: "rgba(0,0,0,0.7)", borderRadius: 8 }}>
//           <strong style={{ color: "white" }}>Session Token:</strong>
//           <span style={{ color: "#4caf50", fontFamily: "monospace" }}> {tokenId}</span>
//         </div>
//       )}

//       <h3 style={{ color: "white", textAlign: "center", marginBottom: 12, fontSize: 24 }}>
//         Login
//       </h3>

//       <button
//         onClick={handleImmutableLogin}
//         style={{
//           width: "100%",
//           padding: "12px 0",
//           backgroundColor: "#2563EB",
//           color: "white",
//           fontWeight: 600,
//           borderRadius: 8,
//           marginBottom: 24,
//           border: "none",
//           cursor: "pointer",
//         }}
//       >
//         Login with Immutable Passport
//       </button>

//       {isAuthenticating && (
//         <div
//           style={{
//             textAlign: "center",
//             padding: 20,
//             backgroundColor: "rgba(33,150,243,0.1)",
//             borderRadius: 8,
//             marginBottom: 20,
//             border: "1px solid rgba(33,150,243,0.3)",
//           }}
//         >
//           <div
//             style={{
//               display: "inline-block",
//               width: 20,
//               height: 20,
//               border: "2px solid #2196F3",
//               borderTop: "2px solid transparent",
//               borderRadius: "50%",
//               animation: "spin 1s linear infinite",
//               marginBottom: 10,
//             }}
//           />
//           <p style={{ color: "#2196F3", margin: 0, fontSize: 14 }}>Authenticating…</p>
//         </div>
//       )}

//       <div style={{ display: "flex", justifyContent: "center", marginBottom: 30 }}>
//         <ConnectEmbed client={client} wallets={wallets} onConnect={(w) => console.log(w)} />
//       </div>

//       {walletAddress && (
//         <div
//           style={{
//             padding: 20,
//             backgroundColor: isAuthenticated ? "rgba(76,175,80,0.1)" : "rgba(255,152,0,0.1)",
//             borderRadius: 12,
//             border: isAuthenticated
//               ? "1px solid rgba(76,175,80,0.3)"
//               : "1px solid rgba(255,152,0,0.3)",
//             marginBottom: 20,
//           }}
//         >
//           <h4
//             style={{
//               color: isAuthenticated ? "#4caf50" : "#ff9800",
//               margin: "0 0 15px",
//               textAlign: "center",
//             }}
//           >
//             {isAuthenticated ? "✅ Successfully Logged In" : "🔄 Processing…"}
//           </h4>

//           <div style={{ marginBottom: 15 }}>
//             <strong style={{ color: "white", fontSize: 14 }}>Wallet Address:</strong>
//             <p
//               style={{
//                 color: "#4caf50",
//                 fontFamily: "monospace",
//                 fontSize: 12,
//                 margin: "4px 0",
//                 wordBreak: "break-all",
//               }}
//             >
//               {walletAddress}
//             </p>
//           </div>

//           {profiles && profiles.length > 0 && (
//             <div style={{ marginBottom: 15 }}>
//               <strong style={{ color: "white", fontSize: 14 }}>Login Method:</strong>
//               <p style={{ color: "#ccc", fontSize: 12, margin: "4px 0" }}>
//                 {profiles[0].type} ({profiles[0].details?.email || "No email"})
//               </p>
//             </div>
//           )}

//           <div style={{ display: "flex", gap: 10, justifyContent: "center", marginTop: 15 }}>
//             <button
//               onClick={handleDisconnect}
//               style={{
//                 padding: "8px 16px",
//                 backgroundColor: "#f44336",
//                 color: "white",
//                 border: "none",
//                 borderRadius: 6,
//                 cursor: "pointer",
//                 fontSize: 14,
//               }}
//             >
//               Disconnect
//             </button>
//             {isAuthenticated && (
//               <button
//                 onClick={handleLogout}
//                 style={{
//                   padding: "8px 16px",
//                   backgroundColor: "#9e9e9e",
//                   color: "white",
//                   border: "none",
//                   borderRadius: 6,
//                   cursor: "pointer",
//                   fontSize: 14,
//                 }}
//               >
//                 Logout
//               </button>
//             )}
//           </div>
//         </div>
//       )}

//       {message && (
//         <div
//           style={{
//             color: message.startsWith("❌") ? "#f44336" : "#4caf50",
//             padding: 15,
//             backgroundColor: message.startsWith("❌")
//               ? "rgba(244,67,54,0.1)"
//               : "rgba(76,175,80,0.1)",
//             borderRadius: 8,
//             textAlign: "center",
//             fontWeight: "bold",
//             border: message.startsWith("❌")
//               ? "1px solid rgba(244,67,54,0.3)"
//               : "1px solid rgba(76,175,80,0.3)",
//           }}
//         >
//           {message}
//         </div>
//       )}

//       <style>
//         {`
//           @keyframes spin {
//             0% { transform: rotate(0deg); }
//             100% { transform: rotate(360deg); }
//           }
//         `}
//       </style>
//     </div>
//   );
// };

// export default LoginForm;











