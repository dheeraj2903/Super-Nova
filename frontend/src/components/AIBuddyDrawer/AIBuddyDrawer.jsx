import { useState, useEffect, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { useSelector, useDispatch } from 'react-redux';
import { io } from 'socket.io-client';
import { X, Send } from 'lucide-react';
import { RobotHeadIcon } from '../AIFloatingTrigger/AIFloatingTrigger';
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
  const isAuthenticated = useSelector((state) => state.auth.isAuthenticated);
  const onClose = useCallback(() => dispatch(closeAIBuddy()), [dispatch]);
  const [input, setInput] = useState('');
  const [addedId, setAddedId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [isTyping, setIsTyping] = useState(false);
  const [socketError, setSocketError] = useState('');
  const bodyRef = useRef(null);
  const socketRef = useRef(null);
  const lastPathRef = useRef(typeof window !== 'undefined' ? window.location.pathname : '/');

  useEffect(() => {
    if (isOpen && bodyRef.current) {
      bodyRef.current.scrollTop = bodyRef.current.scrollHeight;
    }
  }, [messages, isOpen, isTyping, socketError]);

  useEffect(() => {
    if (!isOpen || !isAuthenticated) {
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
      }
      setIsTyping(false);
      return;
    }

    const url = import.meta.env.VITE_AI_BUDDY_URL || 'http://localhost:3005';
    const socket = io(url, {
      withCredentials: true,
      autoConnect: false,
    });
    socketRef.current = socket;
    setSocketError('');

    const handleConnect = () => {
      setSocketError('');
    };

    const handleMessage = (reply) => {
      setIsTyping(false);
      const text = typeof reply === 'string' ? reply : String(reply ?? '');
      setMessages((prev) => [...prev, { role: 'assistant', text }]);
    };

    const handleConnectError = (err) => {
      setIsTyping(false);
      setSocketError(err?.message || 'Unable to connect to AI-Buddy. Please sign in and try again.');
    };

    socket.on('connect', handleConnect);
    socket.on('message', handleMessage);
    socket.on('connect_error', handleConnectError);
    socket.connect();

    return () => {
      socket.off('connect', handleConnect);
      socket.off('message', handleMessage);
      socket.off('connect_error', handleConnectError);
      socket.disconnect();
      if (socketRef.current === socket) {
        socketRef.current = null;
      }
    };
  }, [isOpen, isAuthenticated]);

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
    const trimmed = text.trim();
    if (!trimmed) return;

    if (!isAuthenticated) {
      setSocketError('Please sign in to chat with AI-Buddy.');
      return;
    }

    const socket = socketRef.current;
    if (!socket || !socket.connected) {
      setSocketError('Connecting to AI-Buddy... please try again in a moment.');
      socket?.connect();
      return;
    }

    setSocketError('');
    setMessages((prev) => [...prev, { role: 'user', text: trimmed }]);
    setIsTyping(true);
    socket.emit('message', trimmed);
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
          {!isAuthenticated ? (
            <div className={styles.emptyState}>
              <div className={styles.emptyEmblem}>
                <RobotHeadIcon size={22} color="#D97706" />
              </div>
              <h3 className={styles.emptyHeading}>Sign in to chat with AI-Buddy</h3>
              <p className={styles.emptySub}>
                Please <a href="/login">log in</a> to search products and add items to your cart with AI-Buddy.
              </p>
            </div>
          ) : messages.length === 0 ? (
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
          {isTyping && (
            <div className={styles.msgBlock}>
              <div className={`${styles.msgRow} ${styles.assistant}`}>
                <div className={styles.bubble}>
                  <p className={styles.msgText}>Thinking...</p>
                </div>
              </div>
            </div>
          )}
          {socketError && (
            <div className={styles.msgBlock}>
              <div className={`${styles.msgRow} ${styles.assistant}`}>
                <div className={styles.bubble}>
                  <p className={styles.msgText}>{socketError}</p>
                </div>
              </div>
            </div>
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
