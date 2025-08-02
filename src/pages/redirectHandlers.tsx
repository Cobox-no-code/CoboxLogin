import { useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { passport } from "../components/Immutablelogins";

export default function RedirectHandler() {
  const navigate = useNavigate();
  const { search } = useLocation();

  useEffect(() => {
    (async () => {
      
      if (search.includes("code=") && search.includes("state=")) {
        try {
       
          await passport.loginCallback();

         
          const accessToken = await passport.getAccessToken();
          const idToken     = await passport.getIdToken();

          localStorage.setItem("immutable_access_token", accessToken || "");
          localStorage.setItem("immutable_id_token", idToken || "");

          console.log("✅ Immutable tokens stored");
        } catch (err) {
          console.error("loginCallback or token retrieval failed", err);
        }
      }

      navigate("/", { replace: true });
    })();
  }, [search, navigate]);

  return <div>Processing login…</div>;
}










// // // 1) Add a RedirectHandler.jsx

// // import { useEffect } from "react";
// // import { useNavigate } from "react-router-dom";
// // import { passport } from "../components/Immutablelogins";

// // export default function RedirectHandler() {
// //   const nav = useNavigate();

// //   useEffect(() => {
// //     (async () => {
// //       try {
// //         const profile = await passport.login(); 
// //         const token = profile?.sub;
// //         nav(`/?tokenId=${token ? encodeURIComponent(token) : ""}`);
// //       } catch (e) {
// //         console.error("Passport redirect failed", e);
// //         nav("/?error=login_failed");
// //       }
// //     })();
// //   }, []);

// //   return <p>Logging in…</p>;
// // }
