import React, { useState, useEffect } from "react";

export default function App() {
  const [coins, setCoins] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const FIVE_MONTHS = 150 * 24 * 60 * 60 * 1000; // 5 tháng

  async function fetchData() {
    setLoading(true);
    setError(null);
    try {
      // 1. Lấy danh sách symbol futures
      const infoRes = await fetch("https://fapi.binance.com/fapi/v1/exchangeInfo");
      const infoData = await infoRes.json();

      const now = Date.now();
      const newSymbols = infoData.symbols
        .filter(
          (s: any) =>
            s.contractType === "PERPETUAL" && now - s.onboardDate <= FIVE_MONTHS
        )
        .map((s: any) => s.symbol);

      // 2. Lấy dữ liệu nến 1 phút (15m ~ 16 nến)
      const results: any[] = [];
      for (const sym of newSymbols) {
        try {
          const url = `https://fapi.binance.com/fapi/v1/klines?symbol=${sym}&interval=1m&limit=16`;
          const res = await fetch(url);
          if (!res.ok) continue;
          const klines = await res.json();
          if (klines.length < 2) continue;

          const open = parseFloat(klines[0][1]);
          const close = parseFloat(klines[klines.length - 1][4]);
          const change = ((close - open) / open) * 100;

          results.push({ symbol: sym, open, close, change });
        } catch (e) {
          console.error("Err fetch", sym, e);
        }
      }

      // 3. Sort theo biến động tuyệt đối, lấy top 10
      results.sort((a, b) => Math.abs(b.change) - Math.abs(a.change));
      setCoins(results.slice(0, 10));
    } catch (err: any) {
      setError(err.message);
    }
    setLoading(false);
  }

  useEffect(() => {
    fetchData();
  }, []);

  return (
    <div style={{ padding: "20px", maxWidth: "800px", margin: "auto" }}>
      <h1 style={{ fontSize: "20px", fontWeight: "bold", marginBottom: "10px" }}>
        Top 10 coin futures mới (≤5 tháng) biến động mạnh nhất 15 phút
      </h1>
      <p style={{ fontSize: "13px", color: "#666", marginBottom: "15px" }}>
        Dữ liệu từ Binance Futures (klines 1m, 15 phút gần nhất)
      </p>

      <div style={{ marginBottom: "15px" }}>
        <button
          onClick={fetchData}
          style={{
            backgroundColor: "#06b6d4",
            border: "none",
            padding: "8px 12px",
            borderRadius: "4px",
            cursor: "pointer",
          }}
        >
          Reload ngay
        </button>
      </div>

      {error && (
        <div
          style={{
            backgroundColor: "#ffcccc",
            color: "#a00",
            padding: "8px",
            borderRadius: "4px",
            marginBottom: "10px",
          }}
        >
          {error}
        </div>
      )}

      {loading ? (
        <p style={{ color: "#666" }}>Đang tải dữ liệu...</p>
      ) : (
        <div style={{ overflowX: "auto" }}>
          <table
            style={{
              width: "100%",
              borderCollapse: "collapse",
              fontSize: "14px",
            }}
          >
            <thead>
              <tr style={{ backgroundColor: "#f0f0f0", textAlign: "left" }}>
                <th style={{ padding: "8px", border: "1px solid #ccc" }}>#</th>
                <th style={{ padding: "8px", border: "1px solid #ccc" }}>
                  Symbol
                </th>
                <th style={{ padding: "8px", border: "1px solid #ccc" }}>Open</th>
                <th style={{ padding: "8px", border: "1px solid #ccc" }}>
                  Close
                </th>
                <th style={{ padding: "8px", border: "1px solid #ccc" }}>
                  Biến động 15m
                </th>
              </tr>
            </thead>
            <tbody>
              {coins.map((c, i) => (
                <tr key={c.symbol}>
                  <td style={{ padding: "8px", border: "1px solid #ccc" }}>
                    {i + 1}
                  </td>
                  <td
                    style={{
                      padding: "8px",
                      border: "1px solid #ccc",
                      fontWeight: "bold",
                    }}
                  >
                    {c.symbol}
                  </td>
                  <td style={{ padding: "8px", border: "1px solid #ccc" }}>
                    {c.open.toFixed(4)}
                  </td>
                  <td style={{ padding: "8px", border: "1px solid #ccc" }}>
                    {c.close.toFixed(4)}
                  </td>
                  <td
                    style={{
                      padding: "8px",
                      border: "1px solid #ccc",
                      color: c.change >= 0 ? "green" : "red",
                      fontWeight: "bold",
                    }}
                  >
                    {c.change.toFixed(2)}%
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
