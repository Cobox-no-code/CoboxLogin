// src/App.tsx
import React from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { ThirdwebProvider } from "thirdweb/react";
import LoginPage from "./pages/LoginPage";
import RedirectHandler from "./pages/redirectHandlers.tsx";
import Dashboard from "./pages/dashboard.tsx";


const App: React.FC = () => {
  return (
    <ThirdwebProvider>
      <BrowserRouter>
        <Routes>
          {/* <Route path="/login" element={<LoginPage />} /> */}
          <Route path="/" element={<LoginPage />} />
         <Route path="/redirect" element={<RedirectHandler />} />
          <Route path="/dashboard" element={<Dashboard />} />

        </Routes>
      </BrowserRouter>
    </ThirdwebProvider>
  );
};

export default App;