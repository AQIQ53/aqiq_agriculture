frappe.pages['harvest'].on_page_load = function(wrapper) {
	var page = frappe.ui.make_app_page({
		parent: wrapper,
		title: 'None',
		single_column: true
	});

	// Initialize the harvest page
	new HarvestManager(page);
}

class HarvestManager {
	constructor(page) {
		this.page = page;
		this.setup_page();
		this.check_url_params();
	}

	setup_page() {
		this.make();
		this.setup_actions();
	}

	make() {
		this.body = $(`
			<div class="harvest-container">
				<div class="scan-section">
					<div class="scan-box">
						<div class="scan-animation"></div>
						<div id="harvest-status"></div>
						<div class="scan-options">
							<button class="btn btn-primary btn-scan" id="scan-button">
								<svg class="icon icon-lg">
									<use href="#icon-scan"></use>
								</svg>
								${__('Scan QR Code')}
							</button>
							<div class="or-divider">${__('OR')}</div>
							<div class="manual-input">
								<div class="input-group">
									<input type="text" 
										class="form-control"
										placeholder="${__('Enter Bucket ID')}"
										id="bucket-input">
									<button class="btn btn-primary" id="process-button">
										${__('Add')}
									</button>
								</div>
							</div>
						</div>
					</div>
				</div>
				<div class="recent-harvests">
					<div class="harvest-history"></div>
				</div>
			</div>
		`).appendTo(this.page.main);

		this.setup_harvest_history();
		this.bind_events();
	}

	setup_actions() {
		this.page.add_action_icon("scan", () => this.show_scanner(), 
			"Scan QR Code", true);

		this.page.add_button(__("Confirm Harvest"), () => {
			this.confirm_selected_rows();
		});

		this.page.set_primary_action(__("Close Harvesting"), () => {
			this.close_harvesting();
		});
	}

	async close_harvesting(){
		const all_rows = this.harvest_history.datamanager.getRows();
		
		for (let idx of all_rows) {

			const bucket = idx[2].content;
			const status = idx[3].content;

			if (status !== "Confirmed"){

				frappe.show_alert({
					message: __("Bucket {0}: Still Pending", [bucket]),
					indicator: "red"
				});
				return;
			}
		}
		try {
			const r = await frappe.call({
				method: "aqiq_agriculture.aqiq_agriculture.page.harvest.harvest.close_harvesting"
			});

			if (r.message && r.message.success) {
				frappe.show_alert({
					message: __("Harvest closed"),
					indicator: "green"
				});

				this.refresh_harvest_history();
			} else {
				frappe.show_alert({
					message: r.message.message || __("Error closing harvest"),
					indicator: "red"
				});
			}

		} catch (err) {
			frappe.show_alert({
				message: __("Error: {0}", [err.message]),
				indicator: "red"
			});
		}
	}

	async confirm_selected_rows() {
    // 1. Get selected row indexes
		const selected_indexes = this.harvest_history.rowmanager.getCheckedRows();

		if (!selected_indexes.length) {
			frappe.show_alert({
				message: __("Please select at least one row"),
				indicator: "orange"
			});
			return;
		}

		// 2. Get all rows (arrays of cell objects)
		const all_rows = this.harvest_history.datamanager.getRows();

		// 3. Build payload
		const payload = [];

		for (let idx of selected_indexes) {
			const row = all_rows[idx];

			const bucket = row[2].content;
			const status = row[3].content;
			const qty = row[7].content;
			const employee = row[8].content;

			if (status !== "Pending") continue;

			if (!qty || !employee) {
				frappe.show_alert({
					message: __("Bucket {0}: Please enter Harvest Qty and Employee", [bucket]),
					indicator: "orange"
				});
				return;
			}

			payload.push({
				bucket: bucket,
				qty: qty,
				employee: employee
			});
		}

		if (!payload.length) {
			frappe.show_alert({
				message: __("No pending rows selected"),
				indicator: "orange"
			});
			return;
		}

		// 4. Send bulk payload to backend
		try {
			const r = await frappe.call({
				method: "aqiq_agriculture.aqiq_agriculture.page.harvest.harvest.confirm_bulk_harvest",
				args: {
					rows: JSON.stringify(payload)
				}
			});

			if (r.message && r.message.success) {
				frappe.show_alert({
					message: __("Harvest confirmed"),
					indicator: "green"
				});

				this.refresh_harvest_history();
			} else {
				frappe.show_alert({
					message: r.message.message || __("Error confirming harvest"),
					indicator: "red"
				});
			}

		} catch (err) {
			frappe.show_alert({
				message: __("Error: {0}", [err.message]),
				indicator: "red"
			});
		}
	}

