import { useState } from "react";
import { useAuth } from "./context/AuthContext";
import Login from "./components/Login";
import Signup from "./components/Signup";
import ChatApp from "./ChatApp";

function App() {
  const { user, isAuthenticated, isLoading, logout } = useAuth();
  const [showSignup, setShowSignup] = useState(false);

  if (isLoading) {
    return <div className="auth-page">Loading Nexus AI...</div>;
  }

  if (!isAuthenticated || !user) {
    return showSignup ? (
      <Signup onShowLogin={() => setShowSignup(false)} />
    ) : (
      <Login onShowSignup={() => setShowSignup(true)} />
    );
  }

  return (
    <div className="app-shell">
      <div className="auth-user-bar">
        <span>Welcome, {user.name}</span>
        <button onClick={logout}>Log Out</button>
      </div>
      <ChatApp />
    </div>
  );
}

export default App;
