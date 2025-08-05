// src/pages/redirect.tsx
import React, { useEffect, useState } from 'react';
import { passport } from '../utils/Immutablelogins'; // Fixed import path

const RedirectPage: React.FC = () => {
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [message, setMessage] = useState('Processing authentication...');

  useEffect(() => {
    const handleAuthCallback = async () => {
      try {
        // Handle the OAuth callback
        await passport.loginCallback();
        
        // Get user info after successful callback
        const userProfile = await passport.getUserInfo();
        const accessToken = await passport.getAccessToken();
        const idToken = await passport.getIdToken();
        
        // Get the wallet address
        const provider = await passport.connectEvm();
        const accounts = await provider.request({ method: 'eth_requestAccounts' });
        
        if (accounts && accounts.length > 0 && userProfile) {
          const address = accounts[0];
          
          // Store the authentication data
          localStorage.setItem('immutable_address', address);
          localStorage.setItem('immutable_user_profile', JSON.stringify(userProfile));
          if (accessToken) localStorage.setItem('immutable_access_token', accessToken);
          if (idToken) localStorage.setItem('immutable_id_token', idToken);
          
          setStatus('success');
          setMessage('Authentication successful! Redirecting...');
          
          // Redirect back to main app after a brief delay
          setTimeout(() => {
            window.location.href = '/';
          }, 2000);
          
        } else {
          throw new Error('Authentication incomplete - missing user data');
        }
        
      } catch (error: any) {
        console.error('Auth callback error:', error);
        setStatus('error');
        setMessage(`Authentication failed: ${error.message || 'Unknown error'}`);
        
        // Clear any partial auth data
        localStorage.removeItem('immutable_address');
        localStorage.removeItem('immutable_access_token');
        localStorage.removeItem('immutable_id_token');
        localStorage.removeItem('immutable_user_profile');
        
        // Redirect back to main app after error
        setTimeout(() => {
          window.location.href = '/?auth=failed';
        }, 3000);
      }
    };

    // Only run if we have URL parameters indicating an auth callback
    const urlParams = new URLSearchParams(window.location.search);
    if (urlParams.has('code') || urlParams.has('state')) {
      handleAuthCallback();
    } else {
      // No auth parameters, redirect immediately
      setStatus('error');
      setMessage('Invalid redirect - no authentication data found');
      setTimeout(() => {
        window.location.href = '/';
      }, 2000);
    }
  }, []);

  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      minHeight: '100vh',
      backgroundColor: '#1a1a1a',
      color: 'white',
      fontFamily: 'Arial, sans-serif'
    }}>
      <div style={{
        padding: '40px',
        borderRadius: '12px',
        backgroundColor: 'rgba(255, 255, 255, 0.1)',
        textAlign: 'center',
        maxWidth: '400px'
      }}>
        {status === 'loading' && (
          <>
            <div style={{
              width: '40px',
              height: '40px',
              border: '4px solid #2563EB',
              borderTop: '4px solid transparent',
              borderRadius: '50%',
              animation: 'spin 1s linear infinite',
              margin: '0 auto 20px'
            }} />
            <h2 style={{ color: '#2563EB', marginBottom: '10px' }}>
              🔄 Processing Authentication
            </h2>
          </>
        )}
        
        {status === 'success' && (
          <>
            <div style={{
              fontSize: '48px',
              marginBottom: '20px'
            }}>✅</div>
            <h2 style={{ color: '#4caf50', marginBottom: '10px' }}>
              Authentication Successful!
            </h2>
          </>
        )}
        
        {status === 'error' && (
          <>
            <div style={{
              fontSize: '48px',
              marginBottom: '20px'
            }}>❌</div>
            <h2 style={{ color: '#f44336', marginBottom: '10px' }}>
              Authentication Failed
            </h2>
          </>
        )}
        
        <p style={{ 
          color: '#ccc', 
          fontSize: '14px',
          margin: 0
        }}>
          {message}
        </p>
      </div>
      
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

export default RedirectPage;