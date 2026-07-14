# Copyright (c) 2026, Aqiq and contributors
# For license information, please see license.txt

import qrcode
import frappe
from io import BytesIO
from frappe.model.document import Document


class Bucket(Document):
	def validate(self):
		if not self.bucket_name:
			self.bucket_name = self.farm + "-" + self.item

	@frappe.whitelist()
	def generate_qr_code(self):
		"""Generate QR code containing container metadata"""

		qr_string = self.name
		
		# Generate QR image
		qr = qrcode.QRCode(version=1, box_size=10, border=4)
		qr.add_data(qr_string)
		qr.make(fit=True)

		img = qr.make_image(fill="black", back_color="white")

		# Save to buffer
		buffer = BytesIO()
		img.save(buffer, format="PNG")
		buffer.seek(0)

		# Create File document
		file = frappe.get_doc({
			"doctype": "File",
			"file_name": f"{self.name}.png",
			"attached_to_doctype": "Bucket",
			"attached_to_name": self.name,
			"is_private": 0,
			"content": buffer.getvalue(),
			"decode": False
		})

		file.save(ignore_permissions=True)

		self.qr_code = file.file_url

		self.save()

		return file.file_url
