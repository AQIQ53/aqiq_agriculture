// Copyright (c) 2026, Aqiq and contributors
// For license information, please see license.txt

frappe.ui.form.on("Bucket", {
	refresh(frm) {
		if (!frm.doc.qr_code) {
            frm.add_custom_button("Generate QR Code", () => {
                frm.call("generate_qr_code").then(() => frm.reload_doc());
            });
        }
	},
});
