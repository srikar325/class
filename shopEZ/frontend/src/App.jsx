import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "./context/authContext.jsx";
import { CartProvider } from "./context/CartContext.jsx";
import { WishlistProvider } from "./context/WishlistContext.jsx";
import ProtectedRoute from "./components/ProtectedRoute.jsx";
import Layout from "./components/Layout.jsx";
import Home from "./pages/Home.jsx";
import Signup from "./pages/signup.jsx";
import Login from "./pages/login.jsx";
import Account from "./pages/Account.jsx";
import Products from "./pages/Products.jsx";
import ProductDetails from "./pages/ProductDetails.jsx";
import Cart from "./pages/Cart.jsx";
import Wishlist from "./pages/Wishlist.jsx";
import Checkout from "./pages/Checkout.jsx";
import OrderSuccess from "./pages/OrderSuccess.jsx";
import MyOrders from "./pages/MyOrders.jsx";
import OrderDetails from "./pages/OrderDetails.jsx";
import AdminDashboard from "./pages/AdminDashboard.jsx";
import AdminProducts from "./pages/AdminProducts.jsx";
import AdminProductForm from "./pages/AdminProductForm.jsx";
import AdminCategories from "./pages/AdminCategories.jsx";
import AdminOrders from "./pages/adminorders.jsx";
import NotFound from "./pages/NotFound.jsx";
import AdminDeliveryPartners from "./pages/AdminDeliveryPartners.jsx";
import "./App.css";

// Short helpers so the routes below stay easy to read
const loggedIn = (page) => <ProtectedRoute>{page}</ProtectedRoute>;

const adminOnly = (page) => (
  <ProtectedRoute allowedRoles={["admin"]}>{page}</ProtectedRoute>
);

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <CartProvider>
          <WishlistProvider>
            <Routes>
              {/* Full-screen pages (no navbar) */}
              <Route path="/signup" element={<Signup />} />
              <Route path="/login" element={<Login />} />

              {/* Pages with Navbar + Footer */}
              <Route element={<Layout />}>
                {/* Anyone */}
                <Route path="/" element={<Home />} />
                <Route path="/products" element={<Products />} />
                <Route path="/products/:id" element={<ProductDetails />} />

                {/* Logged-in users */}
                <Route path="/account" element={loggedIn(<Account />)} />
                <Route path="/cart" element={loggedIn(<Cart />)} />
                <Route path="/wishlist" element={loggedIn(<Wishlist />)} />
                <Route path="/checkout" element={loggedIn(<Checkout />)} />
                <Route path="/order-success/:id" element={loggedIn(<OrderSuccess />)} />
                <Route path="/orders" element={loggedIn(<MyOrders />)} />
                <Route path="/orders/:id" element={loggedIn(<OrderDetails />)} />

                {/* Admins only */}
                <Route path="/admin" element={adminOnly(<AdminDashboard />)} />
                <Route path="/admin/products" element={adminOnly(<AdminProducts />)} />
                <Route path="/admin/products/new" element={adminOnly(<AdminProductForm />)} />
                <Route path="/admin/products/:id/edit" element={adminOnly(<AdminProductForm />)} />
                <Route path="/admin/categories" element={adminOnly(<AdminCategories />)} />
                <Route path="/admin/orders" element={adminOnly(<AdminOrders />)} />
<Route path="/admin/delivery-partners" element={adminOnly(<AdminDeliveryPartners />)} />
                {/* Any address that does not exist (must stay last) */}
                <Route path="*" element={<NotFound />} />
              </Route>
            </Routes>
          </WishlistProvider>
        </CartProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;