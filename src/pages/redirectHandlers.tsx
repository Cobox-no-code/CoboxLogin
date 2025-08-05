import { useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { passport } from "../utils/Immutablelogins";
import { jwtDecode } from "jwt-decode";
import axios from "axios";

export default function RedirectHandler() {
  const navigate = useNavigate();
  const { search } = useLocation();

  const API_BASE =
    import.meta.env.VITE_API_BASE_URL ||
    "https://us-central1-nocodestudio-6a434.cloudfunctions.net";

  useEffect(() => {
    (async () => {
      if (search.includes("code=") && search.includes("state=")) {
        try {
          await passport.loginCallback();

          const accessToken = await passport.getAccessToken();
          const idToken = await passport.getIdToken();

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
          
          const res = await axios.post(
            `${API_BASE}/loginUser`,
            { userData, token: accessToken },
            { headers: { "Content-Type": "application/json" } }
          );

          if (res.data.customToken) {
            localStorage.setItem("customToken", res.data.customToken);
          }

          console.log("✅ Immutable tokens stored and user logged in");
          navigate("/dashboard", { replace: true }); // Redirect to dashboard
        } catch (err) {
          console.error("loginCallback or token retrieval failed", err);
          navigate("/", { replace: true }); // On error, go back to login
        }
      } else {
        // If no code/state, just go to login
        navigate("/", { replace: true });
      }
    })();
  }, [search, navigate]);

  return <div>Processing login…</div>;
}