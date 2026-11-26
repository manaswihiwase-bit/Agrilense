
import os
import sqlite3
import psycopg2

DATABASE_URL = os.environ.get("DATABASE_URL")


def get_connection():
    if DATABASE_URL:
        return psycopg2.connect(DATABASE_URL)

    return sqlite3.connect("agrilense.db")


def execute(cursor, query, params=()):
    if DATABASE_URL:
        query = query.replace("?", "%s")

    cursor.execute(query, params)


def init_db():
    conn = get_connection()
    cursor = conn.cursor()

    if DATABASE_URL:
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS predictions (
                id SERIAL PRIMARY KEY,
                user_id INTEGER,
                disease TEXT,
                suggestion TEXT,
                confidence TEXT,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        """)

        cursor.execute("""
            CREATE TABLE IF NOT EXISTS users (
                id SERIAL PRIMARY KEY,
                name TEXT NOT NULL,
                email TEXT UNIQUE NOT NULL,
                password TEXT NOT NULL
            )
        """)

    else:
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS predictions (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER,
                disease TEXT,
                suggestion TEXT,
                confidence TEXT,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        """)

        cursor.execute("""
            CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                email TEXT UNIQUE NOT NULL,
                password TEXT NOT NULL
            )
        """)

    conn.commit()
    conn.close()


def save_prediction(user_id, disease, suggestion, confidence):
    conn = get_connection()
    cursor = conn.cursor()

    execute(cursor, """
        INSERT INTO predictions
        (user_id, disease, suggestion, confidence)
        VALUES (?, ?, ?, ?)
    """, (user_id, disease, suggestion, confidence))

    conn.commit()
    conn.close()


def get_predictions(user_id):
    conn = get_connection()
    cursor = conn.cursor()

    execute(cursor, """
        SELECT disease, suggestion, confidence, created_at
        FROM predictions
        WHERE user_id = ?
        ORDER BY id DESC
    """, (user_id,))

    data = cursor.fetchall()

    conn.close()
    return data


def save_user(name, email, password):
    conn = get_connection()
    cursor = conn.cursor()

    try:
        execute(cursor, """
            INSERT INTO users (name, email, password)
            VALUES (?, ?, ?)
        """, (name, email, password))

        conn.commit()
        return True

    except Exception:
        conn.rollback()
        return False

    finally:
        conn.close()


def login_user(email):
    conn = get_connection()
    cursor = conn.cursor()

    execute(cursor, """
        SELECT * FROM users
        WHERE email = ?
    """, (email,))

    user = cursor.fetchone()

    conn.close()
    return user
