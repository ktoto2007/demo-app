import { useState } from "react";

function OrdersPage({
  user,
  orders,
  setOrders,
  products,
  setProducts,
  onSelectProduct,
}) {
  const [search, setSearch] = useState("");
  const isAdmin = user.role_code === "admin";

  const foundProducts = products.filter((item) =>
    item.name.toLowerCase().includes(search.trim().toLowerCase())
  );

  // Возврат количества в остатки каталога
  const returnToStock = (items) => {
    setProducts(
      products.map((product) => ({
        ...product,
        variants: product.variants.map((variant) => {
          const item = items.find((i) => i.variant_id === variant.id);
          return item
            ? { ...variant, quantity: variant.quantity + item.quantity }
            : variant;
        }),
      }))
    );
  };

  const handleDeleteOrder = (order) => {
    if (!window.confirm(`Удалить заказ №${order.id}?`)) {
      return;
    }
    returnToStock(order.items);
    setOrders(orders.filter((o) => o.id !== order.id));
  };

  const handleDeleteItem = (order, item) => {
    if (!window.confirm("Удалить позицию? Операция необратима.")) {
      return;
    }
    returnToStock([item]);
    setOrders(
      orders.map((o) =>
        o.id === order.id
          ? { ...o, items: o.items.filter((i) => i.id !== item.id) }
          : o
      )
    );
  };

  const handleDateChange = (order, newDate) => {
    setOrders(
      orders.map((o) => (o.id === order.id ? { ...o, order_date: newDate } : o))
    );
  };

  return (
    <div>
      <h3>Новый заказ</h3>
      <input
        className="input"
        value={search}
        onChange={(event) => setSearch(event.target.value)}
        placeholder="Поиск товара по наименованию..."
      />
      <ul>
        {foundProducts.map((item) => (
          <li key={item.id}>
            {item.manufacturer_name} | {item.name}{" "}
            <button
              type="button"
              className="btn"
              onClick={() => onSelectProduct(item.id)}
            >
              Выбрать
            </button>
          </li>
        ))}
      </ul>

      <h3>Список заказов</h3>
      {orders.map((order) => {
        const total = order.items.reduce(
          (sum, item) => sum + item.quantity * item.unit_price,
          0
        );

        return (
          <div key={order.id} style={{ marginBottom: 24 }}>
            <p>
              <strong>Заказ №{order.id}</strong>, {order.client_full_name}, дата:{" "}
              {isAdmin ? (
                <input
                  type="date"
                  value={order.order_date}
                  onChange={(event) =>
                    handleDateChange(order, event.target.value)
                  }
                />
              ) : (
                order.order_date
              )}
              , итого: {total} ₽{" "}
              <button
                type="button"
                className="btn btn-danger"
                onClick={() => handleDeleteOrder(order)}
              >
                Удалить заказ
              </button>
            </p>
            <table className="table">
              <thead>
                <tr>
                  <th>Модель</th>
                  <th>Параметр</th>
                  <th>Кол-во</th>
                  <th>Цена за ед.</th>
                  {isAdmin && <th></th>}
                </tr>
              </thead>
              <tbody>
                {order.items.map((item) => (
                  <tr key={item.id}>
                    <td>
                      {item.manufacturer_name} | {item.product_name}
                    </td>
                    <td>{item.size}</td>
                    <td>{item.quantity}</td>
                    <td>{item.unit_price} ₽</td>
                    {isAdmin && (
                      <td>
                        <button
                          type="button"
                          className="btn btn-danger"
                          onClick={() => handleDeleteItem(order, item)}
                        >
                          Удалить позицию
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
      })}
    </div>
  );
}

export default OrdersPage;