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

  const handleDemoLogin = async () => {
    // Send a fake token. Backend will bypass if GOOGLE_CLIENT_ID == "YOUR_GOOGLE_CLIENT_ID"
    handleSuccess({ credential: "DEMO_TOKEN" });
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100vh', backgroundColor: '#0f0f13' }}>
      <div className="glass-panel" style={{ padding: '40px', textAlign: 'center', maxWidth: '400px' }}>
        <h2 style={{ color: '#fff', marginBottom: '10px' }}>{t('auth.welcome')}</h2>
        <p style={{ color: '#aaa', marginBottom: '30px' }}>{t('auth.subtitle')}</p>
        
        <GoogleOAuthProvider clientId={clientId}>
          <GoogleLogin
            onSuccess={handleSuccess}
            onError={() => {
              console.log('Login Failed');
            }}
            useOneTap
            theme="filled_black"
          />
        </GoogleOAuthProvider>

        <div style={{ marginTop: '20px', borderTop: '1px solid rgba(255,255,255,0.1)', paddingTop: '20px' }}>
          <button className="btn btn-outline" onClick={handleDemoLogin} style={{ width: '100%' }}>
            {t('auth.demo_login')}
          </button>
        </div>
      </div>
    </div>
  );
}
