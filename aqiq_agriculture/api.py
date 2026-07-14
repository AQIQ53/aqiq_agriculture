import frappe

from erpnext.stock.get_item_details import get_item_warehouse


@frappe.whitelist()
def get_container_data(container_id):
    """Return Harvest Container data including UOM + conversion factor"""

    container = frappe.db.get_value(
        "Harvest Container",
        {"container_id": container_id},
        ["name", "item", "uom", "farm", "greenhouse", "farmer", "received_qty"],
        as_dict=True
    )

    if not container:
        return None

    # Fetch stock UOM from Item
    stock_uom = frappe.db.get_value("Item", container.item, "stock_uom")

    # Fetch conversion factor (UOM Conversion Detail)
    conversion_factor = frappe.db.get_value(
        "UOM Conversion Detail",
        {"parent": container.item, "uom": container.uom},
        "conversion_factor"
    ) or 1

    return {
        "name": container.name,
        "item": container.item,
        "farm": container.farm,
        "greenhouse": container.greenhouse,
        "farmer": container.farmer,
        "received_qty": container.received_qty,
        "uom": container.uom,
        "stock_qty": container.received_qty * conversion_factor,
        "conversion_factor": conversion_factor
    }

@frappe.whitelist()
def scan_container_or_item(search_value: str, ctx: dict | str | None = None):
    """
    Drop-in replacement for ERPNext's scan_barcode() with container support.
    Fully compatible with ERPNext BarcodeScanner.
    """

    def set_cache(data):
        frappe.cache().set_value(f"erpnext:barcode_scan:{search_value}", data, expires_in_sec=120)
        _update_item_info(data, ctx)

    def get_cache():
        data = frappe.cache().get_value(f"erpnext:barcode_scan:{search_value}")
        if not data:
            return
        _update_item_info(data, ctx)
        return data

    # Parse ctx
    if ctx is None:
        ctx = frappe._dict()
    else:
        ctx = frappe.parse_json(ctx)

    # 0️⃣ Check cache first
    if cached := get_cache():
        return cached

    # 1️⃣ Check if this is a CONTAINER ID

    container = frappe.db.get_value(
        "Harvest Container",
        {"container_id": search_value},
        ["name", "item", "received_qty", "farm", "greenhouse", "farmer", "uom"],
        as_dict=True
    )

    if container:
        # Fetch UOM + conversion factor
        stock_uom = frappe.db.get_value("Item", container.item, "stock_uom")
        conversion_factor = frappe.db.get_value(
            "UOM Conversion Detail",
            {"parent": container.item, "uom": container.uom},
            "conversion_factor"
        ) or 1

        data = {
            "item_code": container.item,
            "uom": container.uom,
            "stock_uom": stock_uom,
            "conversion_factor": conversion_factor,
            "qty": container.received_qty,
            "container_id": container.name,
            "farm": container.farm,
            "greenhouse": container.greenhouse,
            "farmer": container.farmer,
        }

        set_cache(data)
        frappe.msgprint(str(data))
        return data

    # 2️⃣ Search barcode (ERPNext default)
    barcode_data = frappe.db.get_value(
        "Item Barcode",
        {"barcode": search_value},
        ["barcode", "parent as item_code", "uom"],
        as_dict=True,
    )
    if barcode_data:
        set_cache(barcode_data)
        return barcode_data

    # 3️⃣ Search serial number
    serial_no_data = frappe.db.get_value(
        "Serial No",
        search_value,
        ["name as serial_no", "item_code", "batch_no"],
        as_dict=True,
    )
    if serial_no_data:
        set_cache(serial_no_data)
        return serial_no_data

    # 4️⃣ Search batch number
    batch_no_data = frappe.db.get_value(
        "Batch",
        search_value,
        ["name as batch_no", "item as item_code"],
        as_dict=True,
    )
    if batch_no_data:
        if frappe.get_cached_value("Item", batch_no_data.item_code, "has_serial_no"):
            frappe.throw(
                f"Batch No {search_value} is linked with Item {batch_no_data.item_code} which has serial no. Please scan serial no instead."
            )

        set_cache(batch_no_data)
        return batch_no_data

    # 5️⃣ Search warehouse
    warehouse = frappe.get_cached_value("Warehouse", search_value, ("name", "disabled"), as_dict=True)
    if warehouse and not warehouse.disabled:
        warehouse_data = {"warehouse": warehouse.name}
        set_cache(warehouse_data)
        return warehouse_data

    # 6️⃣ Nothing found
    return {}


def _update_item_info(scan_result: dict, ctx: dict | None = None):
    """Same logic as ERPNext's _update_item_info, untouched."""
    item_code = scan_result.get("item_code")
    if not item_code:
        return scan_result

    item_info = frappe.get_cached_value(
        "Item",
        item_code,
        ("has_batch_no", "has_serial_no"),
        as_dict=True,
    )
    if item_info:
        scan_result.update(item_info)

    if ctx:
        warehouse = get_item_warehouse(frappe._dict(name=item_code), ctx, overwrite_warehouse=True)
        if warehouse:
            scan_result["default_warehouse"] = warehouse

    return scan_result
