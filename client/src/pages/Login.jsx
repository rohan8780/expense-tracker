import { useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";

const API_URL = import.meta.env.VITE_API_URL;

export default function Login() {
  const [isRegister, setIsRegister] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");

    try {
      if (isRegister) {
        await axios.post(`${API_URL}/auth/register`, {
          name,
          email,
          password,
        });
        setMessage("Account ban gaya! Ab login karein.");
        setIsRegister(false);
        setName("");
      } else {
        const res = await axios.post(`${API_URL}/auth/login`, {
          email,
          password,
        });
        localStorage.setItem("token", res.data.token);
        navigate("/"); // aapke dashboard route ke hisaab se adjust karein
      }
    } catch (err) {
      setError(err.response?.data?.message || "Kuch galat hua, dobara try karein.");
    }
  };

  return (
    <div style={{ maxWidth: "400px", margin: "50px auto", padding: "20px" }}>
      <h2>{isRegister ? "Create Account" : "Login"}</h2>

      {error && <p style={{ color: "red" }}>{error}</p>}
      {message && <p style={{ color: "green" }}>{message}</p>}

      <form onSubmit={handleSubmit}>
        {isRegister && (
          <input
            type="text"
            placeholder="Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
        )}
        <input
          type="email"
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
        <input
          type="password"
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
        <button type="submit">
          {isRegister ? "Sign Up" : "Login"}
        </button>
      </form>

      <p style={{ marginTop: "12px" }}>
        {isRegister ? "Pehle se account hai? " : "Naye user hain? "}
        <button
          type="button"
          onClick={() => {
            setIsRegister(!isRegister);
            setError("");
            setMessage("");
          }}
        >
          {isRegister ? "Login karein" : "Sign Up karein"}
        </button>
      </p>
    </div>
  );
}