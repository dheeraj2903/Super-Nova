import { useState } from 'react';
import { useDispatch } from 'react-redux';
import { Heart } from 'lucide-react';
import { useWishlist } from '../../hooks/useStorefront';
import { addToCart } from '../../store/slices/cartSlice';
import { openCart, showToast } from '../../store/slices/uiSlice';
import { navigate } from '../../utils/navigation';
import styles from './ProductCard.module.scss';

export default function ProductCard({ product, onAddToCart, onBuyNow, onShowToast }) {
  const dispatch = useDispatch();
  const [added, setAdded] = useState(false);
  const { isWishlisted, toggle } = useWishlist();
  const wishlisted = isWishlisted(product._id);

  const baseAmount =
    typeof product.price === 'object' && product.price !== null
      ? Number(product.price.amount ?? 0)
      : Number(product.price ?? 0);
  const hasDiscount =
    product.discountPrice !== undefined &&
    product.discountPrice !== null &&
    Number(product.discountPrice) > 0 &&
    Number(product.discountPrice) < baseAmount;
  const sellingPrice = hasDiscount ? Number(product.discountPrice) : baseAmount;
  const mrp = hasDiscount
    ? baseAmount
    : product.mrp && Number(product.mrp) > sellingPrice
    ? Number(product.mrp)
    : null;
  const discountPct = hasDiscount
    ? Math.round(((baseAmount - Number(product.discountPrice)) / baseAmount) * 100)
    : Number(product.discount || 0);
  const imageSrc = product.images?.[0]?.url || product.image || '';
  const ratingValue = Number(product.ratings?.average ?? product.rating ?? 0).toFixed(1);

  const normalizedProduct = {
    ...product,
    image: imageSrc,
    price: sellingPrice,
    mrp,
    discount: discountPct,
    rating: Number(ratingValue),
  };

  const handleWishlist = (e) => {
    e.stopPropagation();
    toggle(product._id);
    const msg = wishlisted ? 'Removed from Wishlist' : 'Saved to Wishlist ♡';
    if (onShowToast) {
      onShowToast(msg);
    } else {
      dispatch(showToast(msg));
    }
  };

  const handleAddToCart = (e) => {
    e.stopPropagation();
    if (onAddToCart) {
      onAddToCart(normalizedProduct);
    } else {
      dispatch(addToCart({ product: normalizedProduct, qty: 1 }));
      dispatch(showToast({ product: normalizedProduct, title: product.title, subtext: 'Added to your bag' }));
    }
    setAdded(true);
    setTimeout(() => {
      setAdded(false);
    }, 900);
  };

  const handleQuickBuy = (e) => {
    e.stopPropagation();
    if (onBuyNow) {
      onBuyNow(normalizedProduct);
    } else if (onAddToCart) {
      onAddToCart(normalizedProduct, 1, { silent: true });
    } else {
      dispatch(addToCart({ product: normalizedProduct, qty: 1 }));
      dispatch(openCart());
    }
    navigate('/checkout');
  };

  return (
    <article className={styles.card}>
      {/* Compact 175px Image area */}
      <div className={styles.imgWrap}>
        <a href={`/product/${product._id}`} className={styles.imgLink} aria-label={product.title}>
          <img
            src={imageSrc}
            alt={product.title}
            className={styles.img}
            loading="lazy"
          />
        </a>

        {/* Discount pill */}
        {discountPct > 0 && (
          <span className={styles.discountPill}>{discountPct}% OFF</span>
        )}

        {/* Wishlist */}
        <button
          className={`${styles.wishBtn} ${wishlisted ? styles.wishlisted : ''}`}
          onClick={handleWishlist}
          aria-label={wishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
        >
          <Heart
            size={14}
            strokeWidth={2}
            fill={wishlisted ? '#E11D48' : 'none'}
            stroke={wishlisted ? '#E11D48' : 'currentColor'}
          />
        </button>
      </div>

      {/* Tightened Body (12px 14px padding) */}
      <div className={`${styles.body} ${styles.cardBody}`}>
        {/* Subtle Category + compact ★ Rating */}
        <div className={styles.meta}>
          <span className={styles.catPill}>{product.category}</span>
          <span className={styles.rating}>
            <span className={styles.star}>★</span>
            {ratingValue}
          </span>
        </div>

        {/* Single-line truncated title */}
        <h3 className={styles.title} title={product.title || product.name}>
          <a href={`/product/${product._id}`} className={styles.titleLink}>
            {product.title}
          </a>
        </h3>

        {/* Price row paired with compact single-row action bar */}
        <div className={styles.footerRow}>
          <div className={styles.pricing}>
            <span className={styles.price}>₹{sellingPrice.toLocaleString('en-IN')}</span>
            {mrp && mrp > sellingPrice && (
              <span className={styles.mrp}>₹{mrp.toLocaleString('en-IN')}</span>
            )}
          </div>

          <div className={styles.actions}>
            <button
              className={`${styles.cartBtn} ${added ? styles.added : ''}`}
              onClick={handleAddToCart}
              aria-label="Add to cart"
            >
              {added ? '✓ Added' : '+ Add'}
            </button>
            <button
              className={styles.quickBuyBtn}
              onClick={handleQuickBuy}
              aria-label="Buy now"
            >
              Buy
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
