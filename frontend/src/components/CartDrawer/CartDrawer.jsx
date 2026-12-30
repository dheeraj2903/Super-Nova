import { createPortal } from 'react-dom';
import { useSelector, useDispatch } from 'react-redux';
import { X, Plus, Minus, ShoppingBag, Trash2, Truck } from 'lucide-react';
import {
  updateCartQuantityAsync,
  removeFromCartAsync,
  clearCartError,
} from '../../store/slices/cartSlice';
import { closeCart } from '../../store/slices/uiSlice';
import { navigate } from '../../utils/navigation';
import styles from './CartDrawer.module.scss';

function getUnitPrice(item) {
  const base = Number(item?.price || 0);
  const disc =
    item?.discountPrice !== undefined && item?.discountPrice !== null
      ? Number(item.discountPrice)
      : null;
  if (disc !== null && !Number.isNaN(disc) && disc > 0 && disc < base) {
    return disc;
  }
  return base;
}

export default function CartDrawer({ items, onCheckout }) {
  const dispatch = useDispatch();
  const isOpen = useSelector((state) => state.ui.isCartOpen);
  const storeItems = useSelector((state) => state.cart.items);
  const hydrating = useSelector((state) => state.cart.hydrating);
  const mutatingIds = useSelector((state) => state.cart.mutatingIds);
  const cartError = useSelector((state) => state.cart.error);
  const isAuthenticated = useSelector((state) => state.auth.isAuthenticated);

  const currentItems = items || storeItems;
  const onClose = () => dispatch(closeCart());
  const updateQty = (productId, delta) =>
    dispatch(updateCartQuantityAsync({ productId, delta }));
  const removeItem = (productId) => dispatch(removeFromCartAsync(productId));
  const proceedToCheckout =
    onCheckout ||
    (() => {
      dispatch(closeCart());
      navigate(isAuthenticated ? '/checkout' : '/login?redirect=/checkout');
    });

  const subtotal = currentItems.reduce(
    (s, i) => s + getUnitPrice(i) * (i.qty || 1),
    0
  );

  const drawerContent = (
    <>
      {/* Overlay */}
      {isOpen && (
        <div
          className={styles.overlay}
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        className={`${styles.drawer} ${isOpen ? styles.open : ''}`}
        aria-label="Your Bag"
        role="dialog"
        aria-modal="true"
      >
        <div className={styles.head}>
          <div>
            <h2 className={styles.title}>Your Bag</h2>
            <p className={styles.count}>
              {currentItems.length} {currentItems.length === 1 ? 'item' : 'items'}
            </p>
          </div>
          <button className={styles.closeBtn} onClick={onClose} aria-label="Close bag">
            <X size={18} strokeWidth={2} />
          </button>
        </div>

        <div className={styles.body}>
          {cartError && (
            <div
              role="alert"
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 8,
                padding: '10px 12px',
                marginBottom: 12,
                borderRadius: 10,
                background: '#FEF2F2',
                border: '1px solid #FECACA',
                color: '#B91C1C',
                fontSize: 12.5,
                fontWeight: 500,
              }}
            >
              <span>{cartError}</span>
              <button
                type="button"
                onClick={() => dispatch(clearCartError())}
                aria-label="Dismiss error"
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: '#B91C1C',
                  cursor: 'pointer',
                  padding: 2,
                  display: 'inline-flex',
                }}
              >
                <X size={14} />
              </button>
            </div>
          )}

          {hydrating && currentItems.length === 0 ? (
            <div className={styles.empty}>
              <ShoppingBag size={36} strokeWidth={1.5} className={styles.emptyIcon} />
              <p>Loading your bag...</p>
            </div>
          ) : currentItems.length === 0 ? (
            <div className={styles.empty}>
              <ShoppingBag size={40} strokeWidth={1.5} className={styles.emptyIcon} />
              <p>Your cart is empty</p>
              <button className={styles.shopBtn} onClick={onClose}>
                Continue Shopping
              </button>
            </div>
          ) : (
            <ul className={styles.list}>
              {currentItems.map((item) => {
                const isMutating = Boolean(mutatingIds?.[item._id]);
                const atMaxStock =
                  typeof item.stock === 'number' && (item.qty || 1) >= item.stock;
                const unitPrice = getUnitPrice(item);

                return (
                  <li key={item._id} className={styles.item}>
                    {item.image ? (
                      <img src={item.image} alt={item.title} className={styles.itemImg} />
                    ) : (
                      <div
                        className={styles.itemImg}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          color: '#A1A1AA',
                        }}
                      >
                        <ShoppingBag size={20} strokeWidth={1.5} />
                      </div>
                    )}
                    <div className={styles.itemInfo}>
                      <div className={styles.itemTopRow}>
                        <p className={styles.itemTitle}>{item.title}</p>
                        <button
                          type="button"
                          className={styles.removeBtn}
                          onClick={() => removeItem(item._id)}
                          disabled={isMutating}
                          aria-label={`Remove ${item.title} from bag`}
                          title="Remove item"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                      {item.category && <p className={styles.itemCat}>{item.category}</p>}
                      <div className={styles.itemBottom}>
                        <span className={styles.itemPrice}>
                          ₹{(unitPrice * (item.qty || 1)).toLocaleString('en-IN')}
                        </span>
                        <div className={styles.qtyControl}>
                          <button
                            className={styles.qtyBtn}
                            onClick={() => updateQty(item._id, -1)}
                            disabled={isMutating}
                            aria-label="Decrease quantity"
                          >
                            <Minus size={12} strokeWidth={2.5} />
                          </button>
                          <span className={styles.qtyNum}>{item.qty || 1}</span>
                          <button
                            className={styles.qtyBtn}
                            onClick={() => updateQty(item._id, 1)}
                            disabled={isMutating || atMaxStock}
                            title={atMaxStock ? 'Maximum available stock reached' : undefined}
                            aria-label="Increase quantity"
                          >
                            <Plus size={12} strokeWidth={2.5} />
                          </button>
                        </div>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {currentItems.length > 0 && (
          <div className={styles.foot}>
            <div className={styles.freeShipPill}>
              <Truck size={14} />
              <span>Free express carbon-neutral shipping unlocked</span>
            </div>
            <div className={styles.subtotalRow}>
              <span>Subtotal</span>
              <span className={styles.subtotal}>₹{subtotal.toLocaleString('en-IN')}</span>
            </div>
            <button className={styles.checkoutBtn} onClick={proceedToCheckout}>
              Proceed to Checkout →
            </button>
          </div>
        )}
      </aside>
    </>
  );

  if (typeof document !== 'undefined') {
    return createPortal(drawerContent, document.body);
  }
  return drawerContent;
}
