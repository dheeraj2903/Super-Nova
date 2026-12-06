import { useState } from 'react';
import BrandLogo from '../BrandLogo';
import InfoModal from '../InfoModal/InfoModal';
import { navigate } from '../../utils/navigation';
import styles from './Footer.module.scss';

const SUPPORT_INFO = {
  'Shipping & Returns': {
    subtitle: 'Delivery & 14-Day Return Policy',
    sections: [
      { icon: 'truck', heading: 'Express Delivery', body: 'Free express shipping on orders over ₹1,999. Standard delivery arrives in 2–4 business days.' },
      { icon: 'rotate-ccw', heading: 'Hassle-Free Returns', body: 'Unused items in original packaging can be returned within 14 days of delivery.' },
    ],
  },
  'Help & FAQs': {
    subtitle: 'Quick Answers',
    sections: [
      { icon: 'help-circle', heading: 'Order Tracking', body: 'Visit My Orders in your account menu to view live fulfillment milestones and courier status.' },
      { icon: 'credit-card', heading: 'Payment Methods', body: 'We accept UPI, cards, netbanking via Razorpay, as well as instant test mode.' },
    ],
  },
  'Contact Us': {
    subtitle: 'Client Concierge',
    sections: [
      { icon: 'mail', heading: 'Customer Support', body: 'Email support@supernova.design or call +91 22 4890 1200 (Mon–Sat, 9 AM – 8 PM IST).' },
      { icon: 'map-pin', heading: 'Studio Headquarters', body: '42 Kala Ghoda, Fort, Mumbai 400001.' },
    ],
  },
};

const LINKS = {
  Shop: [
    { label: 'All Products', href: '/products' },
    { label: 'New Arrivals', href: '/products' },
    { label: 'Curated Deals', href: '/deals' },
  ],
  'Sell & Account': [
    { label: 'Sell on Supernova', href: '/sell', isHighlighted: true },
    { label: 'Seller Dashboard', href: '/seller/dashboard' },
    { label: 'Order Tracking', href: '/orders' },
  ],
  Support: [
    { label: 'Shipping & Returns', modalKey: 'Shipping & Returns' },
    { label: 'Help & FAQs', modalKey: 'Help & FAQs' },
    { label: 'Contact Us', modalKey: 'Contact Us' },
  ],
};

export default function Footer() {
  const [activeModalKey, setActiveModalKey] = useState(null);

  return (
    <footer className={styles.footer}>
      <div className={`${styles.inner} container`}>
        <div className={styles.top}>
          <div className={styles.brand}>
            <BrandLogo />
            <p className={styles.tagline}>
              Quietly confident, refined lifestyle commerce designed for purposeful living and effortless catalog curation.
            </p>
          </div>

          {Object.entries(LINKS).map(([col, items]) => (
            <div key={col} className={styles.col}>
              <h4 className={styles.colHead}>{col}</h4>
              <ul className={styles.colList}>
                {items.map((item) => (
                  <li key={item.label}>
                    {item.modalKey ? (
                      <button
                        type="button"
                        className={styles.link}
                        style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer', font: 'inherit' }}
                        onClick={() => setActiveModalKey(item.modalKey)}
                      >
                        {item.label}
                      </button>
                    ) : (
                      <a
                        href={item.href}
                        className={`${styles.link} ${item.isHighlighted ? styles.highlightLink : ''}`}
                        onClick={(e) => {
                          if (item.href.startsWith('/')) {
                            e.preventDefault();
                            navigate(item.href);
                          }
                        }}
                      >
                        {item.label}
                      </a>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className={styles.bottom}>
          <span>© 2026 SUPERNOVA Inc. All rights reserved.</span>
        </div>
      </div>

      <InfoModal
        isOpen={Boolean(activeModalKey)}
        title={activeModalKey || ''}
        subtitle={activeModalKey ? SUPPORT_INFO[activeModalKey]?.subtitle : ''}
        sections={activeModalKey ? SUPPORT_INFO[activeModalKey]?.sections : []}
        onClose={() => setActiveModalKey(null)}
      />
    </footer>
  );
}