	bind_events() {
		$('#scan-button').on('click', () => this.show_scanner());
		$('#process-button').on('click', () => this.process_bucket());
		$('#bucket-input').on('keypress', (e) => {
			if (e.which === 13) this.process_bucket();
		});
	}

	async show_scanner() {
		frappe.require('qrcode.min.js', () => {
			const scanner = new frappe.ui.Scanner({
				dialog: true,
				multiple: false,
				constraints: {
					video: {
						facingMode: "environment",
						width: { ideal: 1280 },
						height: { ideal: 720 }
					}
				},
				formats: ["qr_code", "ean_13", "ean_8", "code_128"],
				on_scan: (data) => {
					try {
						let bucket;
						if (typeof data === 'object' && data.hasOwnProperty('decodedText')) {
							bucket = data.decodedText.trim();
						} else if (typeof data === 'string') {
							bucket = data.trim();
						} else {
							throw new Error("Invalid scan data format");
						}
						
						if (bucket) {
							this.process_bucket(bucket);
							scanner.dialog.hide();
						}
					} catch (error) {
						frappe.show_alert({
							message: __('Error processing scanned data: {0}', [error.message]),
							indicator: 'red'
						});
					}
				},
				on_error: (err) => {
					console.error("Scanner Error:", err);
					
					let errorMessage = __('Scanner error: Please try again or use manual entry');
					if (err.name === 'NotFoundError') {
						errorMessage = __('No camera found. Please ensure your device has a camera and try again.');
					} else if (err.name === 'NotAllowedError') {
						errorMessage = __('Camera access denied. Please allow camera access and try again.');
					} else if (err.name === 'NotReadableError') {
						errorMessage = __('Camera is in use by another application. Please close other camera apps and try again.');
					}
					
					frappe.show_alert({
						message: errorMessage,
						indicator: 'red'
					});
					
					if (err.name === 'NotFoundError') {
						this.show_manual_input_dialog();
					}
				}
			});
			
			scanner.show();
			
			if (scanner.dialog) {
				scanner.dialog.set_secondary_action(() => {
					const instructions = this.get_camera_instructions();
						frappe.msgprint({
							title: __('Camera Access Required'),
							message: instructions,
							indicator: 'blue'
						});
				}, __('Camera Help'));
			}
		});
	}

	show_manual_input_dialog() {
		const d = new frappe.ui.Dialog({
			title: __('Enter Bucket'),
			fields: [
				{
					label: __('Bucket ID'),
					fieldname: 'bucket',
					fieldtype: 'Data',
					reqd: 1
				}
			],
			primary_action_label: __('Add'),
			primary_action: (values) => {
				if (values.bucket) {
					this.process_bucket(values.bucket);
					d.hide();
				}
			}
		});
		d.show();
	}

	handle_scan_result(data) {
		// Clean up the scanned data
		const bucket = data.trim();
		this.process_bucket(bucket);
	}

	async process_bucket(bucket) {
		bucket = bucket || $('#bucket-input').val();
		if (!bucket) {
			frappe.show_alert({
				message: __('Please enter a Bucket ID'),
				indicator: 'orange'
			});
			return;
		}

		try {
			const r = await frappe.call({
				method: 'aqiq_agriculture.aqiq_agriculture.page.harvest.harvest.add_bucket',
				args: { bucket: bucket }
			});

			if (r.message && r.message.success) {
				this.show_success(bucket);
				$('#bucket-input').val('');
				this.refresh_harvest_history();
			} else {
				frappe.show_alert({
					message: r.message.message || __('Error processing bucket'),
					indicator: 'red'
				});
			}
		} catch (err) {
			frappe.show_alert({
				message: __('Error processing bucket: {0}', [err.message]),
				indicator: 'red'
			});
		}
	}

