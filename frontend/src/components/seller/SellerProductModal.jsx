import { X, AlertCircle, UploadCloud } from 'lucide-react';
import CustomSelect from '../CustomSelect';
import { MODAL_CATEGORIES } from './sellerMockData';
import styles from '../../pages/SellerDashboard.module.scss';

export default function SellerProductModal({
  modalMode,
  modalError,
  modalLoading,
  formTitle,
  setFormTitle,
  formPrice,
  setFormPrice,
  formMrp,
  setFormMrp,
  computedDiscount,
  formStock,
  setFormStock,
  formCategory,
  setFormCategory,
  formDescription,
  setFormDescription,
  fileInputRef,
  handleImageSelect,
  existingImages,
  formImagePreviews,
  removeExistingImage,
  removeSelectedImage,
  formSpecs,
  handleAddSpecRow,
  handleSpecChange,
  handleRemoveSpecRow,
  onClose,
  onSubmit,
}) {
  return (
    <div className={styles.modalOverlay} role="dialog" aria-modal="true">
      <form className={styles.modalCard} onSubmit={onSubmit}>
        <div className={styles.modalHeader}>
          <h3 className={styles.modalTitle}>
            {modalMode === 'create' ? 'Add New Product' : `Edit Product: ${formTitle}`}
          </h3>
          <button
            type="button"
            className={styles.closeModalBtn}
            onClick={onClose}
            aria-label="Close modal"
          >
            <X size={18} />
          </button>
        </div>

        <div className={styles.modalBodyScroll}>
          {modalError && (
            <div
              style={{
                background: 'rgba(239, 68, 68, 0.1)',
                border: '1px solid rgba(239, 68, 68, 0.25)',
                borderRadius: 10,
                padding: '10px 14px',
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                fontSize: 13,
                color: '#DC2626',
                marginBottom: 14,
              }}
            >
              <AlertCircle size={15} />
              <span>{modalError}</span>
            </div>
          )}

          <div className={styles.modalTwoColGrid}>
            {/* Left Column (60%): Core Product Fields */}
            <div className={styles.formGrid}>
              <div className={styles.formGroup}>
                <label className={styles.formLabel} htmlFor="prodTitle">
                  PRODUCT TITLE *
                </label>
                <input
                  id="prodTitle"
                  type="text"
                  className={styles.formInput}
                  placeholder="e.g. Lumino Architectural Brass Lamp"
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  required
                />
              </div>

              <div className={styles.threeColRow}>
                <div className={styles.formGroup}>
                  <label className={styles.formLabel} htmlFor="prodPrice">
                    PRICE (₹) *
                  </label>
                  <input
                    id="prodPrice"
                    type="number"
                    min="1"
                    className={styles.formInput}
                    placeholder="3499"
                    value={formPrice}
                    onChange={(e) => setFormPrice(e.target.value)}
                    required
                  />
                </div>

                <div className={styles.formGroup}>
                  <div className={styles.labelWithBadge}>
                    <label className={styles.formLabel} htmlFor="prodMrp">
                      MRP (₹)
                    </label>
                    {computedDiscount > 0 && (
                      <span className={styles.discountPreviewPill}>
                        {computedDiscount}% OFF
                      </span>
                    )}
                  </div>
                  <input
                    id="prodMrp"
                    type="number"
                    min="0"
                    className={styles.formInput}
                    placeholder="4499"
                    value={formMrp}
                    onChange={(e) => setFormMrp(e.target.value)}
                  />
                </div>

                <div className={styles.formGroup}>
                  <label className={styles.formLabel} htmlFor="prodStock">
                    STOCK QUANTITY *
                  </label>
                  <input
                    id="prodStock"
                    type="number"
                    min="0"
                    className={styles.formInput}
                    placeholder="25"
                    value={formStock}
                    onChange={(e) => setFormStock(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className={styles.formGroup}>
                <label className={styles.formLabel} htmlFor="prodCat">
                  CATEGORY
                </label>
                <CustomSelect
                  id="prodCat"
                  value={formCategory}
                  onChange={setFormCategory}
                  options={MODAL_CATEGORIES}
                  placeholder="Select category"
                />
              </div>

              <div className={styles.formGroup}>
                <label className={styles.formLabel} htmlFor="prodDesc">
                  DESCRIPTION *
                </label>
                <textarea
                  id="prodDesc"
                  rows={3}
                  className={styles.formTextareaCompact}
                  placeholder="Craft specifications, materials, and dimensions..."
                  value={formDescription}
                  onChange={(e) => setFormDescription(e.target.value)}
                  required
                />
              </div>
            </div>

            {/* Right Column (40%): Product Images Upload & Technical Specs */}
            <div className={styles.modalRightCol}>
              <div className={styles.formGroup}>
                <span className={styles.formLabel}>PRODUCT IMAGES</span>
                <input
                  type="file"
                  multiple
                  accept="image/*"
                  ref={fileInputRef}
                  style={{ display: 'none' }}
                  onChange={handleImageSelect}
                />
                <div
                  className={styles.dropzoneBoxCompact}
                  onClick={() => fileInputRef.current?.click()}
                >
                  <UploadCloud size={22} style={{ color: '#71717A', marginBottom: 4 }} />
                  <div style={{ fontSize: 12.5, fontWeight: 600, color: '#18181B' }}>
                    Click to upload images
                  </div>
                  <div style={{ fontSize: 11, color: '#71717A' }}>
                    PNG, JPG, WEBP up to 5MB
                  </div>
                </div>

                {(existingImages.length > 0 || formImagePreviews.length > 0) && (
                  <div className={styles.previewThumbRow}>
                    {existingImages.map((src, i) => (
                      <div key={`ex-${i}`} className={styles.previewThumbWrap}>
                        <img src={src} alt="Existing" className={styles.previewThumbImg} />
                        <button
                          type="button"
                          className={styles.removeThumbBtn}
                          onClick={() => removeExistingImage(i)}
                          title="Remove image"
                        >
                          ×
                        </button>
                      </div>
                    ))}
                    {formImagePreviews.map((src, i) => (
                      <div key={`new-${i}`} className={styles.previewThumbWrap}>
                        <img src={src} alt="Upload preview" className={styles.previewThumbImg} />
                        <button
                          type="button"
                          className={styles.removeThumbBtn}
                          onClick={() => removeSelectedImage(i)}
                          title="Remove image"
                        >
                          ×
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Technical Specifications Key-Value Builder */}
              <div className={styles.specsBuilderSection}>
                <div className={styles.specsBuilderHeader}>
                  <span className={styles.formLabel}>TECHNICAL SPECIFICATIONS</span>
                  <button
                    type="button"
                    className={styles.addSpecBtn}
                    onClick={handleAddSpecRow}
                  >
                    + Add Row
                  </button>
                </div>

                <div className={styles.specsBuilderList}>
                  {formSpecs.map((spec, idx) => (
                    <div key={idx} className={styles.specBuilderRow}>
                      <input
                        type="text"
                        className={styles.specInput}
                        placeholder="Label (e.g. Material)"
                        value={spec.label}
                        onChange={(e) => handleSpecChange(idx, 'label', e.target.value)}
                      />
                      <input
                        type="text"
                        className={styles.specInput}
                        placeholder="Value (e.g. Full-Grain Leather)"
                        value={spec.value}
                        onChange={(e) => handleSpecChange(idx, 'value', e.target.value)}
                      />
                      <button
                        type="button"
                        className={styles.removeSpecBtn}
                        onClick={() => handleRemoveSpecRow(idx)}
                        title="Remove row"
                        aria-label="Remove specification row"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className={styles.modalFooter}>
          <button
            type="button"
            className={styles.cancelBtn}
            onClick={onClose}
          >
            Cancel
          </button>
          <button
            type="submit"
            className={styles.submitBtn}
            disabled={modalLoading}
          >
            {modalLoading
              ? 'Processing...'
              : modalMode === 'create'
              ? 'Create Product'
              : 'Save Changes'}
          </button>
        </div>
      </form>
    </div>
  );
}
