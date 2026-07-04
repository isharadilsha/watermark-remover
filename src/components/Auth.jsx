import React from 'react';
import { GoogleOAuthProvider, GoogleLogin } from '@react-oauth/google';
import { useTranslation } from 'react-i18next';

export default function Auth({ onLoginSuccess }) {
  const { t } = useTranslation();
  const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID || "YOUR_GOOGLE_CLIENT_ID";

  const handleSuccess = async (credentialResponse) => {
    try {
      const response = await fetch('/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ credential: credentialResponse.credential })
      });
      
      const data = await response.json();
      if (response.ok) {
        onLoginSuccess(data.user, data.token);
      } else {
        alert("Login failed: " + data.error);
      }
    } catch (err) {
      console.error(err);
      alert("Error logging in.");
    }
  };



  return (
    <div style={{ position: 'relative', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100vh', backgroundColor: '#06070d', overflow: 'hidden' }}>
      
      {/* Background glowing orbs */}
      <div className="auth-bg-orb-1"></div>
      <div className="auth-bg-orb-2"></div>
      
      <div className="glowing-auth-panel" style={{ padding: '50px 40px', textAlign: 'center', maxWidth: '420px', width: '90%' }}>
        
        {/* App Logo/Icon */}
        <div style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: '60px', height: '60px', borderRadius: '16px', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', marginBottom: '24px' }}>
          <img src="/icons.svg" alt="Logo" style={{ width: '32px', height: '32px', filter: 'drop-shadow(0 0 8px rgba(0,242,254,0.5))' }} />
        </div>

        <h2 style={{ color: '#fff', fontSize: '2rem', fontWeight: '700', marginBottom: '12px', letterSpacing: '-0.5px' }}>
          {t('auth.welcome')}
        </h2>
        <p style={{ color: '#8892b0', fontSize: '1.05rem', marginBottom: '40px', lineHeight: '1.5' }}>
          {t('auth.subtitle')}
        </p>
        
        <div style={{ display: 'flex', justifyContent: 'center', background: 'rgba(255,255,255,0.02)', padding: '20px', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.05)' }}>
          <GoogleOAuthProvider clientId={clientId}>
            <GoogleLogin
              onSuccess={handleSuccess}
              onError={() => {
                console.log('Login Failed');
              }}
              useOneTap
              theme="filled_black"
              shape="pill"
            />
          </GoogleOAuthProvider>
        </div>
        
        <div style={{ marginTop: '30px', fontSize: '0.85rem', color: '#666' }}>
          By signing in, you agree to our Terms of Service.
        </div>
      </div>
    </div>
  );
}
