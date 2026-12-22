"""Who can see what. Change this file to change permissions."""

ALL = ["programs", "production", "quality", "supply", "aftersales", "documents"]


def role(name, group, see, edit):
    return {"name": name, "group": group, "see": see, "edit": edit}


ROLES = {
    "cust_eng": role("Engineering", "Customer", ["programs", "quality", "documents"], ["documents"]),
    "cust_supply": role("Supply Chain / Procurement", "Customer", ["supply", "production", "documents"], ["supply"]),
    "cust_quality": role("Quality / Compliance", "Customer", ["quality", "production", "documents"], ["quality"]),
    "cust_pm": role("Program Management", "Customer", ALL, ["programs", "documents"]),
    "cust_service": role("After-Sales / Service", "Customer", ["aftersales", "documents"], ["aftersales"]),
    "csm": role("Customer Success", "Internal", ALL, ["programs", "documents"]),
    "planning": role("Production Planning", "Internal", ["programs", "production", "supply"], ["production"]),
    "mfg": role("Manufacturing Ops", "Internal", ["production", "quality"], ["production"]),
    "qe": role("Quality Engineering", "Internal", ["quality", "programs", "documents"], ["quality"]),
    "logistics": role("Logistics / Supply Chain", "Internal", ["supply", "aftersales"], ["supply"]),
    "repair": role("Service / Repair", "Internal", ["aftersales", "supply", "documents"], ["aftersales"]),
}

# The demo customer that all "Customer" roles belong to
DEMO_CUSTOMER = "Acme Medical"
