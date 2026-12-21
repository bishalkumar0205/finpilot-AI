import React, { useState } from "react";
import { registerUser } from "../services/api";

const Register = ({ onSwitchToLogin }) => {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState();

  async function handleRegister(event) {
    event.preventDefault();

    setError("");
    setSuccess("");

    if (!name.trim() || !email.trim() || !password) {
      setError("please fill in all fields.");
      return;
    }

    if (password.length < 8) {
      setError("Password must contain at least 9 character.");
      return;
    }

    try {
      setLoading(true);
      const response = await registerUser({
        name: name.trim(),
        email: email.trim(),
        password: password
      });

      if (response.data.success) {
        setSuccess("Account create successfully. Please Login.");
        setName("");
        setEmail("");
        setPassword("");
      }
    } catch (error) {
      console.error("REGISTRATION ERROR:", error);

      if (error.response) {
        console.log("SERVER STATUS:", error.response.status);
        console.log("SERVER MESSAGE:", error.response.data);

        setError(
          error.response.data?.message ||
            "Registration failed. Please try again.",
        );
      } else if (error.request) {
        setError("Server is not responding. Please try again.");
      } else {
        setError(error.message || "Something went wrong.");
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="login-container">
      <div className="login-card">
        <h1>FinPilot AI</h1>

        <p>Create your account to get started.</p>

        {error && <p className="login-error">{error}</p>}

        {success && <p className="login-success">{success}</p>}

        <form onSubmit={handleRegister}>
          <input
            type="text"
            placeholder="Enter your full name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            required
          />

          <input
            type="email"
            placeholder="Enter your email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />

          <input
            type="password"
            placeholder="Create a password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
          />

          <button type="submit" disabled={loading}>
            {loading ? "Creating Account..." : "Register"}
          </button>
        </form>

        <p>
          Already have an account?{" "}
          <button type="button" onClick={onSwitchToLogin}>
            Login
          </button>
        </p>
      </div>
    </div>
  );
};

export default Register;
