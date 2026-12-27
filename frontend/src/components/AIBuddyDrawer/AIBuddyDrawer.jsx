import { useState, useEffect, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { useSelector, useDispatch } from 'react-redux';
import { X, Send } from 'lucide-react';
import { RobotHeadIcon } from '../AIFloatingTrigger/AIFloatingTrigger';
import { mockProducts } from '../../data/mockProducts';
import { addToCart } from '../../store/slices/cartSlice';
import { closeAIBuddy, showToast } from '../../store/slices/uiSlice';
import styles from './AIBuddyDrawer.module.scss';

const QUICK_CHIPS = [
  'Deals under ₹5k',
  'Top headphones',
  'Track order',
];

export default function AIBuddyDrawer({ onAddToCart }) {
  const dispatch = useDispatch();
  const isOpen = useSelector((state) => state.ui.isAIBuddyOpen);
  const onClose = useCallback(() => dispatch(closeAIBuddy()), [dispatch]);
  const [input, setInput] = useState('');
  const [addedId, setAddedId] = useState(null);
  const [messages, setMessages] = useState([]);
  const bodyRef = useRef(null);
  const lastPathRef = useRef(typeof window !== 'undefined' ? window.location.pathname : '/');

  useEffect(() => {
    if (isOpen && bodyRef.current) {
      bodyRef.current.scrollTop = bodyRef.current.scrollHeight;
    }
  }, [messages, isOpen]);

  // Auto-close on Escape key
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose?.();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  // Auto-close on route change (location.pathname)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (!isOpen) {
      lastPathRef.current = window.location.pathname;
      return;
    }
    const checkRouteChange = () => {
      if (window.location.pathname !== lastPathRef.current) {
        lastPathRef.current = window.location.pathname;
        onClose?.();
      }
    };
    window.addEventListener('popstate', checkRouteChange);
    document.addEventListener('click', checkRouteChange);
    return () => {
      window.removeEventListener('popstate', checkRouteChange);
      document.removeEventListener('click', checkRouteChange);
    };
  }, [isOpen, onClose]);

  const handleCartAction = (product) => {
    if (onAddToCart) {
      onAddToCart(product);
    } else {
      dispatch(addToCart({ product, qty: 1 }));
      dispatch(showToast({ product, title: product.title, subtext: 'Added to your bag' }));
    }
    setAddedId(product._id);
    setTimeout(() => setAddedId(null), 1800);
  };

  const sendMessage = (text) => {
    if (!text.trim()) return;
    const userMsg = { role: 'user', text };

    let replyText = '';
    let recProducts = [];

    const lower = text.toLowerCase();
    if (lower.includes('5,000') || lower.includes('deal') || lower.includes('under')) {
      replyText = "Here are today's top curated essentials under ₹5,000, fully backed by our authenticity guarantee and free express shipping:";
      recProducts = [mockProducts[0], mockProducts[1]];
    } else if (lower.includes('headphone') || lower.includes('audio') || lower.includes('sound')) {
      replyText = "The **AuraWave ANC Studio** leads with 40-hr battery and adaptive hybrid noise cancellation. For compact daily listening, pair with our precision accessories:";
      recProducts = [mockProducts[1], mockProducts[4]];
    } else if (lower.includes('track') || lower.includes('order')) {
      replyText = "All active SUPERNOVA orders include live courier telemetry. Head over to **Account → My Orders & Live Tracking** for real-time dispatch updates and gate delivery times.";
    } else if (lower.includes('electronic') || lower.includes('tech') || lower.includes('trend')) {
      replyText = "Trending in Electronics right now: fast GaN charging architecture and spatial studio drivers. Here are our flagship picks:";
      recProducts = [mockProducts[4], mockProducts[1]];
    } else {
      replyText = `Searching SUPERNOVA's catalog for "${text}"… Here are top matching curated essentials you might love:`;
      const matched = mockProducts.filter(
        (p) =>
          p.title.toLowerCase().includes(lower) ||
          p.category.toLowerCase().includes(lower) ||
          p.description.toLowerCase().includes(lower)
      );
      recProducts = matched.length > 0 ? matched.slice(0, 2) : [mockProducts[0], mockProducts[2]];
    }

    setMessages((prev) => [
      ...prev,
      userMsg,
      { role: 'assistant', text: replyText, products: recProducts },
    ]);
    setInput('');
  };

  const handleChip = (chip) => sendMessage(chip);
  const handleSend = () => sendMessage(input);
  const handleKey = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const drawerContent = (
    <>
      {isOpen && (
        <div className={styles.overlay} onClick={onClose} aria-hidden="true" />
      )}
      <aside
        className={`${styles.drawer} ${isOpen ? styles.open : ''}`}
        role="dialog"
        aria-modal="true"
        aria-label="AI-Buddy shopping assistant"
      >
        {/* Clean Minimal Header (No Online Badge) */}
        <div className={styles.head}>
          <div className={styles.headLeft}>
            <div className={styles.avatarWrap}>
              <RobotHeadIcon size={19} color="#D97706" />
            </div>
            <div className={styles.titleWrap}>
              <h2 className={styles.title}>AI-Buddy</h2>
              <p className={styles.subtitle}>Shopping assistant</p>
            </div>
          </div>
          <button type="button" className={styles.closeBtn} onClick={onClose} aria-label="Close AI-Buddy">
            <X size={18} strokeWidth={2} />
          </button>
        </div>

        {/* Body: Centered Empty State OR Active Chat Stream */}
        <div className={styles.body} ref={bodyRef}>
          {messages.length === 0 ? (
            <div className={styles.emptyState}>
              <div className={styles.emptyEmblem}>
                <RobotHeadIcon size={22} color="#D97706" />
              </div>
              <h3 className={styles.emptyHeading}>How can I help you shop?</h3>
              <p className={styles.emptySub}>
                Find deals, compare specs, or check your orders.
              </p>
            </div>
          ) : (
            messages.map((msg, i) => (
              <div key={i} className={styles.msgBlock}>
                <div
                  className={`${styles.msgRow} ${msg.role === 'user' ? styles.user : styles.assistant}`}
                >
                  <div className={styles.bubble}>
                    <p
                      className={styles.msgText}
                      dangerouslySetInnerHTML={{
                        __html: msg.text
                          .replace(/&/g, '&amp;')
                          .replace(/</g, '&lt;')
                          .replace(/>/g, '&gt;')
                          .replace(/"/g, '&quot;')
                          .replace(/'/g, '&#39;')
                          .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
                          .replace(/\n/g, '<br/>'),
                      }}
                    />
                  </div>
                </div>

                {msg.products && msg.products.length > 0 && (
                  <div className={styles.recsSection}>
                    <div className={styles.productRecs}>
                      {msg.products.map((p) => (
                        <div key={p._id} className={styles.recCard}>
                          <img src={p.image} alt={p.title} className={styles.recImg} />
                          <div className={styles.recInfo}>
                            <span className={styles.recTitle}>{p.title}</span>
                            <div className={styles.recPriceRow}>
                              <span className={styles.recPrice}>
                                ₹{p.price.toLocaleString('en-IN')}
                              </span>
                              {p.discount && (
                                <span className={styles.recDiscount}>{p.discount}% OFF</span>
                              )}
                            </div>
                          </div>
                          <div className={styles.recActions}>
                            <a
                              href={`/product/${p._id}`}
                              className={styles.recViewBtn}
                            >
                              View
                            </a>
                            <button
                              type="button"
                              className={styles.recCartBtn}
                              onClick={() => handleCartAction(p)}
                            >
                              {addedId === p._id ? 'Added ✓' : '+ Add'}
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ))
          )}
        </div>

        {/* Compact Inline Quick-Chips */}
        <div className={styles.chips}>
          {QUICK_CHIPS.map((chip) => (
            <button
              key={chip}
              type="button"
              className={styles.chip}
              onClick={() => handleChip(chip)}
            >
              {chip}
            </button>
          ))}
        </div>

        {/* Bottom Input Dock */}
        <div className={styles.inputWrap}>
          <div className={styles.commandBox}>
            <textarea
              className={styles.input}
              placeholder="Ask about products, deals, comparisons..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKey}
              rows={1}
            />
            <button
              className={styles.sendBtn}
              onClick={handleSend}
              disabled={!input.trim()}
              aria-label="Send message"
            >
              <Send size={15} strokeWidth={2} />
            </button>
          </div>
        </div>
      </aside>
    </>
  );

  if (typeof document === 'undefined') return null;
  return createPortal(drawerContent, document.body);
}
