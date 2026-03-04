from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional, List
import sqlite3
import datetime

app = FastAPI(title="Asha Trust Inventory API")

# Allow your React frontend to communicate with this API
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"], # Adjust if your React port is different
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# 1. Define the Data Model (Matches your React Zod Schema)
class InventoryItem(BaseModel):
    item_id: str
    item_name: str
    description: Optional[str] = None
    primary_category: str
    sub_category: Optional[str] = None
    unit: str
    quantity_available: float
    min_threshold: float
    condition: str
    expiry_date: Optional[str] = None
    supplier_name: Optional[str] = None
    storage_location: Optional[str] = None

# 2. Database Setup
def init_db():
    conn = sqlite3.connect('asha_trust_inventory.db')
    cursor = conn.cursor()
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS inventory (
            item_id TEXT PRIMARY KEY,
            item_name TEXT NOT NULL,
            description TEXT,
            primary_category TEXT,
            sub_category TEXT,
            unit TEXT,
            quantity_available REAL,
            min_threshold REAL,
            condition TEXT,
            expiry_date TEXT,
            supplier_name TEXT,
            storage_location TEXT,
            date_added TEXT
        )
    ''')
    conn.commit()
    conn.close()

init_db()

# 3. Core Endpoints

@app.post("/api/inventory/", response_model=dict)
async def add_item(item: InventoryItem):
    """Adds a new item to the inventory."""
    conn = sqlite3.connect('asha_trust_inventory.db')
    cursor = conn.cursor()
    
    try:
        cursor.execute('''
            INSERT INTO inventory (
                item_id, item_name, description, primary_category, sub_category, 
                unit, quantity_available, min_threshold, condition, expiry_date, 
                supplier_name, storage_location, date_added
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ''', (
            item.item_id, item.item_name, item.description, item.primary_category, 
            item.sub_category, item.unit, item.quantity_available, item.min_threshold, 
            item.condition, item.expiry_date, item.supplier_name, item.storage_location,
            datetime.datetime.now().isoformat()
        ))
        conn.commit()
        return {"status": "success", "message": f"{item.item_name} added to inventory."}
    except sqlite3.IntegrityError:
        raise HTTPException(status_code=400, detail="Item ID already exists.")
    finally:
        conn.close()

@app.get("/api/inventory/", response_model=List[dict])
async def get_inventory():
    """Retrieves all inventory items."""
    conn = sqlite3.connect('asha_trust_inventory.db')
    conn.row_factory = sqlite3.Row # Returns dict-like rows
    cursor = conn.cursor()
    
    cursor.execute('SELECT * FROM inventory')
    items = [dict(row) for row in cursor.fetchall()]
    conn.close()
    
    return items

@app.get("/api/inventory/export-analytics")
async def export_for_analysis():
    """
    Exports data in a clean JSON format perfectly structured 
    to be loaded directly into a Pandas DataFrame for analysis.
    """
    conn = sqlite3.connect('asha_trust_inventory.db')
    conn.row_factory = sqlite3.Row
    cursor = conn.cursor()
    cursor.execute('SELECT item_name, primary_category, quantity_available, min_threshold, date_added FROM inventory')
    data = [dict(row) for row in cursor.fetchall()]
    conn.close()
    return {"data": data}