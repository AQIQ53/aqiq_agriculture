import frappe

def stock_entry_validate(doc, method):
    validate_containers(doc)

def validate_containers(doc):
    """Validate each container in child rows"""
    seen = set()

    for row in doc.items:
        if not row.container_id:
            continue
            # frappe.throw("Each row must have a Container ID.")

        # Check container exists
        exists = frappe.db.exists("Harvest Container", {"container_id": row.container_id})
        if not exists:
            frappe.throw(f"Invalid Container ID in row {row.idx}: {row.container_id}")

        # Prevent duplicate container in same entry
        if row.container_id in seen:
            frappe.throw(f"Container {row.container_id} is used more than once in this Stock Entry.")
        seen.add(row.container_id)

        farm_qty = row.qty or 0  # or row.received_qty_farm if you add it
        confirmed = row.confirmed_qty or 0
        row.variance_qty = confirmed - farm_qty
