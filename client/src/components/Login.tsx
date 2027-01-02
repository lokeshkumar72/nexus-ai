import { useState, type FormEvent } from "react";
import { Eye, EyeOff } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import AuthFooter from "./AuthFooter";
import NexusLogo from "./NexusLogo";

interface LoginProps {
  onShowSignup: () => void;
}

export default function Login({ onShowSignup }: LoginProps) {
  const { login } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [error, setError] = useState("");
  const [infoMessage, setInfoMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setInfoMessage("");
    setIsSubmitting(true);

    try {
      await login(email.trim(), password, rememberMe);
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
        <div className="auth-brand-lockup">
          <div className="auth-logo">
            <NexusLogo />
          </div>
          <h2 className="brand-wordmark" aria-label="Nexus AI">
            <span>Nexus</span>
            <strong>AI</strong>
          </h2>
        </div>
        <h1>Welcome back</h1>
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
        <div className="password-input-wrap">
          <input
            id="login-password"
            type={showPassword ? "text" : "password"}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="Enter your password"
            required
          />
          <button
            className="password-toggle"
            type="button"
            aria-label={showPassword ? "Hide password" : "Show password"}
            aria-pressed={showPassword}
            onClick={() => setShowPassword((visible) => !visible)}
          >
            {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        </div>

        <div className="login-options">
          <label className="remember-me" htmlFor="remember-me">
            <input
              id="remember-me"
              type="checkbox"
              checked={rememberMe}
              onChange={(event) => setRememberMe(event.target.checked)}
            />
            <span>Remember me</span>
          </label>
          <button
            className="forgot-password"
            type="button"
            onClick={() => {
              setError("");
              setInfoMessage(
                "Password reset isn't available yet. Please contact your administrator."
              );
            }}
          >
            Forgot password?
          </button>
        </div>
        {infoMessage && (
          <div className="auth-info" role="status">
            {infoMessage}
          </div>
        )}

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
      <AuthFooter />
    </div>
  );
}
