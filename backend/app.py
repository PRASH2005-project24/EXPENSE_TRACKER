import os
import logging
from flask import Flask, request, jsonify
from flask_cors import CORS
import mysql.connector
from mysql.connector import pooling

# ─── Logging ─────────────────────────────────────────────
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s [%(levelname)s] %(message)s'
)
logger = logging.getLogger(__name__)

# ─── App Setup ───────────────────────────────────────────
app = Flask(__name__)

# CORS — allow the deployed frontend + localhost for dev
frontend_url = os.environ.get('FRONTEND_URL', 'http://localhost:3000')
CORS(app, origins=[frontend_url, 'http://localhost:3000', 'http://127.0.0.1:3000'])

# ─── Database Connection Pool ────────────────────────────
db_config = {
    'host': os.environ.get('DB_HOST', 'localhost'),
    'port': int(os.environ.get('DB_PORT', 3306)),
    'user': os.environ.get('DB_USER', 'root'),
    'password': os.environ.get('DB_PASSWORD', ''),
    'database': os.environ.get('DB_NAME', 'expense_tracker'),
}

try:
    pool = pooling.MySQLConnectionPool(
        pool_name="expense_pool",
        pool_size=5,
        pool_reset_session=True,
        **db_config
    )
    logger.info("✅ Database connection pool created successfully")
except Exception as e:
    logger.error(f"❌ Failed to create DB pool: {e}")
    pool = None


def get_db():
    """Get a connection from the pool."""
    if pool is None:
        raise Exception("Database pool is not initialized")
    return pool.get_connection()


# ─── Routes ──────────────────────────────────────────────

@app.route('/')
def home():
    return jsonify({"status": "ok", "message": "Expense Tracker API is running 🚀"})


@app.route('/health')
def health():
    """Health-check endpoint for Render."""
    try:
        conn = get_db()
        cursor = conn.cursor()
        cursor.execute("SELECT 1")
        cursor.fetchone()
        cursor.close()
        conn.close()
        return jsonify({"status": "healthy", "database": "connected"}), 200
    except Exception as e:
        logger.error(f"Health check failed: {e}")
        return jsonify({"status": "unhealthy", "error": str(e)}), 500


# ➕ Add Expense
@app.route('/add', methods=['POST'])
def add_expense():
    try:
        data = request.json
        if not data:
            return jsonify({"error": "No data provided"}), 400

        required = ['title', 'amount', 'category', 'date']
        for field in required:
            if field not in data or not data[field]:
                return jsonify({"error": f"'{field}' is required"}), 400

        conn = get_db()
        cursor = conn.cursor()
        query = "INSERT INTO expenses (title, amount, category, date) VALUES (%s, %s, %s, %s)"
        values = (data['title'], data['amount'], data['category'], data['date'])
        cursor.execute(query, values)
        conn.commit()
        cursor.close()
        conn.close()

        logger.info(f"Added expense: {data['title']} — ₹{data['amount']}")
        return jsonify({"message": "Expense added successfully!"}), 201

    except Exception as e:
        logger.error(f"Error adding expense: {e}")
        return jsonify({"error": "Failed to add expense"}), 500


# 📋 Get All Expenses
@app.route('/expenses', methods=['GET'])
def get_expenses():
    try:
        conn = get_db()
        cursor = conn.cursor(dictionary=True)
        cursor.execute("SELECT * FROM expenses ORDER BY date DESC")
        result = cursor.fetchall()
        cursor.close()
        conn.close()

        # Convert date/decimal types to JSON-serializable formats
        for row in result:
            if row.get('date'):
                row['date'] = str(row['date'])
            if row.get('amount'):
                row['amount'] = float(row['amount'])
            if row.get('created_at'):
                row['created_at'] = str(row['created_at'])

        return jsonify(result), 200

    except Exception as e:
        logger.error(f"Error fetching expenses: {e}")
        return jsonify({"error": "Failed to fetch expenses"}), 500


# ❌ Delete Expense
@app.route('/delete/<int:id>', methods=['DELETE'])
def delete_expense(id):
    try:
        conn = get_db()
        cursor = conn.cursor()
        cursor.execute("DELETE FROM expenses WHERE id=%s", (id,))
        if cursor.rowcount == 0:
            cursor.close()
            conn.close()
            return jsonify({"error": "Expense not found"}), 404
        conn.commit()
        cursor.close()
        conn.close()

        logger.info(f"Deleted expense ID: {id}")
        return jsonify({"message": "Deleted successfully!"}), 200

    except Exception as e:
        logger.error(f"Error deleting expense {id}: {e}")
        return jsonify({"error": "Failed to delete expense"}), 500


# ─── Error Handlers ──────────────────────────────────────

@app.errorhandler(404)
def not_found(e):
    return jsonify({"error": "Route not found"}), 404


@app.errorhandler(500)
def server_error(e):
    return jsonify({"error": "Internal server error"}), 500


# ─── Run ─────────────────────────────────────────────────
if __name__ == '__main__':
    port = int(os.environ.get('PORT', 5000))
    app.run(host='0.0.0.0', port=port)