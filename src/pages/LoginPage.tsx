
import React, { useState, useEffect } from "react";
import { useLocation } from "react-router-dom";
import LoginForm from "../components/LoginForm";

const LoginPage: React.FC = () => {
  const [tokenId, setTokenId] = useState<string | null>(null);
  const location = useLocation();

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const urlTokenId = params.get("tokenId");
    if (urlTokenId) setTokenId(urlTokenId);
  }, [location.search]);

  return (
    <main className="min-h-screen flex items-center justify-center md:justify-end relative overflow-hidden bg-white">
      <div className="absolute inset-0 background-image"></div>

      <div className="relative z-10 w-full md:w-1/2 lg:w-1/3 m-4 md:mr-10 skew-container flex items-center justify-center">
        <div className="skew-inner p-8 w-full">
          <LoginForm tokenId={tokenId} />
        </div>
      </div>
    </main>
  );
};

export default LoginPage;


