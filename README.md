### 1. 安装 Python 依赖
```bash
cd python_server
pip install -r requirements.txt
```

### 2. 配置数据库
1. 创建 MySQL 数据库：
```sql
CREATE DATABASE charging_data;
```

2. 配置环境变量（修改 `.env` 文件）：
```env
DB_HOST=localhost
DB_USER=your_username
DB_PASSWORD=your_password
DB_NAME=charging_data
PORT=5000
```

### 3. 启动服务
```bash
python app.py
```

### 4. 安装 Chrome 扩展
1. 打开 Chrome 浏览器
2. 访问 `chrome://extensions/`
3. 开启右上角的"开发者模式"
4. 点击"加载已解压的扩展程序"
5. 选择 `extension` 目录
