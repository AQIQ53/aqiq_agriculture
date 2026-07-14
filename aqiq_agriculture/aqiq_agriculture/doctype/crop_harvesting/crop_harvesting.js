// Copyright (c) 2026, Aqiq and contributors
// For license information, please see license.txt

frappe.ui.form.on("Crop Harvesting", {
	refresh(frm) {
        if (!frm.posting_date)
            frm.set_value("posting_date", frappe.datetime.get_today());
	},
});
