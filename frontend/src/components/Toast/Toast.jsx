import { useEffect } from 'react';
import { Check } from 'lucide-react';
import styles from './Toast.module.scss';

export default function Toast({ message, product, title, subtext, onClose }) {
  useEffect(() => {
    const timer = setTimeout(() => {
      if (onClose) onClose();
    }, 2400);
    return () => clearTimeout(timer);
  }, [onClose, message, product, title]);

  // Determine concise single-line text
  let displayTitle = '';

  if (product && product.title) {
    displayTitle = `${product.title} added`;
  } else if (title) {
    displayTitle = subtext ? `${title} added` : title;
  } else if (typeof message === 'string') {
    if (message.includes('added to cart') || message.includes('added to bag') || message.includes('Added to your bag')) {
      const name = message
        .replace(/…?\s*added to cart/i, '')
        .replace(/…?\s*added to bag/i, '')
        .replace(/…?\s*Added to your bag/i, '')
        .trim();
      displayTitle = name ? `${name} added` : 'Added to bag';
    } else {
      displayTitle = message;
    }
  } else if (message && typeof message === 'object') {
    displayTitle = message.title || message.message || '';
  }

  return (
    <div className={styles.toastCard} role="status" aria-live="polite">
      <div className={styles.checkIconWrap}>
        <Check size={13} strokeWidth={2.75} className={styles.checkIcon} />
      </div>

      <span className={styles.productTitle} title={displayTitle}>
        {displayTitle}
      </span>
    </div>
  );
}
