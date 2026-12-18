import { createContext, useContext, useEffect, useState } from "react";
import { useAuth } from "./authContext.jsx";
import {
  getCart,
  addToCart,
  updateCartItem,
  removeCartItem,
} from "../services/cartService.js";

const CartContext = createContext(null);

const emptyCart = { items: [], subtotal: 0, count: 0 };

export function CartProvider({ children }) {
  const { user } = useAuth();
  const [cart, setCart] = useState(emptyCart);
  const [cartReady, setCartReady] = useState(false); // has the cart been loaded?

  // Load the cart when someone logs in, empty it when they log out
  useEffect(() => {
    if (!user) {
      setCart(emptyCart);
      setCartReady(false);
      return;
    }

    let ignore = false;

    getCart()
      .then((data) => {
        if (!ignore) setCart(data.cart);
      })
      .catch(() => {})
      .finally(() => {
        if (!ignore) setCartReady(true);
      });

    return () => {
      ignore = true;
    };
  }, [user?.id]);

  // These throw on failure, so the page that calls them can show the message
  const addItem = async (productId, quantity = 1) => {
    const data = await addToCart(productId, quantity);
    setCart(data.cart);
  };

  const updateItem = async (productId, quantity) => {
    const data = await updateCartItem(productId, quantity);
    setCart(data.cart);
  };

  const removeItem = async (productId) => {
    const data = await removeCartItem(productId);
    setCart(data.cart);
  };

  const refreshCart = async () => {
    try {
      const data = await getCart();
      setCart(data.cart);
    } catch {
      // ignore
    }
  };

  return (
    <CartContext.Provider
      value={{ cart, cartReady, addItem, updateItem, removeItem, refreshCart }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  return useContext(CartContext);
}