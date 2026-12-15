import React, { useState } from "react";
import { userAPI } from "../../services/api";
import PasswordInput from "./PasswordInput";
import styles from "./AuthStyles.module.css";

const GMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@gmail\.com$/i;

const RegisterPage = React.memo(
  ({ onBack, onLoginClick, onRegisterSuccess }) => {
    const [username, setUsername] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e) => {
      e.preventDefault();
      setError("");

      const cleanUsername = username.trim();
      const cleanEmail = email.trim().toLowerCase();

      if (cleanUsername.length < 3 || cleanUsername.length > 20) {
        setError("Username must be between 3 and 20 characters");
        return;
      }

      if (!GMAIL_REGEX.test(cleanEmail)) {
        setError("Please enter a valid @gmail.com address");
        return;
      }

      if (password !== confirmPassword) {
        setError("Passwords do not match");
        return;
      }

      setLoading(true);
      try {
        const userData = await userAPI.register(cleanUsername, cleanEmail, password);
        onRegisterSuccess(userData);
      } catch (err) {
        setError(err.message || "Failed to register");
      } finally {
        setLoading(false);
      }
    };

    return (
      <div className={styles.authContainer}>
        <div className={styles.authCard}>
          <h2 className={styles.title}>Create Account</h2>
          <p className={styles.subtitle}>Sign up to track your statistics!</p>

          {error && <div className={styles.errorAlert}>{error}</div>}

          <form onSubmit={handleSubmit} className={styles.form}>
            <div className={styles.inputGroup}>
              <label>Username</label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
              />
            </div>

            <div className={styles.inputGroup}>
              <label>Gmail</label>
              <input
                type="email"
                placeholder="name@gmail.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div className={styles.inputGroup}>
              <label>Password</label>
              <PasswordInput
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                autoComplete="new-password"
              />
            </div>

            <div className={styles.inputGroup}>
              <label>Confirm Password</label>
              <PasswordInput
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
                autoComplete="new-password"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className={styles.primaryBtn}
            >
              {loading ? "Registering..." : "Sign Up"}
            </button>
          </form>

          <div className={styles.footerLinks}>
            <button className={styles.textBtn} onClick={onLoginClick}>
              Already have an account? <b>Login</b>
            </button>
            <button className={styles.textBtn} onClick={onBack}>
              Back to Game
            </button>
          </div>
        </div>
      </div>
    );
  },
);

export default RegisterPage;
