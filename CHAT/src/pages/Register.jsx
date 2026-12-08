import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  FiArrowRight,
  FiArrowLeft,
  FiMessageSquare,
  FiCheck,
  FiEye,
  FiEyeOff,
} from "react-icons/fi";
import axios from "axios";
import Brand from "../components/Brand";
import { registerRoute } from "../utils/APIRoutes";

export default function Register() {
  const navigate = useNavigate();
  const [values, setValues] = useState({
    username: "",
    email: "",
    password: "",
    confirmPassword: "",
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const change = (event) =>
    setValues({ ...values, [event.target.name]: event.target.value });
  const submit = async (event) => {
    event.preventDefault();
    if (busy) return;
    if (values.password !== values.confirmPassword) {
      setError("Your passwords don’t match yet.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const { data } = await axios.post(registerRoute, {
        username: values.username.trim(),
        email: values.email.trim(),
        password: values.password,
      });
      if (!data.user?._id) throw new Error("Registration unsuccessful");
      localStorage.setItem("chat-app-user", JSON.stringify(data.user));
      navigate("/avatar");
    } catch (error) {
      setError(
        error.response?.data?.message ||
          "We couldn’t create your account. Please try again.",
      );
    } finally {
      setBusy(false);
    }
  };
  return (
    <main className="ksvid-ui onboarding">
      <section className="onboarding-story">
        <Brand />
        <div className="story-content">
          <div className="story-icon">
            <FiMessageSquare />
          </div>
          <span className="eyebrow">GOOD TOGETHER.</span>
          <h1>
            Your people.
            <br />
            Your stories.
            <br />
            <em>Your space.</em>
          </h1>
          <p>
            Big news or little moments.
            <br />
            There’s a conversation for all of it.
          </p>
          <div className="story-benefits">
            <span>
              <FiCheck /> Messages that bring you closer
            </span>
            <span>
              <FiCheck /> Voice and video, face to face
            </span>
            <span>
              <FiCheck /> Photos worth sharing
            </span>
          </div>
        </div>
        <span className="story-footer">
          A little closer. Every day. <span>✦</span>
        </span>
      </section>
      <section className="onboarding-form-panel">
        <Link className="back-link" to="/login">
          <FiArrowLeft /> Back to login
        </Link>
        <div className="onboarding-form">
          <span className="eyebrow">LET’S GET YOU SETTLED</span>
          <h2>Make yourself at home.</h2>
          <p>Create an account and find your people.</p>
          <form onSubmit={submit}>
            <label htmlFor="register-name">
              Username
              <input
                id="register-name"
                name="username"
                autoComplete="username"
                required
                minLength={3}
                maxLength={20}
                placeholder="How should we call you?"
                value={values.username}
                onChange={change}
                disabled={busy}
              />
            </label>
            <label htmlFor="register-email">
              Email address
              <input
                id="register-email"
                name="email"
                type="email"
                autoComplete="email"
                required
                placeholder="you@example.com"
                value={values.email}
                onChange={change}
                disabled={busy}
              />
            </label>
            <label htmlFor="register-password">
              Password
              <span className="password-field">
                <input
                  id="register-password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  required
                  minLength={6}
                  placeholder="At least 6 characters"
                  value={values.password}
                  onChange={change}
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
            <label htmlFor="register-confirm">
              Confirm password
              <input
                id="register-confirm"
                name="confirmPassword"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                required
                minLength={6}
                placeholder="One more time"
                value={values.confirmPassword}
                onChange={change}
                disabled={busy}
              />
            </label>
            {error && (
              <p className="form-error" role="alert">
                {error}
              </p>
            )}
            <button className="primary-button" disabled={busy} type="submit">
              {busy ? "Creating your space…" : "Create account"}
              <FiArrowRight />
            </button>
          </form>
          <p className="form-bottom-note">
            Already part of the conversation? <Link to="/login">Log in</Link>
          </p>
        </div>
        <span className="onboarding-footnote">
          A space for meaningful everyday connection.
        </span>
      </section>
    </main>
  );
}
