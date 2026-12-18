# IEEE 802.11 CSMA/CA Interactive Network Simulator

Interactive web application built with **React**, **Vite**, **Tailwind CSS**, **Recharts**, and **Mermaid** to visualize and analyze the **CSMA/CA (Carrier Sense Multiple Access with Collision Avoidance)** MAC protocol in real time.

*(Ứng dụng web mô phỏng trực quan giao thức truy nhập kênh truyền IEEE 802.11 CSMA/CA, minh họa cơ chế DIFS/SIFS/ACK, backoff lũy thừa nhị phân và theo dõi Goodput / Collision Rate theo thời gian thực.)*

---

## Protocol Parameters & Simulation Model

Core MAC timing and contention parameters implemented in the simulator (see [CSMA_CA_Simulation_Logic.md](CSMA_CA_Simulation_Logic.md) for full equations):

| Parameter | Value / Formula | Description |
| :--- | :--- | :--- |
| `DIFS_DURATION` | `3 ticks` | Distributed Inter-Frame Space before channel contention |
| `SIFS_DURATION` | `1 tick` | Short Inter-Frame Space before `ACK` |
| `ACK_DURATION` | `2 ticks` | Acknowledgement frame duration |
| `CW_MIN` / `CW_MAX` | `8` / `64` | Binary exponential backoff contention window bounds |
| `PACKET_GEN_PROB` | `0.015` | Per-tick packet arrival probability |
| Packet Sizes | `100, 500, 1000, 2000, 10000` bytes | `DATA_DURATION = floor(packetBytes / 100)` ticks |
| `TICK_TIME_SEC` | `9e-6 s` (`9 µs`) | Simulated slot duration |

### Key Performance Metrics
- **Sliding-Window Goodput (Mbps):** Computed over the latest `W = 50` ticks (`GOODPUT_WINDOW_TICKS`):
  $$\text{Goodput (Mbps)} = \frac{\text{successful\_packets\_window} \times \text{packetSize (bytes)} \times 8}{W \times 9 \times 10^{-6} \times 10^{6}}$$
- **Collision Rate:** Tracks channel contention and collision events as station count and packet sizes scale.

---

## Tech Stack

- **Frontend:** React 18, Vite 8, Tailwind CSS 3
- **Visualization:** Recharts (real-time Goodput & Collision charts), Mermaid (protocol state & sequence diagrams), Lucide Icons

---

## Quick Start

```bash
npm install
npm run dev
```

To build for production:

```bash
npm run build
```
