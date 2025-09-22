from flask import Flask, request, jsonify
from flask_cors import CORS
import mysql.connector
from dotenv import load_dotenv
import os
from datetime import datetime

load_dotenv()

app = Flask(__name__)
CORS(app)

db_config = {
    'host': os.getenv('DB_HOST'),
    'user': os.getenv('DB_USER'),
    'password': os.getenv('DB_PASSWORD'),
    'database': os.getenv('DB_NAME')
}

def init_db():
    try:
        conn = mysql.connector.connect(**db_config)
        cursor = conn.cursor()
        cursor.execute('''
            CREATE TABLE IF NOT EXISTS charging_records (
                id INT AUTO_INCREMENT PRIMARY KEY,
                charging_amount FLOAT,
                charging_count INT,
                order_amount FLOAT,
                electricity_fee FLOAT,
                service_fee FLOAT,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        ''')
        conn.commit()
        cursor.close()
        conn.close()
        print("数据库表初始化成功")
    except Exception as e:
        print(f"数据库初始化失败: {str(e)}")

@app.route('/api/save', methods=['POST'])
def save_charging_data():
    try:
        data = request.json
        required_fields = ['charging_amount', 'charging_count', 'order_amount', 'electricity_fee', 'service_fee']
        for field in required_fields:
            if field not in data:
                return jsonify({'success': False, 'message': f'缺少必要字段: {field}'}), 400
        conn = mysql.connector.connect(**db_config)
        cursor = conn.cursor()
        query = '''
            INSERT INTO charging_records 
            (charging_amount, charging_count, order_amount, electricity_fee, service_fee)
            VALUES (%s, %s, %s, %s, %s)
        '''
        values = (
            data['charging_amount'],
            data['charging_count'],
            data['order_amount'],
            data['electricity_fee'],
            data['service_fee']
        )
        cursor.execute(query, values)
        conn.commit()
        cursor.close()
        conn.close()
        return jsonify({'success': True, 'message': '数据保存成功'})
    except Exception as e:
        return jsonify({'success': False, 'message': f'保存数据失败: {str(e)}'}), 500

@app.route('/api/records', methods=['GET'])
def get_records():
    try:
        conn = mysql.connector.connect(**db_config)
        cursor = conn.cursor(dictionary=True)
        cursor.execute('SELECT * FROM charging_records ORDER BY created_at DESC')
        records = cursor.fetchall()
        cursor.close()
        conn.close()
        return jsonify({'success': True, 'data': records})
    except Exception as e:
        return jsonify({'success': False, 'message': f'获取记录失败: {str(e)}'}), 500

if __name__ == '__main__':
    init_db()
    app.run(host='0.0.0.0', port=int(os.getenv('PORT'))) 