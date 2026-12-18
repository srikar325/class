import { createContext, useContext, useEffect, useState } from "react";
import { useAuth } from "./authContext.jsx";
import {
  getWishlist,
  addWishlistItem,
  removeWishlistItem,
} from "../services/WishListService.js";

const WishlistContext = createContext(null);

export function WishlistProvider({ children }) {
  const { user } = useAuth();
  const [products, setProducts] = useState([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!user) {
      setProducts([]);
      setReady(false);
      return;
    }

    let ignore = false;

    getWishlist()
      .then((data) => {
        if (!ignore) setProducts(data.products);
      })
      .catch(() => {})
      .finally(() => {
        if (!ignore) setReady(true);
      });

    return () => {
      ignore = true;
    };
  }, [user?.id]);

  const has = (productId) => products.some((p) => p._id === productId);

  // Adds the product if it is not saved, removes it if it is
  const toggle = async (productId) => {
    const data = has(productId)
      ? await removeWishlistItem(productId)
      : await addWishlistItem(productId);

    setProducts(data.products);
  };

  return (
    <WishlistContext.Provider value={{ products, ready, has, toggle }}>
      {children}
    </WishlistContext.Provider>
  );
}

export function useWishlist() {
  return useContext(WishlistContext);
}