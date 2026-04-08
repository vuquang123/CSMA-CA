# CSMA/CA Simulation Logic - Ghi chú công thức

Tài liệu này tập trung vào các công thức được dùng để tính biểu đồ và chỉ số trong phiên bản hiện tại của đồ án.

## 1) Các biến và tham số chính

- DIFS_DURATION = 3 tick
- SIFS_DURATION = 1 tick
- ACK_DURATION = 2 tick
- CW_MIN = 8
- CW_MAX = 64
- PACKET_GEN_PROB = 0.015
- Kích thước gói cho phép: 100, 500, 1000, 2000, 10000 bytes

Thời gian DATA theo kích thước gói:

DATA_DURATION(packetBytes) = floor(packetBytes / 100)

Ví dụ:

- 100 bytes -> 1 tick
- 500 bytes -> 5 ticks
- 2000 bytes -> 20 ticks

## 2) Công thức cho biểu đồ Goodput (chart 1)

Chart 1 hiển thị Goodput, không còn là tổng packet thành công tích lũy.

### 2.1 Công thức tổng quát

Goodput = (successful_packets_window * packet_size_bits) / window_time

Trong đó:

- successful_packets_window: số packet thành công trong cửa sổ W tick gần nhất
- packet_size_bits = packetSize(bytes) * 8
- window_time = W * TICK_TIME_SEC

### 2.2 Công thức theo code hiện tại

- W = GOODPUT_WINDOW_TICKS = 50
- TICK_TIME_SEC = 9e-6

Nên:

goodput_Mbps = (successful_packets_window * packetSize * 8) / (W * 9e-6 * 1e6)

Vì chart hiển thị Mbps, kết quả được chia cho 1e6.

### 2.3 Cách lấy successful_packets_window

Tại tick t:

- curTotalSuccess = tổng success đến tick t
- baseSuccess = tổng success tại tick (t - W)

successful_packets_window = curTotalSuccess - baseSuccess

## 3) Công thức cho biểu đồ Collision Rate (chart 2)

Collision Rate (%) = totalCollisions / (totalCollisions + totalSuccess) * 100

Xử lý biên:

- Nếu mẫu số = 0 thì Rate = 0

Ý nghĩa:

- totalCollisions là số sự kiện va chạm cấp kênh
- Một sự kiện có thể liên quan nhiều node, nhưng vẫn tính 1 lần va chạm kênh

## 4) Biểu đồ Backoff Distribution (chart 3)

Không phải công thức liên tục, mà là tần suất đếm.

Mỗi khi node vào trạng thái BACKOFF với CW hiện tại:

backoffData[CW] = backoffData[CW] + 1

Chart cột hiển thị:

- Trục X: giá trị CW (VD: CW 8, CW 16, ...)
- Trục Y: số lần CW đó được sử dụng để backoff

## 5) Các chỉ số trên dashboard

### 5.1 Success

Tăng 1 khi kênh đi qua chuỗi thành công:

DATA -> SIFS -> ACK -> IDLE

### 5.2 Collisions

Tăng 1 khi trong cùng 1 tick có >= 2 node cùng đủ điều kiện truyền

### 5.3 Rate

Dùng cùng công thức với chart Collision Rate:

Rate = totalCollisions / (totalCollisions + totalSuccess) * 100

## 6) Công thức và logic cho biểu đồ so sánh hiệu suất inline

Biểu đồ so sánh inline vẽ Utility theo N cho 5 strategy.

### 6.1 Utility

Utility = good_time / total_time

Trong hàm mô phỏng Matlab-like:

- packet_time = packetSizeBits / dataRate
- dataRate = 6e6 bps
- packetSizeBits = packetBytes * 8
- slot_size = 9e-6 s

Mỗi vòng lặp:

- Nếu không collision: good_time += packet_time
- total_time += packet_time

Cuối cùng:

utility = good_time / total_time

### 6.2 Trung bình theo trial

Mỗi điểm N và mỗi strategy chạy nhiều trial (mặc định 3):

utility_avg(N, strategy) = (1/K) * sum(utility_trial_i)

với K = 3

### 6.3 Vẽ dần theo tick real-time

Không tính 1 lần cho hết N, mà vẽ dần:

- Cứ 1 tick real-time thêm 1 điểm N
- N chạy từ 1 đến 200

