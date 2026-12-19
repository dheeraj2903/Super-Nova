import { useState, useEffect, useRef } from 'react';
import { ChevronDown, X } from 'lucide-react';
import { ORDER_STATUSES, STATUS_OPTIONS } from './sellerMockData';
import styles from '../../pages/SellerDashboard.module.scss';

function OrderStatusDropdown({ status, onChange, openUpward = false }) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [open]);

  const toneClass =
    status === 'DELIVERED'
      ? styles.statusDelivered
      : status === 'SHIPPED'
      ? styles.statusShipped
      : status === 'CONFIRMED'
      ? styles.statusConfirmed
      : status === 'CANCELLED'
      ? styles.statusCancelled
      : styles.statusPending;

  return (
    <div className={styles.statusDropdownWrap} ref={wrapRef}>
      <button
        type="button"
        className={`${styles.statusPillTrigger} ${toneClass}`}
        onClick={() => setOpen((prev) => !prev)}
      >
        <span className={styles.statusDot} />
        <span>{status}</span>
        <ChevronDown size={12} strokeWidth={2.2} />
      </button>
      {open && (
        <div className={`${styles.statusMenu} ${openUpward ? styles.statusMenuUp : ''}`}>
          {STATUS_OPTIONS.map((opt) => (
            <button
              key={opt}
              type="button"
              className={`${styles.statusMenuItem} ${opt === status ? styles.statusMenuItemActive : ''}`}
              onClick={() => {
                onChange(opt);
                setOpen(false);
              }}
            >
              {opt}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export default function SellerOrdersTab({
  orderFilter,
  onOrderFilterChange,
  filteredOrders,
  onUpdateOrderStatus,
  selectedOrderDetails,
  onSelectOrderDetails,
}) {
  return (
    <div>
      {/* Order Status Filters */}
      <div className={styles.statusFilterRow}>
        {ORDER_STATUSES.map((st) => (
          <button
            key={st}
            type="button"
            className={`${styles.statusPillBtn} ${orderFilter === st ? styles.activeStatusPill : ''}`}
            onClick={() => onOrderFilterChange(st)}
          >
            {st === 'All' ? 'All Orders' : st}
          </button>
        ))}
      </div>

      <div className={styles.cardSection}>
        <div className={styles.compactTableWrap}>
          <table className={styles.dataTable}>
            <thead>
              <tr>
                <th>Order #</th>
                <th>Customer</th>
                <th>Items</th>
                <th>Total</th>
                <th>Payment</th>
                <th>Fulfillment Status</th>
                <th style={{ textAlign: 'right' }}>Details</th>
              </tr>
            </thead>
            <tbody>
              {filteredOrders.map((ord, idx) => (
                <tr key={ord._id}>
                  <td>
                    <div style={{ fontWeight: 700, color: '#18181B' }}>{ord.orderNumber}</div>
                    <div style={{ fontSize: 11, color: '#71717A' }}>
                      {new Date(ord.createdAt).toLocaleDateString()}
                    </div>
                  </td>
                  <td>
                    <div style={{ fontWeight: 600 }}>{ord.customer.name}</div>
                    <div style={{ fontSize: 11, color: '#71717A' }}>{ord.customer.email}</div>
                  </td>
                  <td>
                    <span style={{ fontSize: 13, color: '#44403C' }}>
                      {ord.items.length} item{ord.items.length > 1 ? 's' : ''} (
                      {ord.items.map((i) => i.title).join(', ').slice(0, 32)}...)
                    </span>
                  </td>
                  <td className={styles.priceCol}>₹{ord.totalAmount.toLocaleString('en-IN')}</td>
                  <td>
                    <span
                      className={`${styles.paymentBadge} ${
                        ord.paymentStatus === 'PAID' ? styles.paid : styles.pending
                      }`}
                    >
                      {ord.paymentStatus}
                    </span>
                  </td>
                  <td>
                    <OrderStatusDropdown
                      status={ord.status}
                      openUpward={filteredOrders.length > 2 && idx >= filteredOrders.length - 2}
                      onChange={(val) => onUpdateOrderStatus(ord._id, val)}
                    />
                  </td>
                  <td style={{ textAlign: 'right' }}>
                    <button
                      type="button"
                      className={styles.detailsBtn}
                      onClick={() => onSelectOrderDetails(ord)}
                    >
                      Details
                    </button>
                  </td>
                </tr>
              ))}
              {filteredOrders.length === 0 && (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: '48px 0', color: '#71717A' }}>
                    No orders matching the selected status filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ────────────────────────────────────────────────────────
          ORDER DETAILS DRAWER / MODAL
      ─────────────────────────────────────────────────────────── */}
      {selectedOrderDetails && (
        <div className={styles.modalOverlay} role="dialog" aria-modal="true">
          <div className={styles.orderModalCard}>
            <div className={styles.orderModalHeader}>
              <h3 className={styles.modalTitle}>
                Order #{selectedOrderDetails.orderNumber}
              </h3>
              <button
                type="button"
                className={styles.closeModalBtn}
                onClick={() => onSelectOrderDetails(null)}
                aria-label="Close order details"
              >
                <X size={18} />
              </button>
            </div>

            <div className={styles.orderModalBody}>
              <div className={styles.orderCustomerCard}>
                <span className={styles.fieldLabel}>CUSTOMER &amp; DELIVERY ADDRESS</span>
                <div className={styles.orderCustomerName}>
                  {selectedOrderDetails.customer.name}
                </div>
                <div className={styles.orderCustomerAddress}>
                  {selectedOrderDetails.customer.address}
                </div>
                <div className={styles.orderCustomerContact}>
                  {selectedOrderDetails.customer.email} • {selectedOrderDetails.customer.phone}
                </div>
              </div>

              <div className={styles.orderItemsSection}>
                <span className={styles.fieldLabel}>ITEMIZED BREAKDOWN</span>
                <div className={styles.orderItemsList}>
                  {selectedOrderDetails.items.map((it, idx) => (
                    <div key={idx} className={styles.orderItemRow}>
                      <div className={styles.orderItemLeft}>
                        <img
                          src={it.image}
                          alt=""
                          className={styles.orderItemThumb}
                        />
                        <div className={styles.orderItemInfo}>
                          <div className={styles.orderItemTitle}>{it.title}</div>
                          <div className={styles.orderItemQty}>Qty: {it.quantity}</div>
                        </div>
                      </div>
                      <div className={styles.orderItemPrice}>
                        ₹{(it.price * it.quantity).toLocaleString('en-IN')}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className={styles.orderTotalRow}>
                <span className={styles.orderTotalLabel}>Total Paid</span>
                <span className={styles.orderTotalValue}>
                  ₹{selectedOrderDetails.totalAmount.toLocaleString('en-IN')}
                </span>
              </div>
            </div>

            <div className={styles.orderModalFooter}>
              <button
                type="button"
                className={styles.orderCloseBtn}
                onClick={() => onSelectOrderDetails(null)}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
