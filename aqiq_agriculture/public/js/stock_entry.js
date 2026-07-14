
{% include 'erpnext/stock/doctype/stock_entry/stock_entry.js' %}

erpnext.stock.CustomStockEntryController = class CustomStockEntryController extends erpnext.stock.StockEntry {
    setup(){
        super.setup()
        const me = this;
        
        this.barcode_scanner = new erpnext.utils.BarcodeScanner({
            frm: this.frm,
            warehouse_field: (doc) => {
                return doc.purpose === "Material Receipt" ? "t_warehouse" : "s_warehouse";
            },
            scan_api: "aqiq_agriculture.api.scan_container_or_item" 
        });
        const original_update_table = this.barcode_scanner.update_table;

        this.barcode_scanner.update_table = function (data) {
            return original_update_table.call(this, data).then((row) => {
                console.log("YRFAC")
                // Only apply container logic if container_id exists
                if (data.container_id) {
                    console.log(data)
                    // Restore correct values (ERPNext overwrites them)
                    row.container_id = data.container_id;
                    row.qty = data.qty;
                    row.confirmed_qty = data.qty;
                    row.uom = data.uom;
                    row.stock_uom = data.uom;
                    row.conversion_factor = data.conversion_factor;

                    // Reset damaged/rejected/variance
                    row.damaged_qty = 0;
                    row.rejected_qty = 0;
                    row.variance_qty = 0;

                    // Fill parent fields
                    me.frm.set_value("farm", data.farm);
                    me.frm.set_value("greenhouse", data.greenhouse);
                    me.frm.set_value("farmer", data.farmer);
                    me.frm.set_value("qr_scan_time", frappe.datetime.now_datetime());

                    me.frm.refresh_field("items");
                }
                console.log("test")
                console.log(row)
                return row;
            });
        };
    }
}
frappe.ui.form.on("Stock Entry Detail", {
    container_id(frm, cdt, cdn) {
        let row = frappe.get_doc(cdt, cdn);

        if (!row.container_id) return;

        frappe.call({
            method: "aqiq_agriculture.api.get_container_data",
            args: {
                container_id: row.container_id
            },
            freeze: true,
            freeze_message: "Fetching container data...",
            callback(r) {
                if (!r.message) {
                    frappe.msgprint("No container found with this ID");
                    return;
                }

                let data = r.message;

                // Fill parent (farm, greenhouse, farmer)
                frm.set_value("farm", data.farm);
                frm.set_value("greenhouse", data.greenhouse);
                frm.set_value("farmer", data.farmer);
                frm.set_value("qr_scan_time", frappe.datetime.now_datetime());

                // Fill row
                row.item_code = data.item;
                row.uom = data.uom;
                row.stock_uom = data.uom;
                row.conversion_factor = data.conversion_factor;

                row.qty = data.received_qty;
                row.confirmed_qty = data.received_qty;
                row.damaged_qty = 0;
                row.rejected_qty = 0;
                row.variance_qty = 0;
                row.conversion_factor = data.conversion_factor || 1;
                row.transfer_qty = data.stock_qty || data.received_qty;

                frm.refresh_field("items");
            }
        });
    },

    confirmed_qty(frm, cdt, cdn) {
        calculate_variance_row(frm, cdt, cdn);
    }
});


function calculate_variance_row(frm, cdt, cdn) {
    let row = frappe.get_doc(cdt, cdn);
    let confirmed = row.confirmed_qty || 0;
    let farm_qty = row.qty || 0;  // or a separate received_qty_farm field per row

    row.variance_qty = confirmed - farm_qty;
    frm.refresh_field("items");
}


extend_cscript(cur_frm.cscript, new erpnext.stock.CustomStockEntryController({ frm: cur_frm }));