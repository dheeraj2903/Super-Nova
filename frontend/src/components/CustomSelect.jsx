import { useState, useRef, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { ChevronDown, Check } from 'lucide-react';
import styles from './CustomSelect.module.scss';

export default function CustomSelect({
  id,
  value,
  onChange,
  options = [],
  placeholder = 'Select option',
}) {
  const [open, setOpen] = useState(false);
  const [menuPos, setMenuPos] = useState({ top: 0, left: 0, width: 0 });
  const rootRef = useRef(null);
  const triggerRef = useRef(null);
  const menuRef = useRef(null);

  const updatePosition = useCallback(() => {
    if (!triggerRef.current) return;
    const rect = triggerRef.current.getBoundingClientRect();
    setMenuPos({
      top: rect.bottom + 6,
      left: rect.left,
      width: rect.width,
    });
  }, []);

  useEffect(() => {
    if (!open) return;
    updatePosition();

    const handleClickOutside = (e) => {
      if (
        rootRef.current &&
        !rootRef.current.contains(e.target) &&
        (!menuRef.current || !menuRef.current.contains(e.target))
      ) {
        setOpen(false);
      }
    };

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setOpen(false);
      }
    };

    window.addEventListener('resize', updatePosition);
    window.addEventListener('scroll', updatePosition, true);
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', updatePosition, true);
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, updatePosition]);

  const handleSelect = (opt) => {
    if (onChange) {
      onChange(opt);
    }
    setOpen(false);
  };

  const menuElement = open ? (
    <ul
      ref={menuRef}
      className={styles.menu}
      role="listbox"
      aria-labelledby={id}
      style={{
        top: `${menuPos.top}px`,
        left: `${menuPos.left}px`,
        width: `${menuPos.width}px`,
      }}
    >
      {options.map((opt) => {
        const isSelected = opt === value;
        return (
          <li
            key={opt}
            role="option"
            aria-selected={isSelected}
            className={`${styles.option} ${isSelected ? styles.optionSelected : ''}`}
            onClick={() => handleSelect(opt)}
          >
            <span>{opt}</span>
            {isSelected && <Check size={14} strokeWidth={2.5} className={styles.checkIcon} />}
          </li>
        );
      })}
    </ul>
  ) : null;

  return (
    <div className={styles.wrapper} ref={rootRef}>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        className={`${styles.trigger} ${open ? styles.triggerOpen : ''}`}
        onClick={() => setOpen((prev) => !prev)}
        aria-haspopup="listbox"
        aria-expanded={open}
      >
        <span className={value ? styles.valueText : styles.placeholderText}>
          {value || placeholder}
        </span>
        <ChevronDown
          size={16}
          strokeWidth={2}
          className={`${styles.chevron} ${open ? styles.chevronOpen : ''}`}
        />
      </button>

      {typeof document !== 'undefined' && menuElement
        ? createPortal(menuElement, document.body)
        : menuElement}
    </div>
  );
}
