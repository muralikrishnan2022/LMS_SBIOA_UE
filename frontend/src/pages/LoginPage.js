
import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/UI';

export default function LoginPage() {

  const { login } = useAuth();
  const toast = useToast();

  const [loginForm, setLoginForm] = useState({
    userId: '',
    password: ''
  });

  const [loginLoading, setLoginLoading] = useState(false);
  const [loginError, setLoginError] = useState('');

  const handleLogin = async (e) => {

    e.preventDefault();

    setLoginError('');
    setLoginLoading(true);

    try {

      await login(loginForm.userId, loginForm.password);

      toast('Welcome back!', 'success');

    } catch (err) {

      setLoginError(err.message);

    } finally {

      setLoginLoading(false);

    }

  };

  return (
    <div className="login-page">

      <div className="login-card">

        <div className="login-logo">
          <h1>📚 SBIOA Unity Enclave</h1>
          <p>Library Management System</p>
        </div>

        <form onSubmit={handleLogin}>

          <div className="form-group">
            <label>User ID</label>
            <input
              type="text"
              value={loginForm.userId}
              onChange={e =>
                setLoginForm({ ...loginForm, userId: e.target.value })
              }
              placeholder="Example: A-203-MURALI"
              required
            />
          </div>

          <div className="form-group">
            <label>Password</label>
            <input
              type="password"
              value={loginForm.password}
              onChange={e =>
                setLoginForm({ ...loginForm, password: e.target.value })
              }
              placeholder="••••••••"
              required
            />
          </div>

          {loginError && (
            <div className="error-msg">
              ⚠️ {loginError}
            </div>
          )}

          <button
            className="btn btn-primary btn-full"
            type="submit"
            disabled={loginLoading}
          >
            {loginLoading ? 'Signing in...' : 'Sign In →'}
          </button>

          <p
            style={{
              textAlign: 'center',
              fontSize: 12.5,
              color: 'var(--text-muted)',
              marginTop: 14
            }}
          >
            Contact administrator if you don’t have an account.
          </p>

        </form>

      </div>

    </div>
  );
}
