"""FactoryIQ API. Run with: uvicorn main:app --reload"""
import hashlib
import hmac
import os
from pathlib import Path
from typing import Literal

from fastapi import Depends, FastAPI, Header, HTTPException, Request, Response
from fastapi.responses import RedirectResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

from database import connect, setup
from roles import DEMO_CUSTOMER, ROLES

SECRET = os.getenv("SECRET_KEY", "dev-only-secret").encode()
Status = Literal["Green", "Yellow", "Red"]

app = FastAPI(title="FactoryIQ")
setup()


def sign(role_id: str) -> str:
    return hmac.new(SECRET, role_id.encode(), hashlib.sha256).hexdigest()


def current_user(authorization: str = Header("")):
    """Read the token sent by the browser and work out the role."""
    role_id, _, signature = authorization.removeprefix("Bearer ").partition(".")
    if role_id not in ROLES or not hmac.compare_digest(signature.encode(), sign(role_id).encode()):
        raise HTTPException(401, "Please choose your role again")
    return {"id": role_id, **ROLES[role_id]}


def visible_records(user, module="", q=""):
    """Only return rows this role is allowed to see."""
    modules = [m for m in user["see"] if not module or m == module]
    if not modules:
        raise HTTPException(403, "Your role cannot open this section")
    sql = f"SELECT * FROM records WHERE module IN ({','.join('?' * len(modules))})"
    args = list(modules)
    if user["group"] == "Customer":
        sql += " AND customer = ?"
        args.append(DEMO_CUSTOMER)
    if q:
        sql += " AND (ref || ' ' || title || ' ' || owner || ' ' || note) LIKE ?"
        args.append(f"%{q}%")
    with connect() as db:
        return [dict(row) for row in db.execute(sql + " ORDER BY due_date", args)]


def find_record(user, record_id: int):
    for row in visible_records(user):
        if row["id"] == record_id:
            return row
    raise HTTPException(404, "Record not found")


class Login(BaseModel):
    role_id: str


class NewRecord(BaseModel):
    module: str
    item_type: str = Field(min_length=1)
    ref: str = Field(min_length=1)
    title: str = Field(min_length=1)
    customer: str = DEMO_CUSTOMER
    site: str = "Hyderabad"
    owner: str = ""
    status: Status = "Green"
    progress: int = Field(0, ge=0, le=100)
    due_date: str = ""
    note: str = ""


class Update(BaseModel):
    status: Status
    progress: int = Field(ge=0, le=100)
    note: str = ""


@app.get("/api/roles")
def list_roles():
    return [{"id": key, **value} for key, value in ROLES.items()]


@app.post("/api/login")
def login(body: Login):
    if body.role_id not in ROLES:
        raise HTTPException(404, "Unknown role")
    return {"token": f"{body.role_id}.{sign(body.role_id)}", "role": ROLES[body.role_id]}


@app.get("/api/records")
def records(module: str = "", q: str = "", user=Depends(current_user)):
    return visible_records(user, module, q)


@app.post("/api/records", status_code=201)
def create(body: NewRecord, user=Depends(current_user)):
    if body.module not in user["edit"]:
        raise HTTPException(403, "Your role can only view this section")
    data = body.model_dump()
    if user["group"] == "Customer":
        data["customer"] = DEMO_CUSTOMER
    with connect() as db:
        new_id = db.execute(
            f"INSERT INTO records ({','.join(data)}) VALUES ({','.join('?' * len(data))})",
            list(data.values())).lastrowid
        db.execute("INSERT INTO history (record_id,changed_by,status,note) VALUES (?,?,?,?)",
                   (new_id, user["name"], body.status, "Created"))
    return {"id": new_id}


@app.patch("/api/records/{record_id}")
def update(record_id: int, body: Update, user=Depends(current_user)):
    row = find_record(user, record_id)
    if row["module"] not in user["edit"]:
        raise HTTPException(403, "Your role can only view this section")
    with connect() as db:
        db.execute("UPDATE records SET status=?, progress=?, note=? WHERE id=?",
                   (body.status, body.progress, body.note, record_id))
        db.execute("INSERT INTO history (record_id,changed_by,status,note) VALUES (?,?,?,?)",
                   (record_id, user["name"], body.status, body.note))
    return {"ok": True}


@app.get("/api/records/{record_id}/history")
def history(record_id: int, user=Depends(current_user)):
    find_record(user, record_id)
    with connect() as db:
        rows = db.execute("SELECT * FROM history WHERE record_id=? ORDER BY id DESC", (record_id,))
        return [dict(row) for row in rows]


class Comment(BaseModel):
    text: str = Field(min_length=1, max_length=1000)


@app.post("/api/records/{record_id}/comments", status_code=201)
def add_comment(record_id: int, body: Comment, user=Depends(current_user)):
    row = find_record(user, record_id)
    with connect() as db:
        db.execute("INSERT INTO history (record_id,changed_by,status,note) VALUES (?,?,?,?)",
                   (record_id, user["name"], row["status"], body.text))
    return {"ok": True}


@app.get("/api/records/{record_id}/files")
def list_files(record_id: int, user=Depends(current_user)):
    find_record(user, record_id)
    with connect() as db:
        rows = db.execute("SELECT id, name FROM files WHERE record_id=?", (record_id,))
        return [dict(row) for row in rows]


@app.post("/api/records/{record_id}/files", status_code=201)
async def upload_file(record_id: int, name: str, request: Request, user=Depends(current_user)):
    if find_record(user, record_id)["module"] not in user["edit"]:
        raise HTTPException(403, "Your role can only view this section")
    data = bytearray()
    async for chunk in request.stream():
        data.extend(chunk)
        if len(data) > 5_000_000:
            raise HTTPException(413, "Files must be 5 MB or smaller")
    with connect() as db:
        db.execute("INSERT INTO files (record_id,name,data) VALUES (?,?,?)", (record_id, name, bytes(data)))
    return {"ok": True}


@app.get("/api/records/{record_id}/files/{file_id}")
def download_file(record_id: int, file_id: int, user=Depends(current_user)):
    find_record(user, record_id)
    with connect() as db:
        row = db.execute("SELECT data FROM files WHERE id=? AND record_id=?", (file_id, record_id)).fetchone()
    if not row:
        raise HTTPException(404, "File not found")
    return Response(row["data"], media_type="application/octet-stream")


# Serve the built React app if it exists, otherwise open the API docs
dist = Path(__file__).parent.parent / "frontend" / "dist"
if dist.exists():
    app.mount("/", StaticFiles(directory=dist, html=True))
else:
    @app.get("/", include_in_schema=False)
    def home():
        return RedirectResponse("/docs")
