import { Link } from "react-router-dom";
import "./Footer.css";

function Footer() {
  return (
    <footer className="footer">
      <div className="footer-inner">
        <div>
          <Link to="/" className="footer-logo">
            Shop<span>EZ</span>
          </Link>
          <p className="footer-tagline">Your One-Stop Destination</p>
        </div>

        <p className="footer-copy">
          © {new Date().getFullYear()} ShopEZ. All rights reserved.
        </p>
      </div>
    </footer>
  );
}

export default Footer;