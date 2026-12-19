import { Plus, Search, Pencil, Trash2 } from 'lucide-react';
import styles from '../../pages/SellerDashboard.module.scss';

export default function SellerProductsTab({
  catalogSearch,
  onSearchChange,
  filteredProducts,
  onOpenCreateModal,
  onOpenEditModal,
  onDeleteProduct,
}) {
  return (
    <div>
      <div className={styles.catalogHeaderBar}>
        <div className={styles.searchWrap}>
          <Search size={16} className={styles.searchIcon} />
          <input
            type="text"
            className={styles.searchInput}
            placeholder="Search products by title or category..."
            value={catalogSearch}
            onChange={(e) => onSearchChange(e.target.value)}
          />
        </div>

        <div className={styles.catalogToolbarActions}>
          <span className={styles.countTag}>{filteredProducts.length} Products Active</span>
          <button
            type="button"
            className={styles.primaryAddBtn}
            onClick={onOpenCreateModal}
          >
            <Plus size={15} />
            <span>Add Product</span>
          </button>
        </div>
      </div>

      <div className={styles.cardSection}>
        <div className={styles.compactTableWrap}>
          <table className={styles.dataTable}>
            <thead>
              <tr>
                <th>Product</th>
                <th>Category</th>
                <th>Price (₹)</th>
                <th>Stock</th>
                <th>Status</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredProducts.map((p) => (
                <tr key={p._id}>
                  <td>
                    <div className={styles.productCell}>
                      <img src={p.image} alt={p.title} className={styles.productThumb} />
                      <div>
                        <div className={styles.productTitle}>{p.title}</div>
                        <div style={{ fontSize: 11, color: '#71717A' }}>SKU: {p._id.slice(0, 10)}</div>
                      </div>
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
                  <td>
                    <span
                      style={{
                        display: 'inline-block',
                        fontSize: 10.5,
                        fontWeight: 700,
                        color: '#059669',
                        background: 'rgba(16, 185, 129, 0.1)',
                        padding: '2px 7px',
                        borderRadius: 999,
                        letterSpacing: '0.04em',
                      }}
                    >
                      ACTIVE
                    </span>
                  </td>
                  <td style={{ textAlign: 'right' }}>
                    <button
                      type="button"
                      className={styles.actionIconBtn}
                      title="Edit product"
                      onClick={() => onOpenEditModal(p)}
                    >
                      <Pencil size={13} />
                    </button>
                    <button
                      type="button"
                      className={`${styles.actionIconBtn} ${styles.deleteBtn}`}
                      title="Delete product"
                      onClick={() => onDeleteProduct(p._id, p.title)}
                    >
                      <Trash2 size={13} />
                    </button>
                  </td>
                </tr>
              ))}
              {filteredProducts.length === 0 && (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', padding: '48px 0', color: '#71717A' }}>
                    No products match your search. Try adding a new product or clearing filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
