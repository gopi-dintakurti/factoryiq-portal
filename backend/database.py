"""SQLite setup and sample data."""
import os
import sqlite3
from contextlib import contextmanager
from datetime import date, timedelta
from pathlib import Path

DB_PATH = os.getenv("DB_PATH", str(Path(__file__).with_name("factoryiq.db")))


@contextmanager
def connect():
    """Open a connection, save the changes, and always close it."""
    db = sqlite3.connect(DB_PATH)
    db.row_factory = sqlite3.Row
    try:
        with db:
            yield db
    finally:
        db.close()


# module, type, reference, title, customer, site, owner, status, progress, due in days, note
SAMPLE = [
    ("programs", "Program", "PRG-101", "Infusion pump controller", "Acme Medical", "Hyderabad", "Priya", "Green", 72, 30, "NPI gate 3 approved"),
    ("programs", "Program", "PRG-102", "Patient monitor board", "Acme Medical", "Pune", "Ravi", "Yellow", 45, 12, "Prototype 2 slipped: connector lead time"),
    ("programs", "Program", "PRG-201", "EV charger module", "Orion Auto", "Chennai", "Meena", "Red", 30, -4, "Qualification test failed"),
    ("production", "Work order", "WO-5521", "Pump PCB assembly, line 2", "Acme Medical", "Hyderabad", "Kiran", "Green", 64, 5, "Yield 98.2%, output on plan"),
    ("production", "Work order", "WO-5530", "Monitor final test, line 4", "Acme Medical", "Pune", "Sana", "Yellow", 38, 3, "Bottleneck at test station"),
    ("quality", "NCR", "NCR-310", "Solder bridge found at AOI", "Acme Medical", "Hyderabad", "Arjun", "Red", 40, 2, "Containment done, 5-Why in progress"),
    ("quality", "Certificate", "ISO-13485", "ISO 13485 renewal", "Acme Medical", "Hyderabad", "Divya", "Yellow", 60, 25, "Renewal audit to be scheduled"),
    ("supply", "PO", "PO-8842", "Microcontrollers, 5,000 pcs", "Acme Medical", "Hyderabad", "Farhan", "Yellow", 50, 18, "Supplier moved ETA by one week"),
    ("supply", "Shipment", "SHP-771", "Boards to Mumbai warehouse", "Orion Auto", "Chennai", "Latha", "Green", 80, 2, "Cleared customs"),
    ("aftersales", "RMA", "RMA-090", "Display flicker, 3 units", "Acme Medical", "Pune", "Vikram", "Yellow", 35, 9, "Diagnostics under way"),
    ("aftersales", "Warranty claim", "WC-044", "Power supply failure", "Orion Auto", "Chennai", "Neha", "Green", 90, 6, "Claim approved"),
    ("documents", "Drawing", "DWG-12", "Enclosure drawing rev C", "Acme Medical", "Hyderabad", "Priya", "Green", 100, 0, "Released"),
]


def setup():
    with connect() as db:
        db.executescript("""
        CREATE TABLE IF NOT EXISTS records (
            id INTEGER PRIMARY KEY, module TEXT, item_type TEXT, ref TEXT, title TEXT,
            customer TEXT, site TEXT, owner TEXT, status TEXT, progress INTEGER,
            due_date TEXT, note TEXT);
        CREATE TABLE IF NOT EXISTS history (
            id INTEGER PRIMARY KEY, record_id INTEGER, changed_by TEXT, status TEXT,
            note TEXT, changed_at TEXT DEFAULT CURRENT_TIMESTAMP);
        CREATE TABLE IF NOT EXISTS files (
            id INTEGER PRIMARY KEY, record_id INTEGER, name TEXT, data BLOB);
        """)
        if db.execute("SELECT COUNT(*) FROM records").fetchone()[0]:
            return
        for *fields, days, note in SAMPLE:
            due = (date.today() + timedelta(days=days)).isoformat()
            db.execute(
                "INSERT INTO records (module,item_type,ref,title,customer,site,owner,status,progress,due_date,note)"
                " VALUES (?,?,?,?,?,?,?,?,?,?,?)", (*fields, due, note))
