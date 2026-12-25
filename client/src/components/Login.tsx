import { useState, type FormEvent } from "react";
import { useAuth } from "../context/AuthContext";

interface LoginProps {
  onShowSignup: () => void;
}

export default function Login({ onShowSignup }: LoginProps) {
  const { login } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setIsSubmitting(true);

    try {
      await login(email.trim(), password);
    } catch (error) {
      setError(
        error instanceof Error ? error.message : "Unable to log in."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <form className="auth-card" onSubmit={handleSubmit}>
        <h1>Welcome to Nexus AI</h1>
        <p>Log in to continue your conversations.</p>

        {error && <div className="auth-error">{error}</div>}

        <label htmlFor="login-email">Email</label>
        <input
          id="login-email"
          type="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder="Enter your email"
          required
        />

        <label htmlFor="login-password">Password</label>
        <input
          id="login-password"
          type="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          placeholder="Enter your password"
          required
        />

        <button type="submit" disabled={isSubmitting}>
          {isSubmitting ? "Logging in..." : "Log In"}
        </button>

        <p>
          Don't have an account?{" "}
          <button type="button" onClick={onShowSignup}>
            Sign Up
          </button>
        </p>
      </form>
    </div>
  );
}
