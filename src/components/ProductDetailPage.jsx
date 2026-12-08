import { useState } from "react";
import { enrichProduct } from "../utils/catalogLogic.js";

function ProductDetailPage({
  productId,
  products,
  categories,
  orders,
  user,
  draftItems,
  setDraftItems,
  onConfirm,
  onBack,
}) {
  const [variantId, setVariantId] = useState(null);
  const [quantity, setQuantity] = useState("1");
  const [fieldError, setFieldError] = useState("");

  const product = enrichProduct(
    products.find((item) => item.id === productId),
    categories,
    orders
  );
  const selectedVariant = product.variants.find((v) => v.id === variantId);
  const imgSrc = product.image ? product.image : "/picture.png";

  const handleVariantClick = (id) => {
    setVariantId(id);
    setQuantity("1");
    setFieldError("");
  };

  const handleQuantityChange = (event) => {
    const raw = event.target.value;
    if (!/^([1-9]\d*)?$/.test(raw)) {
      setFieldError("Введите целое положительное число.");
      return;
    }
    if (selectedVariant && Number(raw) > selectedVariant.quantity) {
      setFieldError(`Доступно не более ${selectedVariant.quantity} шт.`);
      return;
    }
    setFieldError("");
    setQuantity(raw);
  };

  const handleAddToDraft = () => {
    if (!selectedVariant || Number(quantity) < 1) {
      setFieldError("Выберите вариант и укажите количество больше нуля.");
      return;
    }
    setDraftItems([
      ...draftItems,
      {
        variant_id: selectedVariant.id,
        product_id: product.id,
        product_name: product.name,
        manufacturer_name: product.manufacturer_name,
        size: selectedVariant.size,
        quantity: Number(quantity),
        unit_price: product.discountedPrice,
      },
    ]);
    setQuantity("1");
  };

  const handleCancel = () => {
    setDraftItems([]);
    onBack();
  };

  return (
    <div>
      <div className="detail-grid">
        <img
          className="detail-image"
          src={imgSrc}
          alt={product.name}
          onError={(event) => {
            if (event.currentTarget.src.endsWith("/picture.png")) {
              return;
            }
            event.currentTarget.src = "/picture.png";
          }}
        />
        <div>
          <h2>
            {product.manufacturer_name} | {product.name}
          </h2>
          <p>Категория: {product.categoryName}</p>
          <p>Описание: {product.description}</p>
          <p>Состав: {product.composition}</p>
          <p>Количество: {product.stockLabel}</p>
          <p>
            {product.discountPercent > 0 && (
              <span className="price-old">{product.base_price} ₽ </span>
            )}
            <span className="price-current">{product.discountedPrice} ₽</span>
          </p>

          {user && (
            <div>
              <strong>Размер / вариант:</strong>
              <div className="size-buttons">
                {product.variants.map((variant) => (
                  <button
                    key={variant.id}
                    type="button"
                    className={
                      variant.id === variantId ? "size-btn active" : "size-btn"
                    }
                    disabled={variant.quantity <= 0}
                    onClick={() => handleVariantClick(variant.id)}
                  >
                    {variant.size} ({variant.quantity} шт.)
                  </button>
                ))}
              </div>
              <input
                className="input"
                style={{ maxWidth: 160 }}
                value={quantity}
                onChange={handleQuantityChange}
              />
              {fieldError && (
                <div className="field-hint" style={{ color: "var(--danger)" }}>
                  {fieldError}
                </div>
              )}
              <button
                type="button"
                className="btn btn-primary"
                style={{ marginTop: 12 }}
                onClick={handleAddToDraft}
              >
                Добавить в заказ
              </button>
            </div>
          )}
        </div>
      </div>

      {user && draftItems.length > 0 && (
        <div style={{ marginTop: 20 }}>
          <h3>Черновик заказа</h3>
          <ul>
            {draftItems.map((item, index) => (
              <li key={index}>
                {item.manufacturer_name} | {item.product_name}, {item.size} ×{" "}
                {item.quantity}
              </li>
            ))}
          </ul>
          <div style={{ display: "flex", gap: 8 }}>
            <button
              type="button"
              className="btn btn-primary"
              onClick={onConfirm}
            >
              Подтвердить заказ
            </button>
            <button type="button" className="btn" onClick={handleCancel}>
              Отказаться
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default ProductDetailPage;