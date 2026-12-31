# fintrack-vn

## Quy tắc dùng chung với MoneyNote
Hai app đọc và ghi chung một sổ trên Firestore, nên:

- **Không đổi dạng lưu sổ** (`payload`, `_seq`, `_deviceId`, `_app`) nếu MoneyNote chưa đọc được dạng mới.
- **Số liệu thẻ, trả góp, phí** phải tính giống `moneynote-core.js` của MoneyNote. Mọi màn hình đọc từ `cardStmtClosed` và `cardDebtInfo`, không viết công thức riêng.
- **Trường do MoneyNote quản lý** (`FT_OWN`: phí, lãi, `startStmt`, `stmtOverride`…): khi gộp, lấy giá trị trên máy chủ. Không viết đoạn tự sửa dữ liệu đè lên các trường này.
- **Tên danh mục và hạn mức theo danh mục** (`db.catBudgets`) nằm trong `fintrack-rules.js`. MoneyNote đổi thì sửa theo.

## Khi sửa code
- Sửa giống nhau ở `fintrack-vn.html` và `fintrack-desktop.html`.
- Tăng `CACHE` trong `sw.js` và số `?v=` của các tệp `.js`.
- Chạy `NODE_PATH=$(npm root -g) node tests/regression.js` (thêm tên bài, cách nhau dấu phẩy, để chạy riêng).
