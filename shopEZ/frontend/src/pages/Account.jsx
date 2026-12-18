import { Link } from "react-router-dom";
import { useAuth } from "../context/authContext.jsx";
import "./Pages.css";

function Account() {
  const { user } = useAuth();

  return (
    <div className="page-container">
      <div className="page-card">
        <h2>Hello, {user.name}!</h2>

        <p className="info-line">
          <strong>Email:</strong> {user.email}
        </p>
        <p className="info-line">
          <strong>Role:</strong> {user.role}
        </p>

        {/* Only admins see this link */}
        {user.role === "admin" && (
          <Link to="/admin" className="page-link">
            Go to Admin Dashboard
          </Link>
        )}
      </div>
    </div>
  );
}

export default Account;