	show_success(bucket) {
		// Clear any existing messages first
		$('#harvest-status').empty();
		
		// Add the success message with enhanced styling
		$('#harvest-status').html(`
			<div class="success-message-container">
				<div class="success-animation">
					<div class="success-checkmark">
						<i class="fa fa-check-circle"></i>
					</div>
					<div class="success-text">
						<div class="success-title">${__('Successfully harvested!')}</div>
						<div class="success-detail">
							${__('Bucket')}: <strong>${bucket}</strong>
						</div>
					</div>
				</div>
			</div>
		`);

		// Add the styling
		frappe.dom.set_style(`
			.success-message-container {
				background: var(--alert-bg-success);
				border: 1px solid var(--alert-border-success);
				border-radius: var(--border-radius-md);
				padding: 1.5rem;
				margin: 1rem 0;
				animation: slideDown 0.3s ease-out;
			}

			.success-animation {
				display: flex;
				align-items: center;
				gap: 1rem;
			}

			.success-checkmark {
				color: var(--alert-text-success);
				font-size: 2rem;
				animation: scaleCheck 0.5s ease-out;
			}

			.success-text {
				flex: 1;
			}

			.success-title {
				color: var(--alert-text-success);
				font-size: 1.1rem;
				font-weight: 600;
				margin-bottom: 0.3rem;
			}

			.success-detail {
				color: var(--text-muted);
				font-size: 0.9rem;
			}

			@keyframes slideDown {
				from {
					opacity: 0;
					transform: translateY(-10px);
				}
				to {
					opacity: 1;
					transform: translateY(0);
				}
			}

			@keyframes scaleCheck {
				from {
					transform: scale(0);
				}
				to {
					transform: scale(1);
				}
			}
		`);

		// Remove the message after 10 seconds (10000ms)
		setTimeout(() => {
			$('#harvest-status').fadeOut('slow', function() {
				$(this).empty().show();
			});
		}, 10000);  // Increased to 10 seconds
	}

	setup_harvest_history() {
		this.harvest_history = new frappe.DataTable(
			this.body.find('.harvest-history')[0],
			{
				columns: [
					{ name: 'Bucket', id: 'bucket', width: 180 },
					{ name: 'Status', id: 'status', width: 120 },
					{ name: 'Farm', id: 'farm', width: 140 },
					{ name: 'Greenhouse', id: 'greenhouse', width: 140 },
					{ name: 'Item', id: 'item', width: 140 },
					{ name: 'Harvest Qty', id: 'qty', width: 120, editable: true },
					{ name: 'Employee', id: 'employee', width: 160, editable: true },


				],
				data: [],
				layout: 'fluid',
				serial_no_column: false,
				checkboxColumn: true,   
				resizeColumn: false,
				inlineFilters: false,
				no_data_message: __("No recent harvests")
			}
	);


		this.refresh_harvest_history();
	}

	async refresh_harvest_history() {
		const r = await frappe.call({
			method: 'aqiq_agriculture.aqiq_agriculture.page.harvest.harvest.get_recent_harvests'
		});

		if (r.message) {
			this.harvest_history.refresh(r.message);
		}

	}


	handle_scanner_error(err) {
		console.error('Scanner Error:', err);
		frappe.show_alert({
			message: __('Error during scanning. Please try again or use manual entry.'),
			indicator: 'red'
		});
	}

	get_camera_instructions() {
		const browser = this.detect_browser();
		let instructions = '';

		switch (browser) {
			case 'chrome':
				instructions = `
					<p>To enable camera access in Chrome:</p>
					<ol>
						<li>Click the camera icon in the address bar</li>
						<li>Select "Always allow"</li>
						<li>Click "Done"</li>
						<li>Refresh the page</li>
					</ol>
				`;
				break;
			case 'firefox':
				instructions = `
					<p>To enable camera access in Firefox:</p>
					<ol>
						<li>Click the camera icon in the address bar</li>
						<li>Click "Allow and Remember"</li>
						<li>Refresh the page</li>
					</ol>
				`;
				break;
			case 'safari':
				instructions = `
					<p>To enable camera access in Safari:</p>
					<ol>
						<li>Open Safari Preferences</li>
						<li>Go to Websites > Camera</li>
						<li>Find this website and select "Allow"</li>
						<li>Refresh the page</li>
					</ol>
				`;
				break;
			default:
				instructions = `
					<p>To enable camera access:</p>
					<ol>
						<li>Look for camera permissions in your browser settings</li>
						<li>Allow camera access for this website</li>
						<li>Refresh the page</li>
					</ol>
				`;
		}

		return instructions;
	}

	detect_browser() {
		const userAgent = navigator.userAgent.toLowerCase();
		
		if (userAgent.includes('chrome')) return 'chrome';
		if (userAgent.includes('firefox')) return 'firefox';
		if (userAgent.includes('safari') && !userAgent.includes('chrome')) return 'safari';
		return 'other';
	}

	check_url_params() {
		const urlParams = new URLSearchParams(window.location.search);
		const bucket = urlParams.get('bucket');
		
		if (bucket) {
			// Auto-process the delivery note from QR code
			this.process_bucket(bucket);
			// Clear URL parameters after processing
			window.history.replaceState({}, document.title, window.location.pathname);
		}
	}
}

