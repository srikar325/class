import { Navigate } from "react-router-dom";
import { useAuth } from "../context/authContext.jsx";

// Wrap a page in this to make it available only to logged-in users.
// Optional: allowedRoles={["admin"]} also limits it to those roles.
function ProtectedRoute({ children, allowedRoles }) {
  const { user, loading } = useAuth();

  // Still checking the saved token
  if (loading) {
    return <p style={{ padding: "40px", textAlign: "center" }}>Loading...</p>;
  }

  // Not logged in: go to the login page
  if (!user) {
    return <Navigate to="/login" replace />;
  }

  // Logged in, but the role is not allowed: go back to the account page
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to="/account" replace />;
  }

  // Allowed: show the page
  return children;
}

export default ProtectedRoute;