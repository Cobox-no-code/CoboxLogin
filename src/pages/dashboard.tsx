
import { Link } from "react-router-dom";

export default function Dashboard() {
  return (
    <main className="min-h-screen flex items-center justify-center md:justify-end relative overflow-hidden bg-white">
      {/* background image / styling */}
      <div className="absolute inset-0 background-image"></div>

      {/* central skewed panel, matching your LoginPage layout */}
      <div className="relative z-10 w-full md:w-1/2 lg:w-1/3 m-4 md:mr-10 skew-container flex items-center justify-center">
        <div className="skew-inner p-8 w-full bg-black bg-opacity-80 rounded-lg">
          <h3 className="text-white text-center text-2xl font-semibold mb-4">
            🎉 You are successfully logged in to CoBox!
          </h3>
          <p className="text-gray-300 text-center mb-6">
            Now you can go back.
          </p>
          <div className="flex justify-center">
            <Link
              to="/"
              className="px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg"
            >
              Go Back
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}


// // src/pages/Dashboard.tsx
// import { useEffect, useState } from "react";
// import { useNavigate } from "react-router-dom";

// export default function Dashboard() {
//   const navigate = useNavigate();
//   const [accessToken, setAccessToken] = useState<string | null>(null);
//   const [idToken, setIdToken] = useState<string | null>(null);

//   useEffect(() => {
//     // grab tokens from localStorage
//     setAccessToken(localStorage.getItem("immutable_access_token"));
//     setIdToken(localStorage.getItem("immutable_id_token"));

//     // if no token found, redirect to login
//     if (!localStorage.getItem("immutable_access_token")) {
//       navigate("/login", { replace: true });
//     }
//   }, [navigate]);

//   const handleLogout = () => {
//     // remove tokens and custom auth
//     localStorage.removeItem("immutable_access_token");
//     localStorage.removeItem("immutable_id_token");
//     localStorage.removeItem("customToken");
//     localStorage.removeItem("thirdwebJWT");
//     navigate("/", { replace: true });
//   };

//   return (
//     <main
//       style={{
//         minHeight: "100vh",
//         backgroundColor: "#f5f5f5",
//         display: "flex",
//         flexDirection: "column",
//         alignItems: "center",
//         justifyContent: "center",
//         padding: 20,
//       }}
//     >
//       <h1 style={{ fontSize: 32, marginBottom: 16 }}>Welcome to your Dashboard</h1>

//       <section
//         style={{
//           width: "100%",
//           maxWidth: 600,
//           backgroundColor: "white",
//           padding: 24,
//           borderRadius: 8,
//           boxShadow: "0 2px 8px rgba(0,0,0,0.1)",
//           marginBottom: 24,
//         }}
//       >
//         <h2 style={{ fontSize: 20, marginBottom: 12 }}>Your Immutable Passport Tokens</h2>
//         <div style={{ wordBreak: "break-all", marginBottom: 8 }}>
//           <strong>Access Token:</strong>
//           <pre style={{ background: "#fafafa", padding: 12, borderRadius: 4 }}>
//             {accessToken || "– not found –"}
//           </pre>
//         </div>
//         <div style={{ wordBreak: "break-all" }}>
//           <strong>ID Token:</strong>
//           <pre style={{ background: "#fafafa", padding: 12, borderRadius: 4 }}>
//             {idToken || "– not found –"}
//           </pre>
//         </div>
//       </section>

//       <button
//         onClick={handleLogout}
//         style={{
//           padding: "12px 24px",
//           backgroundColor: "#e53935",
//           color: "white",
//           border: "none",
//           borderRadius: 6,
//           cursor: "pointer",
//           fontSize: 16,
//         }}
//       >
//         Logout
//       </button>
//     </main>
//   );
// }