// Add page styling
frappe.dom.set_style(`
	.harvest-container {
		padding: 2rem;
		background: var(--fg-color);
		min-height: calc(100vh - 140px);
	}

	.scan-section {
		max-width: 600px;
		margin: 0 auto;
		padding: 2.5rem;
		background: linear-gradient(145deg, var(--card-bg) 0%, var(--fg-color) 100%);
		border-radius: 20px;
		box-shadow: var(--card-shadow);
		position: relative;
		overflow: hidden;
	}

	.scan-section::before {
		content: '';
		position: absolute;
		top: 0;
		left: 0;
		right: 0;
		height: 4px;
		background: linear-gradient(90deg, var(--primary) 0%, var(--primary-dark) 100%);
	}

	.scan-box {
		position: relative;
		text-align: center;
		padding: 1rem;
	}

	.scan-animation {
		position: absolute;
		top: 0;
		left: 50%;
		transform: translateX(-50%);
		width: 200px;
		height: 2px;
		background: linear-gradient(90deg, transparent, var(--primary), transparent);
		animation: scan 2s ease-in-out infinite;
		opacity: 0.7;
	}

	.scan-options {
		margin-top: 3rem;
	}

	.btn-scan {
		padding: 1rem 2.5rem;
		font-size: 1.1rem;
		background: linear-gradient(145deg, var(--primary) 0%, var(--primary-dark) 100%);
		border: none;
		border-radius: 50px;
		color: white;
		transition: all 0.3s ease;
		box-shadow: 0 4px 15px rgba(var(--primary-rgb), 0.2);
	}

	.btn-scan:hover {
		transform: translateY(-2px);
		box-shadow: 0 6px 20px rgba(var(--primary-rgb), 0.3);
	}

	.or-divider {
		margin: 2rem 0;
		display: flex;
		align-items: center;
		text-transform: uppercase;
		font-size: 0.8rem;
		color: var(--text-muted);
		letter-spacing: 1px;
	}

	.or-divider::before,
	.or-divider::after {
		content: '';
		flex: 1;
		height: 1px;
		background: var(--border-color);
		margin: 0 1rem;
	}

	.manual-input {
		max-width: 400px;
		margin: 0 auto;
		position: relative;
	}

	.input-group {
		display: flex;
		gap: 0.5rem;
		background: var(--card-bg);
		padding: 0.5rem;
		border-radius: 12px;
		box-shadow: inset 0 2px 4px rgba(0, 0, 0, 0.06);
	}

	.form-control {
		border-radius: 8px;
		border: 1px solid var(--border-color);
		padding: 0.8rem 1rem;
		transition: all 0.3s ease;
	}

	.form-control:focus {
		border-color: var(--primary);
		box-shadow: 0 0 0 3px rgba(var(--primary-rgb), 0.1);
	}

	#process-button {
		border-radius: 8px;
		padding: 0.8rem 1.5rem;
		background: var(--primary);
		color: white;
		border: none;
		transition: all 0.3s ease;
	}

	#process-button:hover {
		background: var(--primary-dark);
	}

	.success-animation {
		margin: 2rem 0;
		animation: slideDown 0.5s ease-out;
	}

	.success-checkmark {
		font-size: 3.5rem;
		color: var(--green-500);
		animation: scale-up 0.5s cubic-bezier(0.17, 0.67, 0.83, 0.67);
		margin-bottom: 1rem;
	}

	.success-message {
		color: var(--text-color);
		font-size: 1.2rem;
		font-weight: 500;
		opacity: 0;
		animation: fadeIn 0.5s ease-out forwards 0.2s;
	}

	.recent-harvests {
		margin-top: 3rem;
		padding: 2rem;
		background: var(--card-bg);
		border-radius: 16px;
		box-shadow: var(--card-shadow);
	}

	@keyframes scan {
		0%, 100% {
			top: 0;
			opacity: 0;
		}
		50% {
			top: 100%;
			opacity: 1;
		}
	}

	@keyframes scale-up {
		from {
			transform: scale(0) rotate(-180deg);
		}
		to {
			transform: scale(1) rotate(0);
		}
	}

	@keyframes slideDown {
		from {
			transform: translateY(-20px);
			opacity: 0;
		}
		to {
			transform: translateY(0);
			opacity: 1;
		}
	}

	@keyframes fadeIn {
		from {
			opacity: 0;
		}
		to {
			opacity: 1;
		}
	}

	/* Dark mode enhancements */
	[data-theme="dark"] .scan-section {
		background: linear-gradient(145deg, var(--gray-900) 0%, var(--gray-800) 100%);
	}

	[data-theme="dark"] .input-group {
		background: var(--gray-900);
	}

	/* Mobile responsiveness */
	@media (max-width: 768px) {
		.harvest-container {
			padding: 1rem;
		}

		.scan-section {
			padding: 1.5rem;
			margin: 0.5rem;
		}

		.btn-scan {
			width: 100%;
			padding: 1rem;
		}

		.input-group {
			flex-direction: column;
		}

		#process-button {
			width: 100%;
		}
	}
`);