import React, { useState } from "react";
import { loginUser } from "../services/api";

const Login = ({ onLoginSuccess, onSwitchToRegister }) => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleLogin(event) {
    event.preventDefault();

    setError("");

    if (!email.trim() || !password) {
      setError("Please enter email and Password.");
      return;
    }
    try {
      setLoading(true);

      const response = await loginUser({
        email: email.trim(),
        password: password,
      });
      if (response.data.success && response.data.token) {
        localStorage.setItem("finpilot_token", response.data.token);
        localStorage.setItem(
          "finpilot_user",
          JSON.stringify(response.data.user),
        );
        onLoginSuccess(response.data.user);
      } else {
        setError("Login failed. please try again.");
      }
    } catch (error) {
      console.error("Login ERROR:", error);

      setError(
        error.response?.data?.message || "unable to login. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  }
  return (
    <div className="login-container">
      <div className="login-card">
        <h1>FinPilot AI</h1>
        <p>welcome back! Please login to continue.</p>

        {error && <p className="login-error">{error}</p>}

        <form onSubmit={handleLogin}>
          <input
            type="email"
            placeholder="Enter your email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />

          <input
            type="password"
            placeholder="enter your password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
          />

          <button type="submit" disabled={loading}>
            {loading ? "Logging in..." : "login"}
          </button>
        </form>

        <p>
          Don't have an account?{" "}
          <button type="button" onClick={onSwitchToRegister}>
            Register
          </button>
        </p>
      </div>
    </div>
  );
};

export default Login;
