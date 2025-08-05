// src/pages/redirect.tsx (or wherever your routes are)
import React, { useEffect, useState } from 'react';
import { passport } from '../utils/Immutablelogins';

const RedirectPage: React.FC = () => {
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [message, setMessage] = useState('Processing authentication...');

  useEffect(() => {
    const handleAuthCallback = async () => {
      try {
        // Wait a moment for URL parameters to be processed
        await new Promise(resolve => setTimeout(resolve, 1000));
        
        // Try to connect after the redirect
        const provider = await passport.connectEvm();
        const accounts = await provider.request({ method: 'eth_requestAccounts' });
        
        if (accounts && accounts.length > 0) {
          const address = accounts[0];
          
          // Get tokens
          const accessToken = await passport.getAccessToken();
          const idToken = await passport.getIdToken();
          
          // Store the data
          localStorage.setItem('immutable_address', address);
          if (accessToken) localStorage.setItem('immutable_access_token', accessToken);
          if (idToken) localStorage.setItem('immutable_id_token', idToken);
          
          setStatus('success');
          setMessage('Authentication successful! Redirecting...');
          
          // Redirect back to main app after a brief delay
          setTimeout(() => {
            window.location.href = '/'; // or wherever your login form is
          }, 2000);
          
        } else {
          throw new Error('No accounts returned');
        }
        
      } catch (error) {
        console.error('Auth callback error:', error);
        setStatus('error');
        setMessage('Authentication failed. Redirecting back...');
        
        // Redirect back to main app after error
        setTimeout(() => {
          window.location.href = '/?auth=failed';
        }, 3000);
      }
    };

    handleAuthCallback();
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