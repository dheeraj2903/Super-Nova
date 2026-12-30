import { useState, useEffect, useRef, useCallback } from 'react';
import { useSelector } from 'react-redux';
import api from '../api/axios';

/**
 * IntersectionObserver reveal hook.
 * Elements remain 100% visible by default (opacity: 1; transform: none;).
 * When scrolled into view, `is-revealed` is added to trigger a subtle entrance animation.
 */
export function useRevealOnScroll(threshold = 0.08) {
  const ref = useRef(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          el.classList.add('is-revealed');
          observer.unobserve(el);
        }
      },
      { threshold, rootMargin: '0px 0px 50px 0px' }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [threshold]);

  return ref;
}

/**
 * Debounce hook for search input.
 */
export function useDebounce(value, delay = 320) {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);

  return debounced;
}

const MONGO_ID_REGEX = /^[a-f\d]{24}$/i;

function readLocalWishlist() {
  try {
    const raw = JSON.parse(
      localStorage.getItem('supernova_wishlist') ||
        localStorage.getItem('kartiq_wishlist') ||
        '[]'
    );
    return Array.isArray(raw) ? raw.map(String) : [];
  } catch {
    return [];
  }
}

/**
 * Persist wishlist IDs via backend API when authenticated, or localStorage when logged out.
 */
export function useWishlist() {
  const isAuthenticated = useSelector((state) => state.auth.isAuthenticated);
  const userWishlist = useSelector((state) => state.auth.user?.wishlist);

  const [wishlist, setWishlist] = useState(() => {
    if (isAuthenticated) {
      return Array.isArray(userWishlist)
        ? userWishlist.map((item) => String(item?._id || item))
        : [];
    }
    return readLocalWishlist();
  });

  useEffect(() => {
    if (isAuthenticated) {
      setWishlist(
        Array.isArray(userWishlist)
          ? userWishlist.map((item) => String(item?._id || item))
          : []
      );
    } else {
      setWishlist(readLocalWishlist());
    }
  }, [isAuthenticated, userWishlist]);

  const toggle = useCallback(
    async (id) => {
      const idStr = String(id || '');
      if (!idStr) return;

      setWishlist((prev) => {
        const next = prev.includes(idStr)
          ? prev.filter((i) => i !== idStr)
          : [...prev, idStr];
        if (!isAuthenticated) {
          localStorage.setItem('supernova_wishlist', JSON.stringify(next));
        }
        return next;
      });

      if (isAuthenticated && MONGO_ID_REGEX.test(idStr)) {
        try {
          const res = await api.post('/wishlist/toggle', { productId: idStr });
          if (Array.isArray(res.data?.wishlist)) {
            setWishlist(res.data.wishlist.map((item) => String(item?._id || item)));
          }
        } catch {
          // Keep optimistic state on transient error
        }
      }
    },
    [isAuthenticated]
  );

  const isWishlisted = useCallback(
    (id) => wishlist.includes(String(id || '')),
    [wishlist]
  );

  return { wishlist, toggle, isWishlisted };
}
