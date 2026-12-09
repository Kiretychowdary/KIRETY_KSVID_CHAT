import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { FiArrowRight, FiCheck, FiEye, FiEyeOff, FiMessageCircle } from "react-icons/fi";
import axios from "axios";
import Brand from "../components/Brand";
import { loginRoute } from "../utils/APIRoutes";

export default function Login() {
  const navigate = useNavigate();
  const [values, setValues] = useState({ username: "", password: "" });
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const submit = async (event) => {
    event.preventDefault();
    if (busy) return;
    if (!values.username.trim()) {
      setError("Enter your username to continue.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const { data } = await axios.post(loginRoute, {
        username: values.username.trim(),
        password: values.password,
      });
      if (!data.user_data?._id || !data.user_data?.token) {
        throw new Error("Sign in was unsuccessful. Please try again.");
      }
      localStorage.setItem("chat-app-user", JSON.stringify(data.user_data));
      navigate("/chat", { replace: true });
    } catch (requestError) {
      setError(
        requestError.response?.data?.message ||
          requestError.message ||
          "Could not sign in. Please try again.",
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="ksvid-ui onboarding login-page">
      <section className="onboarding-story">
        <Brand />
        <div className="story-content">
          <div className="story-icon"><FiMessageCircle /></div>
          <span className="eyebrow">PICK UP WHERE YOU LEFT OFF</span>
          <h1>Good to have<br />you <em>back.</em></h1>
          <p>Your conversations, your people, and the moments you share are waiting here.</p>
          <div className="story-benefits">
            <span><FiCheck /> Stay close with messages and groups</span>
            <span><FiCheck /> Meet face to face with video calls</span>
            <span><FiCheck /> Keep every photo and moment together</span>
          </div>
        </div>
        <span className="story-footer">A little closer. Every day. <span>✦</span></span>
      </section>
      <section className="onboarding-form-panel">
        <Link className="back-link" to="/register">New to KSVID? Create an account <FiArrowRight /></Link>
        <div className="onboarding-form">
          <span className="eyebrow">WELCOME BACK</span>
          <h2>Let’s get you connected.</h2>
          <p>Sign in to continue your conversations.</p>
          <form onSubmit={submit}>
            <label htmlFor="login-username">
              Username
              <input
                id="login-username"
                name="username"
                type="text"
                autoComplete="username"
                required
                placeholder="Your username"
                value={values.username}
                onChange={(event) => setValues({ ...values, username: event.target.value })}
                disabled={busy}
              />
            </label>
            <label htmlFor="login-password">
              Password
              <span className="password-field">
                <input
                  id="login-password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  required
                  minLength={6}
                  placeholder="Your password"
                  value={values.password}
                  onChange={(event) => setValues({ ...values, password: event.target.value })}
                  disabled={busy}
                />
                <button
                  type="button"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? <FiEyeOff /> : <FiEye />}
                </button>
              </span>
            </label>
            {error && <p className="form-error" role="alert">{error}</p>}
            <button className="primary-button" type="submit" disabled={busy}>
              {busy ? "Signing in…" : "Sign in"} <FiArrowRight />
            </button>
          </form>
          <p className="form-bottom-note">New here? <Link to="/register">Create your account</Link></p>
        </div>
        <span className="onboarding-footnote">Your conversations start here.</span>
      </section>
    </main>
  );
}
