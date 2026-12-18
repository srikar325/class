import { Outlet } from "react-router-dom";
import Navbar from "./Navbar.jsx";
import Footer from "./Footer.jsx";
import "./Layout.css";

function Layout() {
  return (
    <div className="layout">
      <Navbar />

      <main className="layout-main">
        {/* The current page is shown here */}
        <Outlet />
      </main>

      <Footer />
    </div>
  );
}

export default Layout;