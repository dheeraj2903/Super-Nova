import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  X,
  Truck,
  RotateCcw,
  HelpCircle,
  CreditCard,
  Mail,
  MapPin,
} from 'lucide-react';
import styles from './InfoModal.module.scss';

const ICON_MAP = {
  truck: Truck,
  'rotate-ccw': RotateCcw,
  'help-circle': HelpCircle,
  'credit-card': CreditCard,
  mail: Mail,
  'map-pin': MapPin,
};

export default function InfoModal({ isOpen, title, subtitle, sections = [], onClose }) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return createPortal(
    <div
      className={styles.backdrop}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="info-modal-title"
    >
      <div className={styles.card} onClick={(e) => e.stopPropagation()}>
        <div className={styles.header}>
          <div>
            <h3 id="info-modal-title" className={styles.title}>{title}</h3>
            {subtitle && <p className={styles.subtitle}>{subtitle}</p>}
          </div>
          <button type="button" className={styles.closeBtn} onClick={onClose} aria-label="Close">
            <X size={16} strokeWidth={2} />
          </button>
        </div>

        <div className={styles.body}>
          {sections.map((sec, idx) => {
            const IconComponent = sec.icon ? ICON_MAP[sec.icon] : null;
            return (
              <div key={idx} className={styles.section}>
                {IconComponent && (
                  <div className={styles.iconBadge} aria-hidden="true">
                    <IconComponent size={16} strokeWidth={2} />
                  </div>
                )}
                <div className={styles.sectionContent}>
                  {sec.heading && <h4 className={styles.heading}>{sec.heading}</h4>}
                  <p className={styles.text}>{sec.body}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>,
    document.body
  );
}
