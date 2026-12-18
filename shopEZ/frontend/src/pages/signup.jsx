import { useState } from "react";
import { Link } from "react-router-dom";
import { signupUser } from "../services/authServices.js";
import "./Auth.css";

function Signup() {
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
  });

  // Error messages for each field (from our checks)
  const [errors, setErrors] = useState({});

  // Message from the server (success or failure)
  const [serverError, setServerError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  // True while we wait for the server to reply
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const validate = () => {
    const newErrors = {};

    if (formData.name.trim().length < 2) {
      newErrors.name = "Name must be at least 2 characters";
    }

    if (!/^\S+@\S+\.\S+$/.test(formData.email)) {
      newErrors.email = "Please enter a valid email address";
    }

    if (formData.password.length < 6) {
      newErrors.password = "Password must be at least 6 characters";
    }

    if (formData.confirmPassword !== formData.password) {
      newErrors.confirmPassword = "Passwords do not match";
    }

    return newErrors;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Clear old messages
    setServerError("");
    setSuccessMessage("");

    const newErrors = validate();
    setErrors(newErrors);

    // Stop here if the form has mistakes
    if (Object.keys(newErrors).length > 0) {
      return;
    }

    try {
      setLoading(true);

      // Send only what the backend needs (not confirmPassword)
      const data = await signupUser({
        name: formData.name.trim(),
        email: formData.email.trim(),
        password: formData.password,
      });

      setSuccessMessage(data.message);

      // Empty the form after success
      setFormData({ name: "", email: "", password: "", confirmPassword: "" });
    } catch (error) {
      if (error.response) {
        // The server replied with an error (400, 409, 500...)
        setServerError(error.response.data.message);
      } else {
        // The server did not reply at all
        setServerError("Cannot reach the server. Is the backend running?");
      }
    } finally {
      // Runs after success or failure
      setLoading(false);
    }
  };

  return (
    <div className="signup-page">
      <form className="signup-form" onSubmit={handleSubmit} noValidate>
        <h2>Create your ShopEZ account</h2>

        {serverError && <p className="server-error">{serverError}</p>}
        {successMessage && <p className="success">{successMessage}</p>}

        <label htmlFor="name">Name</label>
        <input
          type="text"
          id="name"
          name="name"
          value={formData.name}
          onChange={handleChange}
          placeholder="Your full name"
        />
        {errors.name && <p className="error">{errors.name}</p>}

        <label htmlFor="email">Email</label>
        <input
          type="email"
          id="email"
          name="email"
          value={formData.email}
          onChange={handleChange}
          placeholder="you@example.com"
        />
        {errors.email && <p className="error">{errors.email}</p>}

        <label htmlFor="password">Password</label>
        <input
          type="password"
          id="password"
          name="password"
          value={formData.password}
          onChange={handleChange}
          placeholder="At least 6 characters"
        />
        {errors.password && <p className="error">{errors.password}</p>}

        <label htmlFor="confirmPassword">Confirm password</label>
        <input
          type="password"
          id="confirmPassword"
          name="confirmPassword"
          value={formData.confirmPassword}
          onChange={handleChange}
          placeholder="Type the password again"
        />
        {errors.confirmPassword && (
          <p className="error">{errors.confirmPassword}</p>
        )}

        <button type="submit" disabled={loading}>
          {loading ? "Creating account..." : "Sign up"}
        </button>

        <p className="switch-text">
          Already have an account? <Link to="/login">Log in</Link>
        </p>
      </form>
    </div>
  );
}

export default Signup;