import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { PayPalScriptProvider, PayPalButtons } from '@paypal/react-paypal-js';

export default function Pricing({ user, token, onUpgradeSuccess, onCancel }) {
  const { t } = useTranslation();
  const [loadingPlan, setLoadingPlan] = useState(null);

  const initialOptions = {
    "client-id": import.meta.env.VITE_PAYPAL_CLIENT_ID || "YOUR_PAYPAL_CLIENT_ID",
    currency: "USD",
    intent: "capture",
  };

  const createOrder = async (data, actions, packageTier) => {
    setLoadingPlan(packageTier);
    try {
      const response = await fetch('/api/orders', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ package: packageTier })
      });
      const order = await response.json();
      return order.id;
    } catch (err) {
      console.error(err);
      alert("Failed to create order.");
      setLoadingPlan(null);
    }
  };

  const onApprove = async (data, actions, packageTier) => {
    try {
      const response = await fetch(`/api/orders/${data.orderID}/capture`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ package: packageTier })
      });
      const orderData = await response.json();
      
      if (orderData.status === 'COMPLETED' || orderData.id) {
        alert(t('pricing.pay_success'));
        onUpgradeSuccess(packageTier);
      } else {
        alert("Payment capture failed. Please contact support.");
      }
    } catch (err) {
      console.error(err);
      alert("An error occurred capturing the payment.");
    } finally {
      setLoadingPlan(null);
    }
  };

  return (
    <div style={{ padding: '40px', color: '#fff', maxWidth: '1000px', margin: '0 auto', textAlign: 'center' }}>
      <button className="btn btn-outline" onClick={onCancel} style={{ marginBottom: '30px', alignSelf: 'flex-start' }}>← {t('pricing.back')}</button>
      
      <h2 style={{ fontSize: '2.5rem', marginBottom: '10px' }}>{t('pricing.title')}</h2>
      <p style={{ color: '#aaa', marginBottom: '50px' }}>{t('pricing.subtitle')}</p>
      
      <div style={{ display: 'flex', gap: '30px', justifyContent: 'center', flexWrap: 'wrap' }}>
        
        {/* Free Plan (Current) */}
        <div className="glass-panel" style={{ flex: '1', minWidth: '250px', padding: '30px', border: user?.tier === 'free' ? '2px solid #3b82f6' : '1px solid rgba(255,255,255,0.1)' }}>
          <h3>{t('pricing.free_tier')}</h3>
          <h4 style={{ fontSize: '2rem', margin: '15px 0' }}>{t('pricing.free_price')} <span style={{ fontSize: '1rem', color: '#888' }}>{t('pricing.free_period')}</span></h4>
          <ul style={{ listStyle: 'none', padding: 0, textAlign: 'left', margin: '20px 0', color: '#ccc', display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <li>✓ {t('pricing.videos_per_day')}</li>
            <li>✓ {t('pricing.basic_removal')}</li>
            <li style={{ color: '#555' }}>✕ {t('pricing.4k_upscale')}</li>
            <li style={{ color: '#555' }}>✕ {t('pricing.8k_upscale')}</li>
          </ul>
          {user?.tier === 'free' && <button className="btn btn-outline" disabled style={{ width: '100%', opacity: 0.5 }}>{t('pricing.current_plan')}</button>}
        </div>

        {/* Basic Plan */}
        <div className="glass-panel" style={{ flex: '1', minWidth: '250px', padding: '30px', border: user?.tier === 'basic' ? '2px solid #3b82f6' : '1px solid rgba(255,255,255,0.1)' }}>
          <h3>{t('pricing.basic_tier')}</h3>
          <h4 style={{ fontSize: '2rem', margin: '15px 0' }}>{t('pricing.basic_price')} <span style={{ fontSize: '1rem', color: '#888' }}>{t('pricing.basic_period')}</span></h4>
          <ul style={{ listStyle: 'none', padding: 0, textAlign: 'left', margin: '20px 0', color: '#ccc', display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <li>✓ {t('pricing.unlimited_videos')}</li>
            <li>✓ {t('pricing.adv_removal')}</li>
            <li>✓ {t('pricing.4k_upscale')}</li>
            <li style={{ color: '#555' }}>✕ {t('pricing.8k_upscale')}</li>
          </ul>
          {user?.tier === 'basic' ? (
             <button className="btn btn-outline" disabled style={{ width: '100%', opacity: 0.5 }}>{t('pricing.current_plan')}</button>
          ) : (
            <div style={{ position: 'relative', minHeight: '45px', zIndex: 0 }}>
               <PayPalScriptProvider options={initialOptions}>
                 <PayPalButtons 
                   style={{ layout: "horizontal", color: "blue", shape: "pill", label: "pay" }} 
                   createOrder={(data, actions) => createOrder(data, actions, 'basic')}
                   onApprove={(data, actions) => onApprove(data, actions, 'basic')}
                   onCancel={() => setLoadingPlan(null)}
                   onError={() => setLoadingPlan(null)}
                 />
               </PayPalScriptProvider>
            </div>
          )}
        </div>

        {/* Pro Plan */}
        <div className="glass-panel" style={{ flex: '1', minWidth: '250px', padding: '30px', border: user?.tier === 'pro' ? '2px solid #3b82f6' : '1px solid rgba(255,255,255,0.1)' }}>
          <h3>{t('pricing.pro_tier')}</h3>
          <h4 style={{ fontSize: '2rem', margin: '15px 0' }}>{t('pricing.pro_price')} <span style={{ fontSize: '1rem', color: '#888' }}>{t('pricing.pro_period')}</span></h4>
          <ul style={{ listStyle: 'none', padding: 0, textAlign: 'left', margin: '20px 0', color: '#ccc', display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <li>✓ {t('pricing.unlimited_videos')}</li>
            <li>✓ {t('pricing.adv_removal')}</li>
            <li>✓ {t('pricing.4k_upscale')}</li>
            <li>✓ {t('pricing.8k_upscale')}</li>
          </ul>
          {user?.tier === 'pro' ? (
             <button className="btn btn-outline" disabled style={{ width: '100%', opacity: 0.5 }}>{t('pricing.current_plan')}</button>
          ) : (
             <div style={{ position: 'relative', minHeight: '45px', zIndex: 0 }}>
               <PayPalScriptProvider options={initialOptions}>
                 <PayPalButtons 
                   style={{ layout: "horizontal", color: "gold", shape: "pill", label: "pay" }} 
                   createOrder={(data, actions) => createOrder(data, actions, 'pro')}
                   onApprove={(data, actions) => onApprove(data, actions, 'pro')}
                   onCancel={() => setLoadingPlan(null)}
                   onError={() => setLoadingPlan(null)}
                 />
               </PayPalScriptProvider>
             </div>
          )}
        </div>

      </div>
    </div>
  );
}
