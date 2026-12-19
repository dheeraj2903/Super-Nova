import { IndianRupee, ShoppingCart, TrendingUp, Package } from 'lucide-react';
import styles from '../../pages/SellerDashboard.module.scss';

export default function SellerOverviewTab({
  kpis,
  overviewProducts,
  activeOrdersList,
  incomingFeedOrders,
  onNavigateTab,
  onUpdateOrderStatus,
}) {
  return (
    <div>
      {/* 4 KPI Metric Cards */}
      <div className={styles.kpiGrid}>
        {/* 1. Total Revenue */}
        <div className={styles.kpiCard}>
          <div className={styles.kpiLabelRow}>
            <div className={styles.kpiLabelLeft}>
              <span className={styles.kpiIconWrap}>
                <IndianRupee size={16} strokeWidth={2} />
              </span>
              <span className={styles.kpiLabel}>TOTAL REVENUE</span>
            </div>
            <span className={styles.kpiTrendPill}>+18.4%</span>
          </div>
          <div className={styles.kpiValue}>
            ₹{kpis.revenue.toLocaleString('en-IN')}
          </div>
          <div className={styles.kpiSubtext}>From active store orders</div>
        </div>

        {/* 2. Total Orders */}
        <div className={styles.kpiCard}>
          <div className={styles.kpiLabelRow}>
            <div className={styles.kpiLabelLeft}>
              <span className={styles.kpiIconWrap}>
                <ShoppingCart size={16} strokeWidth={2} />
              </span>
              <span className={styles.kpiLabel}>TOTAL ORDERS</span>
            </div>
          </div>
          <div className={styles.kpiValue}>{kpis.totalOrders}</div>
          <div className={styles.kpiSubtext}>
            <strong style={{ color: '#D45A18' }}>{kpis.awaitingFulfill}</strong> awaiting fulfillment
          </div>
        </div>

        {/* 3. Average Order Value */}
        <div className={styles.kpiCard}>
          <div className={styles.kpiLabelRow}>
            <div className={styles.kpiLabelLeft}>
              <span className={styles.kpiIconWrap}>
                <TrendingUp size={16} strokeWidth={2} />
              </span>
              <span className={styles.kpiLabel}>AVG ORDER</span>
            </div>
          </div>
          <div className={styles.kpiValue}>
            ₹{kpis.avgOrder.toLocaleString('en-IN')}
          </div>
          <div className={styles.kpiSubtext}>Per completed order</div>
        </div>

        {/* 4. Live Products */}
        <div className={styles.kpiCard}>
          <div className={styles.kpiLabelRow}>
            <div className={styles.kpiLabelLeft}>
              <span className={styles.kpiIconWrap}>
                <Package size={16} strokeWidth={2} />
              </span>
              <span className={styles.kpiLabel}>LIVE PRODUCTS</span>
            </div>
          </div>
          <div className={styles.kpiValue}>{kpis.liveProducts} SKUs</div>
          <div className={styles.kpiSubtext}>
            <strong style={{ color: kpis.lowStockCount > 0 ? '#D97706' : '#059669' }}>
              {kpis.lowStockCount}
            </strong>{' '}
            low stock warning{kpis.lowStockCount !== 1 ? 's' : ''}
          </div>
        </div>
      </div>

      {/* Split Main Grid (65% Left / 35% Right) */}
      <div className={styles.splitGrid}>
        {/* Left (65%): Product Inventory Preview Card */}
        <div className={styles.cardSection}>
          <div className={styles.cardSectionHeader}>
            <div className={styles.cardSectionTitle}>
              <span>Product Inventory</span>
            </div>
            <button
              type="button"
              className={styles.viewAllBtn}
              onClick={() => onNavigateTab('products')}
            >
              View Full Catalog →
            </button>
          </div>

          {/* Compact Table */}
          <div className={styles.compactTableWrap}>
            <table className={styles.dataTable}>
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Category</th>
                  <th>Price</th>
                  <th>Stock</th>
                </tr>
              </thead>
              <tbody>
                {overviewProducts.map((p) => (
                  <tr key={p._id}>
                    <td>
                      <div className={styles.productCell}>
                        <img src={p.image} alt={p.title} className={styles.productThumb} />
                        <span className={styles.productTitle}>{p.title}</span>
                      </div>
                    </td>
                    <td>{p.category}</td>
                    <td className={styles.priceCol}>₹{p.price.toLocaleString('en-IN')}</td>
                    <td>
                      <span
                        className={`${styles.stockPill} ${p.stock <= 5 ? styles.lowStock : styles.inStock}`}
                      >
                        {p.stock <= 5 ? `Low stock (${p.stock})` : `In stock (${p.stock})`}
                      </span>
                    </td>
                  </tr>
                ))}
                {overviewProducts.length === 0 && (
                  <tr>
                    <td colSpan={4} style={{ textAlign: 'center', padding: '32px 0', color: '#71717A' }}>
                      No products in catalog.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right (35%): Incoming Orders Fulfillment Feed */}
        <div className={styles.cardSection}>
          <div className={styles.cardSectionHeader}>
            <div className={styles.cardSectionTitle}>
              <span>Incoming Orders</span>
              <span className={styles.countTag}>{activeOrdersList.length} Active</span>
            </div>

            <button
              type="button"
              className={styles.viewAllBtn}
              onClick={() => onNavigateTab('orders')}
            >
              View All Orders →
            </button>
          </div>

          <div className={styles.ordersFeedList}>
            {incomingFeedOrders.map((ord) => (
              <div key={ord._id} className={styles.feedOrderCard}>
                <div className={styles.feedOrderHeader}>
                  <span className={styles.orderId}>{ord.orderNumber}</span>
                  <span className={styles.customerName}>{ord.customer.name}</span>
                </div>

                <div className={styles.feedSummaryText}>
                  {ord.items.map((it) => `${it.quantity}x ${it.title}`).join(', ')}
                </div>

                <div className={styles.feedFooterRow}>
                  <span className={styles.orderTotalAmount}>
                    ₹{ord.totalAmount.toLocaleString('en-IN')}
                  </span>

                  {ord.status === 'PENDING' ? (
                    <button
                      type="button"
                      className={styles.quickFulfillBtn}
                      onClick={() => onUpdateOrderStatus(ord._id, 'CONFIRMED')}
                    >
                      Mark Confirmed →
                    </button>
                  ) : ord.status === 'CONFIRMED' ? (
                    <button
                      type="button"
                      className={styles.quickFulfillBtn}
                      onClick={() => onUpdateOrderStatus(ord._id, 'SHIPPED')}
                    >
                      Mark Shipped →
                    </button>
                  ) : ord.status === 'SHIPPED' ? (
                    <button
                      type="button"
                      className={styles.quickFulfillBtn}
                      onClick={() => onUpdateOrderStatus(ord._id, 'DELIVERED')}
                    >
                      Mark Delivered ✓
                    </button>
                  ) : (
                    <span
                      className={`${styles.paymentBadge} ${styles.paid}`}
                      style={{ textTransform: 'uppercase' }}
                    >
                      {ord.status}
                    </span>
                  )}
                </div>
              </div>
            ))}
            {incomingFeedOrders.length === 0 && (
              <div style={{ textAlign: 'center', padding: '36px 0', color: '#71717A' }}>
                No pending orders at this moment.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
