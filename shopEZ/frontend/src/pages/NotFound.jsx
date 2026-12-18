import { Link } from "react-router-dom";
import "./Pages.css";

function NotFound() {
  return (
    <div className="page-container">
      <div className="page-card" style={{ textAlign: "center" }}>
        <h2>404: Page not found</h2>
        <p className="info-line">
          The page you are looking for does not exist.
        </p>
        <Link to="/" className="page-link">
          Go back home
        </Link>
      </div>
    </div>
  );
}

export default NotFound;