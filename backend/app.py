from flask import Flask, request, jsonify
from flask_cors import CORS
import mysql.connector

app = Flask(__name__)
CORS(app)

# 🔌 Connect to MySQL
db = mysql.connector.connect(
    host="localhost",
    user="root",
    password="PRASH2005",  # ⚠️ change this
    database="expense_tracker"
)

cursor = db.cursor(dictionary=True)

@app.route('/')
def home():
    return "Backend connected to DB!"

# ➕ Add Expense API
@app.route('/add', methods=['POST'])
def add_expense():
    data = request.json

    query = "INSERT INTO expenses (title, amount, category, date) VALUES (%s, %s, %s, %s)"
    values = (data['title'], data['amount'], data['category'], data['date'])

    cursor.execute(query, values)
    db.commit()

    return jsonify({"message": "Expense added successfully!"})

# 📋 Get All Expenses
@app.route('/expenses', methods=['GET'])
def get_expenses():
    cursor.execute("SELECT * FROM expenses")
    result = cursor.fetchall()
    return jsonify(result)

# ❌ Delete Expense
@app.route('/delete/<int:id>', methods=['DELETE'])
def delete_expense(id):
    cursor.execute("DELETE FROM expenses WHERE id=%s", (id,))
    db.commit()
    return jsonify({"message": "Deleted successfully!"})

if __name__ == '__main__':
    app.run(debug=True)