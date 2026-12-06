import styles from './AIFloatingTrigger.module.scss';

export function RobotHeadIcon({ size = 18, color = '#F59E0B' }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <line x1="12" y1="3" x2="12" y2="6.5" stroke={color} strokeWidth="2" strokeLinecap="round" />
      <circle cx="12" cy="2.5" r="1.5" fill={color} />
      <rect
        x="4"
        y="6.5"
        width="16"
        height="13"
        rx="5"
        stroke={color}
        strokeWidth="2"
      />
      <circle cx="9.2" cy="13" r="1.5" fill={color} />
      <circle cx="14.8" cy="13" r="1.5" fill={color} />
    </svg>
  );
}

export default function AIFloatingTrigger({ onClick, isOpen, isCartOpen }) {
  if (isOpen || isCartOpen) return null;

  return (
    <div className={styles.wrap}>
      <button
        type="button"
        className={styles.btn}
        onClick={onClick}
        aria-label="Open AI-Buddy shopping assistant"
      >
        <RobotHeadIcon size={18} color="#F59E0B" />
        <span className={styles.label}>Ask AI</span>
      </button>
    </div>
  );
}