### 6.4 Giải thích các đường Strategy trên biểu đồ

Mỗi đường Strategy là utility trung bình theo N của một cách cập nhật CW khác nhau.

#### Strategy 1 - BEB (Standard)

- Cơ chế:
  - Collision: CW = 2 * CW
  - Success: CW về CW_min
- Trực giác:
  - Giảm va chạm tốt khi tải tăng vì CW mở rộng nhanh.
  - Nhưng có thể tăng thời gian chờ sau các pha collision.
- Đường biểu đồ thường:
  - Khá ổn định ở N thấp-trung bình.
  - Giảm dần khi N rất lớn.

#### Strategy 2 - Conservative

- Cơ chế:
  - CW_min lớn hơn (64), CW_max lớn hơn (2048), kiểu BEB.
- Trực giác:
  - Ít va chạm hơn từ đầu do cửa sổ chờ lớn.
  - Đổi lại có nhiều idle/backoff time, đặc biệt khi N chưa cao.
- Đường biểu đồ thường:
  - Có thể thấp hơn ở N nhỏ.
  - Ổn định hơn một số strategy hung hăng khi N tăng.

#### Strategy 3 - Fixed CW (32)

- Cơ chế:
  - CW cố định = 32, không đổi theo collision/success.
- Trực giác:
  - Đơn giản, dễ dự đoán, không bị "vỡ to" CW.
  - Nhưng thiếu linh hoạt khi tải thay đổi mạnh.
- Đường biểu đồ thường:
  - Tốt ở vùng tải vừa.
  - Có thể xuống nhanh khi N rất cao do không mở rộng CW để tránh va chạm.

#### Strategy 4 - Linear Backoff

- Cơ chế:
  - Collision: CW tăng tuyến tính (CW = CW + CW_min)
  - Success: CW reset về CW_min
- Trực giác:
  - Mềm hơn BEB (không tăng gấp đôi).
  - Tốc độ giảm collision chậm hơn ở tải cao.
- Đường biểu đồ thường:
  - Trung dung ở N vừa.
  - Ở N cao có thể thua BEB vì CW mở rộng chưa đủ nhanh.

#### Strategy 5 - Aggressive

- Cơ chế:
  - CW_min nhỏ (8), CW_max nhỏ hơn (128), kiểu BEB.
- Trực giác:
  - Tranh kênh nhanh, latency thấp khi ít node.
  - Dễ va chạm khi N tăng nhanh.
- Đường biểu đồ thường:
  - Rất tốt ở N thấp.
  - Giảm nhanh hơn strategy "bảo thủ" khi N cao.

#### Cách đọc và so sánh 5 đường

- Ở N thấp:
  - Strategy hung hăng thường cao hơn do ít chờ đợi.
- Ở N cao:
  - Strategy có cơ chế mở rộng CW hợp lý thường bền hơn.
- Nếu 2 đường cắt nhau:
  - Do điểm cân bằng giữa "giảm va chạm" và "giảm chờ đợi" thay đổi theo N.

## 7) Công thức random backoff trong simulation real-time

Khi node vào BACKOFF:

backoff_timer = floor(rand() * CW)

Node tranh quyền truyền khi:

backoff_timer < 0

Cập nhật CW khi collision (real-time):

CW_new = min(CW_old * 2, CW_MAX)

Reset CW khi success (real-time):

CW_new = CW_MIN

## 8) Payload và bytes

Payload được tạo đúng theo packet size đã chọn.

Nếu packetSize = B bytes:

- Sinh B byte ngẫu nhiên
- Mỗi byte đổi sang 2 ký tự hex
- Payload string có dạng: 0x + 2*B ký tự hex

Số byte payload được lưu riêng trong trường payloadBytes để đối chiếu trên bảng evidence.

## 9) Tóm tắt liên hệ giữa các biểu đồ

- Goodput tăng khi success trong cửa sổ W tick tăng
- Collision Rate tăng khi va chạm chiếm tỉ lệ cao hơn trong tổng lần truyền
- Backoff Distribution cho thấy hệ quả tranh chấp: CW lớn xuất hiện nhiều thường đi kèm collision cao

Do đó 3 biểu đồ real-time bổ trợ nhau theo chuỗi nhân quả:

Collision/Backoff -> ảnh hưởng success packets -> ảnh hưởng Goodput
