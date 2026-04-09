/**
 * App.tsx - Root component with React Router configuration.
 */
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Dashboard from "./pages/Dashboard";
import CoinDetail from "./pages/CoinDetail";

function App() {
  return (
    <>
      {/* Background blobs for glassmorphism refraction */}
      <div className="bg-blob blob-blue"></div>
      <div className="bg-blob blob-cyan"></div>

      <BrowserRouter>
        <Routes>
          <Route path="/"              element={<Dashboard />} />
          <Route path="/coin/:symbol" element={<CoinDetail />} />
        </Routes>
      </BrowserRouter>
    </>
  );
}

export default App;
