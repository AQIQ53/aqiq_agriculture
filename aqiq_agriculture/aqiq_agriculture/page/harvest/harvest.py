import frappe
from frappe import _
from frappe.utils import today
from datetime import datetime, timedelta


def get_harvest_doc(date = None):
    if not date: date = today()
    
    if frappe.db.exists("Employee", {"user_id": frappe.session.user}):
        employee = frappe.db.get_value("Employee", {"user_id": frappe.session.user}, "name")

    else: employee = ""

    if not frappe.db.exists("Crop Harvesting", {"posting_date": date, "docstatus": ("!=", 2), "supervisor_employee": employee}):
        doc = frappe.new_doc("Crop Harvesting")
        doc.posting_date = date
        doc.supervisor_employee = employee

        doc.insert(ignore_permissions = True)

    else:
        doc = frappe.get_doc("Crop Harvesting", {"posting_date": date, "docstatus": ("!=", 2), "supervisor_employee": employee})

    return doc


@frappe.whitelist()
def add_bucket(bucket):
    try:
        
        doc = get_harvest_doc()
        b_doc = frappe.get_doc("Bucket", bucket)
        for i in doc.crops:
            if i.bucket == bucket:
                return {
                    'success': False,
                    'message': _(f"Bucket {bucket} is already exist")
                }

        doc.append("crops", {
            "bucket": bucket,
            "bucket_name": b_doc.bucket_name,
            "farm": b_doc.farm,
            "greenhouse": b_doc.greenhouse,
            "item": b_doc.item,
            "harvest_status": "Pending"
        })

        doc.save(ignore_permissions=True)
        
        
        return {
            'success': True,
            'bucket': bucket,
            'status': "Pending",
            'farm': b_doc.farm,
            'greenhouse': b_doc.greenhouse,
            'item': b_doc.item,
            'message': _("Bucket harvested successfully")
        }
            
    except Exception as e:
        frappe.log_error(f"Error updating dispatch status: {str(e)}")
        return {
            'success': False,
            'message': str(e)
        }

@frappe.whitelist()
def get_recent_harvests():
    
    doc = get_harvest_doc()
    
    return [[
        d.bucket,
        d.harvest_status,
        d.farm,
        d.greenhouse,
        d.item,
        d.harvested_qty,
        d.employee
    ] for d in doc.crops] 


@frappe.whitelist()
def confirm_bulk_harvest(rows):
    """Confirm multiple harvest rows at once."""
    import json
    rows = json.loads(rows)

    doc = get_harvest_doc()
    if not doc:
        return {"success": False, "message": "Harvest document not found"}

    # Create a lookup for quick access
    rows_map = {r["bucket"]: r for r in rows}

    for b in doc.crops:
        bucket = b.bucket
        if bucket in rows_map:
            r = rows_map[bucket]
            b.employee = r.get("employee")
            b.harvested_qty = r.get("qty")
            b.harvest_status = "Confirmed"

    doc.save(ignore_permissions=True)

    return {"success": True, "message": "All selected rows confirmed"}


@frappe.whitelist()
def close_harvesting():
    doc = get_harvest_doc()
    if not doc:
        return {"success": False, "message": "Harvest document not found"}

    try:
        doc.submit()

        return {"success": True, "message": "Document is submitted"}

    except Exception as e:
        frappe.log_error(f"Error submitting Crop Harvesting document: {str(e)}")
        return {
            'success': False,
            'message': str(e)
        }


        
